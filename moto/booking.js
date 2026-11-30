/* Fin8 booking flow: interest → consultation → date & time → details. No payment step. */
import { formatDateLong, addDays } from './booking-data.js';
import { demoApi, demoCalendarUrl } from './booking-demo.js';

const IS_LOCAL = ['localhost', '127.0.0.1', ''].includes(location.hostname);
// Demo mode: used when the booking service isn't deployed here (static preview), or forced with ?demo.
let demo = new URLSearchParams(location.search).has('demo');

const STEPS = ['Your interest', 'Consultation', 'Date & time', 'Your details'];
const ICONS = {
  search: '<circle cx="11" cy="11" r="7"/><path d="m20 20-4-4"/>',
  phone: '<path d="M5 4h4l2 5-2.5 1.5a11 11 0 0 0 5 5L15 13l5 2v4a2 2 0 0 1-2 2A16 16 0 0 1 3 6a2 2 0 0 1 2-2z"/>',
  video: '<rect x="3" y="6" width="13" height="12" rx="2"/><path d="m16 10 5-3v10l-5-3"/>',
  'in-person': '<path d="M12 21s7-6.2 7-11a7 7 0 1 0-14 0c0 4.8 7 11 7 11z"/><circle cx="12" cy="10" r="2.5"/>',
  shield: '<path d="M12 3 5 6v6c0 4.5 3 7.5 7 9 4-1.5 7-4.5 7-9V6z"/>',
  personal: '<path d="M4 20v-1a5 5 0 0 1 5-5h6a5 5 0 0 1 5 5v1"/><circle cx="12" cy="8" r="4"/>',
  business: '<rect x="4" y="7" width="16" height="13" rx="2"/><path d="M9 7V5a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1v2"/>',
  opportunity: '<path d="M12 3v18M3 12h18"/><circle cx="12" cy="12" r="9"/>',
  guidance: '<circle cx="12" cy="12" r="9"/><path d="M9.5 9.5a2.5 2.5 0 1 1 3.5 2.300c-.7.4-1 .9-1 1.7M12 17h.01"/>',
  check: '<path d="m5 12 5 5 9-10"/>',
  left: '<path d="m15 5-7 7 7 7"/>',
  right: '<path d="m9 5 7 7-7 7"/>',
  globe: '<circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3a14 14 0 0 1 0 18M12 3a14 14 0 0 0 0 18"/>'
};
const CATEGORY_ICON = { Personal: 'personal', Business: 'business', Opportunities: 'opportunity', Guidance: 'guidance' };

const ns = 'http://www.w3.org/2000/svg';
function icon(name) {
  const svg = document.createElementNS(ns, 'svg');
  svg.setAttribute('viewBox', '0 0 24 24');
  svg.setAttribute('fill', 'none');
  svg.setAttribute('stroke', 'currentColor');
  svg.setAttribute('stroke-width', '1.5');
  svg.setAttribute('stroke-linecap', 'round');
  svg.setAttribute('stroke-linejoin', 'round');
  svg.setAttribute('aria-hidden', 'true');
  svg.innerHTML = ICONS[name] || ''; // static trusted markup only
  return svg;
}
function h(tag, attrs = {}, ...children) {
  const el = document.createElement(tag);
  for (const [key, value] of Object.entries(attrs)) {
    if (value === false || value == null) continue;
    if (key === 'class') el.className = value;
    else if (key.startsWith('on')) el.addEventListener(key.slice(2), value);
    else el.setAttribute(key, value === true ? '' : value);
  }
  for (const child of children.flat()) {
    if (child == null || child === false) continue;
    el.append(child instanceof Node ? child : document.createTextNode(String(child)));
  }
  return el;
}

const $panel = document.getElementById('booking-panel');
const $summary = document.getElementById('booking-summary');
const $steps = document.getElementById('booking-steps');
const $flow = document.getElementById('booking-flow');
const $result = document.getElementById('booking-result');

const state = {
  config: null, step: 0, max: 0,
  serviceId: '', mode: '', adviserId: 'any', query: '',
  weekStart: null, openCounts: {}, date: '', slots: null,
  client: { firstName: '', lastName: '', email: '', phone: '', company: '' }, notes: '', consent: false,
  submitting: false, error: '', loadingWeek: false, loadingSlots: false, slotError: ''
};

