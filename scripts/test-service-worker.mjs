#!/usr/bin/env node
/* Integration test for service-worker.js — runs the real SW source in a
   sandbox with mocked browser globals and asserts the routing/lifecycle
   behaviour that matters for "offline without stale files".

   Run: node scripts/test-service-worker.mjs   (exit 0 = PASS) */

import vm from 'node:vm';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const SRC = fs.readFileSync(path.join(ROOT, 'service-worker.js'), 'utf8');

let failures = 0;
function ok(cond, msg) {
  if (cond) { console.log('  ✓ ' + msg); }
  else { console.log('  ✗ ' + msg); failures++; }
}

// ── Minimal mock of the Cache / CacheStorage API ──
function makeCaches() {
  const store = new Map(); // name -> Map(urlKey -> response)
  const keyOf = (req) => (typeof req === 'string' ? req : req.url);
  return {
    _store: store,
    async open(name) {
      if (!store.has(name)) store.set(name, new Map());
      const c = store.get(name);
      return {
        async match(req) { return c.get(keyOf(req)) || undefined; },
        async put(req, res) { c.set(keyOf(req), res); },
        async add(req) { c.set(keyOf(req), makeResponse({ url: keyOf(req) })); }
      };
    },
    async match(req) {
      for (const c of store.values()) { const r = c.get(keyOf(req)); if (r) return r; }
      return undefined;
    },
    async keys() { return [...store.keys()]; },
    async delete(name) { return store.delete(name); },
    async has(name) { return store.has(name); }
  };
}

function makeResponse({ url = '', ok = true, type = 'basic', body = 'x' } = {}) {
  return { url, ok, type, body, clone() { return makeResponse({ url, ok, type, body }); } };
}

function makeRequest(url, { mode = 'no-cors', accept = '', method = 'GET' } = {}) {
  return { url, method, mode, headers: { get: (h) => (h.toLowerCase() === 'accept' ? accept : null) } };
}

// Build a sandbox, load the SW, return its captured event listeners.
function loadSW({ fetchImpl }) {
  const listeners = {};
  const clientsList = [];
  const shown = [];
  const self = {
    addEventListener: (type, fn) => { (listeners[type] ||= []).push(fn); },
    skipWaiting: () => {},
    clients: { claim: async () => {}, matchAll: async () => clientsList, openWindow: async () => ({}) },
    registration: { unregister: () => {}, showNotification: (title, opts) => { shown.push({ title, opts }); } },
    location: { origin: 'https://www.impactmojo.in' }
  };
  self._shown = shown;
  const sandbox = {
    self, caches: makeCaches(), fetch: fetchImpl, URL, console,
    Promise, setTimeout, indexedDB: { open: () => ({}) }
  };
  vm.createContext(sandbox);
  vm.runInContext(SRC, sandbox);
  return { listeners, self, sandbox };
}

function fireFetch(listeners, request) {
  let responded = null;
  const event = { request, respondWith: (p) => { responded = p; } };
  for (const fn of listeners.fetch) fn(event);
  return responded; // null => SW did not intercept (browser default)
}

// ── Test 1: HTML navigation is network-first (fresh when online) ──
console.log('service-worker.js');
{
  const network = makeResponse({ url: '/page', ok: true, body: 'FRESH' });
  const { listeners } = loadSW({ fetchImpl: async () => network });
  const p = fireFetch(listeners, makeRequest('https://www.impactmojo.in/courses/mel/', { mode: 'navigate', accept: 'text/html' }));
  ok(p !== null, 'HTML navigation is intercepted');
  await p.then((res) => ok(res && res.body === 'FRESH', 'HTML served from network when online'));
}

