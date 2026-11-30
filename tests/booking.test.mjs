import test from 'node:test';
import assert from 'node:assert/strict';
import { createBookingServer } from '../booking-server.mjs';
import { bookingCalendar } from '../booking/calendar.mjs';

const NOW = new Date('2026-12-01T08:00:00Z'); // Tuesday
async function start(options = {}) {
  const app = createBookingServer({ dbPath: ':memory:', now: () => NOW, emailConfig: { enabled: false }, rateLimit: 1000, ...options });
  await new Promise(r => app.server.listen(0, '127.0.0.1', r));
  const base = `http://127.0.0.1:${app.server.address().port}`;
  const call = (path, init = {}) => fetch(base + path, { ...init, headers: { 'Content-Type': 'application/json', ...(init.headers || {}) } });
  return { app, base, call, close: () => app.close() };
}
let n = 0;
const payload = (over = {}) => ({
  serviceId: 'personal', mode: 'phone', adviserId: 'any', date: '2026-12-03', time: '09:00', consent: true,
  idempotencyKey: `test-key-${String(++n).padStart(8, '0')}-abcdef`,
  client: { firstName: 'Thandi', lastName: 'Nkosi', email: 'thandi@example.com', phone: '082 123 4567', company: '' }, notes: '', ...over
});
const post = (t, body) => t.call('/api/bookings', { method: 'POST', body: JSON.stringify(body) });

test('config exposes services, advisers and no payment fields', async () => {
  const t = await start();
  try {
    const config = await (await t.call('/api/booking/config')).json();
    assert.ok(config.services.length >= 5 && config.advisers.length >= 1 && config.modes.length === 3);
    assert.equal(config.firstDate, '2026-12-02');
    assert.ok(!JSON.stringify(config).toLowerCase().includes('price'));
  } finally { await t.close(); }
});

test('books a slot without any payment and returns a reference and token', async () => {
  const t = await start();
  try {
    const res = await post(t, payload());
    assert.equal(res.status, 201);
    const data = await res.json();
    assert.match(data.booking.reference, /^FIN8-[0-9A-F]{10}$/);
    assert.equal(data.booking.status, 'confirmed');
    assert.ok(data.token.length > 20);
    assert.equal(data.emailStatus, 'unavailable');
  } finally { await t.close(); }
});

test('the same request key is idempotent; a changed body is rejected', async () => {
  const t = await start();
  try {
    const body = payload();
    const a = await post(t, body), b = await post(t, body);
    assert.equal(a.status, 201); assert.equal(b.status, 200);
    assert.equal((await a.json()).booking.id, (await b.json()).booking.id);
    const changed = await post(t, { ...body, time: '09:30' });
    assert.equal(changed.status, 409);
  } finally { await t.close(); }
});

test('a slot can never be double booked: 20 simultaneous requests for one adviser', async () => {
  const t = await start();
  try {
    const results = await Promise.all(Array.from({ length: 20 }, () => post(t, payload({ adviserId: 'dino' }))));
    const statuses = results.map(r => r.status);
    assert.equal(statuses.filter(s => s === 201).length, 1);
    assert.equal(statuses.filter(s => s === 409).length, 19);
  } finally { await t.close(); }
});

test('"any adviser" spreads across advisers, then reports the slot as full', async () => {
  const t = await start();
  try {
    const { advisers } = await (await t.call('/api/booking/config')).json();
    const got = new Set();
    for (let i = 0; i < advisers.length; i++) {
      const r = await post(t, payload({ time: '10:00' })); assert.equal(r.status, 201);
      got.add((await r.json()).booking.adviser.id);
    }
    assert.equal(got.size, advisers.length);
    assert.equal((await post(t, payload({ time: '10:00' }))).status, 409);
    const day = await (await t.call('/api/booking/availability?date=2026-12-03')).json();
    assert.equal(day.slots.find(s => s.time === '10:00').available, false);
    assert.equal(day.slots.find(s => s.time === '10:30').available, true);
  } finally { await t.close(); }
});

test('rejects closed days, past dates, off-grid times, missing consent and bad contact details', async () => {
  const t = await start();
  try {
    for (const over of [
      { date: '2026-12-06' },                       // Sunday
      { date: '2026-12-01' },                       // today (needs a day's notice)
      { time: '09:10' }, { time: '17:00' },
      { consent: false },
      { client: { ...payload().client, email: 'nope' } },
      { client: { ...payload().client, phone: 'abc' } },
      { serviceId: 'unknown' }, { mode: 'carrier-pigeon' }, { adviserId: 'ghost' }
    ]) assert.equal((await post(t, payload(over))).status, 400, JSON.stringify(over));
  } finally { await t.close(); }
});

test('cancelling needs the secret token and frees the slot', async () => {
  const t = await start();
  try {
    const { booking, token } = await (await post(t, payload({ adviserId: 'dino' }))).json();
    assert.equal((await t.call(`/api/bookings/${booking.id}?token=wrong`)).status, 404);
    assert.equal((await t.call(`/api/bookings/${booking.id}/cancel`, { method: 'POST', body: JSON.stringify({ token: 'wrong' }) })).status, 404);
    const cancelled = await t.call(`/api/bookings/${booking.id}/cancel`, { method: 'POST', body: JSON.stringify({ token }) });
    assert.equal((await cancelled.json()).booking.status, 'cancelled');
    assert.equal((await post(t, payload({ adviserId: 'dino' }))).status, 201);
  } finally { await t.close(); }
});

test('calendar file is a valid ICS in SAST for the booked time', async () => {
  const t = await start();
  try {
    const { booking, token } = await (await post(t, payload())).json();
    const res = await t.call(`/api/bookings/${booking.id}/calendar?token=${token}`);
    assert.equal(res.status, 200);
    const ics = await res.text();
    assert.match(ics, /BEGIN:VCALENDAR/); assert.match(ics, /DTSTART:20261203T070000Z/); assert.match(ics, /STATUS:CONFIRMED/);
    assert.equal(bookingCalendar(booking), ics);
  } finally { await t.close(); }
});

test('cross-site posts and oversized bodies are refused; unknown paths 404', async () => {
  const t = await start();
  try {
    const cross = await t.call('/api/bookings', { method: 'POST', headers: { 'Sec-Fetch-Site': 'cross-site' }, body: JSON.stringify(payload()) });
    assert.equal(cross.status, 403);
    const big = await t.call('/api/bookings', { method: 'POST', body: JSON.stringify({ notes: 'x'.repeat(20000) }) });
    assert.equal(big.status, 413);
    assert.equal((await t.call('/api/nope')).status, 404);
    assert.equal((await t.call('/booking-server.mjs')).status, 404);
    assert.equal((await fetch(t.base + '/moto/book.html')).status, 200);
    assert.equal((await fetch(t.base + '/moto/booking.js')).status, 200);
  } finally { await t.close(); }
});

test('sends client and adviser emails once when email is configured', async () => {
  const sent = [];
  const fetchImpl = async (url, init) => { sent.push(JSON.parse(init.body)); return { ok: true }; };
  const t = await start({ emailConfig: { enabled: true, key: 'k', from: 'FIN8 <b@example.com>', publicUrl: '' }, fetchImpl });
  try {
    await post(t, payload());
    for (let i = 0; i < 40 && sent.length < 2; i++) await new Promise(r => setTimeout(r, 25));
    assert.equal(sent.length, 2);
    assert.deepEqual(sent.flatMap(m => m.to).includes('thandi@example.com'), true);
  } finally { await t.close(); }
});
