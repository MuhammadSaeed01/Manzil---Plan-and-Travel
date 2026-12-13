import test, { after, before } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const serverDir = path.resolve(__dirname, '..');
const tempDbPath = path.join(os.tmpdir(), `manzil-api-test-${process.pid}-${Date.now()}.db`);

process.env.DATABASE_URL = `file:${tempDbPath}`;
process.env.JWT_SECRET = 'test-jwt-secret-for-automated-suite';
process.env.NODE_ENV = 'test';
process.env.GROQ_API_KEY = 'your_groq_api_key_here';
process.env.GEMINI_API_KEY = 'your_gemini_api_key_here';

const prismaBin = path.join(
  serverDir,
  'node_modules',
  '.bin',
  process.platform === 'win32' ? 'prisma.cmd' : 'prisma'
);

execFileSync(prismaBin, ['db', 'push', '--skip-generate'], {
  cwd: serverDir,
  env: process.env,
  stdio: 'pipe',
  shell: process.platform === 'win32',
});

const { createApp } = await import('../dist/app.js');
const { prisma } = await import('../dist/lib/prisma.js');

let server;
let baseUrl = '';
let authToken = '';
let createdTripId = 0;
let shareToken = '';

before(async () => {
  const app = createApp();
  await new Promise((resolve) => {
    server = app.listen(0, () => {
      const addr = server.address();
      baseUrl = `http://127.0.0.1:${addr.port}`;
      resolve();
    });
  });
});

after(async () => {
  await new Promise((resolve) => server.close(resolve));
  await prisma.$disconnect();
  for (const suffix of ['', '-journal', '-wal', '-shm']) {
    const file = `${tempDbPath}${suffix}`;
    if (fs.existsSync(file)) {
      fs.rmSync(file, { force: true });
    }
  }
});

async function api(pathName, options = {}) {
  const res = await fetch(`${baseUrl}${pathName}`, {
    ...options,
    headers: {
      'Content-Type': 'application/json',
      ...(options.headers || {}),
    },
  });
  const body = await res.json().catch(() => ({}));
  return { status: res.status, headers: res.headers, body };
}

test('GET /api/health returns service status and AI configuration flags', async () => {
  const res = await api('/api/health');
  assert.equal(res.status, 200);
  assert.equal(res.body.status, 'ok');
  assert.equal(res.body.service, 'manzil-backend');
  assert.deepEqual(res.body.aiConfigured, { groq: false, gemini: false });
});

test('Unknown /api route returns 404 JSON', async () => {
  const res = await api('/api/does-not-exist');
  assert.equal(res.status, 404);
  assert.equal(res.body.error, 'API endpoint not found');
});

test('Auth signup, duplicate check, login, profile update, and password change', async () => {
  const badSignup = await api('/api/auth/signup', {
    method: 'POST',
    body: JSON.stringify({ name: 'A', email: 'not-an-email', password: '123' }),
  });
  assert.equal(badSignup.status, 400);

  const signup = await api('/api/auth/signup', {
    method: 'POST',
    body: JSON.stringify({ name: 'Test Traveler', email: 'test@manzilmaps.com', password: 'password123' }),
  });
  assert.equal(signup.status, 201);
  assert.equal(signup.body.user.email, 'test@manzilmaps.com');
  assert.ok(signup.body.token);
  authToken = signup.body.token;

  const duplicate = await api('/api/auth/signup', {
    method: 'POST',
    body: JSON.stringify({ name: 'Test Traveler', email: 'test@manzilmaps.com', password: 'password123' }),
  });
  assert.equal(duplicate.status, 409);

  const unauthMe = await api('/api/auth/me');
  assert.equal(unauthMe.status, 401);

  const me = await api('/api/auth/me', {
    headers: { Authorization: `Bearer ${authToken}` },
  });
  assert.equal(me.status, 200);
  assert.equal(me.body.user.name, 'Test Traveler');

  const updated = await api('/api/auth/me', {
    method: 'PUT',
    headers: { Authorization: `Bearer ${authToken}` },
    body: JSON.stringify({ name: 'Updated Traveler', location: 'Jaipur, India' }),
  });
  assert.equal(updated.status, 200);
  assert.equal(updated.body.user.name, 'Updated Traveler');
  assert.equal(updated.body.user.location, 'Jaipur, India');

  const badPass = await api('/api/auth/change-password', {
    method: 'POST',
    headers: { Authorization: `Bearer ${authToken}` },
    body: JSON.stringify({ currentPassword: 'wrong', newPassword: 'newpassword123' }),
  });
  assert.equal(badPass.status, 401);

  const goodPass = await api('/api/auth/change-password', {
    method: 'POST',
    headers: { Authorization: `Bearer ${authToken}` },
    body: JSON.stringify({ currentPassword: 'password123', newPassword: 'newpassword123' }),
  });
  assert.equal(goodPass.status, 200);

  const relogin = await api('/api/auth/login', {
    method: 'POST',
    body: JSON.stringify({ email: 'test@manzilmaps.com', password: 'newpassword123' }),
  });
  assert.equal(relogin.status, 200);
  authToken = relogin.body.token;
});

