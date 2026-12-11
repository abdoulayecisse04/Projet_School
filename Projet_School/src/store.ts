import { computed, reactive } from 'vue';
import type { Etudiant, Formation, Formateur, Inscription, Toast, User } from '@/types';
import { seedData } from '@/data/seed';

const data = seedData();

const state = reactive({
  user: null as User | null,
  etudiants: data.etudiants as Etudiant[],
  formateurs: data.formateurs as Formateur[],
  formations: data.formations as Formation[],
  inscriptions: data.inscriptions as Inscription[],
  utilisateurs: data.utilisateurs as User[],
  toasts: [] as Toast[],
});

let toastSeq = 0;
export function toast(kind: Toast['kind'], message: string) {
  const id = ++toastSeq;
  state.toasts.push({ id, kind, message });
  setTimeout(() => {
    const i = state.toasts.findIndex((t) => t.id === id);
    if (i !== -1) state.toasts.splice(i, 1);
  }, 3600);
}
export const toastList = state.toasts;

// ---------- Collections réactives ----------
export const etudiants = computed(() => state.etudiants);
export const formateurs = computed(() => state.formateurs);
export const formations = computed(() => state.formations);
export const inscriptions = computed(() => state.inscriptions);

// ---------- Authentification ----------
export function login(email: string, password: string): User | null {
  const u = state.utilisateurs.find((x) => x.email === email.trim().toLowerCase());
  if (!u || u.password !== password) return null;
  state.user = u;
  return u;
}
export function logout() {
  state.user = null;
}
export function currentUser(): User | null {
  return state.user;
}

// ---------- Statistiques ----------
export const stats = computed(() => {
  const formationsParCategorie = new Map<string, number>();
  for (const f of state.formations) formationsParCategorie.set(f.categorie, (formationsParCategorie.get(f.categorie) ?? 0) + 1);

  const confirmees = state.inscriptions.filter((i) => i.statut === 'Confirmée');
  const parFormation = new Map<string, number>();
  for (const i of confirmees) parFormation.set(i.formationId, (parFormation.get(i.formationId) ?? 0) + 1);

  const prixMoyen = state.formations.reduce((a, f) => a + f.prix, 0) / Math.max(state.formations.length, 1);
  const notes = state.inscriptions.map((i) => i.note).filter((n): n is number => n !== null);
  const noteMoyenne = notes.reduce((a, b) => a + b, 0) / Math.max(notes.length, 1);

  const topFormations = [...parFormation.entries()]
    .sort((a, b) => b[1] - a[1])
    .slice(0, 5)
    .map(([id, n]) => ({ formation: state.formations.find((f) => f.id === id)!, nombre: n }));

  const notesParEtudiant = new Map<string, { total: number; count: number }>();
  for (const i of state.inscriptions) {
    if (i.statut !== 'Confirmée' || i.note === null) continue;
    const cur = notesParEtudiant.get(i.etudiantId) ?? { total: 0, count: 0 };
    cur.total += i.note;
    cur.count += 1;
    notesParEtudiant.set(i.etudiantId, cur);
  }
  const topEtudiants = [...notesParEtudiant.entries()]
    .map(([id, v]) => ({ etudiant: state.etudiants.find((e) => e.id === id)!, moyenne: v.total / v.count, notes: v.count }))
    .filter((t) => t.etudiant)
    .sort((a, b) => b.moyenne - a.moyenne)
    .slice(0, 5);

  const monthly = new Map<string, number>();
  for (const i of state.inscriptions) {
    const m = i.dateInscription.slice(0, 7);
    monthly.set(m, (monthly.get(m) ?? 0) + 1);
  }

  return {
    totalEtudiants: state.etudiants.length,
    totalFormateurs: state.formateurs.length,
    totalFormations: state.formations.length,
    totalInscriptions: state.inscriptions.length,
    formationsParCategorie: [...formationsParCategorie.entries()].map(([name, value]) => ({ name, value })),
    parFormation,
    prixMoyen,
    noteMoyenne,
    topFormations,
    topEtudiants,
    monthly: [...monthly.entries()].sort().map(([name, value]) => ({ name, value })),
  };
});

// ---------- Requêtes helpers ----------
export function formationById(id: string) {
  return state.formations.find((f) => f.id === id);
}
export function inscriptionsEtudiant(eid: string) {
  return state.inscriptions.filter((i) => i.etudiantId === eid);
}
export function nbInscrits(fid: string) {
  return state.inscriptions.filter((i) => i.formationId === fid && i.statut === 'Confirmée').length;
}
export function moyenneEtudiant(eid: string): number | null {
  const notes = state.inscriptions.filter((i) => i.etudiantId === eid && i.note !== null && i.statut === 'Confirmée').map((i) => i.note!);
  if (!notes.length) return null;
  return notes.reduce((a, b) => a + b, 0) / notes.length;
}
export function moyenneFormation(fid: string): number | null {
  const notes = state.inscriptions.filter((i) => i.formationId === fid && i.note !== null).map((i) => i.note!);
  if (!notes.length) return null;
  return notes.reduce((a, b) => a + b, 0) / notes.length;
}

// ---------- Règles de gestion ----------
const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function emailPris(email: string, saufId?: string): boolean {
  return (
    state.etudiants.some((e) => e.email === email && e.id !== saufId) ||
    state.formateurs.some((f) => f.email === email && f.id !== saufId)
  );
}

