import {readFileSync} from 'node:fs';
// Independent, default-off authenticated view. Never exposes bank/invoice writes.
export function installRemoteOwnerReadOnly(app,{service,expectedOrigin,transport,authorizeHq,asyncRoute}){
 const cookies={httpOnly:true,secure:true,sameSite:'strict',path:'/api/store-owner-view'};
 const cookie='fortune_remote_owner_view';
 const gate=async(q,s)=>{
  s.set('Cache-Control','no-store');s.set('X-Robots-Tag','noindex, nofollow');s.removeHeader('Access-Control-Allow-Origin');
  if(!service.enabled()||!expectedOrigin)return s.sendStatus(404);
  if(!await transport(q))return s.sendStatus(426);
  if(q.get('host')!==new URL(expectedOrigin).host)return s.sendStatus(403);
  if(q.method==='POST'&&(q.get('origin')!==expectedOrigin||q.get('sec-fetch-site')&&q.get('sec-fetch-site')!=='same-origin'))return s.sendStatus(403);
  return true;
 };
 app.get('/store-owner-view',asyncRoute(async(q,s)=>{
  if(await gate(q,s)!==true)return;
  const page=readFileSync(new URL('./owner-web.html',import.meta.url),'utf8').replaceAll('/api/store-owner/','/api/store-owner-view/')
   .replaceAll('<button data-page="bank">','<button hidden data-page="bank">').replaceAll('<button data-page="invoice">','<button hidden data-page="invoice">')
   .replace('</style>','nav [data-page="bank"],nav [data-page="invoice"],#bank,#invoice{display:none!important}</style>');
  s.set('Content-Security-Policy',"default-src 'none'; script-src 'unsafe-inline'; style-src 'unsafe-inline'; connect-src 'self'; frame-ancestors 'none'; base-uri 'none'; form-action 'none'").type('html').send(page);
 }));
 app.get('/api/operations/owner-view/hq',asyncRoute(async(q,s)=>{
  if(await gate(q,s)!==true)return;const actor=await authorizeHq(q,s);if(!actor)return;
  const page=readFileSync(new URL('./owner-web-hq.html',import.meta.url),'utf8').replaceAll('/api/operations/owner-web/','/api/operations/owner-view/')
     .replace('</style>','section:nth-of-type(3),section:nth-of-type(4){display:none!important}</style>');
  s.set('Content-Security-Policy',"default-src 'none'; script-src 'unsafe-inline'; style-src 'unsafe-inline'; connect-src 'self'; frame-ancestors 'none'; base-uri 'none'; form-action 'none'").type('html').send(page);
 }));
 app.post('/api/store-owner-view/:action',asyncRoute(async(q,s)=>{
  if(await gate(q,s)!==true)return;
  if(!['dashboard','sales-status','login','enroll','logout'].includes(q.params.action))return s.sendStatus(403);
  const t=q.headers.cookie?.match(/(?:^|;\s*)fortune_remote_owner_view=([a-f0-9]{64})(?:;|$)/)?.[1],r=await service.remote(q.params.action,q.body,t);
  if(r.token)s.cookie(cookie,r.token,{...cookies,maxAge:service.sessionMs});
  if(r.clear)s.clearCookie(cookie,cookies);
  s.status(r.status).json(r.body);
 }));
 app.post('/api/operations/owner-view/:action',asyncRoute(async(q,s)=>{
  if(await gate(q,s)!==true)return;
  if(!['list','provision','reset','revoke'].includes(q.params.action))return s.sendStatus(403);
  const actor=await authorizeHq(q,s);if(!actor)return;
  const r=await service.hq(q.params.action,q.body??{},actor);s.status(r.status).json(r.body);
 }));
}
