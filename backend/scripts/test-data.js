// Base temporaire unique : ne modifie pas school_db.
require('dotenv').config();
const assert = require('node:assert/strict');
const { randomUUID } = require('node:crypto');
const { ObjectId } = require('mongodb');
process.env.MONGODB_DB = 'school_test_' + randomUUID().replace(/-/g, '');
const { connect, close } = require('../src/config/db');
const { schemas } = require('../src/config/schemas');
const { createIndexes } = require('../src/config/indexes');
const { etudiants, formateurs, utilisateurs, formations, inscriptions, statistiques } = require('../src/repositories');
const log = s => console.log('OK - ' + s);
const day = 86400000;
const when = n => new Date(Date.now() + n * day);
async function main() {
  const db = await connect();
  try {
    for (const [name, validator] of Object.entries(schemas)) await db.createCollection(name, { validator, validationLevel: 'strict', validationAction: 'error' });
    await createIndexes(db);
    const a = await etudiants.create({ nom: 'Diallo', prenom: 'Amadou', email: 'AMADOU@example.test', niveau: 'M1' });
    const b = await etudiants.create({ nom: 'Martin', prenom: 'Sarah', email: 'sarah@example.test', niveau: 'M1' });
    const f = await formateurs.create({ nom: 'Durand', prenom: 'Ali', email: 'ali@example.test', specialite: 'Data' });
    assert.equal(a.email, 'amadou@example.test');
    assert.equal((await etudiants.list({ q: 'dial', niveau: 'M1' })).length, 1);
    assert.equal((await etudiants.list({ q: '.*' })).length, 0);
    assert.equal((await etudiants.getById(a._id)).nom, 'Diallo');
    await assert.rejects(etudiants.create({ nom: 'Autre', prenom: 'A', email: a.email, niveau: 'M1' }), e => e.code === 11000);
    await assert.rejects(db.collection('etudiants').insertOne({ nom: 'invalide' }), e => e.code === 121);
    const tmp = await etudiants.create({ nom: 'Temp', prenom: 'X', email: 'temp@example.test', niveau: 'L1' });
    assert.equal((await etudiants.update(tmp._id, { niveau: 'L2' })).niveau, 'L2');
    assert.equal(await etudiants.remove(tmp._id), true);
    log('CRUD, filtres, regex échappée, email unique, validation');
    const user = await utilisateurs.create({ email: a.email, password: 'Demo12345!', role: 'etudiant', profilId: a._id });
    assert.equal(user.motDePasse, undefined);
    assert.ok((await utilisateurs.findUserByEmail(a.email)).motDePasse.startsWith('$2'));
    await etudiants.update(a._id, { email: 'diallo@example.test' });
    assert.ok(await utilisateurs.findUserByEmail('diallo@example.test'));
    await assert.rejects(etudiants.remove(a._id), e => e.code === 'CONFLICT');
    log('compte lié, hash non exposé, suppression contrôlée');
    const base = { titre: 'MongoDB', description: 'Data', categorie: 'Data', prix: 100, duree: 7, capaciteMax: 1, formateurId: f._id, dateDebut: when(3), dateFin: when(4) };
    const course = await formations.create(base);
    assert.equal((await formations.list({ prixMin: 50, prixMax: 150, categorie: 'Data' }, '-prix')).length, 1);
    await assert.rejects(formations.create({ ...base, dateFin: when(1) }));
    await assert.rejects(formateurs.remove(f._id), e => e.code === 'CONFLICT');
    log('formations, filtres, dates, références');
    const attempts = await Promise.allSettled([inscriptions.inscrireAtomique(a._id, course._id), inscriptions.inscrireAtomique(b._id, course._id)]);
    assert.equal(attempts.filter(x => x.status === 'fulfilled').length, 1);
    const winner = attempts.find(x => x.status === 'fulfilled').value;
    const full = await formations.getById(course._id);
    assert.equal(full.nbInscrits, 1); assert.equal(full.statut, 'complète');
    await assert.rejects(inscriptions.inscrireAtomique(winner.etudiantId, course._id));
    assert.equal((await inscriptions.listByFormation(course._id)).length, 1);
    await inscriptions.annulerAtomique(winner._id, winner.etudiantId);
    assert.equal((await formations.getById(course._id)).nbInscrits, 0);
    assert.equal((await formations.getById(course._id)).statut, 'ouverte');
    await assert.rejects(inscriptions.annulerAtomique(winner._id));
    const again = await inscriptions.inscrireAtomique(winner.etudiantId, course._id);
    assert.ok(again._id.equals(winner._id));
    assert.equal((await formations.getById(course._id)).nbInscrits, 1);
    await assert.rejects(formations.remove(course._id), e => e.code === 'CONFLICT');
    log('dernière place concurrente, doublon, annulation et réactivation atomiques');
    const past = await formations.create({ ...base, titre: 'SQL', capaciteMax: 3, dateDebut: when(-5), dateFin: when(-2), statut: 'terminée' });
    const grade = { _id: new ObjectId(), etudiantId: a._id, formationId: past._id, dateInscription: when(-6), statut: 'terminée', note: null };
    await db.collection('inscriptions').insertOne(grade);
    await db.collection('formations').updateOne({ _id: past._id }, { $inc: { nbInscrits: 1 } });
    await assert.rejects(inscriptions.updateNote(grade._id, 21, f._id));
    await assert.rejects(inscriptions.updateNote(grade._id, -1, f._id));
    await assert.rejects(inscriptions.updateNote(grade._id, 10, new ObjectId()), e => e.code === 'FORBIDDEN');
    await inscriptions.updateNote(grade._id, 0, f._id);
    assert.equal(await statistiques.getStudentAverage(a._id), 0);
    await inscriptions.updateNote(grade._id, 20, f._id);
    assert.equal(await statistiques.getFormationAverage(past._id), 20);
    const stats = await statistiques.getDashboardStats();
    assert.equal(stats.totals.etudiants, 2); assert.equal(stats.totals.inscriptions, 2); assert.equal(stats.noteMoyenne, 20);
    assert.equal(stats.topEtudiants[0].moyenne, 20);
    assert.equal((await inscriptions.listByTrainer(f._id)).length, 2);
    log('notes, contrôle formateur, agrégations et dashboard');
    console.log('Tous les tests Data ont réussi.');
  } finally {
    // Ne supprime que la base temporaire créée pour ce processus.
    try { if (db.databaseName === process.env.MONGODB_DB && db.databaseName.startsWith('school_test_')) await db.dropDatabase(); }
    finally { await close(); }
  }
}
main().catch(e => { console.error(e); process.exitCode = 1; });