const KEY_STORE = 'fin8-booking-key';
function newKey() {
  const bytes = crypto.getRandomValues(new Uint8Array(18));
  return Array.from(bytes, b => b.toString(16).padStart(2, '0')).join('');
}
function idempotencyKey() {
  let key = sessionStorage.getItem(KEY_STORE);
  if (!key) { key = newKey(); sessionStorage.setItem(KEY_STORE, key); }
  return key;
}

async function api(path, options) {
  if (demo) return demoApi(path, options);
  let response;
  try { response = await fetch(path, { cache: 'no-store', ...options }); }
  catch { throw Object.assign(new Error('We couldn’t reach the booking service. Please check your connection and try again.'), { code: 'NETWORK' }); }
  const data = await response.json().catch(() => null);
  if (data === null) {
    const missing = response.status === 404 || response.status === 405;
    throw Object.assign(new Error(missing && IS_LOCAL
      ? 'The booking service isn’t running on this address. Start it with “npm start” and open http://127.0.0.1:4173/moto/book.html.'
      : missing ? 'Online booking is temporarily unavailable.' : 'Something went wrong. Please try again.'), { code: 'NO_API', status: response.status });
  }
  if (!response.ok) throw Object.assign(new Error(data.error || 'Something went wrong. Please try again.'), { code: data.code, status: response.status });
  return data;
}

const service = () => state.config.services.find(s => s.id === state.serviceId);
const modeInfo = () => state.config.modes.find(m => m.id === state.mode);
const adviserInfo = () => state.config.advisers.find(a => a.id === state.adviserId);
const timeLabel = t => t;
function dayParts(date) {
  const d = new Date(`${date}T12:00:00+02:00`);
  const f = o => new Intl.DateTimeFormat('en-ZA', { timeZone: 'Africa/Johannesburg', ...o }).format(d);
  return { weekday: f({ weekday: 'short' }), day: f({ day: 'numeric' }), month: f({ month: 'short' }) };
}

/* ---------- progress + summary ---------- */
function renderProgress() {
  $steps.replaceChildren(...STEPS.map((label, i) => {
    const done = i < state.step, current = i === state.step;
    const button = h('button', {
      type: 'button', disabled: i > state.max || state.submitting,
      'aria-current': current ? 'step' : false,
      onclick: () => goTo(i)
    }, h('span', { class: 'booking-step-number' }, done ? icon('check') : String(i + 1)), h('span', {}, label));
    return h('li', { class: `booking-step${done ? ' is-done' : ''}${current ? ' is-current' : ''}` }, button);
  }));
}
function row(label, value) { return h('div', { class: 'booking-summary-row' }, h('span', {}, label), h('strong', {}, value)); }
function renderSummary() {
  const s = state.serviceId ? service() : null;
  const hasAny = s || state.mode || state.date;
  const body = h('div', { class: 'booking-summary-body' },
    h('span', { class: 'booking-summary-tag' }, 'Free consultation · No payment'),
    h('h3', { class: 'booking-summary-title' }, s ? s.name : 'Your consultation'),
    state.mode ? row('Format', modeInfo().name) : null,
    row('Adviser', state.adviserId === 'any' ? 'First available' : adviserInfo().name),
    state.date ? row('Date', formatDateLong(state.date)) : null,
    state.date && state.slots?.selected ? row('Time', `${timeLabel(state.slots.selected)} SAST`) : null,
    !hasAny ? h('p', { class: 'booking-summary-note' }, 'Choose what you’d like to talk about to begin. It takes about two minutes and costs nothing.') : null,
    h('p', { class: 'booking-summary-note' }, 'Questions? ', h('a', { href: 'mailto:Info@fin8.co.za' }, 'Info@fin8.co.za')),
    h('div', { class: 'booking-summary-brand' }, h('img', { src: 'assets/fin8-white.svg', alt: 'FIN8', width: 105, height: 34 }), h('span', {}, 'Independent. Personal.'))
  );
  const details = h('details', { class: 'booking-summary-details', open: window.matchMedia('(min-width:851px)').matches },
    h('summary', {}, 'YOUR CONSULTATION', h('span', {}, `Step ${state.step + 1} of 4`)), body);
  $summary.replaceChildren(details);
}

