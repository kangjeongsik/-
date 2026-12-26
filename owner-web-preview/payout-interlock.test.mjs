import assert from 'node:assert/strict';
import {createHash,createHmac} from 'node:crypto';
import {enforceOwnerPayout} from '../server/owner-payout-interlock.js';
import {readFileSync} from 'node:fs';
const at='2026-12-26T11:00:00Z',key='ab'.repeat(32),actor={id:'hq-qa',role:'hq'},storeId='store-qa',month='2026-12',id=storeId+':'+month,approvalNumber='2026122612345678abcd1234';
const hmac=x=>createHmac('sha256',Buffer.from(key,'hex')).update(x).digest('hex');
const sha=x=>createHash('sha256').update(JSON.stringify(x)).digest('hex');
const basis={tenantId:'smartviewplus',storeId,month,basisId:'basis-1',revision:'rev1',finalApprovalRef:'final-1',supplierReference:'supp-1',receiverReference:'recv-1',taxTreatment:'standard_vat',supplyWon:10000,vatWon:1000,totalWon:11000,state:'FINAL_CONFIRMED',basisVersion:'owner_settlement_final_v1',finalEvidenceVerified:true,vatCalculationVerified:true,supplierVerified:true,receiverVerified:true};
const bh=sha([basis.tenantId,storeId,month,basis.basisId,basis.revision,basis.finalApprovalRef,basis.supplierReference,basis.receiverReference,basis.taxTreatment,10000,1000,11000]);
const ah=hmac('nts-approval-v1:'+approvalNumber),ed='bc'.repeat(32),link=id+':request-1';
const snap={providerCredentialsVerified:true,transactionLocal:true,source:'authoritative_final_settlement_and_verified_evidence_v1',verifiedAt:at,basis,evidence:{tenantId:'smartviewplus',storeId,month,evidenceRef:'evidence-1',evidenceDigest:ed,source:'external_issued_verified',independentlyVerified:true,proofSource:'popbill_verified',documentType:'taxinvoice',taxTreatment:'standard_vat',supplierReference:'supp-1',receiverReference:'recv-1',supplyWon:10000,vatWon:1000,totalWon:11000,writeDate:'2026-12-26',stateCode:304,ntsResultCode:'SUC001',modifyCode:0,isCurrentOriginal:true,approvalNumber},lines:[{orderId:'order-1',amount:6000},{orderId:'order-2',amount:5000}]};
const initial={sales:snap.lines.map(x=>({orderId:x.orderId,storeId,provider:'fixture-real-shape',amount:10000,settlement:{storeShare:x.amount},settlementPeriod:{start:'2026-12-01',end:'2026-12-31'}})),ownerState:{ownerInvoiceKeyFingerprint:hmac('owner-invoice-evidence-key-v1'),members:{'owner-1':{active:true,tenantId:'smartviewplus',storeId,hqVerified:true,payeeVerified:true,revision:'member-rev',supplierReference:'supp-1'}},ownerInvoices:{[id]:{current:{requestId:'request-1',status:'evidence_confirmed',basisHash:bh,memberId:'owner-1',memberRevision:'member-rev',writeDate:'2026-12-26',evidenceRef:'evidence-1',evidenceDigest:ed,approvalHash:ah}}},ownerInvoiceAccepted:{[ah]:link},ownerInvoiceDocuments:{[ed]:link}}};
let state=structuredClone(initial),snapshot=structuredClone(snap),count=0,queue=Promise.resolve();
function transact(overrides={},abort=false){let result=queue.then(async()=>{const d=structuredClone(state);let r=await enforceOwnerPayout({enabled:true,...d,action:'confirm',orderId:'order-1',actor,at,evidenceKey:key,readTrustedSnapshot:async()=>structuredClone(snapshot),...overrides});if(r&&!r.duplicate){d.sales[d.sales.findIndex(x=>x.orderId===(overrides.orderId??'order-1'))]=r.next;r.commit();}if(abort)throw Error('fixture_rollback');state=d;return r;});queue=result.catch(()=>{});return result;}
async function denied(code,overrides={}){const before=JSON.stringify(state);await assert.rejects(transact(overrides),{message:code});assert.equal(JSON.stringify(state),before);count+=2;}
assert.equal(await transact({enabled:false,readTrustedSnapshot:undefined}),null);count++;
await denied('owner_payout_not_ready',{readTrustedSnapshot:undefined});
await denied('owner_payout_not_ready',{evidenceKey:undefined});
await denied('owner_payout_key_changed',{evidenceKey:'cd'.repeat(32)});
await denied('owner_payout_invalid_request',{actor:{id:'owner-1',role:'owner'}});
await denied('owner_payout_invalid_order',{orderId:'foreign-order'});
await denied('owner_payout_confirm_required',{action:'paid',reference:'wire-1'});
for(const [path,value,code] of [
 ['providerCredentialsVerified',false,'owner_payout_not_ready'],['transactionLocal',false,'owner_payout_not_ready'],['verifiedAt','2026-12-26T10:53:59Z','owner_payout_evidence_stale'],['basis.state','DRAFT','owner_payout_basis_unconfirmed'],['basis.revision','rev2','owner_payout_invoice_unconfirmed'],['basis.totalWon',11001,'owner_payout_basis_unconfirmed'],['evidence.storeId','foreign','owner_payout_evidence_mismatch'],['evidence.supplierReference','bad','owner_payout_evidence_mismatch'],['evidence.totalWon',9999,'owner_payout_evidence_mismatch'],['evidence.stateCode',303,'owner_payout_evidence_mismatch'],['evidence.ntsResultCode','FAIL','owner_payout_evidence_mismatch'],['evidence.modifyCode',1,'owner_payout_evidence_mismatch'],['evidence.isCurrentOriginal',false,'owner_payout_evidence_mismatch'],['evidence.approvalNumber','2026122612345678abcd9999','owner_payout_evidence_mismatch'],['evidence.evidenceDigest','a'.repeat(64),'owner_payout_evidence_mismatch'],['lines',[{orderId:'order-1',amount:11000}],'owner_payout_allocation_mismatch']]){
 snapshot=structuredClone(snap);let parts=path.split('.'),obj=snapshot;for(const k of parts.slice(0,-1))obj=obj[k];obj[parts.at(-1)]=value;await denied(code);
}
snapshot=structuredClone(snap);state.ownerState.ownerInvoiceAccepted[ah]='elsewhere';await denied('owner_payout_evidence_duplicate');state=structuredClone(initial);
state.ownerState.members['owner-1'].active=false;await denied('owner_payout_invoice_unconfirmed');state=structuredClone(initial);
state.sales[0].refundRecords=[{amount:1}];await denied('owner_payout_allocation_mismatch');state=structuredClone(initial);
state.sales[0].settlement.storeShare=5999;await denied('owner_payout_allocation_mismatch');state=structuredClone(initial);
const before=JSON.stringify(state);await assert.rejects(transact({},true),{message:'fixture_rollback'});assert.equal(JSON.stringify(state),before);count+=2;
const confirms=await Promise.all([transact(),transact()]);assert.equal(confirms.filter(x=>x.duplicate).length,1);assert.equal(state.ownerState.audit.length,1);count+=2;
// Restart uses only serialized durable state, not an in-memory idempotency map.
state=JSON.parse(JSON.stringify(state));await transact({orderId:'order-2'});
const paid=await Promise.all([transact({action:'paid',reference:'wire-1'}),transact({action:'paid',reference:'wire-1'})]);assert.equal(paid.filter(x=>x.duplicate).length,1);assert.equal(state.ownerState.audit.length,3);count+=2;
await denied('owner_payout_duplicate',{action:'paid',reference:'wire-1',orderId:'order-2'});
await denied('owner_payout_duplicate',{action:'paid',reference:'wire-2',orderId:'order-1'});
state=JSON.parse(JSON.stringify(state));await transact({action:'paid',reference:'wire-2',orderId:'order-2'});
assert.equal(state.sales.every(x=>x.payout.state==='paid'),true);assert.equal(state.sales.reduce((s,x)=>s+x.payout.amount,0),11000);assert.equal(state.ownerState.audit.length,4);assert(!JSON.stringify(state).includes(approvalNumber));count+=4;
const source=readFileSync(new URL('../server/server.js',import.meta.url),'utf8');assert(source.includes('FORTUNE_OWNER_PAYOUT_GUARD_ENABLED==="1"'));assert(source.includes('readTrustedSnapshot:undefined'));assert(source.includes('pg_advisory_xact_lock(270075)'));assert(source.includes('owner_payout_bulk_write_held'));count+=4;
console.log(`R4 synthetic atomic transaction model: ${count} assertions PASS. No provider calls, no actual payments or production DB.`);
