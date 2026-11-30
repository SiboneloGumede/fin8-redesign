import { bookingCalendar } from './calendar.mjs';
import { formatDateLong,MODES } from '../moto/booking-data.js';

const html = value => String(value ?? '').replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;').replaceAll("'",'&#39;');
export function emailConfiguration(env=process.env) {
  const key=env.FIN8_RESEND_API_KEY || '',from=env.FIN8_EMAIL_FROM || '';
  let publicUrl='';
  try { const value=new URL(env.FIN8_PUBLIC_URL);if (['http:','https:'].includes(value.protocol)) publicUrl=value.origin; } catch {}
  return {enabled:Boolean(key && from),key,from,publicUrl};
}
export function createNotifier(store,{enabled=false,key='',from='',publicUrl='',fetchImpl=globalThis.fetch}={}) {
  let running=false,closed=false;
  const controller=new AbortController();
  async function pump() {
    if (!enabled || running || closed) return;
    running=true;
    try {
      let item;
      while (!closed && (item=store.claimNotification())) {
        const details=store.notificationDetails(item);
        if (!details || details.booking.status!=='confirmed') {store.finishNotification(item.id,false);continue;}
        const {booking,token,kind}=details,isClient=kind==='client';
        const mode=MODES.find(value=>value.id===booking.mode);
        const recipient=isClient?booking.client.email:booking.adviser.email;
        const heading=isClient?'YOUR CONSULTATION IS BOOKED.':'A NEW FIN8 CONSULTATION.';
        const link=publicUrl?`${publicUrl}/moto/book.html?booking=${encodeURIComponent(booking.id)}&token=${encodeURIComponent(token)}`:'';
        const lines=[isClient?`Hello ${booking.client.firstName},`:`Hello ${booking.adviser.name},`,
          isClient?'Your complimentary Fin8 consultation has been booked.':`${booking.client.firstName} ${booking.client.lastName} has booked a complimentary consultation.`,
          `Reference: ${booking.reference}`,`Area of interest: ${booking.serviceName}`,`Date: ${formatDateLong(booking.date)}`,`Time: ${booking.time} SAST (${booking.durationMinutes} minutes)`,
          `Consultation: ${mode?.name}`,`Adviser: ${booking.adviser.name}`,mode?.summary,
          `Client email: ${booking.client.email}`,`Client phone: ${booking.client.phone}`,
          booking.client.company?`Company: ${booking.client.company}`:'',
          !isClient && booking.notes?`Notes: ${booking.notes}`:'',
          link?`View or manage this booking: ${link}`:'',
          `For changes, contact ${booking.adviser.email} or ${booking.adviser.phone}.`,'FIN8 · FSP 52380'].filter(Boolean);
        const message={from,to:[recipient],subject:`FIN8 consultation ${booking.reference} · ${booking.date} ${booking.time} SAST`,
          text:lines.join('\n\n'),html:`<!doctype html><html><body style="margin:0;background:#080a0b;font-family:Arial,Helvetica,sans-serif;color:#e2e6e4"><main style="max-width:600px;margin:auto;padding:48px 28px"><p style="font-size:24px;letter-spacing:-1px">FIN8</p><h1 style="font-size:32px;font-weight:400;line-height:1.1;margin:38px 0">${heading}</h1><div style="border-top:1px solid #3d4446;padding-top:24px">${lines.map(line=>`<p style="font-size:16px;line-height:1.6;color:#c5ceca">${html(line)}</p>`).join('')}</div></main></body></html>`,
          attachments:[{filename:'fin8-consultation.ics',content:Buffer.from(bookingCalendar(booking)).toString('base64')}]};
        try {
          // Resend API and idempotency header: https://resend.com/docs/api-reference/emails/send-email
          const response=await fetchImpl('https://api.resend.com/emails',{method:'POST',headers:{Authorization:`Bearer ${key}`,'Content-Type':'application/json','Idempotency-Key':`fin8-booking/${booking.id}/${kind}`},body:JSON.stringify(message),signal:AbortSignal.any([controller.signal,AbortSignal.timeout(12000)])});
          store.finishNotification(item.id,response.ok);
        } catch { if (!closed) store.finishNotification(item.id,false); }
      }
    } finally {running=false;}
  }
  return {pump,close:()=>{closed=true;controller.abort();}};
}
