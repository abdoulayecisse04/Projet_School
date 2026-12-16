// Démonstration isolée : méthodes, opérateurs, 7 étapes de pipeline et vrai avant/après index.
require('dotenv').config();
const assert = require('node:assert/strict');
const { randomUUID } = require('node:crypto');
process.env.MONGODB_DB = 'school_perf_' + randomUUID().replace(/-/g, '');
const { connect, close } = require('../src/config/db');
function stages(obj, result = new Set()) {
  if (obj && typeof obj === 'object') { if (typeof obj.stage === 'string') result.add(obj.stage); for (const v of Object.values(obj)) stages(v, result); }
  return [...result];
}
function summary(x) { return { stages: stages(x.queryPlanner.winningPlan), nReturned: x.executionStats.nReturned, totalDocsExamined: x.executionStats.totalDocsExamined, totalKeysExamined: x.executionStats.totalKeysExamined, executionTimeMillis: x.executionStats.executionTimeMillis }; }
async function main() {
  const db = await connect();
  try {
    const col = db.collection('etudiants_demo');
    await col.insertMany(Array.from({ length: 10000 }, (_, i) => ({ email: `etu${i}@example.test`, nom: `Étudiant ${i}`, niveau: i % 2 ? 'M1' : 'L3', age: 18 + i % 10, actif: true, groupe: i % 2 ? 'A' : 'B' })));
    const filtre = { email: 'etu4567@example.test' };
    const before = summary(await col.find(filtre).explain('executionStats'));
    await col.createIndex({ email: 1 }, { name: 'email_unique', unique: true });
    const after = summary(await col.find(filtre).hint('email_unique').explain('executionStats'));
    console.log('AVANT index', before); console.log('APRÈS index (hint)', after);
    assert.equal(before.nReturned, after.nReturned); assert.ok(after.totalDocsExamined < before.totalDocsExamined);
    const { insertedId } = await col.insertOne({ email: 'demo@example.test', nom: 'Demo', age: 25, niveau: 'M1', actif: true, groupe: 'A' });
    await col.findOne({ _id: insertedId });
    await col.updateOne({ _id: insertedId }, { $set: { actif: false }, $inc: { age: 1 } });
    const operators = {
      comparaison: { age: { $gte: 20, $lt: 28, $ne: 22 } },
      appartenance: { niveau: { $in: ['M1', 'L3'], $nin: ['L1'] } },
      logique: { $and: [{ actif: true }, { $or: [{ niveau: 'M1' }, { age: 25 }] }] },
      regex: { email: { $regex: '^etu1', $options: 'i' } },
      existence: { groupe: { $exists: true } },
      type: { age: { $type: 'number' } },
      expression: { $expr: { $gt: ['$age', 23] } },
      evaluationModulo: { age: { $mod: [2, 0] } },
      negation: { age: { $not: { $lt: 20 } } }
    };
    for (const [name, q] of Object.entries(operators)) console.log(name, await col.countDocuments(q));
    const modified = await col.updateMany({ groupe: 'A' }, { $set: { test: true } });
    assert.ok(modified.modifiedCount > 0);
    assert.equal((await col.deleteOne({ _id: insertedId })).deletedCount, 1);
    const deleted = await col.deleteMany({ groupe: 'B' });
    assert.ok(deleted.deletedCount > 0);
    console.log('updateMany :', modified.modifiedCount, '| deleteMany :', deleted.deletedCount);
    await db.collection('groupes_demo').insertMany([{ code: 'A', nom: 'Groupe A' }, { code: 'B', nom: 'Groupe B' }]);
    const pipeline = [
      { $match: { actif: true } },
      { $group: { _id: '$groupe', nombre: { $sum: 1 }, ageMoyen: { $avg: '$age' } } },
      { $lookup: { from: 'groupes_demo', localField: '_id', foreignField: 'code', as: 'groupe' } },
      { $unwind: '$groupe' },
      { $sort: { nombre: -1 } },
      { $limit: 5 },
      { $project: { _id: 0, nom: '$groupe.nom', nombre: 1, ageMoyen: 1 } }
    ];
    console.log('Pipeline (7 étapes) :', await col.aggregate(pipeline).toArray());
  } finally {
    try { if (db.databaseName === process.env.MONGODB_DB && db.databaseName.startsWith('school_perf_')) await db.dropDatabase(); }
    finally { await close(); }
  }
}
main().catch(e => { console.error(e); process.exitCode = 1; });