/* ---------- shared bits ---------- */
function heading(eyebrow, title, text) {
  return h('div', { class: 'booking-panel-heading' }, h('p', { class: 'booking-eyebrow' }, eyebrow), h('h2', { id: 'booking-step-title', tabindex: '-1' }, title), text ? h('p', {}, text) : null);
}
function actions(back, next) { return h('div', { class: 'booking-actions' }, back, next); }
function backButton() {
  return h('button', { type: 'button', class: 'booking-button booking-button-secondary', onclick: () => goTo(state.step - 1) }, icon('left'), 'Back');
}
function nextButton(label, enabled, handler, type = 'button') {
  return h('button', { type, class: 'booking-button', disabled: !enabled || state.submitting, onclick: handler }, label, type === 'button' ? icon('right') : null);
}
function notice(message, info = false) {
  return message ? h('div', { class: `booking-notice${info ? ' booking-notice--info' : ''}`, role: info ? 'status' : 'alert' }, h('p', {}, message)) : null;
}

/* ---------- step 1: interest ---------- */
function viewInterest() {
  const query = state.query.trim().toLowerCase();
  const list = state.config.services.filter(s => !query || `${s.name} ${s.summary} ${s.category}`.toLowerCase().includes(query));
  const grid = h('fieldset', { class: 'booking-options' }, h('legend', { class: 'booking-sr-only' }, 'Area of interest'),
    list.length ? list.map(s => h('label', { class: 'booking-option' },
      h('input', { class: 'booking-radio', type: 'radio', name: 'service', value: s.id, checked: s.id === state.serviceId, onchange: () => { state.serviceId = s.id; renderSummary(); renderStep(false); } }),
      h('span', { class: 'booking-option-body' },
        h('span', { class: 'booking-option-icon' }, icon(CATEGORY_ICON[s.category] || 'guidance')),
        h('span', { class: 'booking-option-text' }, h('strong', {}, s.name), h('small', {}, s.summary)),
        h('span', { class: 'booking-option-check' })))) : h('p', { class: 'booking-empty' }, 'Nothing matches that search. Try “Something else / not sure” and we’ll help.'));
  const input = h('input', { type: 'search', placeholder: 'Search, e.g. business, health, life…', value: state.query, 'aria-label': 'Search areas of interest',
    oninput: e => { state.query = e.target.value; const pos = e.target.selectionStart; renderStep(false); const el = $panel.querySelector('input[type=search]'); el?.focus(); el?.setSelectionRange(pos, pos); } });
  return [
    heading('STEP 1 OF 4', 'What would you like to talk about?', 'Choose the area closest to what you need. Your adviser will take it from there.'),
    h('div', { class: 'booking-search' }, icon('search'), input), grid,
    actions(null, nextButton('Continue', Boolean(state.serviceId), () => goTo(1)))
  ];
}

/* ---------- step 2: consultation + adviser ---------- */
function viewConsultation() {
  const modes = h('fieldset', { class: 'booking-options booking-mode-options' }, h('legend', { class: 'booking-sr-only' }, 'Consultation type'),
    state.config.modes.map(m => h('label', { class: 'booking-option' },
      h('input', { class: 'booking-radio', type: 'radio', name: 'mode', value: m.id, checked: m.id === state.mode, onchange: () => { state.mode = m.id; renderSummary(); renderStep(false); } }),
      h('span', { class: 'booking-option-body' },
        h('span', { class: 'booking-option-icon' }, icon(m.id)),
        h('span', { class: 'booking-option-text' }, h('strong', {}, m.name), h('small', {}, m.summary)),
        h('span', { class: 'booking-option-check' })))));
  const select = h('select', { id: 'booking-adviser', onchange: e => { state.adviserId = e.target.value; resetSchedule(); renderSummary(); } },
    h('option', { value: 'any', selected: state.adviserId === 'any' }, 'First available adviser'),
    state.config.advisers.map(a => h('option', { value: a.id, selected: a.id === state.adviserId }, a.name)));
  const mini = state.adviserId !== 'any' ? (() => { const a = adviserInfo(); return h('div', { class: 'booking-adviser-mini' }, h('img', { src: a.image, alt: '', width: 42, height: 42 }), h('div', {}, h('strong', {}, a.name), h('small', {}, a.email))); })() : null;
  return [
    heading('STEP 2 OF 4', 'How would you like to meet?', 'Pick the format that suits you. All consultations are free and last 30 minutes.'),
    modes,
    h('div', { class: 'booking-adviser-field' }, h('label', { for: 'booking-adviser' }, 'Prefer a particular adviser? (optional)'), select, mini),
    actions(backButton(), nextButton('Continue', Boolean(state.mode), () => goTo(2)))
  ];
}

