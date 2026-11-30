import { createServer } from 'node:http';
import { createReadStream } from 'node:fs';
import { stat,realpath } from 'node:fs/promises';
import { dirname,extname,resolve,relative,sep } from 'node:path';
import { fileURLToPath,pathToFileURL } from 'node:url';
import { createBookingStore,BookingError } from './booking/store.mjs';
import { bookingCalendar } from './booking/calendar.mjs';
import { createNotifier,emailConfiguration } from './booking/notify.mjs';

const PROJECT_ROOT=dirname(fileURLToPath(import.meta.url));
const TYPES={'.html':'text/html; charset=utf-8','.css':'text/css; charset=utf-8','.js':'text/javascript; charset=utf-8','.svg':'image/svg+xml','.jpg':'image/jpeg','.jpeg':'image/jpeg','.png':'image/png','.webp':'image/webp','.avif':'image/avif','.woff':'font/woff','.woff2':'font/woff2','.mp4':'video/mp4','.webm':'video/webm','.ico':'image/x-icon'};
function staticAllowed(path) {
  const pieces=path.split('/');
  if (pieces.some(piece=>piece.startsWith('.') || piece.includes('\\'))) return false;
  if (/^\/(index|about|services|academy|contact)\.html$/.test(path)) return true;
  return (path.startsWith('/assets/') || path.startsWith('/moto/')) && Boolean(TYPES[extname(path).toLowerCase()]);
}
function json(res,status,data) {
  const body=JSON.stringify(data);res.writeHead(status,{'Content-Type':'application/json; charset=utf-8','Cache-Control':'no-store','Content-Length':Buffer.byteLength(body)});res.end(body);
}
function readJSON(req) {
  if (!String(req.headers['content-type'] || '').toLowerCase().startsWith('application/json')) throw new BookingError('Please send booking details as JSON.',415);
  return new Promise((resolve,reject)=>{
    let size=0,tooLarge=false;const chunks=[];
    req.on('data',chunk=>{size+=chunk.length;if(size>16384){tooLarge=true;chunks.length=0;}else if(!tooLarge)chunks.push(chunk);});
    req.on('end',()=>{if(tooLarge)return reject(new BookingError('Your request is too large.',413));try{resolve(JSON.parse(Buffer.concat(chunks).toString('utf8')));}catch{reject(new BookingError('Please check your booking details.'));}});
    req.on('error',reject);
  });
}
export function createBookingServer({rootDir=PROJECT_ROOT,dbPath=process.env.FIN8_BOOKING_DB || resolve(PROJECT_ROOT,'booking-data/fin8.sqlite'),now=()=>new Date(),emailConfig=emailConfiguration(),fetchImpl=globalThis.fetch,rateLimit=24}={}) {
  const store=createBookingStore({filename:dbPath,now,emailEnabled:emailConfig.enabled});
  const notifier=createNotifier(store,{...emailConfig,fetchImpl});
  const attempts=new Map();
  function checkOrigin(req) {
    const origin=req.headers.origin;
    if (req.headers['sec-fetch-site']==='cross-site') throw new BookingError('Please book from the Fin8 website.',403);
    if (origin) {try{if(!['http:','https:'].includes(new URL(origin).protocol) || new URL(origin).host!==req.headers.host)throw new Error();}catch{throw new BookingError('Please book from the Fin8 website.',403);}}
  }
  function checkRate(req) {
    const key=req.socket.remoteAddress,stamp=Date.now();let item=attempts.get(key);
    if(!item || item.until<stamp){item={count:0,until:stamp+600000};attempts.set(key,item);}
    if(++item.count>rateLimit)throw new BookingError('Please wait a few minutes before trying again.',429,'RATE_LIMITED');
    if(attempts.size>10000)for(const [id,value] of attempts)if(value.until<stamp)attempts.delete(id);
  }
  const server=createServer(async(req,res)=>{
    res.setHeader('X-Content-Type-Options','nosniff');res.setHeader('Referrer-Policy','no-referrer');res.setHeader('X-Frame-Options','SAMEORIGIN');
    try {
      const url=new URL(req.url,'http://localhost');
      if(url.pathname.startsWith('/api/')) {
        res.setHeader('Cache-Control','no-store');
        if(req.method==='OPTIONS'){res.writeHead(405,{Allow:'GET, POST'});res.end();return;}
        if(req.method==='POST')checkOrigin(req);
        if(url.pathname==='/api/booking/config') {
          if(req.method!=='GET')throw new BookingError('Method not allowed.',405);
          return json(res,200,store.config());
        }
        if(url.pathname==='/api/booking/availability') {
          if(req.method!=='GET')throw new BookingError('Method not allowed.',405);
          const result=store.availability({date:url.searchParams.get('date'),from:url.searchParams.get('from'),days:url.searchParams.get('days') || 7,adviser:url.searchParams.get('adviser') || 'any'});
          return json(res,200,result);
        }
        if(url.pathname==='/api/bookings') {
          if(req.method!=='POST')throw new BookingError('Method not allowed.',405);
          checkRate(req);const data=await readJSON(req),result=store.create(data);
          const status=result.created?201:200;delete result.created;json(res,status,result);
          void notifier.pump();return;
        }
        const match=url.pathname.match(/^\/api\/bookings\/([a-zA-Z0-9-]+)(\/(calendar|cancel))?$/);
        if(match) {
          const id=match[1],action=match[3];
          if(action==='cancel') {
            if(req.method!=='POST')throw new BookingError('Method not allowed.',405);
            const {token}=await readJSON(req);return json(res,200,store.cancel(id,token));
          }
          if(req.method!=='GET')throw new BookingError('Method not allowed.',405);
          const record=store.get(id,url.searchParams.get('token'));
          if(action==='calendar') {
            const body=bookingCalendar(record.booking);
            res.writeHead(200,{'Content-Type':'text/calendar; charset=utf-8','Content-Disposition':'attachment; filename="fin8-consultation.ics"','Cache-Control':'no-store','Content-Length':Buffer.byteLength(body)});res.end(body);return;
          }
          return json(res,200,record);
        }
        throw new BookingError('Not found.',404,'NOT_FOUND');
      }
      if(!['GET','HEAD'].includes(req.method)){res.writeHead(405,{Allow:'GET, HEAD'});res.end();return;}
      let path;
      try{path=decodeURIComponent(url.pathname);}catch{throw new BookingError('Not found.',404);}
      if(path==='/')path='/index.html';
      if(path==='/moto' || path==='/moto/')path='/moto/index.html';
      if(!staticAllowed(path))throw new BookingError('Not found.',404);
      const filename=resolve(rootDir,'.'+path),real=await realpath(filename).catch(()=>null);
      if(!real || !real.startsWith(resolve(rootDir)+sep) || !staticAllowed('/'+relative(rootDir,real).split(sep).join('/')))throw new BookingError('Not found.',404);
      const info=await stat(real);if(!info.isFile())throw new BookingError('Not found.',404);
      res.writeHead(200,{'Content-Type':TYPES[extname(real).toLowerCase()],'Content-Length':info.size,'Cache-Control':'no-cache'});
      if(req.method==='HEAD'){res.end();return;}
      const stream=createReadStream(real);stream.on('error',()=>res.destroy());stream.pipe(res);
    }catch(error){
      if(res.headersSent){res.destroy();return;}
      if(error instanceof BookingError)return json(res,error.status,{error:error.message,code:error.code});
      console.error('Booking server request failed:',error.name || 'Error');
      json(res,500,{error:'Something went wrong. Please try again.',code:'SERVER_ERROR'});
    }
  });
  server.requestTimeout=15000;server.headersTimeout=15000;
  const timer=setInterval(()=>{void notifier.pump();},30000);timer.unref();
  server.on('listening',()=>{void notifier.pump();});
  async function close(){clearInterval(timer);notifier.close();await new Promise(resolve=>{server.close(resolve);server.closeIdleConnections();});store.close();}
  return {server,store,close};
}
if(process.argv[1] && import.meta.url===pathToFileURL(resolve(process.argv[1])).href) {
  const host=process.env.HOST || '127.0.0.1',port=Number(process.env.PORT || 4173);
  const app=createBookingServer();
  app.server.listen(port,host,()=>console.log(`Fin8 website and booking API: http://${host}:${port}/moto/`));
  let closing=false;
  for(const signal of ['SIGINT','SIGTERM'])process.on(signal,()=>{if(closing)return;closing=true;void app.close().then(()=>process.exit(0));});
}
