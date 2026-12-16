const c = require('./common');
const STATUTS = ['ouverte', 'complète', 'terminée', 'archivée'];
const rules = {
  titre: v => c.text(v, 'titre'), description: v => typeof v === 'string' ? v.trim() : c.fail('Description invalide'),
  categorie: v => c.text(v, 'categorie'), prix: v => c.number(v, 'prix'), duree: v => c.number(v, 'duree', 1),
  capaciteMax: v => c.number(v, 'capaciteMax', 1, true), formateurId: c.id,
  dateDebut: v => c.date(v, 'dateDebut'), dateFin: v => c.date(v, 'dateFin'),
  statut: v => c.enumValue(v, STATUTS, 'statut')
};
async function list(filters = {}, sort) {
  const q = c.searchFilter(filters.q || filters.search, ['titre', 'description']);
  if (filters.categorie) q.categorie = rules.categorie(filters.categorie);
  if (filters.statut) q.statut = rules.statut(filters.statut);
  if (filters.formateurId) q.formateurId = c.id(filters.formateurId);
  if (filters.prixMin != null || filters.prixMax != null) {
    q.prix = {};
    if (filters.prixMin != null) q.prix.$gte = rules.prix(filters.prixMin);
    if (filters.prixMax != null) q.prix.$lte = rules.prix(filters.prixMax);
    if (q.prix.$gte > q.prix.$lte) c.fail('Fourchette de prix invalide');
  }
  if (filters.dateMin || filters.dateMax) {
    q.dateDebut = {};
    if (filters.dateMin) q.dateDebut.$gte = rules.dateDebut(filters.dateMin);
    if (filters.dateMax) q.dateDebut.$lte = rules.dateDebut(filters.dateMax);
    if (q.dateDebut.$gte > q.dateDebut.$lte) c.fail('Fourchette de dates invalide');
  }
  return c.collection('formations').find(q).sort(c.sortSpec(sort, ['titre', 'categorie', 'prix', 'duree', 'dateDebut', 'dateFin', 'nbInscrits'], { dateDebut: 1, _id: 1 })).toArray();
}
async function getById(key) { return c.collection('formations').findOne({ _id: c.id(key) }); }
function validate(doc) {
  if (!(doc.dateFin > doc.dateDebut)) c.fail('La date de fin doit suivre la date de début');
  if (doc.capaciteMax < doc.nbInscrits) c.fail('Capacité inférieure au nombre d’inscrits', 'CONFLICT');
  if (['ouverte', 'complète'].includes(doc.statut)) doc.statut = doc.nbInscrits === doc.capaciteMax ? 'complète' : 'ouverte';
}
async function teacher(key, session) {
  const f = await c.existing('formateurs', key, session);
  if (f.statut !== 'actif') c.fail('Formateur inactif', 'CONFLICT');
  return { nom: f.nom, prenom: f.prenom };
}
async function create(data) {
  const doc = c.select(data, rules);
  c.requireFields(doc, ['titre','categorie','prix','duree','capaciteMax','formateurId','dateDebut','dateFin']);
  doc.description ??= ''; doc.statut ??= 'ouverte'; doc.nbInscrits = 0;
  validate(doc);
  return c.transaction(async session => {
    doc.formateur = await teacher(doc.formateurId, session);
    const r = await c.collection('formations').insertOne(doc, { session });
    return { ...doc, _id: r.insertedId };
  });
}
async function update(key, data) {
  return c.transaction(async session => {
    const current = await c.existing('formations', key, session);
    const patch = c.select(data, rules);
    const doc = { ...current, ...patch }; validate(doc);
    if (doc.statut !== current.statut || 'statut' in patch) patch.statut = doc.statut;
    if ('formateurId' in patch) patch.formateur = await teacher(doc.formateurId, session);
    return c.updateDocument('formations', key, patch, session);
  });
}
async function remove(key) {
  const _id = c.id(key);
  return c.transaction(async session => {
    await c.existing('formations', _id, session);
    if (await c.collection('inscriptions').findOne({ formationId: _id }, { session })) c.fail('Formation référencée par une inscription', 'CONFLICT');
    return (await c.collection('formations').deleteOne({ _id }, { session })).deletedCount === 1;
  });
}
async function listByTrainer(formateurId, filters = {}, sort) { return list({ ...filters, formateurId }, sort); }
module.exports = { list, getById, create, update, remove, listByTrainer };
