import { DatabaseSync } from 'node:sqlite';
import { mkdirSync, chmodSync } from 'node:fs';
import { dirname } from 'node:path';
import { randomBytes, randomUUID, createHash, timingSafeEqual } from 'node:crypto';
import { SERVICES,ADVISERS,MODES,SCHEDULE,todayLocal,addDays,isDateString,isBookableSlot,slotTimesFor } from '../moto/booking-data.js';

export class BookingError extends Error {
  constructor(message,status=400,code='VALIDATION_ERROR') { super(message); this.status=status; this.code=code; }
}
const fail = message => { throw new BookingError(message); };
const text = (value,label,max,required=false) => {
  if (value === undefined && !required) return '';
  if (typeof value !== 'string' || value.length>max || /[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f]/.test(value)) fail(`Please check ${label}.`);
  const clean = value.trim(); if (required && !clean) fail(`Please enter ${label}.`); return clean;
};
function validate(input,now) {
  if (!input || typeof input!=='object' || Array.isArray(input)) fail('Please check your booking details.');
  const service=SERVICES.find(item=>item.id===input.serviceId), mode=MODES.find(item=>item.id===input.mode);
  if (!service) fail('Please choose an area of interest.');
  if (!mode) fail('Please choose a consultation type.');
  const adviserId=input.adviserId || 'any';
  if (adviserId!=='any' && !ADVISERS.some(item=>item.id===adviserId)) fail('Please choose a valid adviser.');
  if (!isBookableSlot(input.date,input.time,now)) fail('Please choose an available future date and time.');
  if (input.consent!==true) fail('Please accept the contact and privacy statement.');
  const key=text(input.idempotencyKey,'the booking reference',128,true);
  if (!/^[A-Za-z0-9_-]{16,128}$/.test(key)) fail('Please refresh the booking form and try again.');
  const client=input.client;
  if (!client || typeof client!=='object' || Array.isArray(client)) fail('Please enter your contact details.');
  const firstName=text(client.firstName,'your first name',100,true),lastName=text(client.lastName,'your last name',100,true);
  const email=text(client.email,'your email address',254,true).toLowerCase();
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) fail('Please enter a valid email address.');
  const phone=text(client.phone,'your mobile number',40,true);
  if (!/^[+\d\s().-]+$/.test(phone) || !/^\d{9,15}$/.test(phone.replace(/\D/g,''))) fail('Please enter a valid mobile number.');
  return {serviceId:service.id,mode:mode.id,adviserId,date:input.date,time:input.time,client:{firstName,lastName,email,phone,company:text(client.company,'your company',150)},notes:text(input.notes,'your notes',1500),consent:true,idempotencyKey:key};
}
const fingerprint = value => createHash('sha256').update(JSON.stringify(value)).digest('hex');
const sameToken = (a,b) => typeof b==='string' && b.length<=128 && Buffer.byteLength(a)===Buffer.byteLength(b) && timingSafeEqual(Buffer.from(a),Buffer.from(b));

