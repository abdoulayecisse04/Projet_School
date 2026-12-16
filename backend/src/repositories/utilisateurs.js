const bcrypt = require('bcryptjs');
const c = require('./common');
const { ROLES } = require('../config/schemas');
const publicFields = { motDePasse: 0 };
const safe = ({ motDePasse, ...doc }) => doc;
async function findUserByEmail(email) { return c.collection('utilisateurs').findOne({ email: c.email(email) }); }
async function list(filters = {}) {
  const q = c.searchFilter(filters.q || filters.search, ['email']);
  if (filters.role) q.role = c.enumValue(filters.role, ROLES, 'role');
  if ('actif' in filters) q.actif = c.boolean(filters.actif, 'actif');
  return c.collection('utilisateurs').find(q, { projection: publicFields }).sort({ email: 1 }).toArray();
}
async function getById(key) { return c.collection('utilisateurs').findOne({ _id: c.id(key) }, { projection: publicFields }); }
async function hashPassword(value) {
  if (typeof value !== 'string' || value.length < 8 || Buffer.byteLength(value, 'utf8') > 72) c.fail('Mot de passe : minimum 8 caractères et maximum 72 octets');
  return bcrypt.hash(value, 10);
}
async function create(data) {
  const role = c.enumValue(data.role, ROLES, 'role');
  const email = c.email(data.email);
  const motDePasse = await hashPassword(data.motDePasse ?? data.password);
  const actif = data.actif === undefined ? true : c.boolean(data.actif, 'actif');
  const profilId = role === 'admin' ? null : c.id(data.profilId);
  return c.transaction(async session => {
    if (role !== 'admin') {
      const profile = await c.existing(role === 'etudiant' ? 'etudiants' : 'formateurs', profilId, session);
      if (profile.email !== email) c.fail('Email différent du profil');
      if (profile.statut !== 'actif' && actif) c.fail('Profil inactif');
      if (await c.collection('utilisateurs').findOne({ role, profilId }, { session })) c.fail('Compte déjà associé au profil', 'CONFLICT');
    }
    const doc = { email, motDePasse, role, profilId, actif, derniereConnexion: null };
    const r = await c.collection('utilisateurs').insertOne(doc, { session });
    return safe({ ...doc, _id: r.insertedId });
  });
}
async function update(key, data) {
  const patch = {};
  if ('actif' in data) patch.actif = c.boolean(data.actif, 'actif');
  if ('email' in data) patch.email = c.email(data.email);
  if ('motDePasse' in data || 'password' in data) patch.motDePasse = await hashPassword(data.motDePasse ?? data.password);
  if ('derniereConnexion' in data) patch.derniereConnexion = data.derniereConnexion === null ? null : c.date(data.derniereConnexion, 'derniereConnexion');
  if ('role' in data || 'profilId' in data) c.fail('Rôle et profil non modifiables par update');
  return c.transaction(async session => {
    const user = await c.existing('utilisateurs', key, session);
    if (user.role !== 'admin') {
      const profile = await c.existing(user.role === 'etudiant' ? 'etudiants' : 'formateurs', user.profilId, session);
      if ('email' in patch && patch.email !== profile.email) c.fail('Modifier l’email depuis le repository du profil');
      if (patch.actif && profile.statut !== 'actif') c.fail('Profil inactif');
    }
    return safe(await c.updateDocument('utilisateurs', key, patch, session));
  });
}
async function remove(key) { return (await c.collection('utilisateurs').deleteOne({ _id: c.id(key) })).deletedCount === 1; }
module.exports = { findUserByEmail, list, getById, create, update, remove };
