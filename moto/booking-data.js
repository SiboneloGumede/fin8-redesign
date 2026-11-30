/* Shared browser/server configuration. All appointment dates and times use SAST. */
export const SERVICES = [
  { id:'personal', name:'Personal short-term', summary:'Cover for your vehicle, home, property, and personal liability.', category:'Personal' },
  { id:'commercial', name:'Commercial short-term', summary:'Independent advice for your business vehicles, property, and liability.', category:'Business' },
  { id:'specialist', name:'Specialist risks', summary:'Considered cover for engineering, professional indemnity, and specialist needs.', category:'Business' },
  { id:'health', name:'Health & wellness', summary:'Make informed choices for your health and your family’s wellbeing.', category:'Personal' },
  { id:'life', name:'Life & investment', summary:'Plan for your long-term goals and the people who matter to you.', category:'Personal' },
  { id:'academy', name:'Fin8 Academy', summary:'Ask about bursaries, learnerships, internships, and insurance career opportunities.', category:'Opportunities' },
  { id:'adviser', name:'Independent advisers', summary:'Find out about joining the Fin8 family as an independent financial adviser.', category:'Opportunities' },
  { id:'referral', name:'Referral agents', summary:'Speak to us about becoming a Fin8 referral agent.', category:'Opportunities' },
  { id:'guidance', name:'Something else / not sure', summary:'Tell us what you need and we’ll help you find the right way forward.', category:'Guidance' }
];

export const ADVISERS = [
  { id:'dino', name:'Dino Kandhir', email:'Dino@fin8.co.za', phone:'+27 83 786 8528', image:'../assets/img/team/dino.jpg' },
  { id:'jeetesh', name:'Jeetesh Ratibar', email:'jeetesh@fin8.co.za', phone:'+27 83 799 2939', image:'../assets/img/team/jeetesh.jpg' },
  { id:'jennifer', name:'Jennifer Pillay', email:'jennifer@fin8.co.za', phone:'+27 82 774 4572', image:'../assets/img/team/jennifer.jpg' },
  { id:'nithia', name:'Nithia Naidoo', email:'nithianaidoo@fin8.co.za', phone:'+27 83 262 8237', image:'../assets/img/team/nithia.jpg' },
  { id:'preggie', name:'Preggie Naidoo', email:'preggie@fin8.co.za', phone:'+27 84 505 2219', image:'../assets/img/team/preggie.jpg' },
  { id:'rish', name:'Rish Sundraj', email:'rish@fin8.co.za', phone:'+27 83 789 5698', image:'../assets/img/team/rish.jpg' },
  { id:'ronel', name:'Ronel van Niekerk', email:'ronel@fin8.co.za', phone:'+27 83 282 2271', image:'../assets/img/team/ronel.jpg' },
  { id:'saneel', name:'Saneel Dookaran', email:'saneel@fin8.co.za', phone:'+27 83 620 1158', image:'../assets/img/team/saneel.jpg' }
];

export const MODES = [
  { id:'phone', name:'Phone consultation', summary:'Your adviser will call the mobile number you provide.' },
  { id:'video', name:'Video consultation', summary:'Meet online. Your adviser will arrange the joining details with you.' },
  { id:'in-person', name:'In-person consultation', summary:'Meet face to face. Your adviser will confirm the meeting location.' }
];

// These are the supplied company hours, not an external calendar integration.
// Edit closedDates for holidays or planned closures before offering bookings.
export const SCHEDULE = {
  timeZone:'Africa/Johannesburg', utcOffset:'+02:00', slotMinutes:30,
  bookingWindowDays:60, minDaysAhead:1,
  hours:{ 0:null, 1:['08:00','17:00'], 2:['08:00','17:00'], 3:['08:00','17:00'], 4:['08:00','17:00'], 5:['08:00','17:00'], 6:['10:00','14:00'] },
  closedDates:[]
};

export function isDateString(date) {
  return typeof date === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(date) &&
    Number.isFinite(Date.parse(`${date}T12:00:00Z`)) && new Date(`${date}T12:00:00Z`).toISOString().slice(0,10) === date;
}
export function todayLocal(now = new Date()) { return new Date(new Date(now).getTime() + 7200000).toISOString().slice(0,10); }
export function addDays(date, days) {
  if (!isDateString(date) || !Number.isInteger(days)) throw new TypeError('A valid date and whole-day offset are required.');
  const value = new Date(`${date}T12:00:00Z`); value.setUTCDate(value.getUTCDate() + days); return value.toISOString().slice(0,10);
}
export function weekday(date) { return isDateString(date) ? new Date(`${date}T12:00:00Z`).getUTCDay() : -1; }
export function formatDateLong(date) {
  if (!isDateString(date)) return '';
  return new Intl.DateTimeFormat('en-ZA', {timeZone:SCHEDULE.timeZone, weekday:'long',day:'numeric',month:'long',year:'numeric'}).format(new Date(`${date}T12:00:00+02:00`));
}
export function slotTimesFor(date) {
  if (!isDateString(date) || SCHEDULE.closedDates.includes(date)) return [];
  const hours = SCHEDULE.hours[weekday(date)]; if (!hours) return [];
  const minutes = value => Number(value.slice(0,2))*60 + Number(value.slice(3));
  const times = [];
  for (let value=minutes(hours[0]); value+SCHEDULE.slotMinutes<=minutes(hours[1]); value+=SCHEDULE.slotMinutes) {
    times.push(`${String(Math.floor(value/60)).padStart(2,'0')}:${String(value%60).padStart(2,'0')}`);
  }
  return times;
}
export function isBookableSlot(date,time,now = new Date()) {
  if (!isDateString(date) || !slotTimesFor(date).includes(time)) return false;
  const today = todayLocal(now);
  return date >= addDays(today,SCHEDULE.minDaysAhead) && date <= addDays(today,SCHEDULE.bookingWindowDays);
}
