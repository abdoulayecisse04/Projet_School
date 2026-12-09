import type { Etudiant, Formation, Formateur, Inscription, User } from '@/types';

// Générateur pseudo-aléatoire seedé : les données de démo sont identiques à chaque chargement.
function mulberry32(seed: number) {
  return () => {
    seed |= 0;
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
const rand = mulberry32(42);
const pick = <T,>(arr: T[]): T => arr[Math.floor(rand() * arr.length)];
const int = (min: number, max: number) => Math.floor(rand() * (max - min + 1)) + min;

const prenoms = ['Lucas', 'Emma', 'Nathan', 'Chloé', 'Hugo', 'Léa', 'Louis', 'Manon', 'Gabriel', 'Sarah', 'Tom', 'Camille', 'Raphaël', 'Jade', 'Adam', 'Alice', 'Paul', 'Lina', 'Noah', 'Zoé', 'Théo', 'Inès', 'Ethan', 'Clara', 'Malo', 'Louise', 'Arthur', 'Eva', 'Yanis', 'Anna', 'Maxime', 'Julia', 'Enzo', 'Nina', 'Rayan', 'Laura', 'Antoine', 'Elise', 'Kylian', 'Maëlys'];
const noms = ['Martin', 'Bernard', 'Dubois', 'Thomas', 'Robert', 'Richard', 'Petit', 'Durand', 'Leroy', 'Moreau', 'Simon', 'Laurent', 'Lefebvre', 'Michel', 'Garcia', 'David', 'Bertrand', 'Roux', 'Vincent', 'Fournier', 'Morel', 'Girard', 'André', 'Mercier', 'Blanc', 'Guerin', 'Boyer', 'Rousseau', 'Chevalier', 'Gauthier'];
const specialites = ['Développement Web', 'Data & IA', 'Cybersécurité', 'Cloud & DevOps', 'Marketing Digital', 'Design UX/UI', 'Gestion de projet', 'Réseaux & Systèmes'];
const categories = ['Développement', 'Data & IA', 'Cybersécurité', 'Cloud', 'Marketing', 'Design', 'Gestion'];
const niveaux = ['Débutant', 'Intermédiaire', 'Avancé'] as const;

const slug = (s: string) => s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z]/g, '');

