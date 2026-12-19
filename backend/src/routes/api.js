const express = require('express');
const bcrypt = require('bcryptjs');
const { randomBytes, createHash } = require('node:crypto');
const { getDb } = require('../config/db');
const r = require('../repositories');
const { id, fail } = require('../repositories/common');
const router = express.Router();
const COOKIE = 'school_session';
const TTL = 8 * 60 * 60 * 1000;
const cookieOptions = { httpOnly: true, sameSite: 'lax', secure: process.env.NODE_ENV === 'production', path: '/api' };
const wrap = fn => (req, res, next) => Promise.resolve().then(() => fn(req, res, next)).catch(next);
const digest = value => createHash('sha256').update(value).digest('hex');
const sessions = () => getDb().collection('sessions');
const own = (a, b) => a != null && b != null && String(a) === String(b);
function token(req) {
  const match = (req.headers.cookie || '').match(/(?:^|;\s*)school_session=([a-f0-9]{64})(?:;|$)/);
  return match && match[1];
}
function body(req) {
  if (!req.is('application/json') || !req.body || typeof req.body !== 'object' || Array.isArray(req.body)) fail('Corps JSON obligatoire');
  return req.body;
}
function pick(data, keys) { return Object.fromEntries(keys.filter(k => Object.hasOwn(data, k)).map(k => [k, data[k]])); }
function found(doc) { if (!doc) fail('Document introuvable', 'NOT_FOUND'); return doc; }
function role(...allowed) { return (req, res, next) => allowed.includes(req.user.role) ? next() : res.status(403).json({ erreur: 'Accès interdit' }); }
function profile(req) { if (!req.user.profilId) fail('Profil absent', 'FORBIDDEN'); return req.user.profilId; }
function filters(req, keys) {
  const f = {};
  for (const k of keys) {
    if (!Object.hasOwn(req.query, k)) continue;
    const v = req.query[k];
    if (typeof v !== 'string' || v.length > 200) fail('Filtre invalide : ' + k);
    if (k === 'prixMin' || k === 'prixMax') {
      if (!v.trim() || !Number.isFinite(Number(v))) fail('Prix invalide');
      f[k] = Number(v);
    } else if (k === 'actif') {
      if (!['true','false'].includes(v)) fail('Filtre actif invalide');
      f[k] = v === 'true';
    } else if (v !== '') f[k] = v;
  }
  return f;
}
function sort(req) { return filters(req, ['sort']).sort; }
async function publicUser(u) {
  const p = u.role === 'etudiant' ? await r.etudiants.getById(u.profilId) : u.role === 'formateur' ? await r.formateurs.getById(u.profilId) : null;
  return { id: String(u._id), email: u.email, role: u.role, refId: u.profilId ? String(u.profilId) : null, nom: p?.nom || 'Administrateur', prenom: p?.prenom || '', actif: u.actif };
}
// Authentification : session serveur MongoDB, cookie HttpOnly et protection CSRF.
router.post('/auth/login', wrap(async (req, res) => {
  const { email, password, motDePasse } = body(req);
  const pwd = password ?? motDePasse;
  if (typeof email !== 'string' || email.length > 254 || typeof pwd !== 'string' || Buffer.byteLength(pwd) > 72) return res.status(401).json({ erreur: 'Identifiants invalides' });
  let u;
  try { u = await r.utilisateurs.findUserByEmail(email); } catch (e) { if (e.code !== 'VALIDATION') throw e; }
  if (!u || !u.actif || !await bcrypt.compare(pwd, u.motDePasse)) return res.status(401).json({ erreur: 'Identifiants invalides' });
  if (u.role !== 'admin' && !u.profilId) return res.status(403).json({ erreur: 'Profil absent' });
  const user = await publicUser(u);
  const secret = randomBytes(32).toString('hex'), csrfToken = randomBytes(32).toString('hex');
  await sessions().createIndex({ expiresAt: 1 }, { expireAfterSeconds: 0 });
  if (token(req)) await sessions().deleteOne({ _id: digest(token(req)) });
  await sessions().insertOne({ _id: digest(secret), userId: u._id, csrfToken, expiresAt: new Date(Date.now() + TTL) });
  await getDb().collection('utilisateurs').updateOne({ _id: u._id }, { $set: { derniereConnexion: new Date() } });
  res.cookie(COOKIE, secret, { ...cookieOptions, maxAge: TTL });
  res.set('Cache-Control', 'no-store').json({ user, csrfToken });
}));
router.use(wrap(async (req, res, next) => {
  const secret = token(req);
  const session = secret && await sessions().findOne({ _id: digest(secret), expiresAt: { $gt: new Date() } });
  const user = session && await r.utilisateurs.getById(session.userId);
  if (!user || !user.actif || !['admin','etudiant','formateur'].includes(user.role) || (user.role !== 'admin' && !user.profilId)) return res.status(401).json({ erreur: 'Connexion requise' });
  if (!['GET','HEAD','OPTIONS'].includes(req.method) && req.get('X-CSRF-Token') !== session.csrfToken) return res.status(403).json({ erreur: 'Jeton CSRF manquant ou invalide' });
  req.user = user; req.sessionData = session; res.set('Cache-Control', 'no-store'); next();
}));
router.get('/auth/me', wrap(async (req, res) => res.json({ user: await publicUser(req.user), csrfToken: req.sessionData.csrfToken })));
router.post('/auth/logout', wrap(async (req, res) => { await sessions().deleteOne({ _id: req.sessionData._id }); res.clearCookie(COOKIE, cookieOptions).status(204).end(); }));
const admin = role('admin');
// CRUD générique, accessible uniquement à l'administrateur.
for (const [name, keys] of Object.entries({ etudiants: ['q','search','email','niveau','statut'], formateurs: ['q','search','email','specialite','statut'], utilisateurs: ['q','search','role','actif'], formations: ['q','search','categorie','statut','formateurId','prixMin','prixMax','dateMin','dateMax'] })) {
  const repo = r[name];
  const base = '/' + name;
  router.get(base, name === 'formations' ? role('admin','etudiant','formateur') : admin, wrap(async (req, res) => {
    const f = filters(req, keys);
    const result = name === 'formations' && req.user.role === 'formateur' ? await repo.listByTrainer(profile(req), f, sort(req)) : await repo.list(f, sort(req));
    res.json(result);
  }));
  router.get(base + '/:id', name === 'formations' ? role('admin','etudiant','formateur') : admin, wrap(async (req, res) => {
    const doc = found(await repo.getById(req.params.id));
    if (name === 'formations' && req.user.role === 'formateur' && !own(doc.formateurId, profile(req))) fail('Formation non attribuée', 'FORBIDDEN');
    res.json(doc);
  }));
  router.post(base, admin, wrap(async (req, res) => res.status(201).json(await repo.create(body(req)))));
  const update = wrap(async (req, res) => {
    let data = body(req);
    if (name === 'utilisateurs') {
      data = pick(data, ['email','actif','password','motDePasse']);
      if (own(req.params.id, req.user._id) && data.actif === false) fail('Impossible de désactiver son propre compte', 'CONFLICT');
    }
    res.json(await repo.update(req.params.id, data));
  });
  router.put(base + '/:id', admin, update);
  router.patch(base + '/:id', admin, update);
  router.delete(base + '/:id', admin, wrap(async (req, res) => {
    if (name === 'utilisateurs' && own(req.params.id, req.user._id)) fail('Impossible de supprimer son propre compte', 'CONFLICT');
    if (!await repo.remove(req.params.id)) fail('Document introuvable', 'NOT_FOUND');
    res.status(204).end();
  }));
}
async function checkFormation(req) {
  const f = found(await r.formations.getById(req.params.id));
  if (req.user.role === 'formateur' && !own(f.formateurId, profile(req))) fail('Formation non attribuée', 'FORBIDDEN');
  return f;
}
router.get('/formations/:id/inscrits', role('admin','formateur'), wrap(async (req, res) => {
  await checkFormation(req);
  const list = await r.inscriptions.listByFormation(req.params.id, filters(req, ['statut']));
  res.json(await Promise.all(list.map(async item => ({ ...item, etudiant: await r.etudiants.getById(item.etudiantId) }))));
}));
router.post('/formations/:id/inscriptions', role('admin','etudiant'), wrap(async (req, res) => {
  const data = req.user.role === 'admin' ? body(req) : {};
  const etudiantId = req.user.role === 'admin' ? data.etudiantId : profile(req);
  if (!etudiantId) fail('Identifiant étudiant obligatoire');
  res.status(201).json(await r.inscriptions.inscrireAtomique(etudiantId, req.params.id));
}));
router.post('/inscriptions/:id/annuler', role('admin','etudiant'), wrap(async (req, res) =>
  res.json(await r.inscriptions.annulerAtomique(req.params.id, req.user.role === 'admin' ? null : profile(req)))));
