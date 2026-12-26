import {createHash,createHmac} from 'node:crypto';
import {kioskId} from '../src/product-catalog.js';
import {recordSettlement} from './operations.js';
const TENANT='smartviewplus',own=(o,k)=>Object.hasOwn(o??{},k)?o[k]:undefined;
const hex=x=>typeof x==='string'&&/^[a-f0-9]{64}$/.test(x);
const monthOk=x=>typeof x==='string'&&/^20\d\d-(0[1-9]|1[0-2])$/.test(x);
const won=x=>Number.isSafeInteger(x)&&x>0&&x<=1e11;
const digest=x=>createHash('sha256').update(JSON.stringify(x)).digest('hex');
const hold=code=>{throw new Error(code)};
const basisHash=b=>digest([b.tenantId,b.storeId,b.month,b.basisId,b.revision,b.finalApprovalRef,b.supplierReference,b.receiverReference,b.taxTreatment,b.supplyWon,b.vatWon,b.totalWon]);
const code=x=>typeof x==='string'&&/^[a-f0-9]{64}$/.test(x);
const approvalNo=x=>typeof x==='string'&&/^\d{16}[a-z0-9]{8}$/.test(x)?x:null;
// Trusted transaction-local snapshot only. Existing bank transfer is never invoked.
// A FUTURE writer must provide authoritative finalized basis, exact order allocation,
// independently verified fresh provider evidence and credentials readiness under the same locks.
export async function enforceOwnerPayout({enabled=false,sales,ownerState,action,orderId,reference,actor,at,evidenceKey,readTrustedSnapshot}){
 if(!enabled||!['confirm','paid'].includes(action))return null;
 if(!Array.isArray(sales)||!ownerState||actor?.role!=='hq'||actor.mustChange||!kioskId(actor.id)||!kioskId(reference)&&action==='paid')hold('owner_payout_invalid_request');
 if(typeof readTrustedSnapshot!=='function'||!hex(evidenceKey))hold('owner_payout_not_ready');
 const hmac=x=>createHmac('sha256',Buffer.from(evidenceKey,'hex')).update(x).digest('hex');
 if(ownerState.ownerInvoiceKeyFingerprint!==hmac('owner-invoice-evidence-key-v1'))hold('owner_payout_key_changed');
 const row=sales.find(r=>r.orderId===orderId),storeId=row?.storeId,month=row?.settlementPeriod?.end?.slice(0,7);
 if(!row||sales.filter(r=>r.orderId===orderId).length!==1||!kioskId(storeId)||!monthOk(month)||!kioskId(orderId)||row.provider==='mock'||row.refund||row.cancellation)hold('owner_payout_invalid_order');
 let snap;try{snap=await readTrustedSnapshot({tenantId:TENANT,storeId,month});}catch{hold('owner_payout_not_ready')}
 if(!snap||snap.providerCredentialsVerified!==true||snap.transactionLocal!==true||snap.source!=='authoritative_final_settlement_and_verified_evidence_v1')hold('owner_payout_not_ready');
 if(!Number.isFinite(Date.parse(at))||!Number.isFinite(Date.parse(snap.verifiedAt))||Date.parse(snap.verifiedAt)>Date.parse(at)||Date.parse(at)-Date.parse(snap.verifiedAt)>5*60*1000)hold('owner_payout_evidence_stale');
 const {basis:b,evidence:e,lines}=snap,id=storeId+':'+month;
 const invoice=own(ownerState.ownerInvoices,id)?.current,m=invoice&&own(ownerState.members,invoice.memberId);
 if(!b||b.tenantId!==TENANT||b.storeId!==storeId||b.month!==month||b.state!=='FINAL_CONFIRMED'||b.basisVersion!=='owner_settlement_final_v1'||b.finalEvidenceVerified!==true||b.vatCalculationVerified!==true||b.supplierVerified!==true||b.receiverVerified!==true||b.taxTreatment!=='standard_vat'||![b.basisId,b.revision,b.finalApprovalRef,b.supplierReference,b.receiverReference].every(kioskId)||b.supplierReference===b.receiverReference||!won(b.supplyWon)||!won(b.vatWon)||!won(b.totalWon)||b.totalWon!==b.supplyWon+b.vatWon)hold('owner_payout_basis_unconfirmed');
 const bh=basisHash(b);
 if(!invoice||invoice.status!=='evidence_confirmed'||invoice.basisHash!==bh||m?.active!==true||m.tenantId!==TENANT||m.hqVerified!==true||m.payeeVerified!==true||m.revision!==invoice.memberRevision||m.storeId!==storeId||m.supplierReference!==b.supplierReference)hold('owner_payout_invoice_unconfirmed');
 if(!e||e.tenantId!==TENANT||e.storeId!==storeId||e.month!==month||e.evidenceRef!==invoice.evidenceRef||e.source!=='external_issued_verified'||e.independentlyVerified!==true||!['home_tax_verified','popbill_verified'].includes(e.proofSource)||e.documentType!=='taxinvoice'||e.taxTreatment!==b.taxTreatment||e.supplierReference!==b.supplierReference||e.receiverReference!==b.receiverReference||e.supplyWon!==b.supplyWon||e.vatWon!==b.vatWon||e.totalWon!==b.totalWon||e.writeDate!==invoice.writeDate||e.stateCode!==304||e.ntsResultCode!=='SUC001'||e.modifyCode!==0||e.isCurrentOriginal!==true||!approvalNo(e.approvalNumber)||hmac('nts-approval-v1:'+e.approvalNumber)!==invoice.approvalHash||!code(e.evidenceDigest)||e.evidenceDigest!==invoice.evidenceDigest)hold('owner_payout_evidence_mismatch');
 const linkage=id+':'+invoice.requestId;
 if(own(ownerState.ownerInvoiceAccepted,invoice.approvalHash)!==linkage||own(ownerState.ownerInvoiceDocuments,e.evidenceDigest)!==linkage)hold('owner_payout_evidence_duplicate');
 if(!Array.isArray(lines)||!lines.length||lines.length>5000||new Set(lines.map(x=>x.orderId)).size!==lines.length||lines.some(x=>!kioskId(x.orderId)||!won(x.amount))||lines.reduce((sum,x)=>sum+x.amount,0)!==b.totalWon)hold('owner_payout_allocation_mismatch');
 // Reject missing/unexpected orders, non-one-to-one rows, wrong period, refund/cancellation,
 // amount drift, already-paid legacy rows or unrecognized references. Every included row
 // must derive the exact finalized allocation from the EXISTING settlement implementation.
 const relevant=sales.filter(r=>r.storeId===storeId&&r.settlementPeriod?.end?.slice(0,7)===month&&r.provider!=='mock'&&!r.refund&&!r.cancellation);
 if(relevant.length!==lines.length||new Set(relevant.map(r=>r.orderId)).size!==relevant.length)hold('owner_payout_allocation_mismatch');
 const plan=digest(lines.map(x=>[x.orderId,x.amount]).sort((a,b)=>a[0].localeCompare(b[0])));
 const existing=own(ownerState.ownerPayoutBatches,id);
 if(existing&&(existing.basisHash!==bh||existing.plan!==plan||existing.evidenceDigest!==e.evidenceDigest))hold('owner_payout_basis_changed');
 for(const line of lines){
  const r=relevant.find(x=>x.orderId===line.orderId);if(!r||sales.filter(x=>x.orderId===line.orderId).length!==1)hold('owner_payout_allocation_mismatch');
  let next;try{next=recordSettlement(r,'confirm',null,at)}catch{if(r.payout?.state!=='paid')hold('owner_payout_allocation_mismatch')}
  if((next?.payout?.amount??r.payout?.amount)!==line.amount||r.refund||r.cancellation||(r.refundRecords??[]).length||(r.adjustments??[]).length)hold('owner_payout_allocation_mismatch');
  const prev=own(existing?.orders,line.orderId);
  if(r.payout?.state==='paid'&&(!prev||prev.reference!==r.payout.reference||prev.amount!==line.amount||prev.state!=='paid'))hold('owner_payout_existing_payment');
  if(prev?.state==='paid'&&r.payout?.state!=='paid')hold('owner_payout_existing_payment');
 }
 const line=lines.find(x=>x.orderId===orderId);if(!line)hold('owner_payout_allocation_mismatch');
 const prior=own(existing?.orders,orderId);
 if(action==='paid'&&row.payout?.state==='paid'){
  if(prior?.reference!==reference||prior?.state!=='paid')hold('owner_payout_duplicate');
  return {duplicate:true};
 }
 if(action==='paid'&&(row.payout?.state!=='confirmed'||prior?.state!=='confirmed'))hold('owner_payout_confirm_required');
 if(action==='confirm'&&row.payout?.state==='confirmed'&&prior?.state!=='confirmed')hold('owner_payout_existing_confirmation');
 if(action==='confirm'&&prior?.state==='confirmed')return {duplicate:true};
 if(action==='paid'&&(own(ownerState.ownerPayoutReferences,reference)||sales.some(r=>r.orderId!==orderId&&r.payout?.reference===reference)))hold('owner_payout_duplicate');
 if((ownerState.audit??[]).length>=20000)hold('owner_payout_audit_capacity');
 const next=recordSettlement(row,action,reference,at);
 return {duplicate:false,next,commit(){
  ownerState.ownerPayoutBatches??={};ownerState.ownerPayoutReferences??={};ownerState.audit??=[];
  const batch=existing??{basisHash:bh,plan,evidenceDigest:e.evidenceDigest,orders:{}};
  batch.orders[orderId]={state:action==='confirm'?'confirmed':'paid',amount:line.amount,reference:action==='paid'?reference:null};
  ownerState.ownerPayoutBatches[id]=batch;
  if(action==='paid')ownerState.ownerPayoutReferences[reference]=id+':'+orderId;
  ownerState.audit.push({action:'owner_payout_'+action,storeId,month,orderId,basisHash:bh,amount:line.amount,actorId:actor.id,at});
 }};
}
