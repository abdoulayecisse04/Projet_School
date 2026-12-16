const c = require('./common');
const { NIVEAUX } = require('../config/schemas');

function makeProfiles(name) {
  const student = name === 'etudiants';
  const role = student ? 'etudiant' : 'formateur';
  const rules = {
    nom: v => c.text(v, 'nom'), prenom: v => c.text(v, 'prenom'), email: c.email,
    statut: v => c.enumValue(v, ['actif', 'inactif'], 'statut'),
    ...(student ? { niveau: v => c.enumValue(v, NIVEAUX, 'niveau') } : { specialite: v => c.text(v, 'specialite') })
  };
  async function list(filters = {}, sort) {
    const query = c.searchFilter(filters.q || filters.search, ['nom', 'prenom', 'email', ...(student ? [] : ['specialite'])]);
    if (filters.email) query.email = c.email(filters.email);
    if (filters.statut) query.statut = rules.statut(filters.statut);
    if (student && filters.niveau) query.niveau = rules.niveau(filters.niveau);
    if (!student && filters.specialite) query.specialite = rules.specialite(filters.specialite);
    return c.collection(name).find(query).sort(c.sortSpec(sort, ['nom', 'prenom', 'email', 'statut', student ? 'niveau' : 'specialite', ...(student ? ['dateCreation'] : [])], { nom: 1, prenom: 1, _id: 1 })).toArray();
  }
  async function getById(key) { return c.collection(name).findOne({ _id: c.id(key) }); }
  async function create(data) {
    const doc = c.select(data, rules);
    c.requireFields(doc, ['nom', 'prenom', 'email', student ? 'niveau' : 'specialite']);
    doc.statut ??= 'actif';
    if (student) doc.dateCreation = new Date();
    const result = await c.collection(name).insertOne(doc);
    return { ...doc, _id: result.insertedId };
  }
  async function update(key, data) {
    const patch = c.select(data, rules);
    return c.transaction(async session => {
      const doc = await c.updateDocument(name, key, patch, session);
      // Un profil et son compte gardent le même email et le même état.
      const userPatch = {};
      if ('email' in patch) userPatch.email = doc.email;
      if ('statut' in patch) userPatch.actif = doc.statut === 'actif';
      if (Object.keys(userPatch).length) await c.collection('utilisateurs').updateMany({ role, profilId: doc._id }, { $set: userPatch }, { session });
      if (!student && ('nom' in patch || 'prenom' in patch)) {
        await c.collection('formations').updateMany({ formateurId: doc._id }, { $set: { formateur: { nom: doc.nom, prenom: doc.prenom } } }, { session });
      }
      return doc;
    });
  }
  async function remove(key) {
    const _id = c.id(key);
    return c.transaction(async session => {
      await c.existing(name, _id, session);
      const linked = await c.collection(student ? 'inscriptions' : 'formations').findOne(student ? { etudiantId: _id } : { formateurId: _id }, { session });
      const account = await c.collection('utilisateurs').findOne({ role, profilId: _id }, { session });
      if (linked || account) c.fail('Suppression refusée : profil référencé', 'CONFLICT');
      return (await c.collection(name).deleteOne({ _id }, { session })).deletedCount === 1;
    });
  }
  return { list, getById, create, update, remove };
}
module.exports = makeProfiles;
