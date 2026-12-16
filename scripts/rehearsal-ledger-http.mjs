import assert from "node:assert/strict";
import {spawn} from "node:child_process";
import {randomBytes,scryptSync} from "node:crypto";
import {mkdtemp,readFile,writeFile} from "node:fs/promises";
import {createServer} from "node:net";
import {tmpdir} from "node:os";
import {join} from "node:path";
import {beginTestTransaction,finishTestTransaction} from "../server/rehearsal-transactions.js";

const dir=await mkdtemp(join(tmpdir(),"fortune-rehearsal-ledger-"));
const port=await new Promise((resolve,reject)=>{
 const tcp=createServer().listen(0,"127.0.0.1",()=>{const p=tcp.address().port;tcp.close(()=>resolve(p));});
 tcp.on("error",reject);
});
const write=(name,data)=>writeFile(join(dir,name+".json"),JSON.stringify(data));
const password=()=>randomBytes(18).toString("base64url");
const hq=password(),owner=password(),salesPwd=password();
function account(role,pwd,extra){
 const salt=randomBytes(16);
 return {role,passwordHash:salt.toString("hex")+":"+scryptSync(pwd,salt,64).toString("hex"),...extra};
}
const operators={qa_hq:account("hq",hq),qa_owner:account("owner",owner,{storeId:"default"}),qa_sales:account("sales",salesPwd)};
const ledger={};
const data={key:"rehearsal:synthetic:TEST-K1234567890",receipt:"TEST-K1234567890",productKey:"face",device:{label:"pc1-test",key:"test-browser"},price:7000,exchangeRate:1400};
const row=beginTestTransaction(ledger,data);finishTestTransaction(ledger,row,{complete:true,estimatedUsd:.02});
beginTestTransaction(ledger,{...data,key:"rehearsal:other",receipt:"TEST-K1234567891",device:{label:"browser-alternate",key:"another-browser"}});
await write("rehearsalAiBudget",ledger);
await write("sales",[]);
const child=spawn(process.execPath,["server/server.js","--local-reports"],{windowsHide:true,
 env:{...process.env,PORT:String(port),DATABASE_URL:"",OPENAI_API_KEY:"",ADMIN_PIN:"",FORTUNE_LOCAL_DATA_DIR:dir,
 FORTUNE_OPERATIONS_FIXTURE:"1",FORTUNE_ENABLE_FIELD_CHECK:"0",FORTUNE_OPERATORS_JSON:JSON.stringify(operators)},
 stdio:["ignore","pipe","pipe"]});
let stderr="";child.stderr.on("data",data=>stderr+=data);
const root="http://127.0.0.1:"+port;
try{
 const until=Date.now()+15000;
 while(!(await fetch(root+"/api/health").then(r=>r.ok).catch(()=>false))){
   if(child.exitCode!==null||Date.now()>until)throw Error("Fixture failed to start: "+stderr);
   await new Promise(r=>setTimeout(r,150));
 }
 async function req(path,body,cookie){
   const r=await fetch(root+"/api/operations/"+path,{method:"POST",headers:{"Content-Type":"application/json",...(cookie?{cookie}:{})},body:JSON.stringify(body??{})});
   return {status:r.status,data:await r.json().catch(()=>null),cookie:r.headers.get("set-cookie")?.split(";")[0]};
 }
 assert.equal((await req("overview")).status,401);
 assert.equal((await fetch(root+"/api/rehearsal/transactions")).status,403);
 const {cookie:hqCookie}=await req("login",{username:"qa_hq",password:hq});
 const {cookie:ownerCookie}=await req("login",{username:"qa_owner",password:owner});
 const {cookie:salesCookie}=await req("login",{username:"qa_sales",password:salesPwd});
 assert.ok(hqCookie&&ownerCookie&&salesCookie);
 const create={account:{id:"pc1-test",role:"tester",reset:true,disabled:false,existing:false}};
 assert.equal((await req("account",create,ownerCookie)).status,403);
 const {status,data:{temporaryPassword}}=await req("account",create,hqCookie);
 assert.equal(status,200);assert.ok(temporaryPassword.length>=12);
 const {cookie:first}=await req("login",{username:"pc1-test",password:temporaryPassword});
 assert.equal((await req("overview",null,first)).data.mustChange,true);
 const {cookie:tester}=await req("password",{currentPassword:temporaryPassword,password:password()},first);
 assert.ok(tester);
 const result=(await req("overview",null,tester)).data;
 assert.deepEqual(Object.keys(result).sort(),["fixture","id","role","testTransactions","today","version"].sort());
 assert.deepEqual(result.testTransactions.map(r=>[r.deviceId,r.productKey,r.listPriceKrw,r.chargedKrw,r.estimatedCostKrw]),[["pc1-test","face",7000,0,28]]);
 for(const path of ["account","catalog","directory","settlement","lead","retention"])assert.equal((await req(path,{},tester)).status,403,path);
 const hqData=(await req("overview",null,hqCookie)).data;
 assert.equal(hqData.testTransactions.length,2);assert.deepEqual(hqData.transactions,[]);
 for(const c of [ownerCookie,salesCookie])assert(!Object.hasOwn((await req("overview",null,c)).data,"testTransactions"));
 assert.deepEqual(JSON.parse(await readFile(join(dir,"sales.json"),"utf8")),[]);
 console.log("PASS: actual HTTP role/login/first-password gate, PC1-only 0 KRW test rows, estimated cost, no real sales mutations");
}finally{child.kill();}