/* ---------- step 3: date & time ---------- */
function resetSchedule() { state.weekStart = null; state.openCounts = {}; state.date = ''; state.slots = null; state.slotError = ''; if (state.step === 2) renderStep(false); }
async function loadWeek(from) {
  state.weekStart = from; state.loadingWeek = true; state.slotError = '';
  renderStep(false);
  try {
    const data = await api(`/api/booking/availability?from=${from}&days=7&adviser=${encodeURIComponent(state.adviserId)}`);
    if (state.weekStart !== from) return;
    state.openCounts = data.openCounts;
  } catch (e) { state.slotError = e.message; state.openCounts = {}; }
  state.loadingWeek = false; renderStep(false);
}
async function pickDate(date) {
  state.date = date; state.slots = null; state.loadingSlots = true; state.slotError = '';
  renderSummary(); renderStep(false);
  try {
    const data = await api(`/api/booking/availability?date=${date}&adviser=${encodeURIComponent(state.adviserId)}`);
    if (state.date !== date) return;
    state.slots = { list: data.slots, selected: '' };
  } catch (e) { state.slotError = e.message; }
  state.loadingSlots = false; renderSummary(); renderStep(false);
}
function viewDateTime() {
  const cfg = state.config;
  if (!state.weekStart) { state.weekStart = cfg.firstDate; queueMicrotask(() => loadWeek(cfg.firstDate)); }
  const start = state.weekStart;
  const canPrev = start > cfg.firstDate, canNext = addDays(start, 7) <= cfg.lastDate;
  const first = dayParts(start), last = dayParts(addDays(start, 6));
  const head = h('div', { class: 'booking-date-head' },
    h('h3', {}, `${first.day} ${first.month} – ${last.day} ${last.month}`),
    h('div', { class: 'booking-week-controls' },
      h('button', { type: 'button', 'aria-label': 'Previous week', disabled: !canPrev || state.loadingWeek, onclick: () => loadWeek(addDays(start, -7) < cfg.firstDate ? cfg.firstDate : addDays(start, -7)) }, icon('left')),
      h('button', { type: 'button', 'aria-label': 'Next week', disabled: !canNext || state.loadingWeek, onclick: () => loadWeek(addDays(start, 7)) }, icon('right'))));
  const days = h('div', { class: 'booking-days', role: 'group', 'aria-label': 'Choose a day' },
    Array.from({ length: 7 }, (_, i) => {
      const date = addDays(start, i), p = dayParts(date), open = state.openCounts[date] ?? 0;
      const outside = date < cfg.firstDate || date > cfg.lastDate;
      return h('button', { type: 'button', class: 'booking-day', 'aria-pressed': String(date === state.date), disabled: state.loadingWeek || outside || open === 0, 'aria-label': `${formatDateLong(date)}, ${open} times available`, onclick: () => pickDate(date) },
        h('small', {}, p.weekday), h('strong', {}, p.day), h('span', {}, state.loadingWeek ? '…' : open ? `${open} open` : 'Closed'));
    }));
  let slotArea = null;
  if (state.loadingSlots) slotArea = h('div', { class: 'booking-loading', role: 'status' }, 'Finding available times…');
  else if (state.slots) {
    const free = state.slots.list.filter(s => s.available);
    const group = (title, items) => items.length ? h('div', { class: 'booking-slots-group' }, h('h3', {}, title),
      h('div', { class: 'booking-slots-grid' }, items.map(s => h('button', { type: 'button', class: 'booking-slot', disabled: !s.available, 'aria-pressed': String(s.time === state.slots.selected),
        onclick: () => { state.slots.selected = s.time; renderSummary(); renderStep(false); } }, s.time)))) : null;
    slotArea = free.length
      ? [group('Morning', state.slots.list.filter(s => s.time < '12:00')), group('Afternoon', state.slots.list.filter(s => s.time >= '12:00'))]
      : h('p', { class: 'booking-empty' }, 'That day is fully booked. Please choose another day.');
  } else if (!state.loadingWeek) slotArea = h('p', { class: 'booking-empty' }, 'Choose a day to see available times.');
  return [
    heading('STEP 3 OF 4', 'Choose a date and time.', 'Pick a day, then a time that suits you.'),
    notice(state.slotError), head, days, slotArea,
    h('p', { class: 'booking-timezone' }, icon('globe'), 'All times are South African Standard Time (SAST).'),
    actions(backButton(), nextButton('Continue', Boolean(state.slots?.selected), () => goTo(3)))
  ];
}

