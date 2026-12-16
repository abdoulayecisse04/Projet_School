// Connexion unique à MongoDB, partagée par toute l'application.
// La chaîne de connexion vient du fichier .env (jamais écrite dans le code).
require('dotenv').config();
const { MongoClient } = require('mongodb');

const uri = process.env.MONGODB_URI;
const dbName = process.env.MONGODB_DB || 'edutrack';

if (!uri) {
  console.error('MONGODB_URI manquant : copiez .env.example en .env et remplissez-le.');
  process.exit(1);
}

const client = new MongoClient(uri);
let db = null;

/** Ouvre la connexion (une seule fois) et renvoie la base. */
async function connect() {
  if (db) return db;
  await client.connect();
  db = client.db(dbName);
  console.log(`Connecté à MongoDB, base « ${dbName} »`);
  return db;
}

/** Renvoie la base déjà connectée (à appeler après connect()). */
function getDb() {
  if (!db) throw new Error('La base n\'est pas connectée : appelez connect() d\'abord.');
  return db;
}

async function close() {
  await client.close();
  db = null;
}

module.exports = { connect, getDb, close, getClient: () => client };
