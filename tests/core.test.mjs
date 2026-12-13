import test, { after, before } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import esbuild from 'esbuild';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const rootDir = path.resolve(__dirname, '..');
const outDir = path.join(os.tmpdir(), `manzil-unit-${process.pid}-${Date.now()}`);
const require = createRequire(import.meta.url);

let routing;
let tomtom;
let offline;

before(async () => {
  await esbuild.build({
    entryPoints: [
      path.join(rootDir, 'src/app/lib/routing.ts'),
      path.join(rootDir, 'src/app/config/tomtom.ts'),
      path.join(rootDir, 'src/app/lib/offline.ts'),
    ],
    outdir: outDir,
    outbase: path.join(rootDir, 'src/app'),
    bundle: true,
    platform: 'node',
    format: 'cjs',
    define: {
      'import.meta.env': '{}',
    },
  });

  routing = require(path.join(outDir, 'lib/routing.js'));
  tomtom = require(path.join(outDir, 'config/tomtom.js'));
  offline = require(path.join(outDir, 'lib/offline.js'));
});

after(() => {
  if (fs.existsSync(outDir)) {
    fs.rmSync(outDir, { recursive: true, force: true });
  }
});

test('hasTomTomKey returns false and falls back to OpenStreetMap when unset', () => {
  assert.equal(tomtom.hasTomTomKey(), false);
  const tileCfg = tomtom.getMapTileConfig();
  assert.match(tileCfg.url, /openstreetmap\.org/);
  assert.equal(tomtom.getTrafficTileUrl(), null);
});

test('haversineMeters computes accurate geographic distance', () => {
  const eiffel = { lat: 48.8584, lng: 2.2945 };
  const louvre = { lat: 48.8606, lng: 2.3376 };
  const dist = routing.haversineMeters(eiffel, louvre);
  assert.ok(dist > 2800 && dist < 3600, `Expected ~3.1km, got ${dist}m`);
});

test('optimizeStopOrder keeps start fixed and reduces backtracking distance', () => {
  const stops = [
    { id: '1', name: 'Start', lat: 0, lng: 0 },
    { id: '2', name: 'Far East', lat: 0, lng: 1.0 },
    { id: '3', name: 'Near Start', lat: 0, lng: 0.1 },
    { id: '4', name: 'Mid East', lat: 0, lng: 0.5 },
  ];

  const optimized = routing.optimizeStopOrder(stops);
  assert.equal(optimized[0].id, '1');
  assert.deepEqual(
    optimized.map((s) => s.id),
    ['1', '3', '4', '2']
  );
});

test('buildGoogleMapsRouteUrl builds single-stop and multi-stop URLs', () => {
  const single = routing.buildGoogleMapsRouteUrl([{ lat: 48.8584, lng: 2.2945 }]);
  assert.match(single, /maps\/search\/\?api=1&query=48\.8584,2\.2945/);

  const multi = routing.buildGoogleMapsRouteUrl([
    { lat: 48.8584, lng: 2.2945 },
    { lat: 48.8606, lng: 2.3376 },
    { lat: 48.853, lng: 2.3499 },
  ]);
  assert.match(multi, /maps\/dir\/\?/);
  assert.match(multi, /origin=48\.8584%2C2\.2945/);
  assert.match(multi, /waypoints=48\.8606%2C2\.3376/);
});

test('calculateOptimizedRoute falls back gracefully to offline-haversine when network is unavailable', async () => {
  const originalFetch = globalThis.fetch;
  globalThis.fetch = async () => {
    throw new Error('Network offline');
  };
  try {
    const result = await routing.calculateOptimizedRoute([
      { id: 'a', name: 'Stop A', lat: 28.6139, lng: 77.209 },
      { id: 'b', name: 'Stop B', lat: 28.5245, lng: 77.1855 },
      { id: 'c', name: 'Stop C', lat: 28.6129, lng: 77.2295 },
    ]);
    assert.ok(result);
    assert.equal(result.provider, 'offline-haversine');
    assert.equal(result.orderedStops.length, 3);
    assert.equal(result.legs.length, 2);
    assert.ok(result.totalDistanceMeters > 0);
  } finally {
    globalThis.fetch = originalFetch;
  }
});

test('offline storage helpers save, list, and delete trips cleanly', async () => {
  const store = new Map();
  globalThis.localStorage = {
    getItem: (k) => (store.has(k) ? store.get(k) : null),
    setItem: (k, v) => store.set(k, String(v)),
    removeItem: (k) => store.delete(k),
  };

  const pkg = await offline.saveTripOffline({
    id: 42,
    title: 'Jaipur Weekend',
    startDate: '2026-11-01',
    endDate: '2026-11-03',
    itinerary: [{ day: 'Day 1', places: [{ id: '1', name: 'Hawa Mahal' }] }],
  });

  assert.equal(pkg.id, '42');
  assert.equal(pkg.tilesCached, 0);
  assert.equal(offline.getOfflineTrips().length, 1);

  const remaining = offline.deleteOfflineTrip('42');
  assert.equal(remaining.length, 0);
});