/* ---------- step 4: details ---------- */
const FIELDS = [
  ['firstName', 'First name', 'given-name', 'text', true], ['lastName', 'Last name', 'family-name', 'text', true],
  ['email', 'Email address', 'email', 'email', true], ['phone', 'Mobile number', 'tel', 'tel', true],
  ['company', 'Company (optional)', 'organization', 'text', false]
];
function validateDetails() {
  const errors = {}, c = state.client;
  if (!c.firstName.trim()) errors.firstName = 'Please enter your first name.';
  if (!c.lastName.trim()) errors.lastName = 'Please enter your last name.';
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(c.email.trim())) errors.email = 'Please enter a valid email address.';
  const digits = c.phone.replace(/\D/g, '');
  if (!/^[+\d\s().-]+$/.test(c.phone) || digits.length < 9 || digits.length > 15) errors.phone = 'Please enter a valid mobile number.';
  if (!state.consent) errors.consent = 'Please accept the privacy statement to continue.';
  return errors;
}
function clearError(el) {
  el.removeAttribute('aria-invalid');
  const id = el.getAttribute('aria-describedby');
  if (id) { document.getElementById(id)?.remove(); el.removeAttribute('aria-describedby'); }
}
function viewDetails(errors = {}) {
  const fields = FIELDS.map(([key, label, auto, type, required]) => {
    const id = `bk-${key}`;
    return h('div', { class: `booking-field${key === 'company' ? ' booking-full-span' : ''}` },
      h('label', { for: id }, label),
      h('input', { id, name: key, type, autocomplete: auto, required, value: state.client[key], maxlength: key === 'email' ? 254 : 150,
        'aria-invalid': errors[key] ? 'true' : false, 'aria-describedby': errors[key] ? `${id}-err` : false,
        oninput: e => { state.client[key] = e.target.value; clearError(e.target); } }),
      errors[key] ? h('p', { class: 'booking-error-field', id: `${id}-err` }, errors[key]) : null);
  });
  const notes = h('div', { class: 'booking-field booking-full-span' }, h('label', { for: 'bk-notes' }, 'Anything we should know? (optional)'),
    h('textarea', { id: 'bk-notes', maxlength: 1500, placeholder: 'A few words about what you’d like to cover.', oninput: e => { state.notes = e.target.value; } }, state.notes));
  const consent = h('label', { class: 'booking-consent' },
    h('input', { type: 'checkbox', checked: state.consent, 'aria-invalid': errors.consent ? 'true' : false, onchange: e => { state.consent = e.target.checked; clearError(e.target); document.getElementById('bk-consent-err')?.remove(); } }),
    h('span', {}, 'I agree that FIN8 may contact me about this consultation, and I’ve read the ', h('a', { href: 'https://fin8.co.za/wp-content/uploads/2025/08/POPIA-Privacy-Statement.pdf', target: '_blank', rel: 'noopener' }, 'privacy statement'), '.'));
  const form = h('form', { novalidate: true, onsubmit: submit },
    heading('STEP 4 OF 4', 'Almost done. Who are we meeting?', 'We’ll confirm your booking on screen straight away. There’s nothing to pay.'),
    notice(state.error),
    h('div', { class: 'booking-fields' }, fields, notes),
    consent, errors.consent ? h('p', { class: 'booking-error-field', id: 'bk-consent-err' }, errors.consent) : null,
    actions(backButton(), h('button', { type: 'submit', class: 'booking-button', disabled: state.submitting }, state.submitting ? 'Booking…' : 'Confirm my booking', state.submitting ? null : icon('check'))));
  return form;
}

