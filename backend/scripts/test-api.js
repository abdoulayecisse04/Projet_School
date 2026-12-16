// Test HTTP local : ne recrée pas la base et ne modifie aucun document métier.
require('dotenv').config();
const assert = require('node:assert/strict');
const net = require('node:net');
const { spawn } = require('node:child_process');
const { once } = require('node:events');
const { setTimeout: delay } = require('node:timers/promises');
async function main() {
  const uri = process.env.MONGODB_URI || '';
  if (!/^mongodb:\/\/(127\.0\.0\.1|localhost):27017\/(?:\?.*)?$/.test(uri) || process.env.MONGODB_DB !== 'school_db') throw new Error('Ce test exige la base de démonstration locale school_db.');
  const probe = net.createServer();
  probe.listen(0, '127.0.0.1'); await once(probe, 'listening');
  const port = probe.address().port;
  await new Promise(resolve => probe.close(resolve));
  const child = spawn(process.execPath, ['src/server.js'], { env: { ...process.env, PORT: String(port), NODE_ENV: 'development' }, stdio: ['ignore','inherit','inherit'] });
  const exited = once(child, 'exit');
  const base = `http://127.0.0.1:${port}/api`;
  async function request(path, method = 'GET', data, session, csrf = true) {
    const headers = {};
    if (session) { headers.Cookie = session.cookie; if (csrf) headers['X-CSRF-Token'] = session.csrfToken; }
    if (data !== undefined) headers['Content-Type'] = 'application/json';
    const response = await fetch(base + path, { method, headers, body: data === undefined ? undefined : JSON.stringify(data), signal: AbortSignal.timeout(5000) });
    return { status: response.status, cookie: response.headers.get('set-cookie')?.split(';')[0], data: response.status === 204 ? null : await response.json() };
  }
  async function login(email, password, role) {
    const res = await request('/auth/login', 'POST', { email, password });
    assert.equal(res.status, 200, JSON.stringify(res.data)); assert.equal(res.data.user.role, role); assert.ok(res.cookie); assert.ok(res.data.csrfToken);
    assert.ok(!('motDePasse' in res.data.user));
    return { cookie: res.cookie, csrfToken: res.data.csrfToken };
  }
  const logins = [];
  try {
    let health;
    for (let i=0; i<40 && child.exitCode === null; i++) {
      try { health = await request('/sante'); if (health.status === 200) break; } catch {}
      await delay(250);
    }
    assert.equal(health?.status, 200, 'Le serveur doit répondre');
    assert.equal(health.data.base, 'school_db'); assert.ok(health.data.etudiants > 0);
    assert.equal((await request('/etudiants')).status, 401);
    assert.equal((await request('/auth/login','POST',{email:'admin@edutrack.local',password:'incorrect'})).status,401);
    const admin = await login('admin@edutrack.local','Admin123!','admin'); logins.push(admin);
    const students = await request('/etudiants','GET',undefined,admin);
    assert.equal(students.status,200); assert.ok(students.data.length > 0);
    const stats = await request('/dashboard','GET',undefined,admin); assert.equal(stats.status,200); assert.ok(stats.data.totals.etudiants > 0);
    const accounts = await request('/utilisateurs','GET',undefined,admin); assert.equal(accounts.status,200); assert.ok(accounts.data.every(u => !('motDePasse' in u)));
    console.log('OK - API santé, authentification admin, lecture étudiants, comptes sans hash, dashboard');
    const student = await login('etudiant@edutrack.local','Etud123!','etudiant'); logins.push(student);
    assert.equal((await request('/etudiants','GET',undefined,student)).status,403);
    assert.equal((await request('/mes-inscriptions','GET',undefined,student)).status,200);
    assert.equal((await request('/mes-notes','GET',undefined,student)).status,200);
    assert.equal((await request('/dashboard','GET',undefined,student)).status,403);
    assert.equal((await request('/auth/logout','POST',{},student,false)).status,403);
    console.log('OK - accès étudiant limité, inscriptions, notes, protection CSRF');
    const trainer = await login('formateur@edutrack.local','Form123!','formateur'); logins.push(trainer);
    const courses = await request('/mes-formations','GET',undefined,trainer);
    assert.equal(courses.status,200); assert.ok(courses.data.length > 0);
    assert.equal((await request('/formations/'+courses.data[0]._id+'/inscrits','GET',undefined,trainer)).status,200);
    assert.equal((await request('/etudiants','GET',undefined,trainer)).status,403);
    console.log('OK - accès formateur, formations attribuées et inscrits');
    assert.equal((await request('/auth/logout','POST',{},admin)).status,204);
    assert.equal((await request('/auth/me','GET',undefined,admin)).status,401);
    console.log('Tous les tests HTTP de base ont réussi.');
  } finally {
    for (const session of logins) { try { await request('/auth/logout','POST',{},session); } catch {} }
    if (child.exitCode === null) { child.kill('SIGINT'); await Promise.race([exited, delay(2000)]); if (child.exitCode === null) child.kill('SIGKILL'); }
  }
}
main().catch(e => { console.error(e); process.exitCode = 1; });