export function createBookingStore({filename,now=()=>new Date(),emailEnabled=false}={}) {
  if (!filename) throw new TypeError('A private database filename is required.');
  if (filename!==':memory:') mkdirSync(dirname(filename),{recursive:true,mode:0o700});
  const db=new DatabaseSync(filename);
  if (filename!==':memory:') chmodSync(filename,0o600);
  db.exec(`PRAGMA journal_mode=WAL; PRAGMA busy_timeout=5000; PRAGMA foreign_keys=ON;
    CREATE TABLE IF NOT EXISTS bookings (
      id TEXT PRIMARY KEY, reference TEXT NOT NULL UNIQUE, access_token TEXT NOT NULL UNIQUE,
      service_id TEXT NOT NULL, mode TEXT NOT NULL, adviser_id TEXT NOT NULL, date TEXT NOT NULL, time TEXT NOT NULL,
      duration_minutes INTEGER NOT NULL, status TEXT NOT NULL CHECK(status IN ('confirmed','cancelled')),
      client_json TEXT NOT NULL, notes TEXT NOT NULL, created_at TEXT NOT NULL, cancelled_at TEXT,
      idempotency_key TEXT NOT NULL UNIQUE, fingerprint TEXT NOT NULL,
      email_status TEXT NOT NULL CHECK(email_status IN ('unavailable','pending','sent','failed'))
    );
    CREATE UNIQUE INDEX IF NOT EXISTS one_active_booking_per_adviser_slot ON bookings(adviser_id,date,time) WHERE status='confirmed';
    CREATE INDEX IF NOT EXISTS booking_dates ON bookings(date,status);
    CREATE TABLE IF NOT EXISTS notifications (
      id TEXT PRIMARY KEY, booking_id TEXT NOT NULL REFERENCES bookings(id), kind TEXT NOT NULL,
      status TEXT NOT NULL DEFAULT 'pending', attempts INTEGER NOT NULL DEFAULT 0, lease_at TEXT, sent_at TEXT,
      UNIQUE(booking_id,kind)
    );`);
  const byId=db.prepare('SELECT * FROM bookings WHERE id=?');
  const byKey=db.prepare('SELECT * FROM bookings WHERE idempotency_key=?');
  function publicBooking(row) {
    return {id:row.id,reference:row.reference,status:row.status,serviceId:row.service_id,
      serviceName:SERVICES.find(item=>item.id===row.service_id)?.name || row.service_id,
      mode:row.mode,date:row.date,time:row.time,durationMinutes:row.duration_minutes,
      adviser:ADVISERS.find(item=>item.id===row.adviser_id),client:JSON.parse(row.client_json),notes:row.notes,
      createdAt:row.created_at,cancelledAt:row.cancelled_at || null};
  }
  function config() {
    const today=todayLocal(now());
    return {services:SERVICES,advisers:ADVISERS,modes:MODES,schedule:SCHEDULE,today,firstDate:addDays(today,SCHEDULE.minDaysAhead),lastDate:addDays(today,SCHEDULE.bookingWindowDays),emailEnabled};
  }
  function adviserChoices(value='any') {
    if (value==='any') return ADVISERS;
    const adviser=ADVISERS.find(item=>item.id===value);
    if (!adviser) throw new BookingError('Please choose a valid adviser.');
    return [adviser];
  }
  function slots(date,adviser='any') {
    if (!isDateString(date)) throw new BookingError('Please use a valid date.');
    const choices=adviserChoices(adviser);
    const taken=new Set(db.prepare("SELECT adviser_id,time FROM bookings WHERE date=? AND status='confirmed'").all(date).map(row=>`${row.adviser_id}|${row.time}`));
    return slotTimesFor(date).map(time=>({time,available:isBookableSlot(date,time,now()) && choices.some(item=>!taken.has(`${item.id}|${time}`))}));
  }
  function availability({date,from,days=7,adviser='any'}={}) {
    adviserChoices(adviser);
    if (date) return {date,slots:slots(date,adviser)};
    const start=from || config().firstDate, count=Number(days);
    if (!isDateString(start) || !Number.isInteger(count) || count<1 || count>SCHEDULE.bookingWindowDays+1) throw new BookingError('Please choose a valid date range.');
    const openCounts={};
    for (let i=0;i<count;i++) { const day=addDays(start,i); openCounts[day]=slots(day,adviser).filter(item=>item.available).length; }
    return {from:start,openCounts};
  }
  function create(input) {
    const data=validate(input,now()),digest=fingerprint(data);
    db.exec('BEGIN IMMEDIATE');
    try {
      const previous=byKey.get(data.idempotencyKey);
      if (previous) {
        if (previous.fingerprint!==digest) throw new BookingError('This booking request has changed. Please start a new request.',409,'IDEMPOTENCY_CONFLICT');
        db.exec('COMMIT');
        return {booking:publicBooking(previous),token:previous.access_token,emailStatus:previous.email_status,created:false};
      }
      const loads=new Map(db.prepare("SELECT adviser_id,COUNT(*) AS count FROM bookings WHERE date=? AND status='confirmed' GROUP BY adviser_id").all(data.date).map(row=>[row.adviser_id,Number(row.count)]));
      const taken=new Set(db.prepare("SELECT adviser_id FROM bookings WHERE date=? AND time=? AND status='confirmed'").all(data.date,data.time).map(row=>row.adviser_id));
      const chosen=adviserChoices(data.adviserId).filter(item=>!taken.has(item.id)).sort((a,b)=>(loads.get(a.id)||0)-(loads.get(b.id)||0))[0];
      if (!chosen) throw new BookingError('That time was just booked. Please choose another available time.',409,'SLOT_TAKEN');
      const id=randomUUID(),token=randomBytes(32).toString('base64url'),reference=`FIN8-${randomBytes(5).toString('hex').toUpperCase()}`;
      const createdAt=now().toISOString(),emailStatus=emailEnabled?'pending':'unavailable';
      db.prepare(`INSERT INTO bookings (id,reference,access_token,service_id,mode,adviser_id,date,time,duration_minutes,status,client_json,notes,created_at,idempotency_key,fingerprint,email_status) VALUES (?,?,?,?,?,?,?,?,?,'confirmed',?,?,?,?,?,?)`).run(id,reference,token,data.serviceId,data.mode,chosen.id,data.date,data.time,SCHEDULE.slotMinutes,JSON.stringify(data.client),data.notes,createdAt,data.idempotencyKey,digest,emailStatus);
      if (emailEnabled) {
        const insert=db.prepare('INSERT INTO notifications (id,booking_id,kind) VALUES (?,?,?)');
        insert.run(randomUUID(),id,'client'); insert.run(randomUUID(),id,'adviser');
      }
      const row=byId.get(id); db.exec('COMMIT');
      return {booking:publicBooking(row),token,emailStatus,created:true};
    } catch(error) { db.exec('ROLLBACK'); throw error; }
  }
  function get(id,token) {
    const row=typeof id==='string' && id.length<=100 ? byId.get(id) : null;
    if (!row || !sameToken(row.access_token,token)) throw new BookingError('Booking not found.',404,'NOT_FOUND');
    return {booking:publicBooking(row),emailStatus:row.email_status};
  }
  function cancel(id,token) {
    get(id,token);
    db.prepare("UPDATE bookings SET status='cancelled',cancelled_at=? WHERE id=? AND status='confirmed'").run(now().toISOString(),id);
    db.prepare("UPDATE notifications SET status='cancelled' WHERE booking_id=? AND status!='sent'").run(id);
    return get(id,token);
  }
  function claimNotification() {
    const expired=new Date(now().getTime()-120000).toISOString();
    return db.prepare(`UPDATE notifications SET status='sending',attempts=attempts+1,lease_at=? WHERE id=(SELECT id FROM notifications WHERE (status='pending' OR (status='sending' AND lease_at<?)) AND booking_id IN(SELECT id FROM bookings WHERE status='confirmed') ORDER BY rowid LIMIT 1) RETURNING *`).get(now().toISOString(),expired);
  }
  function notificationDetails(row) {
    const record=byId.get(row.booking_id);
    return record ? {booking:publicBooking(record),token:record.access_token,kind:row.kind} : null;
  }
  function finishNotification(id,success) {
    const row=db.prepare('SELECT booking_id FROM notifications WHERE id=?').get(id);
    if (!row) return;
    db.prepare("UPDATE notifications SET status=?,sent_at=? WHERE id=? AND status='sending'").run(success?'sent':'failed',success?now().toISOString():null,id);
    const states=db.prepare('SELECT status FROM notifications WHERE booking_id=?').all(row.booking_id).map(item=>item.status);
    const status=states.every(item=>item==='sent')?'sent':states.some(item=>item==='failed')?'failed':'pending';
    db.prepare('UPDATE bookings SET email_status=? WHERE id=?').run(status,row.booking_id);
  }
  return {config,availability,create,get,cancel,claimNotification,notificationDetails,finishNotification,close:()=>db.close()};
}
