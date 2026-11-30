/* Fin8 booking demo: an in-browser stand-in for the booking API.
   Used where the real booking service isn't deployed (e.g. a static preview),
   so the full flow can be shown. Nothing leaves the visitor's browser: demo
   bookings live in localStorage, no one is emailed, and Fin8 receives nothing. */
import { SERVICES, ADVISERS, MODES, SCHEDULE, todayLocal, addDays, isDateString, isBookableSlot, slotTimesFor, formatDateLong } from './booking-data.js';

const STORE = 'fin8-booking-demo';
const fail = (message, status = 400, code = 'VALIDATION_ERROR') => { throw Object.assign(new Error(message), { status, code }); };
const load = () => { try { return JSON.parse(localStorage.getItem(STORE)) || []; } catch { return []; } };
const save = list => { try { localStorage.setItem(STORE, JSON.stringify(list)); } catch { /* private mode: keep in memory only */ } };
const randomHex = n => Array.from(crypto.getRandomValues(new Uint8Array(n)), b => b.toString(16).padStart(2, '0')).join('');

// Pretend about a quarter of each adviser's slots are already booked, the same way on every visit.
function seededTaken(adviserId, date, time) {
  let hash = 2166136261;
  for (const ch of `${adviserId}|${date}|${time}`) { hash ^= ch.charCodeAt(0); hash = Math.imul(hash, 16777619); }
  return (hash >>> 0) % 4 === 0;
}
const active = () => load().filter(b => b.status === 'confirmed');
const isTaken = (adviserId, date, time) => seededTaken(adviserId, date, time) || active().some(b => b.adviserId === adviserId && b.date === date && b.time === time);

function advisersFor(value = 'any') {
  if (value === 'any') return ADVISERS;
  const adviser = ADVISERS.find(a => a.id === value);
  if (!adviser) fail('Please choose a valid adviser.');
  return [adviser];
}
function config() {
  const today = todayLocal();
  return { services: SERVICES, advisers: ADVISERS, modes: MODES, schedule: SCHEDULE, today,
    firstDate: addDays(today, SCHEDULE.minDaysAhead), lastDate: addDays(today, SCHEDULE.bookingWindowDays), emailEnabled: false, demo: true };
}
function slots(date, adviser) {
  if (!isDateString(date)) fail('Please use a valid date.');
  const choices = advisersFor(adviser);
  return slotTimesFor(date).map(time => ({ time, available: isBookableSlot(date, time) && choices.some(a => !isTaken(a.id, date, time)) }));
}
function availability(params) {
  const adviser = params.get('adviser') || 'any', date = params.get('date');
  if (date) return { date, slots: slots(date, adviser) };
  const from = params.get('from') || config().firstDate, days = Number(params.get('days') || 7);
  if (!isDateString(from) || !Number.isInteger(days) || days < 1 || days > SCHEDULE.bookingWindowDays + 1) fail('Please choose a valid date range.');
  const openCounts = {};
  for (let i = 0; i < days; i++) { const day = addDays(from, i); openCounts[day] = slots(day, adviser).filter(s => s.available).length; }
  return { from, openCounts };
}
function publicBooking(b) {
  return { id: b.id, reference: b.reference, status: b.status, serviceId: b.serviceId,
    serviceName: SERVICES.find(s => s.id === b.serviceId)?.name || b.serviceId, mode: b.mode, date: b.date, time: b.time,
    durationMinutes: SCHEDULE.slotMinutes, adviser: ADVISERS.find(a => a.id === b.adviserId), client: b.client, notes: b.notes,
    createdAt: b.createdAt, cancelledAt: b.cancelledAt || null };
}
function create(input) {
  if (!SERVICES.some(s => s.id === input.serviceId)) fail('Please choose an area of interest.');
  if (!MODES.some(m => m.id === input.mode)) fail('Please choose a consultation type.');
  if (!isBookableSlot(input.date, input.time)) fail('Please choose an available future date and time.');
  if (input.consent !== true) fail('Please accept the contact and privacy statement.');
  const list = load(), previous = list.find(b => b.idempotencyKey === input.idempotencyKey);
  if (previous) return { booking: publicBooking(previous), token: previous.token, emailStatus: 'unavailable' };
  const loads = id => list.filter(b => b.status === 'confirmed' && b.adviserId === id && b.date === input.date).length;
  const chosen = advisersFor(input.adviserId).filter(a => !isTaken(a.id, input.date, input.time)).sort((a, b) => loads(a.id) - loads(b.id))[0];
  if (!chosen) fail('That time was just booked. Please choose another available time.', 409, 'SLOT_TAKEN');
  const record = { id: crypto.randomUUID ? crypto.randomUUID() : randomHex(16), token: randomHex(24),
    reference: `FIN8-DEMO-${randomHex(3).toUpperCase()}`, status: 'confirmed', serviceId: input.serviceId, mode: input.mode,
    adviserId: chosen.id, date: input.date, time: input.time, client: input.client, notes: input.notes || '',
    createdAt: new Date().toISOString(), idempotencyKey: input.idempotencyKey };
  save([...list, record]);
  return { booking: publicBooking(record), token: record.token, emailStatus: 'unavailable' };
}
function find(id, token) {
  const record = load().find(b => b.id === id && b.token === token);
  if (!record) fail('Booking not found.', 404, 'NOT_FOUND');
  return record;
}

