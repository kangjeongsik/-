import {createHash,createHmac} from 'node:crypto';
import {kioskId,validDay} from '../src/product-catalog.js';
const TENANT='smartviewplus';
const fail=(status,code)=>({status,body:{code}}),ok=body=>({status:200,body});
const own=(obj,k)=>Object.hasOwn(obj??{},k)?obj[k]:undefined;
const validMonth=x=>typeof x==='string'&&/^\d{4}-(0[1-9]|1[0-2])$/.test(x)&&+x.slice(0,4)>=2000&&+x.slice(0,4)<=2100;
const hex=x=>typeof x==='string'&&/^[a-f0-9]{64}$/.test(x);
function approvalNo(x){
 if(typeof x!=='string')return null;
 const v=x.trim().toLowerCase();
 if(/^\d{8}-\d{8}-[a-z0-9]{8}$/.test(v))return v.replaceAll('-','');
 return /^\d{16}[a-z0-9]{8}$/.test(v)?v:null;
}
const opaqueRef=x=>kioskId(x)&&!/\d{8}-?\d{8}-?[a-z0-9]{8}/i.test(x);
const won=x=>Number.isSafeInteger(x)&&x>=0&&x<=100000000000;
const keys=(body,allowed)=>body&&typeof body==='object'&&!Array.isArray(body)&&Object.keys(body).every(k=>allowed.includes(k));
const lockId=(storeId,month)=>storeId+':'+month;
const SHA=x=>createHash('sha256').update(JSON.stringify(x)).digest('hex');
const publicRecord=r=>r?{requestId:r.requestId,status:r.status,maskedApproval:r.maskedApproval,writeDate:r.writeDate,
 requestedAt:r.requestedAt,reviewedAt:r.reviewedAt??null,rejectionReason:r.rejectionReason??null}:null;
