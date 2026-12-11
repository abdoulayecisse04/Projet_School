// Script de peuplement (section 5.4 du cahier des charges).
//   npm run seed          -> base de démonstration (120 étudiants, 20 formateurs, 35 formations, ~300 inscriptions)
//   npm run seed:gonfle   -> idem + 10 000 étudiants supplémentaires, pour les mesures explain() (section 6.5)
//   node scripts/seed.js --dry-run   -> génère les données sans toucher à la base (vérification)
//
// Étapes : vider la base -> créer les collections avec validation -> créer les index -> insérer.
// Toutes les règles sont respectées : emails uniques, pas de double inscription, capacité, notes 0-20.

const { ObjectId } = require('mongodb');
const bcrypt = require('bcryptjs');
const { fakerFR: faker } = require('@faker-js/faker');
const { schemas, NIVEAUX } = require('../src/config/schemas');

const DRY_RUN = process.argv.includes('--dry-run');
const GONFLE = process.argv.includes('--gonfle');
const BCRYPT_COUT = 10; // coût >= 10 exigé (section 8.1)

const NB = { etudiants: 120, formateurs: 20, formations: 35, inscriptionsCible: 300 };

faker.seed(42); // mêmes données à chaque exécution : pratique pour la démo et les tests

const DEMO = {
  admin: { email: 'admin@edutrack.local', motDePasse: 'Admin123!' },
  admin2: { email: 'admin2@edutrack.local', motDePasse: 'Admin123!' },
  formateur: { email: 'formateur@edutrack.local', motDePasse: 'Form123!' },
  etudiant: { email: 'etudiant@edutrack.local', motDePasse: 'Etud123!' },
};
// Mot de passe des autres comptes générés (à donner dans le README)
const MDP_PAR_DEFAUT = 'Passe123!';

const SPECIALITES = {
  'Développement web': ['Bases du HTML et CSS', 'JavaScript moderne', 'Node.js et Express', 'React pour débutants', 'Vue.js en pratique', 'PHP 8 et Laravel'],
  'Base de données': ['MongoDB avancé', 'SQL de A à Z', 'Modélisation de données', 'Agrégations MongoDB', 'PostgreSQL pour développeurs'],
  'Data et IA': ['Python pour la data', 'Machine learning appliqué', 'Visualisation de données', 'Statistiques pour la data'],
  'Cybersécurité': ['Sécurité des applications web', 'Bases de la cryptographie', 'Tests d\'intrusion', 'OWASP Top 10'],
  'Cloud et DevOps': ['Docker et conteneurs', 'Git et intégration continue', 'Linux pour développeurs', 'Déploiement dans le cloud'],
  'Design UX/UI': ['Figma pour débutants', 'Accessibilité web', 'Design d\'interfaces'],
  'Gestion de projet': ['Méthodes agiles et Scrum', 'Gestion de projet informatique', 'Rédiger un cahier des charges'],
};
const CATEGORIES = Object.keys(SPECIALITES);

// ---------- Petits utilitaires ----------
const DAY = 24 * 60 * 60 * 1000;
const aujourdHui = new Date(new Date().toDateString()); // minuit aujourd'hui
const ajouterJours = (d, n) => new Date(d.getTime() + n * DAY);
const entier = (min, max) => faker.number.int({ min, max });
const slug = (s) => s.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-z]/g, '');

function emailUnique(prenom, nom, domaine, dejaPris) {
  let base = `${slug(prenom)}.${slug(nom)}`;
  let email = `${base}@${domaine}`;
  let n = 2;
  while (dejaPris.has(email)) email = `${base}${n++}@${domaine}`;
  dejaPris.add(email);
  return email;
}