/** Answers a booking API request the way the real server does. */
export async function demoApi(path, options = {}) {
  await new Promise(resolve => setTimeout(resolve, 250)); // feel like a network round trip
  const url = new URL(path, location.origin), method = (options.method || 'GET').toUpperCase();
  const body = options.body ? JSON.parse(options.body) : {};
  if (url.pathname === '/api/booking/config') return config();
  if (url.pathname === '/api/booking/availability') return availability(url.searchParams);
  if (url.pathname === '/api/bookings' && method === 'POST') return create(body);
  const match = url.pathname.match(/^\/api\/bookings\/([a-zA-Z0-9-]+)(\/cancel)?$/);
  if (match && match[2] && method === 'POST') {
    const list = load(), record = list.find(b => b.id === match[1] && b.token === body.token);
    if (!record) fail('Booking not found.', 404, 'NOT_FOUND');
    if (record.status === 'confirmed') { record.status = 'cancelled'; record.cancelledAt = new Date().toISOString(); save(list); }
    return { booking: publicBooking(record), emailStatus: 'unavailable' };
  }
  if (match && !match[2]) return { booking: publicBooking(find(match[1], url.searchParams.get('token'))), emailStatus: 'unavailable' };
  fail('Not found.', 404, 'NOT_FOUND');
}

/* Calendar file, built in the browser (same content as booking/calendar.mjs). */
const escapeICS = value => String(value ?? '').replaceAll('\\', '\\\\').replaceAll('\n', '\\n').replaceAll(';', '\\;').replaceAll(',', '\\,').replaceAll('\r', '');
const stamp = date => new Date(date).toISOString().replace(/[-:]/g, '').replace(/\.\d{3}Z$/, 'Z');
const encoder = new TextEncoder();
function fold(line) {
  const lines = []; let current = '';
  for (const ch of line) { if (encoder.encode(current + ch).length > 73) { lines.push(current); current = ' ' + ch; } else current += ch; }
  lines.push(current); return lines.join('\r\n');
}
export function demoCalendarUrl(booking) {
  const start = new Date(`${booking.date}T${booking.time}:00+02:00`), end = new Date(start.getTime() + booking.durationMinutes * 60000);
  const mode = MODES.find(m => m.id === booking.mode), a = booking.adviser;
  const location = booking.mode === 'in-person' ? 'Meeting location to be confirmed with your adviser' : mode?.name || 'FIN8 consultation';
  const description = ['DEMO BOOKING: not sent to Fin8.', `Reference: ${booking.reference}`, `${booking.serviceName} with ${a.name}`,
    `${formatDateLong(booking.date)} at ${booking.time} SAST`, mode?.summary].filter(Boolean).join('\n');
  const ics = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//FIN8//Consultation Bookings Demo//EN', 'CALSCALE:GREGORIAN', 'METHOD:PUBLISH', 'BEGIN:VEVENT',
    `UID:${booking.id}@demo.fin8.co.za`, `DTSTAMP:${stamp(booking.createdAt)}`, `DTSTART:${stamp(start)}`, `DTEND:${stamp(end)}`,
    `SUMMARY:${escapeICS(`FIN8 consultation (demo) · ${booking.serviceName}`)}`, `DESCRIPTION:${escapeICS(description)}`, `LOCATION:${escapeICS(location)}`,
    `STATUS:${booking.status === 'cancelled' ? 'CANCELLED' : 'CONFIRMED'}`, 'END:VEVENT', 'END:VCALENDAR', ''].map(fold).join('\r\n');
  return URL.createObjectURL(new Blob([ics], { type: 'text/calendar' }));
}