async function submit(event) {
  event.preventDefault();
  if (state.submitting) return;
  const errors = validateDetails();
  if (Object.keys(errors).length) {
    state.error = ''; $panel.replaceChildren(viewDetails(errors));
    $panel.querySelector('[aria-invalid="true"]')?.focus();
    return;
  }
  state.submitting = true; state.error = ''; $panel.setAttribute('aria-busy', 'true'); renderProgress(); $panel.replaceChildren(viewDetails());
  try {
    const c = state.client;
    const data = await api('/api/bookings', {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        serviceId: state.serviceId, mode: state.mode, adviserId: state.adviserId, date: state.date, time: state.slots.selected,
        consent: true, idempotencyKey: idempotencyKey(), notes: state.notes,
        client: { firstName: c.firstName.trim(), lastName: c.lastName.trim(), email: c.email.trim(), phone: c.phone.trim(), company: c.company.trim() }
      })
    });
    sessionStorage.removeItem(KEY_STORE);
    showResult(data);
  } catch (e) {
    state.submitting = false; $panel.setAttribute('aria-busy', 'false');
    if (e.code === 'SLOT_TAKEN' || e.code === 'IDEMPOTENCY_CONFLICT') {
      if (e.code === 'IDEMPOTENCY_CONFLICT') sessionStorage.removeItem(KEY_STORE);
      state.slots = null; state.error = e.message; const keep = state.date;
      state.step = 2; renderAll(); await pickDate(keep); state.slotError = e.message; renderStep(false);
      return;
    }
    state.error = e.message; renderProgress(); renderStep(false);
    $panel.querySelector('[role=alert]')?.scrollIntoView({ block: 'center' });
  }
}

/* ---------- result ---------- */
function showResult({ booking, token, emailStatus }) {
  state.submitting = false; $flow.hidden = true; $result.hidden = false;
  document.querySelector('.booking-page-heading')?.setAttribute('hidden', '');
  const item = (label, value, extra) => h('div', { class: 'booking-result-item' }, h('span', {}, label), h('strong', {}, value), extra);
  const a = booking.adviser, mode = state.config.modes.find(m => m.id === booking.mode);
  const emailNote = demo
    ? 'This was a demo booking, so nothing was sent to Fin8 and no one will contact you. To arrange a real consultation, email Info@fin8.co.za.'
    : emailStatus === 'unavailable'
    ? 'Automatic emails aren’t switched on yet, so please keep this page or add the booking to your calendar. Your adviser has your details and will be in touch.'
    : `A confirmation is on its way to ${booking.client.email}, and ${a.name} has been notified.`;
  const cancelBtn = h('button', { type: 'button', class: 'booking-text-button', onclick: async e => {
    if (!confirm('Cancel this consultation? The time will be released for someone else.')) return;
    e.target.disabled = true;
    try { await api(`/api/bookings/${booking.id}/cancel`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ token }) }); showCancelled(booking); }
    catch (err) { e.target.disabled = false; alert(err.message); }
  } }, 'Need to cancel this booking?');
  $result.replaceChildren(
    h('div', { class: 'booking-result-icon' }, icon('check')),
    h('p', { class: 'booking-eyebrow' }, demo ? 'DEMO BOOKING CONFIRMED' : 'BOOKING CONFIRMED'),
    h('h2', { id: 'booking-result-title', tabindex: '-1' }, `You’re booked in, ${booking.client.firstName}.`),
    h('p', {}, 'Your free consultation is confirmed. We look forward to speaking with you.'),
    h('span', { class: 'booking-reference' }, `REFERENCE ${booking.reference}`),
    h('div', { class: 'booking-result-grid' },
      item('When', `${formatDateLong(booking.date)}`, h('p', {}, `${booking.time} SAST · ${booking.durationMinutes} minutes`)),
      item('Consultation', booking.serviceName, h('p', {}, mode?.name || '')),
      item('Your adviser', a.name, h('p', {}, `${a.phone} · ${a.email}`)),
      item('What happens next', mode?.name || 'Consultation', h('p', {}, mode?.summary || ''))),
    h('div', { class: 'booking-result-actions' },
      h('a', { class: 'booking-button', href: demo ? demoCalendarUrl(booking) : `/api/bookings/${booking.id}/calendar?token=${encodeURIComponent(token)}`, download: 'fin8-consultation.ics' }, 'Add to calendar'),
      h('a', { class: 'booking-button booking-button-secondary', href: 'index.html' }, 'Back to Fin8')),
    h('p', { class: 'booking-result-note' }, emailNote),
    h('div', { class: 'booking-manage-actions' }, cancelBtn));
  $result.querySelector('h2').focus();
  window.scrollTo({ top: 0 });
}
function showCancelled(booking) {
  $result.replaceChildren(
    h('p', { class: 'booking-eyebrow' }, 'BOOKING CANCELLED'),
    h('h2', { id: 'booking-result-title', tabindex: '-1' }, 'Your consultation has been cancelled.'),
    h('p', {}, `Reference ${booking.reference} has been released. You’re welcome to book another time whenever suits you.`),
    h('div', { class: 'booking-result-actions' },
      h('a', { class: 'booking-button', href: 'book.html' }, 'Book another time'),
      h('a', { class: 'booking-button booking-button-secondary', href: 'index.html' }, 'Back to Fin8')));
  $result.querySelector('h2').focus();
}

