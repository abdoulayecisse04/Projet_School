// Index de la section 6.4 du cahier des charges.
// Les index "unique" font respecter RG-01, RG-02 et RG-03 directement par MongoDB.

const indexes = {
  utilisateurs: [
    { key: { email: 1 }, name: 'email_unique', unique: true },
  ],
  etudiants: [
    { key: { email: 1 }, name: 'email_unique', unique: true }, // RG-01
  ],
  formateurs: [
    { key: { email: 1 }, name: 'email_unique', unique: true }, // RG-02
  ],
  formations: [
    { key: { categorie: 1 }, name: 'categorie' },
    { key: { categorie: 1, prix: 1 }, name: 'categorie_prix' },
    { key: { titre: 'text', description: 'text' }, name: 'recherche_texte', default_language: 'french' },
  ],
  inscriptions: [
    { key: { formationId: 1 }, name: 'formationId' },
    { key: { etudiantId: 1, formationId: 1 }, name: 'etudiant_formation_unique', unique: true }, // RG-03
  ],
};

/** Crée tous les index (sans effet s'ils existent déjà). */
async function createIndexes(db) {
  for (const [collection, list] of Object.entries(indexes)) {
    await db.collection(collection).createIndexes(list);
  }
}

module.exports = { indexes, createIndexes };