// ---------- Génération des données (en mémoire) ----------
function genererDonnees() {
  const emailsPris = new Set(Object.values(DEMO).map((d) => d.email));

  // Formateurs : le premier porte l'email du compte de démo
  const formateurs = Array.from({ length: NB.formateurs }, (_, i) => {
    const prenom = faker.person.firstName();
    const nom = faker.person.lastName();
    return {
      _id: new ObjectId(),
      nom,
      prenom,
      email: i === 0 ? DEMO.formateur.email : emailUnique(prenom, nom, 'edutrack.local', emailsPris),
      specialite: CATEGORIES[i % CATEGORIES.length],
      statut: i < NB.formateurs - 2 ? 'actif' : 'inactif', // 2 formateurs inactifs pour tester les filtres
    };
  });
  const formateursActifs = formateurs.filter((f) => f.statut === 'actif');

  // Étudiants : le premier porte l'email du compte de démo
  const etudiants = Array.from({ length: NB.etudiants }, (_, i) => {
    const prenom = faker.person.firstName();
    const nom = faker.person.lastName();
    return {
      _id: new ObjectId(),
      nom,
      prenom,
      email: i === 0 ? DEMO.etudiant.email : emailUnique(prenom, nom, 'etu.edutrack.local', emailsPris),
      niveau: faker.helpers.arrayElement(NIVEAUX),
      dateCreation: ajouterJours(aujourdHui, -entier(30, 600)),
      statut: i === 0 || faker.number.float() < 0.92 ? 'actif' : 'inactif',
    };
  });

  // Formations : un mélange de formations passées, en cours et à venir
  const formations = Array.from({ length: NB.formations }, (_, i) => {
    // Le formateur de démo reçoit les 3 premières formations, pour qu'il ait de quoi noter
    const formateur = i < 3 ? formateurs[0] : faker.helpers.arrayElement(formateursActifs);
    const categorie = formateur.specialite;
    const titres = SPECIALITES[categorie];
    const titre = titres[i % titres.length] + (i >= titres.length ? ` (session ${Math.floor(i / titres.length) + 1})` : '');
    const decalage = i < 14 ? -entier(20, 300) : entier(5, 120); // 14 passées, les autres à venir
    const dateDebut = ajouterJours(aujourdHui, decalage);
    const jours = entier(2, 10);
    return {
      _id: new ObjectId(),
      titre,
      description: `${titre} : ${faker.helpers.arrayElement([
        'les fondamentaux et de nombreux exercices pratiques',
        'une formation intensive orientée projet',
        'théorie, démonstrations et mise en situation',
        'du niveau débutant jusqu\'aux cas avancés',
      ])}.`,
      categorie,
      prix: entier(10, 120) * 10, // 100 € à 1200 €
      duree: jours * 7,
      capaciteMax: faker.helpers.arrayElement([8, 10, 12, 15, 20, 25]),
      nbInscrits: 0, // calculé plus bas
      formateurId: formateur._id,
      formateur: { nom: formateur.nom, prenom: formateur.prenom }, // copie dénormalisée (section 5.3)
      dateDebut,
      dateFin: ajouterJours(dateDebut, jours),
      statut: 'ouverte', // corrigé plus bas
    };
  });

  // Inscriptions : on tire des couples (étudiant, formation) sans doublon et sans dépasser la capacité
  const inscriptions = [];
  const couples = new Set();
  const etudiantsActifs = etudiants.filter((e) => e.statut === 'actif');

  function inscrire(etudiant, formation, forcerValidee = false) {
    const cle = `${etudiant._id}-${formation._id}`;
    if (couples.has(cle)) return false;                          // RG-03
    const terminee = formation.dateFin < aujourdHui;
    const annulee = !forcerValidee && faker.number.float() < 0.08; // ~8 % d'annulations
    if (!annulee && formation.nbInscrits >= formation.capaciteMax) return false; // RG-04
    couples.add(cle);

    let statut = 'validée';
    if (annulee) statut = 'annulée';
    else if (terminee) statut = 'terminée';

    // RG-13 : une note seulement sur une inscription terminée (ou validée en cours) ; ici les terminées
    let note = null;
    if (statut === 'terminée' && faker.number.float() < 0.9) {
      note = Math.round(faker.number.float({ min: 6, max: 19.5 }) * 2) / 2; // 0,5 près
    }

    const avantDebut = ajouterJours(formation.dateDebut, -entier(1, 45));
    inscriptions.push({
      _id: new ObjectId(),
      etudiantId: etudiant._id,
      formationId: formation._id,
      dateInscription: avantDebut < etudiant.dateCreation ? etudiant.dateCreation : avantDebut,
      statut,
      note,
    });
    if (!annulee) formation.nbInscrits += 1;
    return true;
  }

  // L'étudiant de démo : inscrit à 3 formations passées (avec notes) et 2 à venir
  const passees = formations.filter((f) => f.dateFin < aujourdHui);
  const aVenir = formations.filter((f) => f.dateDebut > aujourdHui);
  [...passees.slice(0, 3), ...aVenir.slice(0, 2)].forEach((f) => inscrire(etudiants[0], f, true));

  let essais = 0;
  while (inscriptions.length < NB.inscriptionsCible && essais < 20000) {
    essais += 1;
    inscrire(faker.helpers.arrayElement(etudiantsActifs), faker.helpers.arrayElement(formations));
  }

  // Statut final des formations, cohérent avec les dates et le remplissage
  formations.forEach((f, i) => {
    if (f.dateFin < aujourdHui) f.statut = i % 7 === 0 ? 'archivée' : 'terminée';
    else if (f.nbInscrits >= f.capaciteMax) f.statut = 'complète';
    else f.statut = 'ouverte';
  });

  return { formateurs, etudiants, formations, inscriptions };
}

