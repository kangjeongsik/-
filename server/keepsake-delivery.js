import {createHash} from 'node:crypto';
import {keepsakeSelection} from '../src/keepsake-offer-policy.js';
import {resultExpiry} from './report-sharing.js';
const tokenPattern=/^[a-f0-9]{48}$/u;
const kinds={video:{mime:'video/mp4',ext:'mp4'},card:{mime:'image/png',ext:'png'},wallpaper:{mime:'image/jpeg',ext:'jpg'}};
const maxBytes=20*1024*1024;
const sha=value=>createHash('sha256').update(value).digest('hex');
export function mediaKinds(style){return style==='modern'?['video','card','wallpaper']:style==='traditional'?['video','card']:[]}
export function authorizeDelivery({grant,reading,sale,token,days=30,now=Date.now()}){
 if(!grant||!tokenPattern.test(token??'')||sha(token)!==grant.token_hash||grant.status!=='PAID'||grant.amount!==2000||!grant.provider_receipt_hash||!(/^[a-f0-9]{64}$/u.test(grant.provider_receipt_hash))||!grant.provider||/^(mock|test|demo|rehearsal|unknown)$/i.test(grant.provider))return null;
 const selection=keepsakeSelection(grant.product,grant.style,grant.wish);
 if(!selection||selection.revision!==grant.revision||!reading||reading.viewToken!==token||reading.type!==selection.product||reading.partial||reading.failed||reading.report?.mode!=='ai'||resultExpiry(reading,days)<=now)return null;
 if(!sale||sale.orderId!==grant.order_id||sale.productKey!==selection.product||!Number.isSafeInteger(sale.amount)||sale.amount<=0||typeof sale.provider!=='string'||!sale.provider||/^(mock|test|demo|rehearsal|unknown)$/i.test(sale.provider)||sale.refund||sale.cancellation)return null;
 return selection;
}
export function parseRange(header,length){
 if(!Number.isSafeInteger(length)||length<1||length>maxBytes)return null;
 if(header===undefined)return {start:0,end:length-1,partial:false};
 if(typeof header!=='string')return null;
 const m=/^bytes=(\d*)-(\d*)$/u.exec(header);if(!m||!m[1]&&!m[2])return null;
 const n=x=>Number.isSafeInteger(Number(x))?Number(x):NaN;
 let start,end;
 if(!m[1]){const suffix=n(m[2]);if(!(suffix>0))return null;start=Math.max(0,length-suffix);end=length-1}
 else {start=n(m[1]);end=m[2]?Math.min(length-1,n(m[2])):length-1}
 return Number.isSafeInteger(start)&&Number.isSafeInteger(end)&&start>=0&&start<length&&end>=start?{start,end,partial:true}:null;
}
export function postgresDeliveryStore(pool){
 return {
  async snapshot(token){
   const {rows}=await pool.query(`SELECT g.*, (SELECT value->g.order_id FROM kiosk_data WHERE name='results') AS reading,
      (SELECT s FROM kiosk_data d CROSS JOIN LATERAL jsonb_array_elements(CASE WHEN d.name='sales' AND jsonb_typeof(d.value)='array' THEN d.value ELSE '[]'::jsonb END) AS t(s) WHERE d.name='sales' AND s->>'orderId'=g.order_id LIMIT 1) AS sale
      FROM keepsake_delivery_grants g WHERE token_hash=$1`,[sha(token)]);
   return rows[0]??null;
  },
  async list(selection){
   const {rows}=await pool.query('SELECT kind,mime,octet_length(content)::int AS length FROM keepsake_delivery_media WHERE revision=$1 AND style=$2 AND wish=$3',[selection.revision,selection.style,selection.wish]);return rows;
  },
  async read(selection,kind,start,count){
   const {rows}=await pool.query('SELECT substring(content FROM $5::int FOR $6::int) AS chunk FROM keepsake_delivery_media WHERE revision=$1 AND style=$2 AND wish=$3 AND kind=$4',[selection.revision,selection.style,selection.wish,kind,start+1,count]);return rows[0]?.chunk??null;
  }
 }
}
export function installKeepsakeDelivery(app,{enabled,store,retentionDays}){
 const base='/api/keepsake-delivery';
 const wrap=fn=>async(q,s)=>{
  s.set({'Cache-Control':'private, no-store, max-age=0','Referrer-Policy':'no-referrer','X-Content-Type-Options':'nosniff','X-Robots-Tag':'noindex, nofollow','Cross-Origin-Resource-Policy':'same-origin'});
  s.removeHeader('Access-Control-Allow-Origin');
  if(!enabled()||!store||!tokenPattern.test(q.params.token??'')||q.get('sec-fetch-site')==='cross-site')return s.sendStatus(404);
  // Global API middleware also enables generic CORS; protected media must be same-origin.
  s.removeHeader('Access-Control-Allow-Origin');
  try{
   const row=await store.snapshot(q.params.token);
   const selection=authorizeDelivery({grant:row,reading:row?.reading,sale:row?.sale,token:q.params.token,days:await retentionDays()});
   if(!selection)return s.sendStatus(404);
   const required=mediaKinds(selection.style);
   const assets=await store.list(selection);
   if(assets.length!==required.length||required.some(k=>!assets.some(a=>a.kind===k&&a.mime===kinds[k].mime&&Number.isSafeInteger(a.length)&&a.length>0&&a.length<=maxBytes)))return s.sendStatus(503);
   await fn(q,s,selection,assets);
  }catch{if(!s.headersSent)s.sendStatus(503);else s.end()}
 };
 app.get(base+'/:token',wrap(async(q,s,selection,assets)=>{
  s.json({style:selection.style,wish:selection.wish,revision:selection.revision,assets:assets.map(({kind,length})=>({kind,length}))});
 }));
 app.get(base+'/:token/:kind',wrap(async(q,s,selection,assets)=>{
  const kind=q.params.kind,asset=assets.find(a=>a.kind===kind);
  if(!asset||!Object.hasOwn(kinds,kind))return s.sendStatus(404);
  const range=parseRange(q.get('range'),asset.length);
  if(!range)return s.set('Content-Range','bytes */'+asset.length).sendStatus(416);
  const count=range.end-range.start+1;
  const data=q.method==='HEAD'?null:await store.read(selection,kind,range.start,count);
  if(q.method!=='HEAD'&&(!Buffer.isBuffer(data)||data.length!==count))return s.sendStatus(503);
  s.status(range.partial?206:200).set({'Content-Type':asset.mime,'Content-Length':String(count),'Accept-Ranges':'bytes',
   'Content-Disposition':(q.query.download==='1'?'attachment':'inline')+'; filename="fortune-'+selection.style+'-'+selection.wish+'-'+kind+'.'+kinds[kind].ext+'"'});
  if(range.partial)s.set('Content-Range',`bytes ${range.start}-${range.end}/${asset.length}`);
  if(q.method==='HEAD')return s.end();s.end(data);
 }));
}
