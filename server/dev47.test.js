import assert from "node:assert/strict";
import test from "node:test";
import {spawn} from "node:child_process";
import {createHash} from "node:crypto";
import {mkdtemp,rm,writeFile} from "node:fs/promises";
import {createServer} from "node:net";
import {tmpdir} from "node:os";
import {join} from "node:path";
import {createReport,prepareReport} from "./report.js";
import {budgetError,estimateTextRequest} from "./ai-budget.js";
import {createPhotoReport} from "./photo-report.js";
import {checkKioskPayment} from "../src/kiosk-order.js";
import {validEquipmentSnapshot} from "../src/equipment-status.js";
import {validationLedgerStatus} from "../scripts/validation-ledger.mjs";

test("premium request captures keep the shared editorial prefix and actual output caps",async()=>{
  const report=prepareReport("premium",{person:{birth:"1985-04-17",gender:"female",time:"15:25"}},"2026-11-30");
  const requests=[];
  const model="gpt-6.2-sol";
  const provider={responses:{create:async(body,options)=>{
    requests.push({body,options});throw budgetError("ai_budget_exceeded");
  }}};
  await assert.rejects(createReport(provider,model,report));
  assert.equal(requests.length,18);
  assert.equal(new Set(requests.map(({body})=>body.instructions)).size,1);
  for(const {body,options} of requests){
    assert.equal(body.prompt_cache_key,"fortune-premium-editorial-v1");
    assert.ok(Object.keys(body).indexOf("instructions")<Object.keys(body).indexOf("input"));
    assert.equal(body.model,model);
    assert.match(body.instructions,/과거 약 15%, 현재 약 35%, 미래 약 50%/u);
    assert.match(body.instructions,/현재 체감할 흐름과 교체까지 남은 변화부터/u);
    assert.equal(options.maxRetries,0);
    assert.ok(estimateTextRequest(body).outputBound>=2660&&body.max_output_tokens<=4500);
  }
});

test("validation ledger retains unsettled charges and refuses incorrect totals",()=>{
  const ledger={entries:{a:{scope:"validation:recheck",status:"uncertain",amount:125}},
    scopes:{"validation:recheck":{used:125}}};
  assert.equal(validationLedgerStatus(ledger).unresolvedMicros,125);
  ledger.scopes["validation:recheck"].used=0;
  assert.throws(()=>validationLedgerStatus(ledger),/합계/u);
});

test("vision rejects invalid markers and never turns a palm midpoint into a detected contour",async()=>{
  const input={consent:true,image:"data:image/jpeg;base64,/9j/AA==",hand:"right"};
  const model="gpt-6.2-sol";
  const provider=feature=>({responses:{create:async(body,options)=>{
    assert.equal(body.model,model);
    assert.equal(body.store,false);
    assert.equal(options.maxRetries,0);
    return {model,status:"completed",output_text:JSON.stringify({usable:true,features:[feature]})};
  }}});
  await assert.rejects(createPhotoReport(provider({key:"outline",x:"0.5",y:.5}),model,"face",input),/photo_retake/);
  await assert.rejects(createPhotoReport(provider({key:"life",x:.5,y:.5}),model,"palm",input),/photo_retake/);
  const result=await createPhotoReport(provider({key:"outline",x:.5,y:.5}),model,"face",input);
  assert.equal(result.features.length,1);
  assert.ok(!JSON.stringify(result).includes(input.image));
});

test("isolated restart recovers paid orders without approval; unknown proofs and equipment stay scoped",async()=>{
  const directory=await mkdtemp(join(tmpdir(),"fortune-dev47-"));
  const socket=createServer().listen(0,"127.0.0.1");
  await new Promise(resolve=>socket.once("listening",resolve));
  const port=socket.address().port;
  await new Promise(resolve=>socket.close(resolve));
  const origin=`http://127.0.0.1:${port}`;
  let child;
  const stop=async()=>{
    if(!child||child.exitCode!==null)return;
    const stopped=new Promise(resolve=>child.once("exit",resolve));
    child.kill();await stopped;
  };
  const start=async()=>{
    child=spawn(process.execPath,["server/server.js","--local-reports"],{stdio:"ignore",env:{...process.env,
      PORT:String(port),DATABASE_URL:"",OPENAI_API_KEY:"",FORTUNE_SHARE_ORIGIN:"",FORTUNE_SHARE_LISTEN:"0",
      FORTUNE_ENABLE_MOCK_PAYMENTS:"0",FORTUNE_LOCAL_DATA_DIR:directory,ADMIN_PIN:"fixture-pin"}});
    for(let step=0;step<40;step++){
      if(await fetch(origin+"/api/health").then(r=>r.ok).catch(()=>false))return;
      await new Promise(resolve=>setTimeout(resolve,75));
    }
    throw Error("격리 테스트 API 시작 실패");
  };
  const order={id:"K1234567890",proof:"a".repeat(64),kind:"annual",amount:7000};
  const closed={...order,id:"K1234567891"};
  const lookup=(candidate=order)=>checkKioskPayment(origin,candidate,{recovering:true,send:(url,...args)=>{
    assert.ok(url.endsWith("/api/payment/status"));return fetch(url,...args);
  }});
  try{
    const proofHash=createHash("sha256").update(order.proof).digest("hex");
    await writeFile(join(directory,"sales.json"),JSON.stringify([order,closed].map(({id,kind,amount})=>({
      orderId:id,productKey:kind,amount,reportProofHash:proofHash,...(id===closed.id?{cancellation:{}}:{})
    }))));
    await start();
    assert.equal((await lookup()).status,"PAID");
    await stop();
    await assert.rejects(lookup);
    await start();
    assert.equal((await lookup()).status,"PAID");
    assert.equal((await lookup({...order,proof:"b".repeat(64)})).status,"UNCONFIRMED");
    assert.equal((await lookup(closed)).status,"CLOSED");
    const checks={camera:"preview",touch:"unverified",speaker:"unverified",network:"reachable",payment:"mock"};
    assert.equal(validEquipmentSnapshot({...checks,photo:"private"}),false);
    const save=pin=>fetch(origin+"/api/admin/equipment",{method:"POST",headers:{"Content-Type":"application/json"},
      body:JSON.stringify({pin,checks})});
    assert.equal((await save("wrong")).status,401);
    assert.equal((await save("fixture-pin")).status,200);
    const {readFile}=await import("node:fs/promises");
    const equipment=JSON.parse(await readFile(join(directory,"deviceStatus.json"),"utf8"));
    assert.equal(Object.values(equipment)[0].equipment.payment,"unavailable");
  }finally{await stop();await rm(directory,{recursive:true,force:true});}
});
