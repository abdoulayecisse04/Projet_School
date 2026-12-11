// Validation côté base ($jsonSchema) : MongoDB refuse tout document qui ne respecte pas
// ces règles, même si un bug laisse passer une donnée invalide côté serveur (RG-10).

const NIVEAUX = ['L1', 'L2', 'L3', 'M1', 'M2'];
const ROLES = ['admin', 'formateur', 'etudiant'];

const schemas = {
  utilisateurs: {
    $jsonSchema: {
      bsonType: 'object',
      required: ['email', 'motDePasse', 'role', 'actif'],
      properties: {
        email: { bsonType: 'string', pattern: '^[^@\\s]+@[^@\\s]+$' },
        motDePasse: { bsonType: 'string', minLength: 50, description: 'hash bcrypt, jamais en clair' },
        role: { enum: ROLES },
        profilId: { bsonType: ['objectId', 'null'] },
        actif: { bsonType: 'bool' },
        derniereConnexion: { bsonType: ['date', 'null'] },
      },
    },
  },

  etudiants: {
    $jsonSchema: {
      bsonType: 'object',
      required: ['nom', 'prenom', 'email', 'niveau', 'statut', 'dateCreation'],
      properties: {
        nom: { bsonType: 'string', minLength: 1, maxLength: 100 },
        prenom: { bsonType: 'string', minLength: 1, maxLength: 100 },
        email: { bsonType: 'string', pattern: '^[^@\\s]+@[^@\\s]+$' },
        niveau: { enum: NIVEAUX },
        statut: { enum: ['actif', 'inactif'] },
        dateCreation: { bsonType: 'date' },
      },
    },
  },

  formateurs: {
    $jsonSchema: {
      bsonType: 'object',
      required: ['nom', 'prenom', 'email', 'specialite', 'statut'],
      properties: {
        nom: { bsonType: 'string', minLength: 1, maxLength: 100 },
        prenom: { bsonType: 'string', minLength: 1, maxLength: 100 },
        email: { bsonType: 'string', pattern: '^[^@\\s]+@[^@\\s]+$' },
        specialite: { bsonType: 'string', minLength: 1 },
        statut: { enum: ['actif', 'inactif'] },
      },
    },
  },

  formations: {
    // $and : le schéma + une règle entre deux champs (dateFin > dateDebut), impossible en $jsonSchema seul.
    $and: [
      {
        $jsonSchema: {
          bsonType: 'object',
          required: ['titre', 'categorie', 'prix', 'duree', 'capaciteMax', 'nbInscrits',
            'formateurId', 'dateDebut', 'dateFin', 'statut'],
          properties: {
            titre: { bsonType: 'string', minLength: 1, maxLength: 200 },
            description: { bsonType: 'string' },
            categorie: { bsonType: 'string', minLength: 1 },
            prix: { bsonType: 'number', minimum: 0 },
            duree: { bsonType: 'number', minimum: 1 },
            capaciteMax: { bsonType: 'int', minimum: 1 },
            nbInscrits: { bsonType: 'int', minimum: 0 },
            formateurId: { bsonType: 'objectId' },
            formateur: {
              bsonType: 'object',
              properties: { nom: { bsonType: 'string' }, prenom: { bsonType: 'string' } },
            },
            dateDebut: { bsonType: 'date' },
            dateFin: { bsonType: 'date' },
            statut: { enum: ['ouverte', 'complète', 'terminée', 'archivée'] },
          },
        },
      },
      { $expr: { $gt: ['$dateFin', '$dateDebut'] } },
      { $expr: { $lte: ['$nbInscrits', '$capaciteMax'] } }, // RG-04 doublée en base
    ],
  },

  inscriptions: {
    $jsonSchema: {
      bsonType: 'object',
      required: ['etudiantId', 'formationId', 'dateInscription', 'statut'],
      properties: {
        etudiantId: { bsonType: 'objectId' },
        formationId: { bsonType: 'objectId' },
        dateInscription: { bsonType: 'date' },
        statut: { enum: ['validée', 'annulée', 'terminée'] },
        // RG-05 : note entre 0 et 20, ou null tant qu'elle n'est pas saisie
        note: { bsonType: ['number', 'null'], minimum: 0, maximum: 20 },
      },
    },
  },
};

module.exports = { schemas, NIVEAUX, ROLES };