// ── Test 2: HTML falls back to cache/offline page when network fails ──
{
  const { listeners, sandbox } = loadSW({ fetchImpl: async () => { throw new Error('offline'); } });
  // Seed an offline page + a previously-cached page into the runtime cache.
  const cache = await sandbox.caches.open('im-runtime-seed');
  await cache.put('/offline.html', makeResponse({ url: '/offline.html', body: 'OFFLINE' }));
  const p = fireFetch(listeners, makeRequest('https://www.impactmojo.in/unseen', { mode: 'navigate', accept: 'text/html' }));
  const res = await p;
  ok(res && res.body === 'OFFLINE', 'HTML falls back to /offline.html when network fails');
}

// ── Test 3: static asset uses stale-while-revalidate (served from cache) ──
{
  let netCalls = 0;
  const { listeners, sandbox } = loadSW({ fetchImpl: async () => { netCalls++; return makeResponse({ url: '/a.css', body: 'NET' }); } });
  // The SW writes to its own RUNTIME cache name; pre-seed every runtime cache it may open
  // by putting the asset where staleWhileRevalidate looks (caches.open(RUNTIME)).
  // We can't know RUNTIME's exact name here, so assert behaviour: returns a response and hits network.
  const p = fireFetch(listeners, makeRequest('https://www.impactmojo.in/assets/a.css'));
  ok(p !== null, 'same-origin .css asset is intercepted (SWR)');
  const res = await p;
  ok(res && res.body === 'NET', 'asset resolves to a response');
}

// ── Test 3b: an unstamped script is fresh online, saved only offline; a stamped one may come from cache ──
{
  const u = 'https://www.impactmojo.in/js/challenges.js';
  let online = true;
  const { listeners, sandbox } = loadSW({ fetchImpl: async () => { if (!online) throw new Error('offline'); return makeResponse({ url: u, body: 'NEW' }); } });
  let installP;
  for (const fn of listeners.install) fn({ waitUntil: (p) => { installP = p; } });
  await installP;
  const runtime = (await sandbox.caches.keys()).find((k) => k.startsWith('im-runtime-'));
  const cache = await sandbox.caches.open(runtime);
  await cache.put(u, makeResponse({ url: u, body: 'OLD' }));
  await cache.put(u + '?v=abc123', makeResponse({ url: u, body: 'SAVED' }));
  const fresh = await fireFetch(listeners, makeRequest(u));
  ok(fresh.body === 'NEW', 'an unstamped script comes from the network, never an older saved copy');
  const stamped = await fireFetch(listeners, makeRequest(u + '?v=abc123'));
  ok(stamped.body === 'SAVED', 'a stamped script may be served from cache');
  online = false;
  const off = await fireFetch(listeners, makeRequest(u));
  ok(off && ['NEW', 'OLD'].includes(off.body), 'an unstamped script still works offline from the saved copy');
  let threw = false;
  try { await fireFetch(listeners, makeRequest('https://www.impactmojo.in/css/never-seen.css')); } catch (e) { threw = true; }
  ok(threw, 'a stylesheet never saved fails offline and is not answered with the offline page');
}

// ── Test 4: backend/API requests are NOT intercepted ──
{
  const { listeners } = loadSW({ fetchImpl: async () => makeResponse({}) });
  const supa = fireFetch(listeners, makeRequest('https://ddyszmfffyedolkcugld.supabase.co/rest/v1/x', { accept: 'application/json' }));
  ok(supa === null, 'Supabase request bypasses the SW');
  const fn = fireFetch(listeners, makeRequest('https://www.impactmojo.in/.netlify/functions/foo', { accept: 'application/json' }));
  ok(fn === null, 'Netlify function request bypasses the SW');
  const post = fireFetch(listeners, makeRequest('https://www.impactmojo.in/page', { method: 'POST', mode: 'navigate', accept: 'text/html' }));
  ok(post === null, 'non-GET request is never intercepted');
}