export function validerEmail(email: string, saufId?: string): string | null {
  if (!emailRegex.test(email)) return 'Adresse e-mail invalide.';
  if (emailPris(email.toLowerCase(), saufId)) return 'Cet e-mail est déjà utilisé (il doit être unique).';
  return null;
}

export function sauvegarderEtudiant(e: Etudiant, originalId?: string): string | null {
  const err = validerEmail(e.email.toLowerCase(), originalId);
  if (err) return err;
  if (!e.nom.trim() || !e.prenom.trim()) return 'Le nom et le prénom sont obligatoires.';
  if (originalId) {
    const idx = state.etudiants.findIndex((x) => x.id === originalId);
    if (idx !== -1) state.etudiants[idx] = { ...e, email: e.email.toLowerCase() };
  } else {
    state.etudiants.push({
      ...e,
      id: `etu-${Date.now()}`,
      email: e.email.toLowerCase(),
      createdAt: new Date().toISOString().slice(0, 10),
    });
  }
  return null;
}

export function supprimerEtudiant(id: string) {
  state.inscriptions = state.inscriptions.filter((i) => i.etudiantId !== id);
  state.etudiants = state.etudiants.filter((e) => e.id !== id);
}

export function sauvegarderFormateur(f: Formateur, originalId?: string): string | null {
  const err = validerEmail(f.email.toLowerCase(), originalId);
  if (err) return err;
  if (!f.nom.trim() || !f.prenom.trim() || !f.specialite.trim()) return 'Tous les champs sont obligatoires.';
  if (originalId) {
    const idx = state.formateurs.findIndex((x) => x.id === originalId);
    if (idx !== -1) state.formateurs[idx] = { ...f, email: f.email.toLowerCase() };
  } else {
    state.formateurs.push({ ...f, id: `for-${Date.now()}`, email: f.email.toLowerCase() });
  }
  return null;
}

export function supprimerFormateur(id: string): string | null {
  if (state.formations.some((f) => f.formateurId === id)) return 'Impossible : ce formateur est responsable d’au moins une formation.';
  state.formateurs = state.formateurs.filter((f) => f.id !== id);
  return null;
}

export function sauvegarderFormation(f: Formation, originalId?: string): string | null {
  if (!f.titre.trim()) return 'Le titre est obligatoire.';
  if (!f.formateurId) return 'Un formateur responsable doit être choisi.';
  if (f.prix < 0) return 'Le prix doit être positif.';
  if (f.capaciteMax < 1) return 'La capacité doit être d’au moins 1 participant.';
  if (new Date(f.dateFin) < new Date(f.dateDebut)) return 'La date de fin doit suivre la date de début.';
  if (originalId) {
    const idx = state.formations.findIndex((x) => x.id === originalId);
    if (idx !== -1) state.formations[idx] = { ...f };
  } else {
    state.formations.push({ ...f, id: `frm-${Date.now()}` });
  }
  return null;
}

export function supprimerFormation(id: string): string | null {
  const n = state.inscriptions.filter((i) => i.formationId === id && i.statut === 'Confirmée').length;
  if (n > 0) return `Suppression refusée : ${n} inscription(s) active(s) sont rattachées à cette formation.`;
  state.formations = state.formations.filter((f) => f.id !== id);
  return null;
}

export function inscrireEtudiant(etudiantId: string, formationId: string): string | null {
  if (state.inscriptions.some((i) => i.etudiantId === etudiantId && i.formationId === formationId && i.statut === 'Confirmée'))
    return 'Cet étudiant est déjà inscrit à cette formation.';
  const f = formationById(formationId);
  if (!f) return 'Formation introuvable.';
  if (nbInscrits(formationId) >= f.capaciteMax) return 'Capacité maximale atteinte : inscription impossible.';
  if (f.statut !== 'Ouverte') return 'Cette formation n’accepte plus d’inscriptions.';
  state.inscriptions.push({
    id: `ins-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
    etudiantId,
    formationId,
    dateInscription: new Date().toISOString().slice(0, 10),
    statut: 'Confirmée',
    note: null,
  });
  if (nbInscrits(formationId) >= f.capaciteMax) {
    const idx = state.formations.findIndex((x) => x.id === formationId);
    if (idx !== -1) state.formations[idx].statut = 'Complète';
  }
  return null;
}

export function annulerInscription(id: string) {
  const idx = state.inscriptions.findIndex((i) => i.id === id);
  if (idx === -1) return;
  const fId = state.inscriptions[idx].formationId;
  state.inscriptions[idx].statut = 'Annulée';
  const f = formationById(fId);
  if (f && f.statut === 'Complète' && nbInscrits(fId) < f.capaciteMax) {
    const i = state.formations.findIndex((x) => x.id === fId);
    if (i !== -1) state.formations[i].statut = 'Ouverte';
  }
}

export function attribuerNote(inscriptionId: string, note: number): string | null {
  if (!Number.isFinite(note) || note < 0 || note > 20) return 'La note doit être comprise entre 0 et 20.';
  const idx = state.inscriptions.findIndex((i) => i.id === inscriptionId);
  if (idx === -1) return 'Inscription introuvable.';
  state.inscriptions[idx].note = note;
  return null;
}
