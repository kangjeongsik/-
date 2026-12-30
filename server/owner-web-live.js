import {createHash,randomBytes,scrypt,timingSafeEqual,createCipheriv,createDecipheriv,createHmac} from 'node:crypto';
import {promisify} from 'node:util';
import {readFileSync} from 'node:fs';
import {kioskId} from '../src/product-catalog.js';
import {createOwnerWeb,ownerWebTenant} from './owner-web-contract.js';
import {createOwnerInvoiceWorkflow} from './owner-web-invoice.js';

const derive=promisify(scrypt), hash=x=>createHash('sha256').update(x).digest('hex');
const own=(obj,id)=>Object.hasOwn(obj??{},id)?obj[id]:undefined;
const OK=body=>({status:200,body}),fail=(status,code)=>({status,body:{code}});
const validity=15*60*1000,sessionMs=30*60*1000;
const accountId=x=>kioskId(x)&&x===x.toLowerCase()?x:null;
const passwordOk=x=>typeof x==='string'&&x.length>=12&&x.length<=128&&!/^\d+$/.test(x);
const secretHashOk=x=>typeof x==='string'&&/^[a-f0-9]{32}:[a-f0-9]{128}$/.test(x);
const dummy=randomBytes(16).toString('hex')+':'+randomBytes(64).toString('hex');
async function passwordHash(p){const salt=randomBytes(16);return salt.toString('hex')+':'+(await derive(p,salt,64)).toString('hex')}
async function checkPassword(p,h){const [salt,value]=(secretHashOk(h)?h:dummy).split(':');const valueMatches=timingSafeEqual(await derive(typeof p==='string'&&p.length<=128?p:'invalid',Buffer.from(salt,'hex'),64),Buffer.from(value,'hex'));return secretHashOk(h)&&valueMatches}
const tokenOk=t=>typeof t==='string'&&/^[a-f0-9]{64}$/.test(t);
const revision=()=>randomBytes(16).toString('hex'), token=()=>randomBytes(32).toString('hex');
const safeBank=r=>r?{status:r.status,masked:r.masked,bankLabel:r.bankLabel,requestedAt:r.requestedAt,requestId:r.requestId}:null;
const trim=(s,n)=>typeof s==='string'&&s.trim().length>0&&s.trim().length<=n?s.trim():null;
const bankKey=k=>typeof k==='string'&&/^[a-fA-F0-9]{64}$/.test(k)?Buffer.from(k,'hex'):null;
function encryptBank({bankLabel,account,holder},key,storeId,requestId){
 const iv=randomBytes(12),cipher=createCipheriv('aes-256-gcm',key,iv);
 cipher.setAAD(Buffer.from(JSON.stringify([ownerWebTenant,storeId,requestId])));
 const value=Buffer.concat([cipher.update(JSON.stringify({bankLabel,account,holder}),'utf8'),cipher.final()]);
 return {version:1,algorithm:'aes-256-gcm',iv:iv.toString('base64'),tag:cipher.getAuthTag().toString('base64'),ciphertext:value.toString('base64')};
}
function bankRecordValid(row,key,storeId){
 try{const v=row.encrypted,decipher=createDecipheriv('aes-256-gcm',key,Buffer.from(v.iv,'base64'));
 decipher.setAAD(Buffer.from(JSON.stringify([ownerWebTenant,storeId,row.requestId])));decipher.setAuthTag(Buffer.from(v.tag,'base64'));
 const plain=JSON.parse(Buffer.concat([decipher.update(Buffer.from(v.ciphertext,'base64')),decipher.final()]).toString('utf8'));
 return /^\d{8,20}$/.test(plain.account)&&plain.account.slice(-4)===row.masked.slice(-4)&&plain.bankLabel===row.bankLabel&&Boolean(trim(plain.holder,80));
 }catch{return false}
}
export function remoteOwnerService({enabled=false,store,readSettings,readSales,bankEncryptionKey,invoiceEnabled=false,invoiceEvidenceKey,readFinalInvoiceBasis,readVerifiedExternalEvidence,readCostPolicy,readOnly=false,now=()=>Date.now()}={}){
 const key=bankKey(bankEncryptionKey);
 const ready=enabled&&store&&typeof readSettings==='function'&&typeof readSales==='function';
 const scope=readOnly?'view':'full';
 let concurrent=0;
 const storeExists=async id=>own((await readSettings()).stores,id);
 const memberOf=(d,id)=>own(d.members,id);
 const scopeMember=member=>Boolean(member&&(member.accessScope??'full')===scope);
 function session(d,t){
  if(!tokenOk(t))return null;
  const entry=own(d.sessions,hash(t)),member=entry&&memberOf(d,entry.id);
  if(!scopeMember(member)||member.active!==true||member.hqVerified!==true||member.tenantId!==ownerWebTenant||member.revision!==entry.revision||(entry.scope??'full')!==scope||entry.expiresAt<=now())return null;
  return {entry,member,id:entry.id};
 }
 function issue(d,id,member,old,t){
  d.sessions??={};const time=now();
  for(const [k,v] of Object.entries(d.sessions))if(v.expiresAt<=time||!memberOf(d,v.id)||memberOf(d,v.id).revision!==v.revision)delete d.sessions[k];
  if(tokenOk(old))delete d.sessions[hash(old)];
  if(Object.keys(d.sessions).length>=3000)return false;
  d.sessions[hash(t)]={id,revision:member.revision,expiresAt:time+sessionMs,scope};return true;
 }
 function limit(d,id,operation){
  // One durable global bound limits random unknown IDs without unbounded per-ID entries.
  const time=now();d.throttle??={};
  for(const [k,v] of Object.entries(d.throttle))if(v.until<=time)delete d.throttle[k];
  const keys=['global:'+operation,...(memberOf(d,id)?['member:'+id+':'+operation]:[])];
  for(const k of keys){const row=own(d.throttle,k);if(row&&row.count>=(k.startsWith('global:')?120:5))return false}
  for(const k of keys){const row=own(d.throttle,k)??{until:time+validity,count:0};row.count++;d.throttle[k]=row}
  return true;
 }
 function reset(d,id,operation){if(d.throttle)delete d.throttle['member:'+id+':'+operation]}
 function audit(d,event){d.audit??=[];if(d.audit.length>=20000)return false;d.audit.push({...event,at:new Date(now()).toISOString()});return true}
 async function resolve(t){const found=session(await store.read(),t);if(!found||!await storeExists(found.member.storeId))return null;
  return {userId:found.id,storeId:found.member.storeId,memberRevision:found.member.revision,tenantId:ownerWebTenant,role:'remote_store_owner',expiresAt:found.entry.expiresAt}}
 async function lookupMembership(id,storeId){const member=memberOf(await store.read(),id),saved=await storeExists(storeId);
  if(!scopeMember(member)||!saved||member.storeId!==storeId)return null;
  return {...member,userId:id,storeName:saved.name??storeId};
 }
 const invoice=createOwnerInvoiceWorkflow({enabled:Boolean(ready&&invoiceEnabled),store,session,memberOf,storeExists,checkPassword,limit,reset,audit,readFinalInvoiceBasis,readVerifiedExternalEvidence,evidenceKey:invoiceEvidenceKey,now});
 const dashboard=createOwnerWeb({enabled:ready,resolveSession:r=>resolve(r.token),lookupMembership,readSales,now,readCostPolicy,
  readBank:readOnly?undefined:async id=>{const v=own((await store.read()).banks,id);return v?.pending??v?.approved??null}});
 async function remote(action,body,t){
  if(!ready)return fail(404,'portal_disabled');
  if(!body||typeof body!=='object'||Array.isArray(body))return fail(400,'invalid_request');
  if(readOnly&&!['dashboard','sales-status','login','enroll','logout'].includes(action))return fail(403,'operation_not_allowed');
  if(action==='logout'){if(tokenOk(t))await store.change(d=>{const entry=own(d.sessions,hash(t));if(entry&&(entry.scope??'full')===scope)delete d.sessions[hash(t)]});return {...OK({ok:true}),clear:true}}
  if(action==='sales-status'){
   const response=await dashboard({action,body,token:t});
   if(response.status!==200)return response;
   if(!session(await store.read(),t))return fail(401,'login_required');
   return response;
  }
  if(action==='dashboard'){
   const response=await dashboard({action,body,token:t});
   if(response.status!==200)return response;
   const current=session(await store.read(),t);if(!current)return fail(401,'login_required');
   if(readOnly){const {store,range,totals,transactions}=response.body;return OK({store,range,totals,transactions});}
   const bank=own((await store.read()).banks,current.member.storeId);
   response.body.bankApproved=safeBank(bank?.approved);response.body.bankPending=safeBank(bank?.pending);
   response.body.bankEnrollmentReady=Boolean(key&&current.member.payeeVerified);
   response.body.invoice=await invoice.status({found:current,month:body.month});
   if(!session(await store.read(),t))return fail(401,'login_required');
   return response;
  }
  if(action==='login'||action==='enroll'){
   const allowedKeys=action==='login'?['username','password']:['username','activation','password','confirmation'];
   if(Object.keys(body).some(k=>!allowedKeys.includes(k)))return fail(400,'invalid_request');
   const id=accountId(body.username);if(!id||typeof body.password!=='string'||body.password.length>128)return fail(400,'invalid_request');
   if(concurrent>=3)return fail(429,'rate_limited');concurrent++;
   try{
    const allowed=await store.change(d=>limit(d,id,action));
    if(!allowed)return fail(429,'rate_limited');
    const member=memberOf(await store.read(),id);
    if(member&&!scopeMember(member))return fail(401,'login_required');
    let passwordHashValue=member?.passwordHash;
    let valid=false;
    if(action==='login')valid=await checkPassword(body.password,passwordHashValue);
    else {
     valid=passwordOk(body.password)&&body.password===body.confirmation&&tokenOk(body.activation)&&member?.activationUntil>now()&&
       member.activationHash===hash(body.activation)&&!member.passwordHash;
     if(valid)passwordHashValue=await passwordHash(body.password);
    }
    if(!valid||!scopeMember(member)||!member?.active||!member.hqVerified||!await storeExists(member.storeId))return fail(401,'login_required');
    const next=token();
    const result=await store.change(d=>{
     const fresh=memberOf(d,id);
     if(!scopeMember(fresh)||!fresh?.active||fresh.revision!==member.revision||fresh.passwordHash!==member.passwordHash||
       action==='enroll'&&(fresh.activationHash!==member.activationHash||fresh.activationUntil<=now()))return false;
     const updated=action==='enroll'?{...fresh,passwordHash:passwordHashValue,activationHash:null,activationUntil:null}:fresh;
     if(action==='enroll'&&!audit(d,{action:'enrolled',id,storeId:fresh.storeId}))return false;
     if(!issue(d,id,updated,t,next))return false;
     d.members[id]=updated;reset(d,id,action);return true;
    });
    return result?{...OK({ok:true}),token:next}:fail(409,'account_changed');
   }finally{concurrent--}
  }
  if(action==='invoice-register'){
   if(concurrent>=3)return fail(429,'rate_limited');concurrent++;
   try{return await invoice.register(body,t)}finally{concurrent--}
  }
  if(action==='bank-request'){
   if(!key)return fail(503,'secure_bank_enrollment_not_ready');
   const {bankLabel,account,holder,password,requestId}=body;
   if(Object.keys(body).some(k=>!['bankLabel','account','holder','password','requestId'].includes(k))||
      !trim(bankLabel,40)||typeof account!=='string'||!/^\d{8,20}$/.test(account)||!trim(holder,80)||typeof password!=='string'||password.length>128||!kioskId(requestId))return fail(400,'invalid_bank_request');
   const found=session(await store.read(),t);
   if(!found||!await storeExists(found.member.storeId))return fail(401,'login_required');
   if(found.member.payeeVerified!==true)return fail(403,'payee_verification_required');
   if(concurrent>=3)return fail(429,'rate_limited');concurrent++;
   try{
    if(!await store.change(d=>limit(d,found.id,'bank')))return fail(429,'rate_limited');
    if(!await checkPassword(password,found.member.passwordHash))return fail(403,'step_up_required');
    const storeId=found.member.storeId;
    const payload={bankLabel:bankLabel.trim(),account,holder:holder.trim()};
    const encrypted=encryptBank(payload,key,storeId,requestId);
    const accountDigest=createHmac('sha256',createHmac('sha256',key).update('bank-digest-v1').digest()).update(JSON.stringify([storeId,requestId,payload])).digest('hex');
    return await store.change(d=>{
     const current=session(d,t);
     if(!current||current.id!==found.id||current.member.revision!==found.member.revision||current.member.payeeVerified!==true)return fail(403,'membership_changed');
     d.banks??={};const previous=own(d.banks,storeId)??{requests:{}};
     const prior=own(previous.requests,requestId);
     if(prior)return prior.accountDigest===accountDigest?OK({bank:safeBank(prior),message:'이미 등록된 신청입니다.'}):fail(409,'duplicate_request');
     if(previous.pending||Object.keys(previous.requests??{}).length>=1000)return fail(409,'bank_review_pending');
     const record={requestId,status:'pending',bankLabel:payload.bankLabel,masked:'****'+account.slice(-4),accountDigest,encrypted,requestedBy:found.id,memberRevision:found.member.revision,requestedAt:new Date(now()).toISOString()};
     if(!audit(d,{action:'bank_requested',id:found.id,storeId,requestId}))return fail(503,'audit_capacity');
     previous.requests??={};previous.requests[requestId]=record;previous.pending=record;d.banks[storeId]=previous;reset(d,found.id,'bank');
     return OK({bank:safeBank(record),bankApproved:safeBank(previous.approved),message:'본사 확인 대기. 기존 지급계좌는 변경되지 않습니다.'});
    });
   }finally{concurrent--}
  }
  return fail(403,'operation_not_allowed');
 }
 async function hq(action,body,actor){
  if(!ready)return fail(404,'portal_disabled');
  if(actor?.role!=='hq'||actor.mustChange||!kioskId(actor.id))return fail(403,'hq_required');
  if(readOnly&&!['list','provision','reset','revoke'].includes(action))return fail(403,'operation_not_allowed');
  if(action==='invoice-list')return invoice.hqList(actor);
  if(action==='invoice-review')return invoice.review(body,actor);
  if(action==='list'){
   const d=await store.read();
   return OK({members:Object.entries(d.members??{}).filter(([,r])=>scopeMember(r)).map(([id,r])=>({id,storeId:r.storeId,active:r.active,payeeVerified:r.payeeVerified,status:r.passwordHash?'enrolled':'awaiting_enrollment'})),banks:readOnly?[]:Object.entries(d.banks??{}).map(([storeId,r])=>({storeId,pending:safeBank(r.pending),approved:safeBank(r.approved)}))});
  }
  if(action==='provision'){
   const id=accountId(body.id),storeId=kioskId(body.storeId),supplierReference=kioskId(body.supplierReference);
   if(!id||!storeId||!supplierReference||body.hqVerified!==true||body.payeeVerified!==true||!await storeExists(storeId))return fail(400,'verified_membership_required');
   const activation=token();
   const result=await store.change(d=>{
    d.members??={};if(memberOf(d,id)||Object.keys(d.members).length>=3000)return fail(409,'already_exists');
    if(!audit(d,{action:'member_provisioned',id,storeId,hq:actor.id,supplierReference}))return fail(503,'audit_capacity');
    d.members[id]={tenantId:ownerWebTenant,accessScope:scope,storeId,active:true,hqVerified:true,payeeVerified:true,supplierReference,revision:revision(),activationHash:hash(activation),activationUntil:now()+validity};
    return OK({activation,expiresInSeconds:validity/1000,id});
   });return result;
  }
  if(action==='revoke'||action==='reset'){
   const id=accountId(body.id);if(!id)return fail(400,'invalid_member');
   const activation=action==='reset'?token():null;
   return store.change(d=>{
    const m=memberOf(d,id);if(!scopeMember(m)||action==='reset'&&!m.active)return fail(409,'member_not_found');
    if(!audit(d,{action:'member_'+action,id,storeId:m.storeId,hq:actor.id})&&action!=='revoke')return fail(503,'audit_capacity');
    d.members[id]={...m,revision:revision(),...(action==='revoke'?{active:false,activationHash:null,activationUntil:null,revokedBy:actor.id,revokedAt:new Date(now()).toISOString()}:{passwordHash:null,activationHash:hash(activation),activationUntil:now()+validity})};
    for(const [k,v] of Object.entries(d.sessions??{}))if(v.id===id)delete d.sessions[k];
    return OK({ok:true,...(activation?{activation,expiresInSeconds:validity/1000}:{})});
   });
  }
  if(action==='review-bank'){
   const {storeId,requestId,decision,last4,verificationReference}=body;
   if(!kioskId(storeId)||!kioskId(requestId)||!['approve','reject'].includes(decision)||!kioskId(verificationReference)||
     !/^\d{4}$/.test(last4)||body.ownerVerified!==true)return fail(400,'verification_required');
   if(!await storeExists(storeId))return fail(409,'store_not_found');
   return store.change(d=>{
    const b=own(d.banks,storeId),r=b?.pending,m=r&&memberOf(d,r.requestedBy);
    if(!r||r.requestId!==requestId||r.masked.slice(-4)!==last4||(decision==='approve'&&(!m?.active||m.storeId!==storeId||m.revision!==r.memberRevision)))return fail(409,'bank_request_changed');
    if(decision==='approve'&&(!key||!bankRecordValid(r,key,storeId)))return fail(503,'vault_not_ready');
    if(!audit(d,{action:'bank_'+decision,storeId,requestId,hq:actor.id,verificationReference}))return fail(503,'audit_capacity');
    const result={...r,status:decision==='approve'?'verified':'rejected',reviewedBy:actor.id,verificationReference,reviewedAt:new Date(now()).toISOString()};
    b.pending=null;
    if(decision==='approve'){
     if(b.approved){const old=b.requests[b.approved.requestId];if(old){delete old.encrypted;old.status='superseded';}}
     b.approved=result;
    }else delete result.encrypted;
    b.requests[requestId]=result;
    return OK({bank:safeBank(result)});
   });
  }
  return fail(403,'operation_not_allowed');
 }
 return {remote,hq,enabled:()=>Boolean(ready),sessionMs};
}