/* ---------- navigation ---------- */
const VIEWS = [viewInterest, viewConsultation, viewDateTime, () => viewDetails()];
function renderStep(focus) {
  const active = document.activeElement, id = active?.id;
  $panel.replaceChildren(...[VIEWS[state.step]()].flat(Infinity).filter(Boolean));
  if (focus) $panel.querySelector('#booking-step-title')?.focus({ preventScroll: true });
  else if (id) document.getElementById(id)?.focus({ preventScroll: true });
}
function renderAll() { renderProgress(); renderSummary(); renderStep(false); }
function goTo(step) {
  if (step < 0 || step > 3 || step > state.max + 1 || state.submitting) return;
  if (step > state.step) { // forward: guard each prerequisite
    if (step >= 1 && !state.serviceId) return;
    if (step >= 2 && !state.mode) return;
    if (step >= 3 && !state.slots?.selected) return;
  }
  state.step = step; state.max = Math.max(state.max, step); state.error = '';
  renderProgress(); renderSummary(); renderStep(true);
  $panel.scrollIntoView({ block: 'start', behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
}
Object.defineProperty(window, '__fin8Booking', { value: { state }, enumerable: false });

/* ---------- boot ---------- */
function showDemoBanner() {
  $flow.before(h('div', { class: 'booking-notice booking-notice--info booking-demo-banner' },
    h('p', {}, h('strong', {}, 'Demo preview. '), 'Bookings made here aren’t sent to Fin8 and no one will be contacted. To arrange a real consultation, email ',
      h('a', { href: 'mailto:Info@fin8.co.za' }, 'Info@fin8.co.za'), '.')));
}
async function init() {
  try {
    try { state.config = await api('/api/booking/config'); }
    catch (e) {
      if (demo || IS_LOCAL || e.code !== 'NO_API' || ![404, 405].includes(e.status)) throw e;
      demo = true; state.config = await api('/api/booking/config');
    }
    if (demo) showDemoBanner();
    const params = new URLSearchParams(location.search);
    const bookingId = params.get('booking'), bookingToken = params.get('token');
    if (bookingId && bookingToken) { // link from the confirmation email
      try {
        const record = await api(`/api/bookings/${encodeURIComponent(bookingId)}?token=${encodeURIComponent(bookingToken)}`);
        if (record.booking.status === 'cancelled') { $flow.hidden = true; $result.hidden = false; showCancelled(record.booking); }
        else showResult({ ...record, token: bookingToken });
        return;
      } catch { /* fall through to a normal booking form */ }
    }
    const wanted = params.get('service');
    if (wanted && state.config.services.some(s => s.id === wanted)) { state.serviceId = wanted; state.max = 1; state.step = 1; }
    renderAll();
  } catch (e) {
    $panel.replaceChildren(heading('ONLINE BOOKING', 'We can’t take bookings right now.'),
      h('div', { class: 'booking-notice', role: 'alert' }, h('p', {}, e.message), h('p', {}, 'Please email ', h('a', { href: 'mailto:Info@fin8.co.za' }, 'Info@fin8.co.za'), ' and we’ll arrange a time with you.')),
      h('button', { type: 'button', class: 'booking-button', onclick: () => location.reload() }, 'Try again'));
  }
}
init();
