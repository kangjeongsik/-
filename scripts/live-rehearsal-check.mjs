import {randomInt} from "node:crypto";
import {tarotDeck} from "../src/tarot-data.js";
import {annualTheaterProgram} from "../src/annual-theater.js";

const hostname="saju-tarot-kiosk.onrender.com";
if(process.env.RENDER_EXTERNAL_HOSTNAME!==hostname||!process.env.ADMIN_PIN||!process.env.PORT)
 throw Error("Start this check on the approved rehearsal web service.");
const origin="https://"+hostname, local="http://127.0.0.1:"+process.env.PORT;
const send=(path,body,cookie)=>fetch(local+path,{method:body?"POST":"GET",signal:AbortSignal.timeout(330000),
 headers:{origin,"sec-fetch-site":"same-origin",...(body?{"content-type":"application/json"}:{}),...(cookie?{cookie}:{})},
 ...(body?{body:JSON.stringify(body)}:{})});
const health=await (await send("/api/health")).json();
if(!health.ai||health.storage!=="postgres")throw Error("Missing configured AI or durable budget storage.");
const login=await send("/api/admin/rehearsal-menu",{pin:process.env.ADMIN_PIN,live:true});
const state=await login.json().catch(()=>null);
if(!login.ok||!state?.enabled)throw Error("Rehearsal authorization failed: "+login.status);
const cookie=login.headers.getSetCookie().find(line=>line.includes("Max-Age=1800")).split(";")[0];
console.log(JSON.stringify({version:health.version,photoModelConfigured:state.photoReady}));
const birth={name:"",birth:"1992-08-21",time:"",timeUnknown:true,gender:"female",calendar:"solar"};
const other={name:"",birth:"1988-11-12",time:"14:00",timeUnknown:false,gender:"male",calendar:"solar"};
const people={person:birth,partner:other,relationship:"partners"};
const choices={topic:"career",cards:tarotDeck.slice(3,6).map(({id},i)=>({id,reversed:i===1}))};
const allowed=["tarot","saju","couple","annual","premium"];
const requested=process.argv.slice(2);
const kinds=requested.length?requested.filter(k=>allowed.includes(k)):allowed;
try{
  await Promise.all(kinds.map(async kind=>{
    const start=Date.now();
    try{
      const orderId="TEST-K"+start+String(randomInt(1000000000,9999999999));
      const r=await send("/api/report",{kind,mode:"live",orderId,input:kind==="tarot"?choices:people},cookie);
      const data=await r.json();
      if(!r.ok||data.report?.mode!=="ai"){
        console.log(JSON.stringify({kind,error:data.code??"invalid_response",status:r.status,seconds:Math.round((Date.now()-start)/1000)}));return;
      }
      const published=await send("/api/public-result/"+(data.detailToken??data.viewToken));
      console.log(JSON.stringify({kind,confirmed:data.report.mode,sections:data.report.sections.length,qr:published.status,
        ...(kind==="annual"?{theater:Boolean(annualTheaterProgram(data)),year:data.annualYear}:{}),
        seconds:Math.round((Date.now()-start)/1000),estimatedUsd:data.report.usage?.estimatedUsd}));
    }catch(error){console.log(JSON.stringify({kind,error:error.name}));}
  }));
}finally{
 await send("/api/admin/rehearsal-menu",{pin:process.env.ADMIN_PIN,live:false},cookie);
}
