import {ownerOverview} from './operations.js';
import {previewOwnerCosts} from './owner-cost-preview.js';
import {kioskId,validDay} from '../src/product-catalog.js';

const plain=x=>x&&typeof x==='object'&&!Array.isArray(x);
const fail=(status,code)=>({status,body:{code}});
const ok=body=>({status:200,body});
const monthRange=month=>{
 if(typeof month!=='string'||!/^\d{4}-(0[1-9]|1[0-2])$/.test(month))return null;
 const start=month+'-01'; if(!validDay(start))return null;
 const [year,m]=month.split('-').map(Number);
 if(year<2000||year>2100)return null;
 return {start,end:new Date(Date.UTC(year,m,0)).toISOString().slice(0,10)};
};
const safeBank=row=>row?{status:['pending','verified','rejected'].includes(row.status)?row.status:'unknown',
 masked:typeof row.masked==='string'&&/^\*{4,12}\d{4}$/.test(row.masked)?row.masked:null,
 bankLabel:typeof row.bankLabel==='string'?row.bankLabel.slice(0,40):null,
 requestedAt:row.requestedAt??null}:null;
export const ownerWebTenant='smartviewplus';
// Candidate only. No route is installed in existing server.js. Production callers
// must supply durable verified remote sessions, contract membership and secure vault.
export function createOwnerWeb({enabled=false,resolveSession,lookupMembership,readSales,readBank,
 readInvoiceStatus,consumeStepUp,requestBankReview,readCostPolicy,now=()=>Date.now()}={}){
 const ready=enabled&&typeof resolveSession==='function'&&typeof lookupMembership==='function'&&typeof readSales==='function';
 async function authorize(request){
  if(!ready)return fail(503,'portal_not_ready');
  const actor=await resolveSession(request);
  if(!actor||actor.role!=='remote_store_owner'||actor.tenantId!==ownerWebTenant||
    !kioskId(actor.userId)||!kioskId(actor.storeId)||!Number.isFinite(actor.expiresAt)||actor.expiresAt<=now())return fail(401,'login_required');
  const member=await lookupMembership(actor.userId,actor.storeId);
  if(!member||member.active!==true||member.hqVerified!==true||member.tenantId!==ownerWebTenant||
     member.userId!==actor.userId||member.storeId!==actor.storeId||
     member.revision!==actor.memberRevision)return fail(403,'store_membership_required');
  return {actor,member};
 }
 return async function route(request){
  const auth=await authorize(request);if(auth.status)return auth;
  const {actor,member}=auth;
  const body=request.body??{};
  if(!plain(body)||Object.keys(body).some(k=>!['month','bankLabel','account','holder','stepUpProof','requestId'].includes(k)))return fail(400,'unexpected_fields');
  if(request.action==='sales-status'){
   const range=monthRange(body.month);
   if(!range||Object.keys(body).some(k=>k!=='month'))return fail(400,'invalid_month');
   const at=now(),today=new Intl.DateTimeFormat('en-CA',{timeZone:'Asia/Seoul',year:'numeric',month:'2-digit',day:'2-digit'}).format(new Date(at));
   const rows=ownerOverview(await readSales(),actor.storeId).transactions.filter(r=>r.storeId===actor.storeId&&!r.mock&&validDay(r.date));
   const summarize=items=>{
    const sum=(key,state)=>items.reduce((total,r)=>total+(!state||r.state===state?(Number.isSafeInteger(r[key])?r[key]:0):0),0);
    const gross=sum('amount'),refund=sum('refundAmount'),cancelled=items.reduce((n,r)=>n+(r.cancelled&&!r.refunded?r.amount:0),0);
    const adjustments=items.flatMap(r=>r.unappliedAdjustmentCandidates??[]);
    return {count:items.length,gross,refund,cancelled,net:gross-refund-cancelled,pending:sum('appliedShare','pending'),confirmed:sum('appliedShare','confirmed'),paid:sum('appliedShare','paid'),unappliedAdjustmentCount:adjustments.length,unappliedAdjustmentAmount:adjustments.reduce((n,a)=>n+a.amount,0),unrated:items.filter(r=>r.appliedShare==null&&!r.closed).length};
   };
   const policy=typeof readCostPolicy==='function'?await readCostPolicy(actor.storeId):null;
   const costPreview=policy?previewOwnerCosts({rows,storeId:actor.storeId,history:policy.history,from:range.start,to:range.end}):null;
   return ok({asOf:new Date(at).toISOString(),today,range,daily:summarize(rows.filter(r=>r.date===today)),monthly:summarize(rows.filter(r=>r.date>=range.start&&r.date<=range.end)),costPreview});
  }
  if(request.action==='dashboard'){
   const range=monthRange(body.month);
   if(!range||Object.keys(body).some(k=>k!=='month'))return fail(400,'invalid_month');
   // Reuse existing immutable settlement snapshots. Do not calculate a new invoice or tax basis.
   const data=ownerOverview(await readSales(),actor.storeId);
   const rows=data.transactions.filter(r=>r.storeId===actor.storeId&&!r.mock&&validDay(r.date)&&r.date>=range.start&&r.date<=range.end);
   const sum=(key,status)=>rows.reduce((s,r)=>s+(!status||r.state===status?(Number.isSafeInteger(r[key])?r[key]:0):0),0);
   const gross=sum('amount'),refund=rows.reduce((s,r)=>s+r.refundAmount+(r.cancelled&&!r.refunded?r.amount:0),0);
   const bank=typeof readBank==='function'?safeBank(await readBank(actor.storeId)):null;
   // Actual Korean tax invoice issuance/registration is not available without separate supplier
   // verification, finalized tax basis, and Popbill provider integration.
   const invoice=typeof readInvoiceStatus==='function'?await readInvoiceStatus(actor.storeId,body.month):null;
   return ok({store:{name:member.storeName,storeId:actor.storeId},range,totals:{gross,net:gross-refund,refund,count:rows.length,pending:sum('appliedShare','pending'),confirmed:sum('appliedShare','confirmed'),paid:sum('appliedShare','paid'),unrated:rows.filter(r=>r.appliedShare==null&&!r.closed).length},
    transactions:rows.map(({date,product,deviceId,amount,refundAmount,cancelled,state,closed,appliedShare,settlementPeriod,settledAt})=>({date,product,deviceId,amount,refundAmount,cancelled,state,closed,appliedShare,settlementPeriod,settledAt})),
    bank,invoice:{enabled:false,state:invoice?.state==='issued_verified'?'issued_verified':'not_enabled',message:'세금계산서는 공급자·정산 확정 근거 및 발행 연동 확인 후 이용할 수 있습니다.'}});
  }
  if(request.action==='bank-request'){
   if(Object.keys(body).some(k=>!['bankLabel','account','holder','stepUpProof','requestId'].includes(k)))return fail(400,'unexpected_fields');
   if(member.payeeVerified!==true||typeof consumeStepUp!=='function'||typeof requestBankReview!=='function')return fail(503,'secure_bank_enrollment_not_ready');
   if(typeof body.bankLabel!=='string'||!body.bankLabel.trim()||body.bankLabel.length>40||
      typeof body.account!=='string'||!/^\d{8,20}$/.test(body.account)||
      typeof body.holder!=='string'||!body.holder.trim()||body.holder.length>80||
      typeof body.stepUpProof!=='string'||!kioskId(body.requestId))return fail(400,'invalid_bank_request');
   // The adapter MUST bind proof + durable idempotency to this exact actor, store, request,
   // operation and submitted account digest, and reject replay; raw details never in normal reads.
   const change={storeId:actor.storeId,userId:actor.userId,requestId:body.requestId,
     bankLabel:body.bankLabel.trim(),account:body.account,holder:body.holder.trim(),memberRevision:member.revision};
   if(!await consumeStepUp(actor,body.stepUpProof,change))return fail(403,'step_up_required');
   const result=await requestBankReview(change);
   if(result?.status!=='pending')return fail(409,'bank_request_not_recorded');
   return ok({bank:safeBank(result),message:'본사 확인 대기. 확인 전 기존 지급계좌는 변경되지 않습니다.'});
  }
  return fail(403,'operation_not_allowed');
 };
}
