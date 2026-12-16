const c = require('./common');
const STATUTS = ['validée', 'annulée', 'terminée'];
async function inscrireAtomique(etudiantId, formationId) {
  const student = c.id(etudiantId); const formation = c.id(formationId);
  return c.transaction(async session => {
    const e = await c.existing('etudiants', student, session);
    if (e.statut !== 'actif') c.fail('Étudiant inactif', 'CONFLICT');
    const now = new Date();
    const ins = c.collection('inscriptions'); const forms = c.collection('formations');
    const previous = await ins.findOne({ etudiantId: student, formationId: formation }, { session });
    if (previous && previous.statut !== 'annulée') c.fail('Étudiant déjà inscrit', 'CONFLICT');
    // Filtre atomique + transaction : la dernière place ne peut pas être prise deux fois.
    const f = await forms.findOneAndUpdate({ _id: formation, statut: 'ouverte', dateDebut: { $gt: now }, $expr: { $lt: ['$nbInscrits', '$capaciteMax'] } }, { $inc: { nbInscrits: 1 } }, { returnDocument: 'after', session });
    if (!f) c.fail('Formation indisponible, commencée ou complète', 'CONFLICT');
    if (f.nbInscrits === f.capaciteMax) await forms.updateOne({ _id: formation }, { $set: { statut: 'complète' } }, { session });
    const patch = { statut: 'validée', note: null, dateInscription: now };
    if (previous) return ins.findOneAndUpdate({ _id: previous._id }, { $set: patch }, { returnDocument: 'after', session });
    const doc = { etudiantId: student, formationId: formation, ...patch };
    const result = await ins.insertOne(doc, { session });
    return { ...doc, _id: result.insertedId };
  });
}
async function annulerAtomique(inscriptionId, etudiantId) {
  return c.transaction(async session => {
    const ins = await c.existing('inscriptions', inscriptionId, session);
    if (etudiantId != null && !ins.etudiantId.equals(c.id(etudiantId))) c.fail('Inscription d’un autre étudiant', 'FORBIDDEN');
    if (ins.statut !== 'validée') c.fail('Inscription non annulable', 'CONFLICT');
    const forms = c.collection('formations');
    const f = await forms.findOneAndUpdate({ _id: ins.formationId, dateDebut: { $gt: new Date() }, statut: { $in: ['ouverte','complète'] }, nbInscrits: { $gt: 0 } }, { $inc: { nbInscrits: -1 } }, { session, returnDocument: 'after' });
    if (!f) c.fail('Annulation impossible après le début ou compteur incohérent', 'CONFLICT');
    if (f.statut === 'complète') await forms.updateOne({ _id: f._id }, { $set: { statut: 'ouverte' } }, { session });
    return c.updateDocument('inscriptions', ins._id, { statut: 'annulée', note: null }, session);
  });
}
function applyFilters(query, filters) { if (filters.statut) query.statut = c.enumValue(filters.statut, STATUTS, 'statut'); return query; }
async function listByStudent(etudiantId, filters = {}) { return c.collection('inscriptions').find(applyFilters({ etudiantId: c.id(etudiantId) }, filters)).sort({ dateInscription: -1 }).toArray(); }
async function listByFormation(formationId, filters = {}) { return c.collection('inscriptions').find(applyFilters({ formationId: c.id(formationId) }, filters)).sort({ dateInscription: -1 }).toArray(); }
async function listByTrainer(formateurId) {
  return c.collection('inscriptions').aggregate([{ $lookup: { from: 'formations', localField: 'formationId', foreignField: '_id', as: 'formation' } }, { $unwind: '$formation' }, { $match: { 'formation.formateurId': c.id(formateurId) } }, { $sort: { dateInscription: -1 } }]).toArray();
}
async function updateNote(inscriptionId, note, formateurId) {
  if (note !== null && (typeof note !== 'number' || !Number.isFinite(note) || note < 0 || note > 20)) c.fail('Note entre 0 et 20 ou null');
  return c.transaction(async session => {
    const ins = await c.existing('inscriptions', inscriptionId, session);
    const f = await c.existing('formations', ins.formationId, session);
    if (formateurId != null && !f.formateurId.equals(c.id(formateurId))) c.fail('Formateur non responsable', 'FORBIDDEN');
    const now = new Date();
    if (ins.statut === 'annulée' || (ins.statut !== 'terminée' && !(ins.statut === 'validée' && f.dateDebut <= now))) c.fail('Inscription non évaluable', 'CONFLICT');
    return c.updateDocument('inscriptions', ins._id, { note }, session);
  });
}
module.exports = { inscrireAtomique, annulerAtomique, listByStudent, listByFormation, listByTrainer, updateNote };