router.patch('/inscriptions/:id/note', role('formateur'), wrap(async (req, res) => res.json(await r.inscriptions.updateNote(req.params.id, body(req).note, profile(req)))));
router.get('/mes-inscriptions', role('etudiant'), wrap(async (req, res) => {
  const list = await r.inscriptions.listByStudent(profile(req), filters(req, ['statut']));
  res.json(await Promise.all(list.map(async item => ({ ...item, formation: await r.formations.getById(item.formationId) }))));
}));
router.get('/mes-notes', role('etudiant'), wrap(async (req, res) => {
  const key = profile(req), list = await r.inscriptions.listByStudent(key);
  res.json({ moyenne: await r.statistiques.getStudentAverage(key), notes: await Promise.all(list.filter(i => i.statut !== 'annulée' && i.note != null).map(async i => ({ ...i, formation: await r.formations.getById(i.formationId) }))) });
}));
router.get('/mes-formations', role('formateur'), wrap(async (req, res) => res.json(await r.formations.listByTrainer(profile(req), filters(req, ['q','statut','categorie']), sort(req)))));
router.get('/formations/:id/moyenne', role('admin','formateur'), wrap(async (req, res) => { await checkFormation(req); res.json({ moyenne: await r.statistiques.getFormationAverage(req.params.id) }); }));
router.get('/etudiants/:id/moyenne', admin, wrap(async (req, res) => { found(await r.etudiants.getById(req.params.id)); res.json({ moyenne: await r.statistiques.getStudentAverage(req.params.id) }); }));
router.get('/dashboard', admin, wrap(async (req, res) => res.json(await r.statistiques.getDashboardStats())));
router.use((req, res) => res.status(404).json({ erreur: 'Route inconnue' }));
router.use((err, req, res, next) => {
  const codes = { VALIDATION: 400, CONFLICT: 409, NOT_FOUND: 404, FORBIDDEN: 403, 11000: 409, 121: 400 };
  const status = codes[err.code] || 500;
  if (status === 500) console.error('Erreur API :', err.message);
  res.status(status).json({ erreur: status === 500 ? 'Erreur interne' : err.code === 11000 ? 'Valeur déjà utilisée' : err.code === 121 ? 'Document invalide' : err.message });
});
module.exports = router;