test('Demo login returns Demo Traveler user and token', async () => {
  const demo = await api('/api/auth/demo', { method: 'POST' });
  assert.equal(demo.status, 200);
  assert.equal(demo.body.user.email, 'demo@manzilmaps.com');
  assert.ok(demo.body.token);
});

test('Trips CRUD, validation, share token generation, and public shared endpoint', async () => {
  const badTrip = await api('/api/trips', {
    method: 'POST',
    headers: { Authorization: `Bearer ${authToken}` },
    body: JSON.stringify({ destination: 'Paris', startDate: 'not-a-date' }),
  });
  assert.equal(badTrip.status, 400);

  const created = await api('/api/trips', {
    method: 'POST',
    headers: { Authorization: `Bearer ${authToken}` },
    body: JSON.stringify({
      destination: 'Kyoto, Japan',
      startDate: '2026-10-01',
      endDate: '2026-10-04',
      persons: 2,
      travelType: 'couple',
      budget: 'moderate',
      interests: ['culture', 'food'],
      itinerary: {
        days: [{ day: 'Day 1', date: '', location: 'Higashiyama', hotel: 'Kyoto Stay', places: [] }],
      },
    }),
  });
  assert.equal(created.status, 201);
  assert.equal(created.body.destination, 'Kyoto, Japan');
  assert.deepEqual(created.body.interests, ['culture', 'food']);
  createdTripId = created.body.id;

  const list = await api('/api/trips', {
    headers: { Authorization: `Bearer ${authToken}` },
  });
  assert.equal(list.status, 200);
  assert.equal(list.body.length, 1);

  const updated = await api(`/api/trips/${createdTripId}`, {
    method: 'PUT',
    headers: { Authorization: `Bearer ${authToken}` },
    body: JSON.stringify({ persons: 3 }),
  });
  assert.equal(updated.status, 200);
  assert.equal(updated.body.persons, 3);

  const share = await api(`/api/trips/${createdTripId}/share`, {
    method: 'POST',
    headers: { Authorization: `Bearer ${authToken}` },
  });
  assert.equal(share.status, 200);
  assert.ok(share.body.shareToken);
  shareToken = share.body.shareToken;

  const publicShared = await api(`/api/trips/shared/${shareToken}`);
  assert.equal(publicShared.status, 200);
  assert.equal(publicShared.body.destination, 'Kyoto, Japan');
  assert.equal(publicShared.body.userId, undefined);

  const missingShared = await api('/api/trips/shared/nonexistent-token');
  assert.equal(missingShared.status, 404);

  const deleted = await api(`/api/trips/${createdTripId}`, {
    method: 'DELETE',
    headers: { Authorization: `Bearer ${authToken}` },
  });
  assert.equal(deleted.status, 200);

  const afterDelete = await api(`/api/trips/${createdTripId}`, {
    headers: { Authorization: `Bearer ${authToken}` },
  });
  assert.equal(afterDelete.status, 404);
});

test('POST /api/contact validates and persists messages', async () => {
  const invalid = await api('/api/contact', {
    method: 'POST',
    body: JSON.stringify({ name: 'Alex', email: 'bad', message: '' }),
  });
  assert.equal(invalid.status, 400);

  const valid = await api('/api/contact', {
    method: 'POST',
    body: JSON.stringify({
      name: 'Alex',
      email: 'alex@example.com',
      subject: 'Trip feedback',
      message: 'Great route optimization!',
    }),
  });
  assert.equal(valid.status, 201);
  assert.ok(valid.body.id);
});

test('POST /api/ai/chat validates input and returns fallback 503 when keys are unconfigured', async () => {
  const empty = await api('/api/ai/chat', {
    method: 'POST',
    body: JSON.stringify({ messages: [] }),
  });
  assert.equal(empty.status, 400);

  const unconfigured = await api('/api/ai/chat', {
    method: 'POST',
    body: JSON.stringify({ messages: [{ role: 'user', content: 'Hello' }] }),
  });
  assert.equal(unconfigured.status, 503);
  assert.equal(unconfigured.body.fallback, true);
});