// Comptes de connexion : 1 par étudiant, 1 par formateur, + 2 admins
async function genererUtilisateurs({ formateurs, etudiants }) {
  const hacher = (mdp) => bcrypt.hash(mdp, BCRYPT_COUT);
  const hashDemo = {
    admin: await hacher(DEMO.admin.motDePasse),
    formateur: await hacher(DEMO.formateur.motDePasse),
    etudiant: await hacher(DEMO.etudiant.motDePasse),
  };

  const compte = (email, motDePasse, role, profilId, actif = true) =>
    ({ _id: new ObjectId(), email, motDePasse, role, profilId, actif, derniereConnexion: null });

  const utilisateurs = [
    compte(DEMO.admin.email, hashDemo.admin, 'admin', null),
    compte(DEMO.admin2.email, await hacher(DEMO.admin2.motDePasse), 'admin', null),
  ];

  // Chaque compte a son propre sel bcrypt : on hache donc une fois par compte (quelques secondes)
  for (const f of formateurs) {
    const hash = f.email === DEMO.formateur.email ? hashDemo.formateur : await hacher(MDP_PAR_DEFAUT);
    utilisateurs.push(compte(f.email, hash, 'formateur', f._id, f.statut === 'actif')); // RG-14
  }
  for (const e of etudiants) {
    const hash = e.email === DEMO.etudiant.email ? hashDemo.etudiant : await hacher(MDP_PAR_DEFAUT);
    utilisateurs.push(compte(e.email, hash, 'etudiant', e._id, e.statut === 'actif')); // RG-14
  }
  return utilisateurs;
}

// Étudiants supplémentaires sans compte, uniquement pour mesurer l'effet des index (section 6.5)
function genererEtudiantsGonfles(nombre, emailsExistants) {
  const pris = new Set(emailsExistants);
  return Array.from({ length: nombre }, (_, i) => {
    const prenom = faker.person.firstName();
    const nom = faker.person.lastName();
    return {
      nom,
      prenom,
      email: emailUnique(prenom, `${nom}${i}`, 'perf.edutrack.local', pris),
      niveau: faker.helpers.arrayElement(NIVEAUX),
      dateCreation: ajouterJours(aujourdHui, -entier(1, 900)),
      statut: 'actif',
    };
  });
}

