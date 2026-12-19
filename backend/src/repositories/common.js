const { ObjectId } = require('mongodb');
const { getDb, getClient } = require('../config/db');

function fail(message, code = 'VALIDATION') {
  const error = new Error(message);
  error.code = code;
  throw error;
}
function id(value) {
  if (value instanceof ObjectId) return value;
  if (typeof value !== 'string' || !/^[a-f\d]{24}$/i.test(value)) fail('ObjectId invalide');
  return new ObjectId(value);
}
function collection(name) { return getDb().collection(name); }
function text(value, field) {
  if (typeof value !== 'string' || !value.trim()) fail(`${field} invalide`);
  return value.trim();
}
function email(value) {
  const result = text(value, 'email').toLowerCase();
  if (!/^[^@\s]+@[^@\s]+$/.test(result)) fail('Email invalide');
  return result;
}
function regex(value) { return new RegExp(text(value, 'recherche').replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i'); }
function enumValue(value, allowed, field) {
  if (!allowed.includes(value)) fail(`${field} invalide`);
  return value;
}
function number(value, field, min = 0, integer = false) {
  if (typeof value !== 'number' || !Number.isFinite(value) || value < min || (integer && !Number.isInteger(value))) fail(`${field} invalide`);
  return value;
}
function date(value, field) {
  if (!(value instanceof Date) && (typeof value !== 'string' || !value.trim())) fail(`${field} invalide`);
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) fail(`${field} invalide`);
  return d;
}
function boolean(value, field) { if (typeof value !== 'boolean') fail(`${field} invalide`); return value; }
function select(data, rules) {
  const result = {};
  for (const [key, fn] of Object.entries(rules)) if (Object.hasOwn(data, key)) result[key] = fn(data[key]);
  return result;
}
function requireFields(data, names) { for (const k of names) if (!Object.hasOwn(data, k)) fail(`Champ obligatoire : ${k}`); }
function searchFilter(query, fields) { return query ? { $or: fields.map(k => ({ [k]: regex(query) })) } : {}; }
function sortSpec(sort, allowed, fallback) {
  if (!sort) return fallback;
  if (typeof sort === 'string') {
    const desc = sort.startsWith('-'); const key = desc ? sort.slice(1) : sort;
    if (!allowed.includes(key)) fail('Tri invalide'); return { [key]: desc ? -1 : 1, _id: 1 };
  }
  if (typeof sort !== 'object' || Array.isArray(sort)) fail('Tri invalide');
  const result = {};
  for (const [key, value] of Object.entries(sort)) {
    if (!allowed.includes(key) || ![1, -1].includes(value)) fail('Tri invalide');
    result[key] = value;
  }
  return Object.keys(result).length ? { ...result, _id: 1 } : fallback;
}
async function transaction(work) {
  try {
    const hello = await getClient().db('admin').command({ hello: 1 });
    if (!hello.setName) return work(undefined);
  } catch (error) {
    if (error.codeName !== 'Unauthorized') throw error;
  }
  const session = getClient().startSession();
  try { return await session.withTransaction(() => work(session)); }
  finally { await session.endSession(); }
}
async function existing(col, key, session) {
  const doc = await collection(col).findOne({ _id: id(key) }, { session });
  if (!doc) fail(`${col} : document introuvable`, 'NOT_FOUND');
  return doc;
}
async function updateDocument(col, key, patch, session) {
  if (!Object.keys(patch).length) return existing(col, key, session);
  const result = await collection(col).findOneAndUpdate({ _id: id(key) }, { $set: patch }, { returnDocument: 'after', session });
  if (!result) fail(`${col} : document introuvable`, 'NOT_FOUND');
  return result;
}
module.exports = { fail, id, collection, text, email, regex, enumValue, number, date, boolean, select, requireFields, searchFilter, sortSpec, transaction, existing, updateDocument };
