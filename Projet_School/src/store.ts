import { computed, reactive } from 'vue';
import type { Etudiant, Formation, Formateur, Inscription, Toast, User } from '@/types';
import { api, setCsrfToken } from '@/api';

type MongoDoc = Record<string, any>;

const state = reactive({
  user: null as User | null,
  etudiants: [] as Etudiant[],
  formateurs: [] as Formateur[],
  formations: [] as Formation[],
  inscriptions: [] as Inscription[],
  utilisateurs: [] as User[],
  dashboardStats: null as MongoDoc | null,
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
export const etudiants = computed(() => state.etudiants);
export const formateurs = computed(() => state.formateurs);
export const formations = computed(() => state.formations);
export const inscriptions = computed(() => state.inscriptions);
export const utilisateurs = computed(() => state.utilisateurs);

function id(doc: MongoDoc) { return String(doc._id || doc.id); }
function dateValue(value: any) {
  if (!value) return '';
  return typeof value === 'string' ? value.slice(0, 10) : new Date(value).toISOString().slice(0, 10);
}
function mapEtudiant(doc: MongoDoc): Etudiant {
  return { id: id(doc), nom: doc.nom, prenom: doc.prenom, email: doc.email, niveau: doc.niveau, statut: doc.statut, createdAt: dateValue(doc.dateCreation) };
}
function mapFormateur(doc: MongoDoc): Formateur {
  return { id: id(doc), nom: doc.nom, prenom: doc.prenom, email: doc.email, specialite: doc.specialite, statut: doc.statut };
}
function mapFormation(doc: MongoDoc): Formation {
  return {
    id: id(doc), titre: doc.titre, description: doc.description || '', categorie: doc.categorie,
    prix: doc.prix, dureeHeures: doc.duree, capaciteMax: doc.capaciteMax,
    formateurId: String(doc.formateurId), dateDebut: dateValue(doc.dateDebut),
    dateFin: dateValue(doc.dateFin), statut: doc.statut,
  };
}
function mapInscription(doc: MongoDoc): Inscription {
  return {
    id: id(doc), etudiantId: String(doc.etudiantId), formationId: String(doc.formationId),
    dateInscription: dateValue(doc.dateInscription), statut: doc.statut, note: doc.note ?? null,
  };
}
function mapUser(doc: MongoDoc): User {
  return {
    id: id(doc),
    email: doc.email,
    role: doc.role,
    nom: doc.nom,
    prenom: doc.prenom,
    refId: doc.refId ?? null,
    actif: doc.actif,
  };
}

export async function loadData() {
  if (!state.user) return;
  if (state.user.role === 'admin') {
    const [students, trainers, courses, users, dashboard] = await Promise.all([
      api<MongoDoc[]>('/etudiants'),
      api<MongoDoc[]>('/formateurs'),
      api<MongoDoc[]>('/formations'),
      api<MongoDoc[]>('/utilisateurs'),
      api<MongoDoc>('/dashboard'),
    ]);
    state.etudiants = students.map(mapEtudiant);
    state.formateurs = trainers.map(mapFormateur);
    state.formations = courses.map(mapFormation);
    state.utilisateurs = users.map(mapUser);
    state.dashboardStats = dashboard;
    const lists = await Promise.all(state.formations.map(async (formation) => {
      try {
        return await api<MongoDoc[]>(`/formations/${formation.id}/inscrits`);
      } catch {
        return [];
      }
    }));
    state.inscriptions = lists.flat().map(mapInscription);
  } else if (state.user.role === 'formateur') {
    const courses = await api<MongoDoc[]>('/mes-formations');
    state.formations = courses.map(mapFormation);
    const lists = await Promise.all(state.formations.map(async (formation) => {
      try {
        return await api<MongoDoc[]>(`/formations/${formation.id}/inscrits`);
      } catch {
        return [];
      }
    }));
    state.inscriptions = lists.flat().map(mapInscription);
    const nestedStudents = lists.flat().map((item) => item.etudiant).filter(Boolean);
    const uniqueStudents = new Map(nestedStudents.map((item) => [String(item._id), item]));
    state.etudiants = [...uniqueStudents.values()].map(mapEtudiant);
  } else {
    const [courses, studentInscriptions] = await Promise.all([
      api<MongoDoc[]>('/formations'),
      api<MongoDoc[]>('/mes-inscriptions'),
    ]);
    state.formations = courses.map(mapFormation);
    state.inscriptions = studentInscriptions.map((item) => mapInscription(item));
  }
}

export async function restoreSession(): Promise<User | null> {
  try {
    const data = await api<{ user: MongoDoc; csrfToken: string }>('/auth/me');
    state.user = mapUser(data.user);
    setCsrfToken(data.csrfToken);
    await loadData();
    return state.user;
  } catch {
    state.user = null;
    setCsrfToken('');
    return null;
  }
}

export async function login(email: string, password: string): Promise<User | null> {
  try {
    const data = await api<{ user: MongoDoc; csrfToken: string }>('/auth/login', {
      method: 'POST',
      body: JSON.stringify({ email, password }),
    });
    state.user = mapUser(data.user);
    setCsrfToken(data.csrfToken);
    await loadData();
    return state.user;
  } catch (error: any) {
    throw new Error(error.message || 'Connexion refusée.');
  }
}

export async function logout() {
  try { await api('/auth/logout', { method: 'POST' }); } finally {
    state.user = null;
    setCsrfToken('');
  }
}
export function currentUser(): User | null { return state.user; }

export const stats = computed(() => {
  if (state.dashboardStats) {
    const dashboard = state.dashboardStats;
    return {
      totalEtudiants: dashboard.totals?.etudiants ?? state.etudiants.length,
      totalFormateurs: dashboard.totals?.formateurs ?? state.formateurs.length,
      totalFormations: dashboard.totals?.formations ?? state.formations.length,
      totalInscriptions: dashboard.totals?.inscriptions ?? state.inscriptions.length,
      formationsParCategorie: (dashboard.parCategorie || []).map((item: any) => ({ name: item.categorie, value: item.nombre })),
      prixMoyen: dashboard.prixMoyen ?? 0,
      noteMoyenne: dashboard.noteMoyenne ?? 0,
      topFormations: (dashboard.topFormations || []).map((item: any) => ({ formation: state.formations.find((f) => f.id === String(item._id)) || { titre: item.titre } as Formation, nombre: item.nombre })),
      topEtudiants: (dashboard.topEtudiants || []).map((item: any) => ({ etudiant: { id: '', nom: item.nom, prenom: item.prenom, email: '', niveau: 'L1', statut: 'actif', createdAt: '' } as Etudiant, moyenne: item.moyenne })),
      monthly: (dashboard.inscriptionsParMois || []).map((item: any) => ({ name: item.mois, value: item.nombre })),
    };
  }
  const formationsParCategorie = new Map<string, number>();
  state.formations.forEach((f) => formationsParCategorie.set(f.categorie, (formationsParCategorie.get(f.categorie) ?? 0) + 1));
  const confirmees = state.inscriptions.filter((i) => i.statut === 'validée');
  const parFormation = new Map<string, number>();
  confirmees.forEach((i) => parFormation.set(i.formationId, (parFormation.get(i.formationId) ?? 0) + 1));
  const prixMoyen = state.formations.reduce((sum, f) => sum + f.prix, 0) / Math.max(state.formations.length, 1);
  const notes = state.inscriptions.map((i) => i.note).filter((n): n is number => n !== null);
  const noteMoyenne = notes.reduce((a, b) => a + b, 0) / Math.max(notes.length, 1);
  const topFormations = [...parFormation.entries()].sort((a, b) => b[1] - a[1]).slice(0, 5).map(([id, nombre]) => ({ formation: state.formations.find((f) => f.id === id)!, nombre }));
  const notesParEtudiant = new Map<string, { total: number; count: number }>();
  confirmees.forEach((i) => {
    if (i.note === null) return;
    const cur = notesParEtudiant.get(i.etudiantId) ?? { total: 0, count: 0 };
    cur.total += i.note; cur.count += 1; notesParEtudiant.set(i.etudiantId, cur);
  });
  const topEtudiants = [...notesParEtudiant.entries()].map(([id, value]) => ({ etudiant: state.etudiants.find((e) => e.id === id), moyenne: value.total / value.count })).filter((item) => item.etudiant).slice(0, 5) as { etudiant: Etudiant; moyenne: number }[];
  const monthly = new Map<string, number>();
  confirmees.forEach((i) => { const month = i.dateInscription.slice(0, 7); monthly.set(month, (monthly.get(month) ?? 0) + 1); });
  return {
    totalEtudiants: state.etudiants.length, totalFormateurs: state.formateurs.length,
    totalFormations: state.formations.length, totalInscriptions: confirmees.length,
    formationsParCategorie: [...formationsParCategorie.entries()].map(([name, value]) => ({ name, value })),
    prixMoyen, noteMoyenne, topFormations, topEtudiants,
    monthly: [...monthly.entries()].sort().map(([name, value]) => ({ name, value })),
  };
});

export function formationById(id: string) { return state.formations.find((f) => f.id === id); }
export function inscriptionsEtudiant(etudiantId: string) { return state.inscriptions.filter((i) => i.etudiantId === etudiantId); }
export function nbInscrits(formationId: string) { return state.inscriptions.filter((i) => i.formationId === formationId && i.statut === 'validée').length; }
export function moyenneEtudiant(etudiantId: string): number | null {
  const notes = state.inscriptions.filter((i) => i.etudiantId === etudiantId && i.note !== null && i.statut !== 'annulée').map((i) => i.note!);
  return notes.length ? notes.reduce((a, b) => a + b, 0) / notes.length : null;
}
export function moyenneFormation(formationId: string): number | null {
  const notes = state.inscriptions.filter((i) => i.formationId === formationId && i.note !== null).map((i) => i.note!);
  return notes.length ? notes.reduce((a, b) => a + b, 0) / notes.length : null;
}

export async function sauvegarderEtudiant(e: Etudiant, originalId?: string): Promise<string | null> {
  try {
    const payload = { nom: e.nom.trim(), prenom: e.prenom.trim(), email: e.email.trim().toLowerCase(), niveau: e.niveau, statut: e.statut };
    const doc = originalId
      ? await api<MongoDoc>(`/etudiants/${originalId}`, { method: 'PATCH', body: JSON.stringify(payload) })
      : await api<MongoDoc>('/etudiants', { method: 'POST', body: JSON.stringify(payload) });
    const mapped = mapEtudiant(doc);
    const index = state.etudiants.findIndex((item) => item.id === mapped.id);
    if (index >= 0) state.etudiants[index] = mapped; else state.etudiants.push(mapped);
    return null;
  } catch (error: any) { return error.message; }
}
export async function supprimerEtudiant(id: string): Promise<string | null> {
  try { await api(`/etudiants/${id}`, { method: 'DELETE' }); state.etudiants = state.etudiants.filter((e) => e.id !== id); return null; } catch (error: any) { return error.message; }
}
export async function sauvegarderFormateur(f: Formateur, originalId?: string): Promise<string | null> {
  try {
    const payload = { nom: f.nom.trim(), prenom: f.prenom.trim(), email: f.email.trim().toLowerCase(), specialite: f.specialite.trim(), statut: f.statut };
    const doc = originalId
      ? await api<MongoDoc>(`/formateurs/${originalId}`, { method: 'PATCH', body: JSON.stringify(payload) })
      : await api<MongoDoc>('/formateurs', { method: 'POST', body: JSON.stringify(payload) });
    const mapped = mapFormateur(doc);
    const index = state.formateurs.findIndex((item) => item.id === mapped.id);
    if (index >= 0) state.formateurs[index] = mapped; else state.formateurs.push(mapped);
    return null;
  } catch (error: any) { return error.message; }
}
export async function supprimerFormateur(id: string): Promise<string | null> {
  try { await api(`/formateurs/${id}`, { method: 'DELETE' }); state.formateurs = state.formateurs.filter((f) => f.id !== id); return null; } catch (error: any) { return error.message; }
}
export async function sauvegarderFormation(f: Formation, originalId?: string): Promise<string | null> {
  try {
    const payload = { titre: f.titre.trim(), description: f.description, categorie: f.categorie, prix: f.prix, duree: f.dureeHeures, capaciteMax: f.capaciteMax, formateurId: f.formateurId, dateDebut: f.dateDebut, dateFin: f.dateFin, statut: f.statut };
    const doc = originalId
      ? await api<MongoDoc>(`/formations/${originalId}`, { method: 'PATCH', body: JSON.stringify(payload) })
      : await api<MongoDoc>('/formations', { method: 'POST', body: JSON.stringify(payload) });
    const mapped = mapFormation(doc);
    const index = state.formations.findIndex((item) => item.id === mapped.id);
    if (index >= 0) state.formations[index] = mapped; else state.formations.push(mapped);
    return null;
  } catch (error: any) { return error.message; }
}
export async function supprimerFormation(id: string): Promise<string | null> {
  try { await api(`/formations/${id}`, { method: 'DELETE' }); state.formations = state.formations.filter((f) => f.id !== id); return null; } catch (error: any) { return error.message; }
}
export async function inscrireEtudiant(etudiantId: string, formationId: string): Promise<string | null> {
  try {
    await api(`/formations/${formationId}/inscriptions`, {
      method: 'POST',
      body: JSON.stringify(state.user?.role === 'admin' ? { etudiantId } : {}),
    });
    await loadData();
    return null;
  } catch (error: any) { return error.message; }
}
export async function annulerInscription(id: string): Promise<string | null> {
  try { await api(`/inscriptions/${id}/annuler`, { method: 'POST' }); await loadData(); return null; } catch (error: any) { return error.message; }
}
export async function attribuerNote(inscriptionId: string, note: number): Promise<string | null> {
  if (!Number.isFinite(note) || note < 0 || note > 20) return 'La note doit être comprise entre 0 et 20.';
  try { await api(`/inscriptions/${inscriptionId}/note`, { method: 'PATCH', body: JSON.stringify({ note }) }); await loadData(); return null; } catch (error: any) { return error.message; }
}
