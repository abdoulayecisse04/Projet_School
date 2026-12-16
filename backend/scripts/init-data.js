// Exécute le seed existant uniquement dans la base locale school_db si elle est vide.
require('dotenv').config();
const { spawnSync } = require('node:child_process');
const path = require('node:path');
async function main() {
  const uri = process.env.MONGODB_URI;
  if (!uri || !/^mongodb:\/\/(127\.0\.0\.1|localhost):27017\/(?:\?.*)?$/.test(uri) || process.env.MONGODB_DB !== 'school_db') {
    throw new Error('Sécurité : MONGODB_URI doit viser localhost:27017 et MONGODB_DB=school_db.');
  }
  const { connect, close } = require('../src/config/db');
  const db = await connect();
  try {
    if (db.databaseName !== 'school_db') throw new Error('Nom de base inattendu');
    for (const { name, type } of await db.listCollections({}, { nameOnly: true }).toArray()) {
      if (type !== 'collection' || name.startsWith('system.') || await db.collection(name).findOne({})) {
        console.log(`Seed ignoré : la base contient déjà des données ou un objet particulier (${name}). Aucune suppression effectuée.`);
        return;
      }
    }
  } finally { await close(); }
  // Le script d'origine supprime puis recrée la base. Il ne sera lancé que si elle est vide.
  const result = spawnSync(process.execPath, [path.join(__dirname, 'seed.js')], { stdio: 'inherit', env: { ...process.env, MONGODB_URI: uri, MONGODB_DB: 'school_db' } });
  if (result.error) throw result.error;
  if (result.status !== 0) throw new Error(`Seed échoué (code ${result.status})`);
}
main().catch(e => { console.error(e); process.exitCode = 1; });
