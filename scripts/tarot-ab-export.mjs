import {readFileSync,writeFileSync,mkdirSync} from "node:fs";
import {gunzipSync} from "node:zlib";
import {project,accepted} from "./tarot-ab-view.mjs";
import {lengths} from "./tarot-ab-core.mjs";
import {consultationScenes} from "../src/consultation-scenes.js";
import {tarotNarrationText} from "../src/tarot-voice.js";
import {tarotDoorsByLane} from "../src/tarot-door-media.js";
import {mobileReportStory} from "../src/mobile-report-story.js";
import {aiPrices} from "../server/ai-budget.js";
const sample=JSON.parse(gunzipSync(Buffer.from(readFileSync(process.argv[2],"utf8").trim(),"base64")));
writeFileSync("scripts/tarot-ab-result.local.json",JSON.stringify(sample,null,2));
const input=sample.input,choice=tarotDoorsByLane(input.doors)[1];
const title="운명의 문 | 개선 테스트판 사업 타로";
const cards=input.cards.map(c=>c.position+": "+c.name+" "+(c.reversed?"역방향":"정방향")).join("\n");
const intro=title+"\n질문: "+input.question+"\n\n"+cards+"\n\n공통 선택: 가운데 문 · "+choice.title+
 "\n같은 질문·카드·문을 모델별로 비교했습니다. 실제 API 응답을 테스트판 화면과 같은 순서로 옮겼습니다. 전통문화 기반 오락용이며 결과를 보장하지 않습니다.\n";
const metrics={},counseling=[],phone=[];
for(const model of ["astra","sol"]){
 const e=sample.results[model],u=e.usage,a=aiPrices[e.model],cached=u?.input_tokens_details?.cached_tokens??0;
 const usd=u&&a?((u.input_tokens-cached)*a.input+cached*a.cached+u.output_tokens*a.output)/1e6:null;
 metrics[model]={model:e.model,ms:e.ms,usage:u&&[u.input_tokens,cached,u.output_tokens,u.input_tokens_details?.cache_write_tokens??0],usd,issue:e.issue};
 if(!accepted(sample,model))continue;
 const f=project(sample,model,choice.id), q=project(sample,model,choice.id,{qr:true});
 const winner=f.report.tarotEndings.find(d=>d.id===choice.id);
 const scenes=consultationScenes(f);
 if(!scenes.some(s=>s.tarotDoors))throw Error("film doors missing");
 const label=model==="astra"?"Astra":"Sol";
 let prev;
 const spoken=scenes.filter(s=>!s.clip&&!s.finale).map(s=>{
   if(s.tarotDoors)return "【선택의 갈림길】\n"+tarotDoorsByLane(f.report.tarotEndings).map((d,i)=>(i+1)+". "+d.title+"\n"+d.when+" "+d.tradeoff).join("\n\n")+"\n\n【고른 길 · "+winner.title+"】\n"+winner.body;
   const dialogue=tarotNarrationText(s);
   if(!dialogue)return "";
   if(prev===s.title)return dialogue;
   prev=s.title; return "【"+s.title+"】\n"+dialogue;
 }).filter(Boolean).join("\n\n");
 const qstory=mobileReportStory(q);
 if(qstory.sections.at(-1)?.key!=="selected-door")throw Error("missing selected door on QR");
 counseling.push("■■ "+label+" ■■\n\n"+spoken);
 phone.push("■■ "+label+" ■■\n\n"+qstory.sections.map(s=>"【"+s.title+"】\n"+s.body).join("\n\n"));
 metrics[model].lengths=lengths(e.data,winner);
 metrics[model].actualSpoken=scenes.filter(x=>!x.clip&&!x.finale&&!x.tarotDoors).map(tarotNarrationText).join("").length+winner.body.trim().length;
 metrics[model].actualQr=qstory.sections.map(s=>s.body.trim().length).reduce((a,b)=>a+b,0);
 metrics[model].summary=e.data.spoken.summary;
 metrics[model].connection=e.data.spoken.connection;
}
mkdirSync(".tarot-ab",{recursive:true});
for(const [name,arr] of [["운명의문_타로_상담풀이_Astra-Sol.txt",counseling],["운명의문_타로_QR풀이_Astra-Sol.txt",phone]]){
 if(arr.length)writeFileSync(".tarot-ab/"+name,"\uFEFF"+intro+"\n"+arr.join("\n\n════════════════════\n\n")+"\n");
}
console.log(JSON.stringify({metrics,choice:choice.title,cards},null,2));