// ---------- Vérification des règles (avant insertion) ----------
function verifier({ formateurs, etudiants, formations, inscriptions }, utilisateurs) {
  const erreurs = [];
  const doublons = (liste) => liste.length !== new Set(liste).size;
  if (doublons(etudiants.map((e) => e.email))) erreurs.push('email étudiant en double');
  if (doublons(formateurs.map((f) => f.email))) erreurs.push('email formateur en double');
  if (utilisateurs && doublons(utilisateurs.map((u) => u.email))) erreurs.push('email utilisateur en double');
  if (doublons(inscriptions.map((i) => `${i.etudiantId}-${i.formationId}`))) erreurs.push('double inscription');
  for (const f of formations) {
    const actives = inscriptions.filter((i) => i.formationId.equals(f._id) && i.statut !== 'annulée').length;
    if (actives !== f.nbInscrits) erreurs.push(`nbInscrits faux pour ${f.titre}`);
    if (actives > f.capaciteMax) erreurs.push(`capacité dépassée pour ${f.titre}`);
    if (!(f.dateFin > f.dateDebut)) erreurs.push(`dates incohérentes pour ${f.titre}`);
  }
  for (const i of inscriptions) {
    if (i.note !== null && (i.note < 0 || i.note > 20)) erreurs.push('note hors 0-20');
    if (i.note !== null && i.statut === 'annulée') erreurs.push('note sur une inscription annulée');
  }
  if (erreurs.length) throw new Error('Données générées invalides :\n - ' + erreurs.join('\n - '));
}

function resume(d, utilisateurs) {
  const compter = (liste, champ) => liste.reduce((acc, x) => ({ ...acc, [x[champ]]: (acc[x[champ]] || 0) + 1 }), {});
  console.log(`  formateurs   : ${d.formateurs.length}`);
  console.log(`  étudiants    : ${d.etudiants.length}`);
  console.log(`  formations   : ${d.formations.length}`, compter(d.formations, 'statut'));
  console.log(`  inscriptions : ${d.inscriptions.length}`, compter(d.inscriptions, 'statut'));
  console.log(`  notes        : ${d.inscriptions.filter((i) => i.note !== null).length}`);
  if (utilisateurs) console.log(`  utilisateurs : ${utilisateurs.length}`, compter(utilisateurs, 'role'));
}

// ---------- Programme principal ----------
async function main() {
  console.log('Génération des données...');
  const donnees = genererDonnees();

  if (DRY_RUN) {
    verifier(donnees);
    resume(donnees);
    console.log('Mode --dry-run : rien n\'a été écrit en base. Toutes les règles sont respectées.');
    return;
  }

  // Chargé ici pour que --dry-run fonctionne sans fichier .env
  const { connect, close } = require('../src/config/db');
  const { createIndexes } = require('../src/config/indexes');

  console.log('Hachage des mots de passe (bcrypt, quelques secondes)...');
  const utilisateurs = await genererUtilisateurs(donnees);
  verifier(donnees, utilisateurs);

  const db = await connect();
  try {
    console.log('Suppression de l\'ancienne base...');
    await db.dropDatabase();

    console.log('Création des collections avec validation $jsonSchema...');
    for (const [nom, validator] of Object.entries(schemas)) {
      await db.createCollection(nom, { validator, validationLevel: 'strict', validationAction: 'error' });
    }

    console.log('Création des index...');
    await createIndexes(db);

    console.log('Insertion des données...');
    await db.collection('formateurs').insertMany(donnees.formateurs);
    await db.collection('etudiants').insertMany(donnees.etudiants);
    await db.collection('formations').insertMany(donnees.formations);
    await db.collection('inscriptions').insertMany(donnees.inscriptions);
    await db.collection('utilisateurs').insertMany(utilisateurs);

    if (GONFLE) {
      console.log('Ajout de 10 000 étudiants pour les tests de performance...');
      const extra = genererEtudiantsGonfles(10000, donnees.etudiants.map((e) => e.email));
      await db.collection('etudiants').insertMany(extra, { ordered: false });
    }

    console.log('\nBase peuplée avec succès :');
    resume(donnees, utilisateurs);
    console.log('\nComptes de démonstration :');
    console.log(`  Admin     : ${DEMO.admin.email} / ${DEMO.admin.motDePasse}`);
    console.log(`  Formateur : ${DEMO.formateur.email} / ${DEMO.formateur.motDePasse}`);
    console.log(`  Étudiant  : ${DEMO.etudiant.email} / ${DEMO.etudiant.motDePasse}`);
    console.log(`  Autres comptes générés : mot de passe ${MDP_PAR_DEFAUT}`);
  } finally {
    await close();
  }
}

main().catch((err) => {
  console.error('\nÉchec du peuplement :', err.message);
  if (err.errInfo) console.error(JSON.stringify(err.errInfo, null, 2)); // détail d'un refus $jsonSchema
  process.exit(1);
});
