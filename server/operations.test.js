import assert from "node:assert/strict";
import test from "node:test";
import {randomBytes,scryptSync} from "node:crypto";
import {operatorFor,ownerOverview,recordSettlement,recordRefund,scheduleSettlement,projectSettlementAdjustments,updateLead} from "./operations.js";
import {operationsAuth} from "./operations-auth.js";
import {editDirectory,editOperationsCatalog} from "./operations-settings.js";
import {catalogFor} from "../src/product-catalog.js";
import {checkKioskPayment} from "../src/kiosk-order.js";

test("owner lease is scoped and the public DTO excludes technical costs and proof",()=>{
  const token="fixture-".repeat(6);
  const owner=operatorFor({fixture:{role:"owner",storeId:"north",token}},token);
  assert.deepEqual(owner,{id:"fixture",role:"owner",storeId:"north"});
  assert.equal(operatorFor({fixture:{role:"owner",storeId:"__proto__",token}},token),null);
  assert.equal(operatorFor({fixture:{role:"owner",storeId:"north",token},duplicate:{role:"hq",token}},token),null);
  const overview=ownerOverview([{storeId:"south",amount:999},{storeId:"north",amount:5000,reportProofHash:"private",
    reportAttempts:[{aiKrw:230}],settlement:{supply:1000,fee:200,storeShare:2000,exchangeRate:1400}}],owner.storeId);
  assert.equal(overview.count,1);
  assert.equal(overview.pending,2000);
  assert.equal(JSON.stringify(overview).includes("private"),false);
  assert.equal(JSON.stringify(overview).includes("aiKrw"),false);
  assert.equal(JSON.stringify(overview).includes("exchangeRate"),false);
});

test("sales cannot edit another pipeline or set their own commission",()=>{
  const input={id:"shop",account:"Sample",stage:"inquiry",assignee:"other",commission:900000};
  const agent={id:"first",role:"sales"};
  const created=updateLead(null,input,agent,"now");
  assert.equal(created.assignee,"first");
  assert.equal(created.commission,null);
  assert.throws(()=>updateLead({...created,assignee:"other"},input,agent,"now"),/forbidden/u);
  assert.equal(updateLead(created,input,{id:"hq",role:"hq"},"now").commission,900000);
  assert.equal(updateLead({...created,commission:50},{...input,commission:null},{id:"hq",role:"hq"},"now").commission,null);
});

test("device sales report net amounts and cancellation records are idempotent",async()=>{
  const order={storeId:"north",deviceId:"left",amount:5000,settlement:{storeShare:2000}};
  const cancelled=recordSettlement(order,"cancel","terminal-1","now");
  assert.equal(recordSettlement(cancelled,"cancel","terminal-1","later"),cancelled);
  assert.throws(()=>recordSettlement(cancelled,"refund","terminal-2","later"),/invalid_state/u);
  const overview=ownerOverview([cancelled,{...order,amount:7000,deviceId:"right"},{...order,provider:"mock"},{...order,storeId:"south"}],"north");
  assert.equal(overview.netAmount,7000);
  assert.equal(overview.transactions[0].storeShare,2000);
  assert.equal(overview.transactions[0].appliedShare,0);
  assert.equal(overview.pending,2000);
  const underReview=ownerOverview([{...cancelled,payout:{state:"confirmed",amount:2000}}],"north");
  assert.equal(underReview.transactions[0].appliedShare,null);
  assert.equal(underReview.confirmed,0);
  assert.deepEqual(overview.deviceSales.map(({deviceId,count,net})=>[deviceId,count,net]),[["left",1,0],["right",1,7000]]);
  const send=async()=>Response.json({status:"CLOSED"},{status:409});
  assert.equal((await checkKioskPayment("",order,{recovering:false,send})).status,"CLOSED");
  assert.equal((await checkKioskPayment("",order,{recovering:true,send})).status,"UNCONFIRMED");
});

test("operations sessions derive password hashes, enforce roles and gate fixture tokens",async()=>{
  const password=randomBytes(20).toString("hex"),salt=randomBytes(16);
  const token=randomBytes(20).toString("hex");
  const passwordHash=salt.toString("hex")+":"+scryptSync(password,salt,64).toString("hex");
  const accounts={owner:{role:"owner",storeId:"north",token,passwordHash}};
  const production=operationsAuth(accounts,{fixture:false,secure:true});
  const q={ip:"127.0.0.1",headers:{},body:{credential:token}};
  const response={sendStatus(status){this.status=status;},json(){this.status=200;},
    cookie(name,value,options){this.cookieValue=name+"="+value;this.options=options;},clearCookie(){}};
  assert.equal(await production.role(q),null);
  await production.login(q,response);
  assert.equal(response.status,401);
  const local=operationsAuth(accounts,{fixture:true,secure:false});
  assert.equal((await local.role(q)).storeId,"north");
  q.body={username:"owner",password:"incorrect",role:"hq"};
  await production.login(q,response);
  assert.equal(response.status,401);
  q.body.password=password;
  await production.login(q,response);
  assert.equal(response.status,200);
  assert.equal(response.options.httpOnly,true);
  assert.equal(response.options.secure,true);
  assert.equal(response.options.sameSite,"strict");
  q.headers.cookie=response.cookieValue;
  assert.deepEqual(await production.role(q),{id:"owner",role:"owner",storeId:"north"});
  await production.logout(q,response);
  assert.equal(await production.role(q),null);
});