export function seedData() {
  const etudiants: Etudiant[] = [];
  const emails = new Set<string>();
  for (let i = 1; i <= 100; i++) {
    const prenom = pick(prenoms);
    const nom = pick(noms);
    let email = `${slug(prenom)}.${slug(nom)}${i}@mail.fr`;
    while (emails.has(email)) email = `${slug(prenom)}.${slug(nom)}${i}b@mail.fr`;
    emails.add(email);
    const created = new Date(2024, int(0, 11), int(1, 28));
    etudiants.push({
      id: `etu-${i}`,
      nom,
      prenom,
      email,
      niveau: pick(niveaux as unknown as string[]) as Etudiant['niveau'],
      statut: rand() < 0.88 ? 'Actif' : rand() < 0.5 ? 'Suspendu' : 'Diplômé',
      createdAt: created.toISOString().slice(0, 10),
    });
  }

  const formateurs: Formateur[] = [];
  for (let i = 1; i <= 20; i++) {
    const prenom = pick(prenoms);
    const nom = pick(noms);
    let email = `${slug(prenom)}.${slug(nom)}${i}@ens.fr`;
    while (emails.has(email)) email = `f${i}.${slug(nom)}${i}@ens.fr`;
    emails.add(email);
    formateurs.push({
      id: `for-${i}`,
      prenom,
      nom,
      email,
      specialite: pick(specialites),
      statut: rand() < 0.9 ? 'Actif' : 'Inactif',
    });
  }

  const titres: Record<string, string[]> = {
    Développement: ['Vue.js Fondamentaux', 'PHP Avancé', 'API REST avec Node.js', 'Laravel Maîtrise', 'TypeScript Pro', 'Mobile avec Flutter'],
    'Data & IA': ['Machine Learning Débutant', 'Analyse de Données Python', 'Deep Learning Avancé', 'Bases NoSQL & MongoDB', 'Big Data & Spark', 'Prompt Engineering'],
    Cybersécurité: ['Pentester Débutant', 'Sécurité Web & OWASP', 'Forensics Numérique', 'Réseaux Sécurisés', 'Cryptographie Appliquée', 'Audit & Conformité'],
    Cloud: ['AWS Essentiels', 'Kubernetes Opérateur', 'Docker pour Développeurs', 'CI/CD & GitLab', 'Azure Fondamentaux', 'Observabilité & Logs'],
    Marketing: ['SEO Avancé', 'Publicité en Ligne', 'Stratégie de Contenu', 'E-mail Marketing', 'Réseaux Sociaux Pro', 'Analytics & Data Viz'],
    Design: ['Figma la Complète', 'Design Systems', 'UX Research', 'Motion Design', 'Illustration Vectorielle', 'Accessibilité Numérique'],
    Gestion: ['Agile & Scrum', 'Chef de Projet Digital', 'Finance pour Non-Financiers', 'Leadership d\'Équipe', 'Gestion du Temps', 'Négociation Pro'],
  };
  const formations: Formation[] = [];
  let fi = 1;
  for (const cat of categories) {
    for (const titre of titres[cat]) {
      if (fi > 30) break;
      const formateur = formateurs[(fi * 7) % formateurs.length];
      const mois = int(0, 8);
      const debut = new Date(2026, mois, int(1, 20));
      const fin = new Date(2026, mois + int(1, 3), int(1, 25));
      formations.push({
        id: `frm-${fi}`,
        titre,
        description: `Formation pratique en ${titre} : ateliers guidés, projets concrets et évaluation continue pour progresser rapidement.`,
        categorie: cat,
        prix: int(3, 28) * 50,
        dureeHeures: pick([8, 12, 16, 21, 24, 35]),
        capaciteMax: pick([12, 15, 20, 25, 30]),
        formateurId: formateur.id,
        dateDebut: debut.toISOString().slice(0, 10),
        dateFin: fin.toISOString().slice(0, 10),
        statut: fin < new Date() ? 'Terminée' : 'Ouverte',
      });
      fi++;
    }
  }

  const inscriptions: Inscription[] = [];
  const seen = new Set<string>();
  let ii = 1;
  let guard = 0;
  while (inscriptions.length < 200 && guard++ < 20000) {
    const etu = etudiants[int(0, 99)];
    const f = formations[int(0, 29)];
    const key = `${etu.id}:${f.id}`;
    if (seen.has(key)) continue;
    seen.add(key);
    const terminee = f.statut === 'Terminée';
    inscriptions.push({
      id: `ins-${ii++}`,
      etudiantId: etu.id,
      formationId: f.id,
      dateInscription: f.dateDebut,
      statut: rand() < 0.9 ? 'Confirmée' : 'Annulée',
      note: terminee ? int(6, 20) : null,
    });
  }

  const utilisateurs: User[] = [
    { id: 'usr-admin', email: 'admin@ecole.fr', password: 'admin123', role: 'admin', nom: 'Dupont', prenom: 'Claire', refId: 'usr-admin' },
    { id: 'usr-for-1', email: 'formateur@ecole.fr', password: 'form123', role: 'formateur', nom: formateurs[0].nom, prenom: formateurs[0].prenom, refId: formateurs[0].id },
    { id: 'usr-etu-1', email: 'etudiant@ecole.fr', password: 'etud123', role: 'etudiant', nom: etudiants[0].nom, prenom: etudiants[0].prenom, refId: etudiants[0].id },
  ];

  return { etudiants, formateurs, formations, inscriptions, utilisateurs };
}
