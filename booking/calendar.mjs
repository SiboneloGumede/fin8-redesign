import { MODES,formatDateLong } from '../moto/booking-data.js';

const escapeICS = value => String(value ?? '').replaceAll('\\','\\\\').replaceAll('\n','\\n').replaceAll(';','\\;').replaceAll(',','\\,').replaceAll('\r','');
const stamp = date => new Date(date).toISOString().replace(/[-:]/g,'').replace(/\.\d{3}Z$/,'Z');
function fold(line) {
  const lines=[];let current='';
  for (const character of line) {
    if (Buffer.byteLength(current+character)>73) {lines.push(current);current=' '+character;} else current+=character;
  }
  lines.push(current);return lines.join('\r\n');
}
export function bookingCalendar(booking) {
  const start=new Date(`${booking.date}T${booking.time}:00+02:00`),end=new Date(start.getTime()+booking.durationMinutes*60000);
  const mode=MODES.find(item=>item.id===booking.mode);
  const location=booking.mode==='in-person'?'Meeting location to be confirmed with your adviser':mode?.name || 'FIN8 consultation';
  const description=[`Reference: ${booking.reference}`,`${booking.serviceName} with ${booking.adviser.name}`,`${formatDateLong(booking.date)} at ${booking.time} SAST`,mode?.summary,`Adviser email: ${booking.adviser.email}`,`Adviser phone: ${booking.adviser.phone}`].filter(Boolean).join('\n');
  return ['BEGIN:VCALENDAR','VERSION:2.0','PRODID:-//FIN8//Consultation Bookings//EN','CALSCALE:GREGORIAN','METHOD:PUBLISH','BEGIN:VEVENT',
    `UID:${booking.id}@fin8.co.za`,`DTSTAMP:${stamp(booking.createdAt)}`,`DTSTART:${stamp(start)}`,`DTEND:${stamp(end)}`,
    `SUMMARY:${escapeICS(`FIN8 consultation · ${booking.serviceName}`)}`,`DESCRIPTION:${escapeICS(description)}`,`LOCATION:${escapeICS(location)}`,
    `ORGANIZER;CN=${escapeICS(booking.adviser.name)}:mailto:${booking.adviser.email}`,
    `STATUS:${booking.status==='cancelled'?'CANCELLED':'CONFIRMED'}`,'END:VEVENT','END:VCALENDAR',''].map(fold).join('\r\n');
}
