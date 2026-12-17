import React,{useRef,useState} from "react";
import {tarotDeck} from "./tarot-data.js";
import {tarotQuestions} from "./tarot-question-bank.js";
import {benchmarkKey,benchmarkEnds,benchmarkBudgetUsd} from "./operator-benchmark-policy.js";
const names={saju:"하루의 문",tarot:"운명의 카드",couple:"인연의 여정",annual:"신년운세",premium:"프리미엄 종합운세",face:"관상 풀이",palm:"손금 풀이"};
const kinds=Object.keys(names), photos=["face","palm"];
const productInput=(kind,run,fixtures)=>{
 const person={birth:["1990-05-15","1985-09-24","1994-02-08"][run],time:["10:30","14:10","08:40"][run],calendar:"solar",gender:"male",ziSect:2};
 if(kind==="tarot"){const topic=["work","relationships","money"][run];return {topic,questionId:tarotQuestions(topic)[0].id,cards:tarotDeck.slice(run*3,run*3+3).map(({id},i)=>({id,reversed:i===run}))};}
 if(kind==="couple")return {person,partner:{...person,birth:["1992-03-07","1987-07-16","1995-06-18"][run],gender:"female"},relationship:"partners"};
 if(kind==="face")return {consent:true,faceAgeGate:"dob-v1",faceAudience:"adult",faceExampleStage:["young","midlife","later"][run],image:fixtures.face};
 if(kind==="palm")return {consent:true,hand:"right",image:fixtures.palm};
 return {person};
};
function safeCode(v){return typeof v==="string"&&/^[a-z][a-z0-9_]{1,60}$/.test(v)?v:"no_complete_report";}
async function measure(kind,run,fixtures,signal){
 const orderId="TEST-K"+Date.now()+String(crypto.getRandomValues(new Uint32Array(1))[0]).padStart(10,"0");
 const start=performance.now(),elapsed=()=>Math.round(performance.now()-start);
 const row={kind,run:run+1};
 try{
  const response=await fetch("/api/report",{method:"POST",credentials:"same-origin",cache:"no-store",signal,headers:{"Content-Type":"application/json","X-Fortune-Operator-Benchmark":benchmarkKey,...(photos.includes(kind)?{"X-Fortune-Photo-Consent":"manual"}:{})},body:JSON.stringify({orderId,kind,mode:"live",progressive:kind==="annual"||kind==="premium",input:productInput(kind,run,fixtures)})});
  row.http=response.status;let report, failure, first;
  if(response.headers.get("Content-Type")?.includes("ndjson")&&response.body){
   const reader=response.body.getReader(),decoder=new TextDecoder();let pending="";
   function accept(line){if(!line.trim())return;const v=JSON.parse(line);if(v.chapter?.report?.sections?.length&&first===undefined)first=elapsed();
    if(v.result?.report)report=v.result.report;else if(v.report)report=v.report;if(v.error||v.code)failure=v.code??v.error;}
   while(true){const {done,value}=await reader.read();if(done)break;
    pending+=decoder.decode(value,{stream:true});let index;while((index=pending.indexOf("\n"))!==-1){accept(pending.slice(0,index));pending=pending.slice(index+1);}}
   pending+=decoder.decode();if(pending.trim())accept(pending);
  }else {const v=await response.json();report=v.report;failure=v.code;}
  row.ms=elapsed();
  if(report?.mode!=="ai"||!report.sections?.length){row.error=safeCode(failure);return row;}
  row.firstMs=first??row.ms;
  const u=report.usage??{};
  row.usage={model:u.model,elapsedMs:u.elapsedMs,apiWorkMs:u.apiWorkMs,validationMs:u.validationMs,generationMs:u.generationMs,estimatedUsd:u.estimatedUsd,retries:u.retries};
  row.sections=report.sections.map(({key,title,body})=>({key,title,body}));
  return row;
 }catch(e){row.ms=elapsed();row.error=e.name==="TimeoutError"?"request_timeout":e.name==="AbortError"?"stopped":"network_or_parse_error";return row;}
}
export default function OperatorBenchmark(){
 const [rows,setRows]=useState([]),[progress,setProgress]=useState(""),[busy,setBusy]=useState(false),[fixtures,setFixtures]=useState({}),[finished,setFinished]=useState([]);
 const stop=useRef(null);
 if(Date.now()>=benchmarkEnds&&!rows.length&&!busy)return null;
 async function select(kind,file){
  if(!file)return;try{const pic=await createImageBitmap(file), size=Math.min(1,420/Math.max(pic.width,pic.height)),c=document.createElement("canvas");c.width=Math.round(pic.width*size);c.height=Math.round(pic.height*size);c.getContext("2d").drawImage(pic,0,0,c.width,c.height);pic.close();const image=c.toDataURL("image/jpeg",.8);if(!image.startsWith("data:image/jpeg")||image.length>85000)throw Error();setFixtures(prev=>({...prev,[kind]:image}));}catch{setProgress("이미지를 준비하지 못했습니다.");}
 }
 async function run(keys){
  if(stop.current||!keys.length)return;
  const c=new AbortController();stop.current=c;setBusy(true);
  try{for(const kind of keys){for(let i=0;i<3;i++){
   if(c.signal.aborted||Date.now()>=benchmarkEnds)return;
   setProgress(names[kind]+" "+(i+1)+"/3 진행 중");
   const row=await measure(kind,i,fixtures,AbortSignal.any([c.signal,AbortSignal.timeout(240000)]));
   setRows(prev=>[...prev,row]);
   if(["ai_budget_exceeded","ai_budget_unconfigured","rehearsal_login_required","benchmark_closed","stopped"].includes(row.error))return;
  }setFinished(prev=>[...prev,kind]);}}finally{stop.current=null;setBusy(false);setProgress("실행 종료");}
 }
 function download(){
  const blob=new Blob([JSON.stringify(rows,null,2)],{type:"application/json"}),link=document.createElement("a");link.href=URL.createObjectURL(blob);link.download="fortune-operator-benchmark.json";link.click();setTimeout(()=>URL.revokeObjectURL(link.href),1000);
 }
 return <section><h2>AI 분석시간 일회 검증</h2><p>카드 결제 없음 · 생성 요청 총 {benchmarkBudgetUsd}달러 이내 · 가상 정보만 사용 · 음성 및 변신 별도</p>
 <button type="button" disabled={busy||["saju","tarot","couple","annual","premium"].every(k=>finished.includes(k))} onClick={()=>run(kinds.filter(k=>!photos.includes(k)&&!finished.includes(k)))}>텍스트 상담 5종 × 3회 실행</button>
 {photos.map(k=><label key={k}>{names[k]} 합성 테스트 이미지<input type="file" accept="image/*" disabled={busy} onChange={e=>void select(k,e.target.files[0])}/>{fixtures[k]?" 준비됨":""}</label>)}
 <button type="button" disabled={busy||!photos.some(k=>fixtures[k]&&!finished.includes(k))} onClick={()=>run(photos.filter(k=>fixtures[k]&&!finished.includes(k)))}>선택한 사진 상담 3회 실행</button>
 {busy&&<button type="button" onClick={()=>stop.current?.abort()}>측정 중단</button>}
 <p role="status">{progress}</p>{rows.length>0&&<><button type="button" onClick={download}>측정과 풀이 JSON 저장</button>
 <pre aria-label="측정 요약">{JSON.stringify(rows.map(({sections,...row})=>row))}</pre>
 <details><summary>생성된 풀이 보기</summary>{rows.filter(r=>r.sections).map(r=><details key={r.kind+r.run}><summary>{names[r.kind]} {r.run}</summary>{r.sections.map((s,i)=><p key={i}>{s.title}: {s.body}</p>)}</details>)}</details></>}
 </section>;
}
