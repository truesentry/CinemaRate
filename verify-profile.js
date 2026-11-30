const { spawn } = require('node:child_process');
const { mkdtempSync, rmSync } = require('node:fs');
const { tmpdir } = require('node:os');
const path = require('node:path');
const assert = require('node:assert/strict');

// An isolated store protects real accounts during verification.
const directory = mkdtempSync(path.join(tmpdir(), 'cinemarate-check-'));
const server = spawn(process.execPath, ['server.js'], { env: { ...process.env, PORT: '3197', DATA_DIR: directory } });
let cookie = '';
async function api(route, method = 'GET', body) {
  const response = await fetch(`http://localhost:3197/api/auth/${route}`, {
    method, headers: { 'Content-Type': 'application/json', Cookie: cookie }, body: body ? JSON.stringify(body) : undefined
  });
  if (response.headers.get('set-cookie')) cookie = response.headers.get('set-cookie').split(';')[0];
  return { status: response.status, ...(await response.json()) };
}
(async () => {
  await new Promise((resolve, reject) => { server.stdout.once('data', resolve); server.once('error', reject); server.once('exit', code => reject(new Error(`Server exited: ${code}`))); });
  assert.equal((await api('profile', 'PATCH', { name: 'Test' })).status, 401);
  const credentials = { email: 'profile-check@example.test', password: 'x'.repeat(20) };
  assert.equal((await api('register', 'POST', { ...credentials, password: 'x'.repeat(21), name: 'Test' })).status, 400);
  assert.equal((await api('register', 'POST', { ...credentials, email: 'invalid', name: 'Test' })).status, 400);
  assert.equal((await api('register', 'POST', { ...credentials, password: '123', name: 'Test' })).status, 400);
  const created = await api('register', 'POST', { ...credentials, name: 'Test' });
  assert.equal((await api('register', 'POST', { ...credentials, name: 'Test' })).status, 409);
  assert.equal((await api('login', 'POST', { ...credentials, password: 'Incorrect123' })).status, 401);
  assert.equal('passwordHash' in created.user, false);
  assert.deepEqual(created.user.settings, { showRatings: true, reducedMotion: false });
  assert.equal(created.user.bio, '');
  assert.equal((await api('profile', 'PATCH', { name: ' ', bio: '' })).status, 400);
  assert.equal((await api('profile', 'PATCH', { name: 'Test', bio: 'a'.repeat(301) })).status, 400);
  assert.equal((await api('settings', 'PATCH', { showRatings: 'false', reducedMotion: false })).status, 400);
  assert.equal((await api('profile', 'PATCH', { name: 'Cinema Fan', bio: 'Люблю фантастику' })).status, 200);
  assert.equal((await api('settings', 'PATCH', { showRatings: false, reducedMotion: true })).status, 200);
  const reloaded = await api('me');
  assert.equal(reloaded.user.bio, 'Люблю фантастику');
  assert.equal(reloaded.user.settings.showRatings, false);
  const oldCookie = cookie;
  await api('logout', 'POST');
  cookie = oldCookie;
  const protectedPage = await fetch('http://localhost:3197/profile.html', { headers: { Cookie: cookie }, redirect: 'manual' });
  assert.equal(protectedPage.status, 302);
  assert.equal((await api('me')).user, null);
  const login = await api('login', 'POST', credentials);
  assert.equal(login.user.name, 'Cinema Fan');
  assert.deepEqual(login.user.settings, { showRatings: false, reducedMotion: true });
  console.log('PASS: protected routes, defaults, validation, save, reload, logout and email/password login persistence.');
})().catch(error => { console.error(error); process.exitCode = 1; }).finally(() => {
  server.kill(); server.once('exit', () => rmSync(directory, { recursive: true, force: true }));
});
