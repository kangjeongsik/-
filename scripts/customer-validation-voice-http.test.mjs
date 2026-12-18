import test from "node:test";
import assert from "node:assert/strict";
import {spawn} from "node:child_process";
import {createHash} from "node:crypto";
import {createServer} from "node:net";
import {mkdir,mkdtemp,readFile,rm,writeFile} from "node:fs/promises";
import {tmpdir} from "node:os";
import {join,resolve} from "node:path";
import {setTimeout as delay} from "node:timers/promises";

test("same-host customer validation blocks fresh card approvals and anonymous generation even with mock toggle on",{timeout:30000},async()=>{
 const slot=createServer();const port=await new Promise(r=>slot.listen(0,"127.0.0.1",()=>r(slot.address().port)));
 await new Promise(r=>slot.close(r));
 const dir=await mkdtemp(join(tmpdir(),"fortune-validation-"));
 const dataDir=join(dir,"server");await mkdir(dataDir);
 const file=join(dataDir,"sales.json");
 const reportProof="a".repeat(64);
 const prior={productKey:"saju",orderId:"K202612170000008",amount:5000,provider:"synthetic-existing",reportProofHash:createHash("sha256").update(reportProof).digest("hex")};
 const before=JSON.stringify([prior]);await writeFile(file,before);
 const env={...process.env,PORT:String(port),RENDER:"",RENDER_EXTERNAL_HOSTNAME:"operator.example.test",
  VITE_FORTUNE_SITE_MODE:"customer-validation",FORTUNE_PAID_RELEASE_APPROVED:"1",FORTUNE_OWNER_DEVICE_PIN:"",FORTUNE_ENABLE_MOCK_PAYMENTS:"1",
  FORTUNE_LOCAL_DATA_DIR:dir,FORTUNE_SHARE_LISTEN:"0",OPENAI_API_KEY:"",DATABASE_URL:"",ELEVENLABS_API_KEY:"",ELEVENLABS_VOICE_READ_KEY:""};
 const p=spawn(process.execPath,[resolve("server/server.js")],{env,cwd:dir,windowsHide:true,stdio:["ignore","pipe","pipe"]});
 let logs="";p.stdout.on("data",v=>logs+=v);p.stderr.on("data",v=>logs+=v);
 const base="http://127.0.0.1:"+port;
 const post=(path,data)=>fetch(base+path,{method:"POST",headers:{"content-type":"application/json","origin":"https://operator.example.test"},body:JSON.stringify(data)});
 try{
  let ready=false;
  for(let i=0;i<260;i++){
    try{if((await fetch(base+"/api/health",{signal:AbortSignal.timeout(110)})).ok){ready=true;break;}}catch{}
    if(p.exitCode!==null)break;
    await delay(40);
  }
  assert.ok(ready,logs);
  const settings=await (await fetch(base+"/api/settings")).json();
  assert.equal((await fetch(base+"/api/operations/access")).status,426,"HTTP may not bypass operations HTTPS");
  assert.equal(settings.mockPayments,false);
  assert.equal(settings.paymentStatus,"unavailable");
  const keys=Object.values(settings.saleVoiceReady);assert(keys.length>0&&keys.every(x=>x===false));
  const body={productKey:"saju",orderId:"K202612170000001",amount:5000,reportProof:"a".repeat(64)};
  for(const productKey of ["saju","premium","annual","couple","tarot","face","palm"]){
   const fresh=await post("/api/payment/confirm",{...body,productKey});
   assert.equal(fresh.status,403,productKey);
   assert.equal((await fresh.json()).status,"SALE_UNAVAILABLE",productKey);
  }
  const recovered=await post("/api/payment/confirm",{...body,orderId:prior.orderId});
  assert.equal(recovered.status,200);
  assert.equal((await recovered.json()).reused,true);
  const deniedRecovery=await post("/api/payment/confirm",{...body,orderId:prior.orderId,reportProof:"b".repeat(64)});
  assert.equal(deniedRecovery.status,409);
  const payment=await post("/api/payment/confirm",body);
  assert.equal(payment.status,403);
  assert.equal((await payment.json()).status,"SALE_UNAVAILABLE");
  assert.equal((await(await post("/api/payment/status",body)).json()).status,"UNCONFIRMED");
  const hidden=await post("/api/rehearsal/foreign-narration",{orderId:"TEST-K202612170000001",locale:"en"});
  assert.equal(hidden.status,404,"voice route is default-off");
  assert.equal(hidden.headers.get("access-control-allow-origin"),null);
  const badSelection=await post("/api/report",{orderId:"TEST-K202612170000001",kind:"saju",mode:"live",foreignQaLocale:"en",input:{}});
  assert.equal(badSelection.status,403,"signed-in scoped test prevents arbitrary foreign reports");
  assert.equal((await(await fetch(base+"/api/rehearsal/session")).json()).foreignQaReady,false);
  const report=await post("/api/report",{orderId:"TEST-K202612170000001",kind:"saju",mode:"live",input:{}});
  assert.equal(report.status,403);
  assert.equal((await report.json()).code,"rehearsal_login_required");
  for(const path of ["/api/rehearsal/face-event/catalog","/api/rehearsal/face-event/photo/example.jpg"])
   assert.equal((await fetch(base+path)).status,404);

  assert.equal(await readFile(file,"utf8"),before,"no mutation to fixture sales journal");
 }finally{
   if(p.exitCode===null){const done=new Promise(r=>p.once("exit",r));p.kill();await Promise.race([done,delay(1000)]);}
   await rm(dir,{recursive:true,force:true});
 }
});

test("employee-only report branch imports its bounded reading policy",async()=>{
 const source=await readFile(new URL("../server/server.js",import.meta.url),"utf8");
 const declaration=source.match(/import\s*\{([^}]+)\}\s*from "\.\/foreign-qa-narration\.js";/u);
 assert.ok(declaration?.[1].split(",").map(x=>x.trim()).includes("foreignQaReadingPolicy"));
 assert.match(source,/scopedLocale\?foreignQaReadingPolicy\(standardPolicy\(\),foreignQa,kind\):standardPolicy\(\)/u);
 assert.equal(typeof (await import("../server/foreign-qa-narration.js")).foreignQaReadingPolicy,"function");
});