const basisFields=b=>[b.tenantId,b.storeId,b.month,b.basisId,b.revision,b.finalApprovalRef,b.supplierReference,b.receiverReference,b.taxTreatment,b.supplyWon,b.vatWon,b.totalWon];
function validBasis(b,storeId,month,supplierReference){
 return b&&b.tenantId===TENANT&&b.storeId===storeId&&b.month===month&&b.state==='FINAL_CONFIRMED'&&
 b.finalEvidenceVerified===true&&b.basisVersion==='owner_settlement_final_v1'&&b.vatCalculationVerified===true&&b.supplierVerified===true&&b.receiverVerified===true&&b.taxTreatment==='standard_vat'&&kioskId(b.basisId)&&kioskId(b.revision)&&
 kioskId(b.finalApprovalRef)&&kioskId(b.supplierReference)&&kioskId(b.receiverReference)&&b.supplierReference!==b.receiverReference&&
 (supplierReference===undefined||supplierReference===b.supplierReference)&&
 won(b.supplyWon)&&b.supplyWon>0&&won(b.vatWon)&&b.vatWon>0&&won(b.totalWon)&&b.totalWon===b.supplyWon+b.vatWon;
}
const hashBasis=b=>SHA(basisFields(b));
// Candidate only: authoritative final invoice basis + independently verified external evidence adapters
// must be supplied by a future trusted server, never from owner or HQ browser body.
// This module cannot issue an invoice or unlock payout. Existing payout implementation untouched.
export function createOwnerInvoiceWorkflow({enabled=false,store,session,memberOf,storeExists,checkPassword,limit,reset,audit,
 readFinalInvoiceBasis,readVerifiedExternalEvidence,evidenceKey,now=()=>Date.now()}={}){
 const key=typeof evidenceKey==='string'&&hex(evidenceKey)?Buffer.from(evidenceKey,'hex'):null;
 const ready=Boolean(enabled&&key&&store&&typeof readFinalInvoiceBasis==='function'&&typeof readVerifiedExternalEvidence==='function');
 const hmac=x=>createHmac('sha256',key).update(x).digest('hex');
 const stamp=()=>new Date(now()).toISOString();
 const fingerprint=key?hmac('owner-invoice-evidence-key-v1'):null;
 const keyCurrent=d=>Boolean(fingerprint&&(
   d.ownerInvoiceKeyFingerprint===fingerprint||
   (!d.ownerInvoiceKeyFingerprint&&!Object.keys(d.ownerInvoices??{}).length&&!Object.keys(d.ownerInvoiceAccepted??{}).length&&!Object.keys(d.ownerInvoiceDocuments??{}).length)
 ));
 const recordKey=approval=>hmac('nts-approval-v1:'+approval);
 async function findBasis(storeId,month,supplierReference){
  try{const b=await readFinalInvoiceBasis({tenantId:TENANT,storeId,month});
   return validBasis(b,storeId,month,supplierReference)?structuredClone(b):null;
  }catch{return null}
 }
 function ownerValid(found){return found?.member?.tenantId===TENANT&&found.member.active===true&&found.member.hqVerified===true&&found.member.payeeVerified===true&&kioskId(found.member.supplierReference)}
 function view(b,r){
  if(!b)return {enabled:ready,state:'basis_unconfirmed',registrationReady:false,issueReady:false,payoutEligible:false,payoutState:'not_connected',
   message:'세금계산서 기준 금액과 공급받는 사업자가 확인되지 않았습니다. 본사 확인 후 등록할 수 있습니다.',record:publicRecord(r)};
  const basisHash=hashBasis(b),match=!r||r.basisHash===basisHash;
  const state=!match?'basis_changed':r?.status??'awaiting_registration';
  const text={basis_changed:r?.status==='rejected'?'새 확정 기준으로 다시 등록할 수 있습니다.':'정산·세금계산서 기준이 변경되었습니다. 본사 재확인이 필요합니다.',
   awaiting_registration:'기존 발행 세금계산서를 등록할 수 있습니다.',pending:'기존 발행 증빙을 본사에서 확인 중입니다.',
   evidence_confirmed:'기존 발행 증빙 확인 완료. 지급은 별도 본사 처리이며 이 기능으로 실행되지 않습니다.',rejected:'증빙이 반려되었습니다. 정확한 내용을 확인 후 새 신청을 등록해 주세요.'};
  return {enabled:ready,state,registrationReady:ready&&(!r||r.status==='rejected'),issueReady:false,payoutEligible:false,payoutState:'not_connected',
   basis:{month:b.month,basisHash,supplyWon:b.supplyWon,vatWon:b.vatWon,totalWon:b.totalWon},record:publicRecord(r),message:text[state]||'확인 필요'};
 }
 async function status({found,month}){
  const disabled={enabled:false,state:'not_enabled',registrationReady:false,issueReady:false,payoutEligible:false,payoutState:'not_connected',
    message:'세금계산서 연동 준비 중입니다. 현재 발행·등록·지급을 수행하지 않습니다.'};
  if(!ready||!ownerValid(found)||!validMonth(month))return disabled;
  if(!await storeExists(found.member.storeId))return disabled;
  const b=await findBasis(found.member.storeId,month,found.member.supplierReference);
  const d=await store.read(),current=memberOf(d,found.id);
  if(!keyCurrent(d)||!current?.active||current.revision!==found.member.revision||current.storeId!==found.member.storeId||!current.hqVerified||!current.payeeVerified||current.supplierReference!==found.member.supplierReference)return disabled;
  return view(b,own(d.ownerInvoices,lockId(found.member.storeId,month))?.current);
 }
 async function register(body,t){
  if(!ready)return fail(503,'invoice_registration_not_ready');
  if(!keys(body,['month','requestId','basisHash','approvalNumber','writeDate','password'])||!validMonth(body.month)||!opaqueRef(body.requestId)||
     !hex(body.basisHash)||!approvalNo(body.approvalNumber)||!validDay(body.writeDate)||body.writeDate.slice(0,7)!==body.month||
     approvalNo(body.approvalNumber).slice(0,8)!==body.writeDate.replaceAll('-','')||
     typeof body.password!=='string'||body.password.length>128)return fail(400,'invalid_invoice_registration');
  const found=session(await store.read(),t);
  if(!ownerValid(found)||!await storeExists(found.member.storeId))return fail(401,'login_required');
  if(!await store.change(d=>limit(d,found.id,'invoice')))return fail(429,'rate_limited');
  if(!await checkPassword(body.password,found.member.passwordHash))return fail(403,'step_up_required');
  const id=lockId(found.member.storeId,body.month),approved=approvalNo(body.approvalNumber),approvalHash=recordKey(approved);
  const digest=hmac(JSON.stringify([id,body.requestId,body.basisHash,approvalHash,body.writeDate]));
  return store.change(async d=>{
   if(!keyCurrent(d))return fail(503,'invoice_vault_not_ready');
   const fresh=session(d,t);
   if(!ownerValid(fresh)||fresh.id!==found.id||fresh.member.revision!==found.member.revision||fresh.member.storeId!==found.member.storeId)return fail(403,'membership_changed');
   const basis=await findBasis(fresh.member.storeId,body.month,fresh.member.supplierReference);
   if(!basis||hashBasis(basis)!==body.basisHash)return fail(409,'invoice_basis_changed');
   d.ownerInvoices??={};const row=own(d.ownerInvoices,id)??{requests:{}};
   const prior=own(row.requests,body.requestId);
   if(prior){if(prior.digest!==digest)return fail(409,'duplicate_request');reset?.(d,fresh.id,'invoice');return ok({invoice:view(basis,row.current),duplicate:true});}
   if(row.current&&row.current.status!=='rejected')return fail(409,'invoice_review_pending_or_confirmed');
   if(Object.keys(row.requests).length>=50||(!own(d.ownerInvoices,id)&&Object.keys(d.ownerInvoices).length>=20000))return fail(503,'invoice_capacity');
   if(!audit(d,{action:'owner_invoice_registered',storeId:fresh.member.storeId,month:body.month,requestId:body.requestId,memberId:fresh.id,basisHash:body.basisHash}))return fail(503,'audit_capacity');
   const rec={requestId:body.requestId,status:'pending',basisHash:body.basisHash,approvalHash,maskedApproval:'********************'+approved.slice(-4),
    writeDate:body.writeDate,requestedAt:stamp(),memberId:fresh.id,memberRevision:fresh.member.revision,digest};
   row.requests[body.requestId]=rec;row.current=rec;d.ownerInvoices[id]=row;
   d.ownerInvoiceKeyFingerprint=fingerprint;reset?.(d,fresh.id,'invoice');
   return ok({invoice:view(basis,rec),duplicate:false});
  });
 }
 async function hqList(actor){
  if(!ready)return fail(503,'invoice_registration_not_ready');
  if(actor?.role!=='hq'||actor.mustChange||!kioskId(actor.id))return fail(403,'hq_required');
  const d=await store.read(),rows=[];if(!keyCurrent(d))return fail(503,'invoice_vault_not_ready');
  for(const [id,r] of Object.entries(d.ownerInvoices??{})){
   const [storeId,month]=id.split(':');if(!kioskId(storeId)||!validMonth(month)||!r.current)continue;
   // list only unresolved entries. No actual document number, supplier number,
   // hashes or evidence internals leave the route except current basis hash.
   if(r.current.status!=='pending')continue;
   const basis=await findBasis(storeId,month);
   rows.push({storeId,month,basis: basis?{basisHash:hashBasis(basis),supplyWon:basis.supplyWon,vatWon:basis.vatWon,totalWon:basis.totalWon}:null,
    ...publicRecord(r.current),requestBasisHash:r.current.basisHash,basisCurrent:Boolean(basis&&r.current.basisHash===hashBasis(basis))});
   if(rows.length>=200)break;
  }
  return ok({entries:rows,issueReady:false,payoutEligible:false});
 }
 async function review(body,actor){
  if(!ready)return fail(503,'invoice_registration_not_ready');
  if(actor?.role!=='hq'||actor.mustChange||!kioskId(actor.id))return fail(403,'hq_required');
  if(!keys(body,['storeId','month','requestId','basisHash','decision','evidenceRef','reason'])||
    !kioskId(body.storeId)||!validMonth(body.month)||!opaqueRef(body.requestId)||!hex(body.basisHash)||
    !['confirm','reject'].includes(body.decision)||
    (body.decision==='confirm'&&(!opaqueRef(body.evidenceRef)||body.reason!==undefined))||
    (body.decision==='reject'&&(!['document_mismatch','not_accepted','supplier_mismatch','other'].includes(body.reason)||body.evidenceRef!==undefined)))return fail(400,'invalid_invoice_review');
  if(!await storeExists(body.storeId))return fail(409,'store_not_found');
  const id=lockId(body.storeId,body.month);
  return store.change(async d=>{
   if(!keyCurrent(d))return fail(503,'invoice_vault_not_ready');
   const row=own(d.ownerInvoices,id),r=row?.current;
   if(!r||r.requestId!==body.requestId||r.basisHash!==body.basisHash)return fail(409,'invoice_request_changed');
   if(r.status!=='pending')return fail(409,'invoice_request_changed');
   const m=memberOf(d,r.memberId);
   if(body.decision==='reject'){
    if(!audit(d,{action:'owner_invoice_rejected',storeId:body.storeId,month:body.month,requestId:r.requestId,hqId:actor.id,reason:body.reason}))return fail(503,'audit_capacity');
    const next={...r,status:'rejected',rejectionReason:body.reason,reviewedAt:stamp()};row.current=next;row.requests[r.requestId]=next;
    return ok({invoice:publicRecord(next),payoutEligible:false});
   }
   if(!m?.active||m.tenantId!==TENANT||m.storeId!==body.storeId||m.revision!==r.memberRevision||!m.hqVerified||!m.payeeVerified)return fail(409,'membership_changed');
   const basis=await findBasis(body.storeId,body.month,m.supplierReference);
   if(!basis||hashBasis(basis)!==body.basisHash)return fail(409,'invoice_basis_changed');
   let evidence;
   try{evidence=await readVerifiedExternalEvidence({tenantId:TENANT,storeId:body.storeId,month:body.month,evidenceRef:body.evidenceRef});}
   catch{return fail(503,'invoice_evidence_not_ready')}
   // Only independent HQ/document provider adapter may attest these facts.
   // NTS approval number alone is NOT a successful NTS transmission.
   if(!evidence||evidence.tenantId!==TENANT||evidence.storeId!==body.storeId||evidence.month!==body.month||
      evidence.evidenceRef!==body.evidenceRef||evidence.source!=='external_issued_verified'||evidence.independentlyVerified!==true||
      !['home_tax_verified','popbill_verified'].includes(evidence.proofSource)||!hex(evidence.evidenceDigest)||evidence.documentType!=='taxinvoice'||
      evidence.taxTreatment!==basis.taxTreatment||evidence.supplierReference!==basis.supplierReference||evidence.receiverReference!==basis.receiverReference||
      evidence.supplyWon!==basis.supplyWon||evidence.vatWon!==basis.vatWon||evidence.totalWon!==basis.totalWon||
      evidence.writeDate!==r.writeDate||evidence.stateCode!==304||evidence.ntsResultCode!=='SUC001'||evidence.modifyCode!==0||
      !approvalNo(evidence.approvalNumber)||recordKey(approvalNo(evidence.approvalNumber))!==r.approvalHash)return fail(409,'invoice_evidence_mismatch');
   d.ownerInvoiceAccepted??={};d.ownerInvoiceDocuments??={};
   const linkage=id+':'+r.requestId,prior=own(d.ownerInvoiceAccepted,r.approvalHash),priorDocument=own(d.ownerInvoiceDocuments,evidence.evidenceDigest);
   if((prior&&prior!==linkage)||(priorDocument&&priorDocument!==linkage))return fail(409,'invoice_evidence_already_confirmed');
   // Audit and unique accepted evidence under the same existing advisory transaction lock.
   if(!audit(d,{action:'owner_invoice_evidence_confirmed',storeId:body.storeId,month:body.month,requestId:r.requestId,hqId:actor.id,evidenceRef:body.evidenceRef,evidenceDigest:evidence.evidenceDigest,basisHash:r.basisHash}))return fail(503,'audit_capacity');
   d.ownerInvoiceAccepted[r.approvalHash]=linkage;d.ownerInvoiceDocuments[evidence.evidenceDigest]=linkage;
   const next={...r,status:'evidence_confirmed',reviewedAt:stamp(),evidenceRef:body.evidenceRef,evidenceDigest:evidence.evidenceDigest};
   row.current=next;row.requests[r.requestId]=next;
   // The existing payout service is not changed by this record; not a payout approval.
   return ok({invoice:publicRecord(next),payoutEligible:false});
  });
 }
 return {ready,status,register,hqList,review};
}