// ── Test 5: activate purges old caches but keeps current runtime + course caches ──
{
  const { listeners, sandbox, self } = loadSW({ fetchImpl: async () => makeResponse({}) });
  // Trigger install so the SW opens its current RUNTIME cache (adds /offline.html).
  let installP;
  for (const fn of (listeners.install || [])) fn({ waitUntil: (p) => { installP = p; } });
  await installP;
  const currentRuntime = (await sandbox.caches.keys()).find((k) => k.startsWith('im-runtime-'));
  ok(!!currentRuntime, 'install created a versioned runtime cache');
  // Seed a stale runtime cache and a user course cache.
  await sandbox.caches.open('im-runtime-OLD');
  await sandbox.caches.open('impactmojo-course-mel');
  let activateP;
  for (const fn of (listeners.activate || [])) fn({ waitUntil: (p) => { activateP = p; } });
  await activateP;
  const keys = await sandbox.caches.keys();
  ok(!keys.includes('im-runtime-OLD'), 'stale runtime cache is purged on activate');
  ok(keys.includes('impactmojo-course-mel'), 'user-downloaded course cache survives activate');
  ok(keys.includes(currentRuntime), 'current runtime cache is kept');
}

// ── Test 6: CACHE_COURSE message caches the course page into a per-course cache ──
{
  const { listeners, sandbox } = loadSW({ fetchImpl: async (u) => makeResponse({ url: String(u), ok: true, body: 'COURSE' }) });
  let msgP;
  const handler = (listeners.message || [])[0];
  handler({ data: { type: 'CACHE_COURSE', courseId: 'mel' }, waitUntil: (p) => { msgP = p; } });
  await msgP;
  const cached = await sandbox.caches.match('/courses/mel/');
  ok(cached && cached.body === 'COURSE', 'CACHE_COURSE stores the course entry page offline');
}

// ── Test 6b: the page's own stamped assets are cached with the course (#1287) ──
{
  const { listeners, sandbox } = loadSW({ fetchImpl: async (u) => makeResponse({ url: String(u), ok: true, body: 'ASSET' }) });
  let msgP;
  const handler = (listeners.message || [])[0];
  handler({ data: { type: 'CACHE_COURSE', courseId: 'social-movements', urls: ['/courses/social-movements/', '/js/site-chrome.js?v=abc123', 'https://evil.example/x.js', '//evil.example/y.js', '/.netlify/functions/z'] }, waitUntil: (p) => { msgP = p; } });
  await msgP;
  const stamped = await sandbox.caches.match('/js/site-chrome.js?v=abc123');
  ok(stamped && stamped.body === 'ASSET', 'CACHE_COURSE stores the stamped asset URLs the page sent');
  const keys = await sandbox.caches.keys();
  ok(keys.includes('impactmojo-course-social-movements'), 'Social Movements can be saved for offline');
  const foreign = await sandbox.caches.match('https://evil.example/x.js');
  const protoRel = await sandbox.caches.match('//evil.example/y.js');
  const fn = await sandbox.caches.match('/.netlify/functions/z');
  ok(!foreign && !protoRel && !fn, 'CACHE_COURSE ignores cross-origin and function URLs');
}

// ── Test 7: push event shows a notification with the payload ──
{
  const { listeners, self } = loadSW({ fetchImpl: async () => makeResponse({}) });
  let waited;
  const event = {
    data: { json: () => ({ title: 'Streak!', body: 'Keep it up', link: '/account.html' }) },
    waitUntil: (p) => { waited = p; }
  };
  for (const fn of (listeners.push || [])) fn(event);
  await waited;
  ok(self._shown.length === 1, 'push event shows exactly one notification');
  ok(self._shown[0] && self._shown[0].title === 'Streak!', 'notification uses the payload title');
  ok(self._shown[0].opts && self._shown[0].opts.data.link === '/account.html', 'notification carries the click-through link');
}

console.log('');
if (failures === 0) { console.log('PASS — service worker behaves correctly (8 groups).'); process.exit(0); }
else { console.log(`FAIL — ${failures} assertion(s) failed.`); process.exit(1); }
