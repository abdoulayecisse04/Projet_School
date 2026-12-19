const c = require('./common');
const active = { statut: { $ne: 'annulée' } };
const graded = { ...active, note: { $type: 'number' } };
async function average(filter) {
  const [result] = await c.collection('inscriptions').aggregate([{ $match: { ...graded, ...filter } }, { $group: { _id: null, moyenne: { $avg: '$note' }, nombre: { $sum: 1 } } }, { $project: { _id: 0, moyenne: 1, nombre: 1 } }]).toArray();
  return result?.moyenne ?? null;
}
async function getStudentAverage(key) { return average({ etudiantId: c.id(key) }); }
async function getFormationAverage(key) { return average({ formationId: c.id(key) }); }
async function getDashboardStats() {
  const f = c.collection('formations'), i = c.collection('inscriptions');
  const [etudiants, formateurs, formations, inscriptions, parCategorie, parFormation, price, noteMoyenne, topEtudiants, inscriptionsParMois] = await Promise.all([
    c.collection('etudiants').countDocuments(), c.collection('formateurs').countDocuments(), f.countDocuments(), i.countDocuments(active),
    f.aggregate([{ $group: { _id: '$categorie', nombre: { $sum: 1 }, prixMoyen: { $avg: '$prix' } } }, { $project: { _id: 0, categorie: '$_id', nombre: 1, prixMoyen: 1 } }, { $sort: { nombre: -1, categorie: 1 } }]).toArray(),
    f.aggregate([{ $project: { _id: 1, titre: 1, nombre: '$nbInscrits', capaciteMax: 1 } }, { $sort: { nombre: -1, titre: 1, _id: 1 } }, { $project: { _id: 1, titre: 1, nombre: 1, capaciteMax: 1 } }]).toArray(),
    f.aggregate([{ $group: { _id: null, prixMoyen: { $avg: '$prix' } } }]).toArray(), average({}),
    i.aggregate([{ $match: graded }, { $group: { _id: '$etudiantId', moyenne: { $avg: '$note' }, nombreNotes: { $sum: 1 } } }, { $lookup: { from: 'etudiants', localField: '_id', foreignField: '_id', as: 'etudiant' } }, { $unwind: '$etudiant' }, { $sort: { moyenne: -1, nombreNotes: -1, _id: 1 } }, { $limit: 5 }, { $project: { nom: '$etudiant.nom', prenom: '$etudiant.prenom', moyenne: 1, nombreNotes: 1 } }]).toArray(),
    i.aggregate([{ $match: active }, { $group: { _id: { $dateToString: { format: '%Y-%m', date: '$dateInscription' } }, nombre: { $sum: 1 } } }, { $sort: { _id: 1 } }, { $project: { _id: 0, mois: '$_id', nombre: 1 } }]).toArray()
  ]);
  return { totals: { etudiants, formateurs, formations, inscriptions }, parCategorie, parFormation, prixMoyen: price[0]?.prixMoyen ?? null, noteMoyenne, topFormations: parFormation.slice(0,5), topEtudiants, inscriptionsParMois };
}
module.exports = { getDashboardStats, getStudentAverage, getFormationAverage };