test("partial refund reduces pending share; policy candidates leave confirmed and paid records intact",()=>{
  const original={orderId:"test-a",amount:5000,businessDate:"2026-12-01",settlement:{storeShare:1480}};
  const scheduled=scheduleSettlement(original,{start:"2026-12-01",end:"2026-12-31",due:""});
  assert.equal(scheduled.settlementPeriod.due,null);
  const partial=recordRefund([scheduled],0,{reference:"part",amount:1000},"now");
  assert.equal(partial.refund,undefined);
  assert.equal(ownerOverview([partial]).pending,1184);
  assert.equal(recordRefund([partial],0,{reference:"part",amount:1000},"later"),partial);
  assert.throws(()=>recordRefund([partial,original],1,{reference:"part",amount:1000},"later"),/invalid_state/u);
  assert.throws(()=>recordRefund([partial],0,{reference:"over",amount:4001},"later"),/invalid_state/u);
  const confirmed=recordSettlement(partial,"confirm","","now");
  assert.equal(confirmed.payout.amount,1184);
  const staged=recordRefund([confirmed],0,{reference:"candidate-a",amount:500,candidate:true},"now");
  assert.deepEqual(staged.payout,confirmed.payout);
  assert.equal(staged.adjustments[0].mode,"before_payout");
  const paid=recordSettlement(staged,"paid","pay-reference","now");
  const next=recordRefund([paid],0,{reference:"candidate-b",amount:500,candidate:true},"now");
  assert.deepEqual(next.payout,paid.payout);
  assert.equal(next.adjustments[1].mode,"next_payout");
  assert.equal(next.adjustments[1].shareDeduction,148);
  assert.equal(ownerOverview([next]).settled,1184);
});

test("settlement simulation allocates only eligible scheduled capacity and carries the rest",()=>{
  const sale={storeId:"north",orderId:"old",amount:5000,settlement:{storeShare:2000},payout:{state:"paid",amount:2000}};
  const withCandidate=recordRefund([sale],0,{reference:"demo-adjustment",amount:1000,candidate:true},"2026-12-01T00:00:00Z");
  const scheduled={orderId:"later",amount:1500,storeId:"north",settlement:{storeShare:125},settlementPeriod:{due:"2026-12-03"}};
  assert.deepEqual(projectSettlementAdjustments([withCandidate,scheduled,{...scheduled,storeId:"south"}],"north"),[
    {reference:"demo-adjustment",mode:"next_payout",requested:400,deductions:[{orderId:"later",amount:125}],remaining:275}
  ]);
  assert.equal(ownerOverview([withCandidate,scheduled],"north").pending,125);
});

test("directory and catalog changes preserve inherited prices and previous device overrides",()=>{
  const settings={};
  const create=id=>editDirectory(settings,{id,kind:"store",name:id,location:"",contact:"",contract:{type:"direct"}});
  create("north");create("south");
  const device={kind:"device",id:"test-device",name:"Test",storeId:"north",operating:true};
  editDirectory(settings,device);
  editOperationsCatalog(settings,{catalog:{saju:{price:6000}}});
  editOperationsCatalog(settings,{storeId:"north",catalog:{saju:{price:6100}},supply:1100});
  editOperationsCatalog(settings,{storeId:"north",deviceId:device.id,catalog:{saju:{price:6200}}});
  editDirectory(settings,{...device,storeId:"south",fromStore:"north",operating:false});
  const price=(store,id)=>catalogFor(settings,store,"2026-12-01",true,id).find(row=>row.key==="saju").price;
  assert.equal(price("north",device.id),6100);
  assert.equal(price("south",device.id),6200);
  assert.equal(settings.stores.south.devices[device.id].operating,false);
  assert.throws(()=>editOperationsCatalog(settings,{catalog:{palm:{enabled:true}}}),/invalid_settings/u);
});

test("shared store keeps sessions across instances and enforces first change and revocation",async()=>{
  const data={},store={read:async()=>data,change:async work=>work(data)};
  const pass=randomBytes(20).toString("hex"),salt=randomBytes(16);
  const accounts={hq:{role:"hq",passwordHash:salt.toString("hex")+":"+scryptSync(pass,salt,64).toString("hex")}};
  const options={fixture:false,secure:true,store};
  const response=()=>({sendStatus(status){this.status=status;},json(){this.status=200;},
    cookie(name,value){this.token=name+"="+value;}});
  const hq={ip:"hq",headers:{},body:{username:"hq",password:pass}},out=response();
  await operationsAuth(accounts,options).login(hq,out);
  hq.headers.cookie=out.token;
  const other=operationsAuth(accounts,options);
  assert.equal((await other.role(hq)).role,"hq");
  const created=await other.save(hq,{id:"staff",role:"owner",storeId:"north",disabled:false,reset:true},["north"]);
  assert.equal(created.status,200);
  const user={ip:"user",headers:{},body:{username:"staff",password:created.temporaryPassword}},userResponse=response();
  await other.login(user,userResponse);user.headers.cookie=userResponse.token;
  assert.equal((await other.role(user)).mustChange,true);
  user.body={currentPassword:created.temporaryPassword,password:randomBytes(20).toString("hex")};
  await other.changePassword(user,userResponse);
  assert.equal(await other.role(user),null);
  user.headers.cookie=userResponse.token;
  assert.equal((await other.role(user)).mustChange,undefined);
  await other.save(hq,{id:"staff",role:"owner",storeId:"north",disabled:true,reset:false,existing:true},["north"]);
  assert.equal(await other.role(user),null);
  assert.doesNotMatch(JSON.stringify(data),new RegExp(created.temporaryPassword,"u"));
  for(const session of Object.values(data.sessions))session.expires=0;
  assert.equal(await other.role(hq),null);
});
