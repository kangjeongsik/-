import {createHash,randomBytes} from 'node:crypto';
import express from 'express';
import fs from 'node:fs';
const manifest=JSON.parse(fs.readFileSync(new URL('./keepsake-media-manifest.json',import.meta.url),'utf8'));
const key=a=>[a.style,a.wish,a.kind].join('/');
const catalog=new Map(manifest.assets.map(a=>[key(a),a]));
export function expectedMedia(){return [...catalog.values()].map(({style,wish,kind,sha256,bytes,mime})=>({style,wish,kind,sha256,bytes,mime}))}
export function verifyMediaUpload(style,wish,kind,buffer){
 const item=catalog.get([style,wish,kind].join('/'));
 if(!item||!Buffer.isBuffer(buffer)||buffer.length!==item.bytes)return null;
 return createHash('sha256').update(buffer).digest('hex')===item.sha256?item:null;
}
export function postgresMediaImporter(pool){
 return {
  async status(){
   const {rows}=await pool.query("SELECT style,wish,kind,mime,octet_length(content)::int AS bytes,encode(sha256(content),'hex') AS sha256 FROM keepsake_delivery_media WHERE revision=$1",[manifest.revision]);return rows;
  },
  async insert(item,buffer){
   await pool.query("INSERT INTO keepsake_delivery_media(revision,style,wish,kind,mime,sha256,content) VALUES($1,$2,$3,$4,$5,$6,$7) ON CONFLICT DO NOTHING",[manifest.revision,item.style,item.wish,item.kind,item.mime,item.sha256,buffer]);
   const {rows}=await pool.query("SELECT mime,octet_length(content)::int AS bytes,encode(sha256(content),'hex') AS sha256 FROM keepsake_delivery_media WHERE revision=$1 AND style=$2 AND wish=$3 AND kind=$4",[manifest.revision,item.style,item.wish,item.kind]);
   const row=rows[0];return Boolean(row?.mime===item.mime&&row.bytes===item.bytes&&row.sha256===item.sha256);
  }
 }
}
export function installMediaImporter(app,{enabled,hq,store,expectedOrigin}){
 const base='/api/operations/keepsake-media';
 let uploading=false;
 const guard=async(q,s,next)=>{
  s.set({'Cache-Control':'private,no-store','Referrer-Policy':'no-referrer','X-Content-Type-Options':'nosniff'});
  s.removeHeader('Access-Control-Allow-Origin');
  if(!enabled()||!store)return s.sendStatus(404);
  const site=q.get('sec-fetch-site');
  if(site&&site!=='same-origin'&&!(q.method==='GET'&&site==='none'))return s.sendStatus(403);
  if(q.method==='POST'&&(!expectedOrigin||q.get('origin')!==expectedOrigin))return s.sendStatus(403);
  try{if(!await hq(q,s))return;next()}catch{if(!s.headersSent)s.sendStatus(503)}
 };
 app.get(base,guard,async(q,s)=>{
  try{const rows=await store.status();const items=expectedMedia().map(item=>{const row=rows.find(x=>key(x)===key(item));return {...item,status:!row?'missing':row.sha256===item.sha256&&row.bytes===item.bytes&&row.mime===item.mime?'ready':'conflict'}});s.json({revision:manifest.revision,items})}catch{s.sendStatus(503)}
 });
 app.get(base+'/uploader',guard,(q,s)=>{
  const nonce=createHash('sha256').update(randomBytes(32)).digest('base64');
  s.set('Content-Security-Policy',"default-src 'none'; script-src 'nonce-"+nonce+"'; connect-src 'self'; style-src 'unsafe-inline'; form-action 'none'; frame-ancestors 'none'; base-uri 'none'");
  s.type('html').send(`<!doctype html><html lang="ko"><meta charset="utf-8"><meta name="viewport" content="width=device-width"><title>FORTUNE 비공개 원본 등록</title><style>body{max-width:860px;margin:auto;padding:24px;font-family:sans-serif}button,input{font:inherit;padding:10px}li{margin:8px 0}#result{white-space:pre-wrap}</style><h1>FORTUNE 비공개 원본 등록</h1><p>본사 전용. 확정한 20종의 동일 SHA 원본만 저장하며 기존 고객 기록·결제에는 손대지 않습니다.</p><input id="files" type="file" multiple accept=".mp4,.png,.jpg,image/jpeg,image/png,video/mp4"><button id="start" disabled>확인된 파일 등록</button><p id="result" role="status">확인 중</p><ul id="list"></ul><script nonce="${nonce}">const base='/api/operations/keepsake-media';const f=document.getElementById('files'),b=document.getElementById('start'),o=document.getElementById('result'),l=document.getElementById('list');let items=[];const render=()=>{l.replaceChildren(...items.map(i=>{const x=document.createElement('li');x.textContent=i.style+'/'+i.wish+'/'+i.kind+' : '+i.status;return x}));o.textContent='등록 확인 '+items.filter(i=>i.status==='ready').length+' / '+items.length};async function refresh(){const r=await fetch(base,{credentials:'same-origin',cache:'no-store',referrerPolicy:'same-origin'});if(!r.ok)throw Error('본사 인증 또는 등록 준비가 필요합니다.');const data=await r.json();items=data.items;render();b.disabled=false}refresh().catch(e=>o.textContent=e.message);b.addEventListener('click',async()=>{b.disabled=true;try{for(const file of f.files){const candidates=items.filter(i=>i.bytes===file.size);if(!candidates.length){o.textContent='승인되지 않은 크기의 파일 제외';continue}const bytes=await file.arrayBuffer();const sha=Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',bytes)),x=>x.toString(16).padStart(2,'0')).join('');const item=candidates.find(i=>i.sha256===sha);if(!item)continue;if(item.status==='ready')continue;if(item.status==='conflict')throw Error('기존 파일 해시 불일치. 안전하게 중단했습니다.');const response=await fetch(base+'/'+[item.style,item.wish,item.kind].join('/'),{method:'POST',credentials:'same-origin',referrerPolicy:'same-origin',headers:{'Content-Type':'application/octet-stream'},body:bytes});if(!response.ok)throw Error('원본 등록 중단: '+item.style+'/'+item.wish+'/'+item.kind+' ('+response.status+')');item.status='ready';render()}await refresh()}catch(e){o.textContent=e.message;b.disabled=false}});</script></html>`);
 });

 app.post(base+'/:style/:wish/:kind',guard,(q,s,next)=>{
  const item=catalog.get([q.params.style,q.params.wish,q.params.kind].join('/'));
  if(!item||!q.is('application/octet-stream')||q.get('content-encoding')&&!/^identity$/i.test(q.get('content-encoding')))return s.sendStatus(400);
  if(uploading)return s.sendStatus(429);uploading=true;let released=false;
  const release=()=>{if(!released){released=true;uploading=false}};
  s.once('close',release);s.once('finish',release);
  express.raw({type:'application/octet-stream',limit:item.bytes,inflate:false})(q,s,err=>{if(err)return s.sendStatus(err.status===413?413:400);next()});
 },async(q,s)=>{
  const item=verifyMediaUpload(q.params.style,q.params.wish,q.params.kind,q.body);
  if(!item)return s.sendStatus(400);
  try{const ok=await store.insert(item,q.body);return ok?s.json({ok:true,sha256:item.sha256,bytes:item.bytes}):s.sendStatus(409)}catch{s.sendStatus(503)}
 });
}