const cookie='fortune_remote_owner',cookieOptions={httpOnly:true,secure:true,sameSite:'strict',path:'/api/store-owner'};
export function installRemoteOwnerWeb(app,{service,expectedOrigin,transport,authorizeHq,asyncRoute}){
 const page=()=>readFileSync(new URL('./owner-web.html',import.meta.url),'utf8');
 const hqPage=()=>readFileSync(new URL('./owner-web-hq.html',import.meta.url),'utf8');
 const gate=async(q,s)=>{
  s.set('Cache-Control','no-store');s.set('X-Robots-Tag','noindex, nofollow');s.removeHeader('Access-Control-Allow-Origin');
  if(!service.enabled()||!expectedOrigin)return s.sendStatus(404);
  if(!await transport(q))return s.sendStatus(426);
  if(q.get('host')!==new URL(expectedOrigin).host)return s.sendStatus(403);
  if(q.method==='POST'&&(q.get('origin')!==expectedOrigin||q.get('host')!==new URL(expectedOrigin).host||q.get('sec-fetch-site')&&q.get('sec-fetch-site')!=='same-origin'))return s.sendStatus(403);
  return true;
 };
 app.get('/store-owner',asyncRoute(async(q,s)=>{if(await gate(q,s)!==true)return;s.set('Content-Security-Policy',"default-src 'none'; script-src 'unsafe-inline'; style-src 'unsafe-inline'; connect-src 'self'; frame-ancestors 'none'; base-uri 'none'; form-action 'none'").type('html').send(page())}));
 app.get('/store-owner-hq',asyncRoute(async(q,s)=>{if(await gate(q,s)!==true)return;s.set('Content-Security-Policy',"default-src 'none'; script-src 'unsafe-inline'; style-src 'unsafe-inline'; connect-src 'self'; frame-ancestors 'none'; base-uri 'none'; form-action 'none'").type('html').send(hqPage())}));
 app.post('/api/store-owner/:action',asyncRoute(async(q,s)=>{
  if(await gate(q,s)!==true)return;
  const t=q.headers.cookie?.match(/(?:^|;\s*)fortune_remote_owner=([a-f0-9]{64})(?:;|$)/)?.[1];
  const r=await service.remote(q.params.action,q.body,t);
  if(r.token)s.cookie(cookie,r.token,{...cookieOptions,maxAge:service.sessionMs});
  if(r.clear)s.clearCookie(cookie,cookieOptions);
  s.status(r.status).json(r.body);
 }));
 app.post('/api/operations/owner-web/:action',asyncRoute(async(q,s)=>{
  if(await gate(q,s)!==true)return;
  const actor=await authorizeHq(q,s);if(!actor)return;
  const r=await service.hq(q.params.action,q.body??{},actor);s.status(r.status).json(r.body);
 }));
}
