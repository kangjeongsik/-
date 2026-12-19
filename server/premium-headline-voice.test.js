import test from "node:test";
import assert from "node:assert/strict";
import {createHash} from "node:crypto";
import {consultationScenes,sceneNarrationText,narrationUnits} from "../src/consultation-scenes.js";
import {vettedJourneyScene,nextJourneyScene} from "../src/journey-continuity.js";
import {openingVoiceScripts} from "../src/consultation-start.js";
import {PREMIUM_QR_SPOKEN} from "../src/consultation-playback-timing.js";
import {bomisoriAllowedScripts,bomisoriUsageLimits,reserveBomisori} from "./bomisori-voice.js";
import {sample} from "../scripts/premium-continuity-sample.mjs";
const authHash=txt=>createHash("sha256").update(txt).digest("hex");
const count=s=>Array.from(s).length;
const make=({heading="여유를 먼저 확보해 보세요",title="운명의 숲",text="지금 잡은 계획에서 쓸 시간을 확인해 보세요.",...a}={})=>({heading,title,text,spokenPremiumHeadline:true,...a});
test("actual Premium headline precedes bridge and body, with a sentence pause",()=>{
 const s=make({bridge:"이제 다음 일의 기준을 살펴볼게요."});
 assert.deepEqual(narrationUnits(sceneNarrationText(s)),[s.heading+".",s.bridge,s.text]);
 assert(!sceneNarrationText(s).includes(s.title));
});
test("a headline already in bridge/body is spoken once without splitting the explanatory sentence",()=>{
 const h="일의 우선순위를 다시 정해 보세요";
 const s=make({heading:h,bridge:h+".",text:h+". 다음 기회를 준비해 보세요."});
 assert.equal(sceneNarrationText(s),h+". 다음 기회를 준비해 보세요.");
 const longer="새 일을 앞두었다면 "+h+".";
 assert.equal(sceneNarrationText(make({heading:h,bridge:"먼저 맥락을 봐요.",text:longer+" 다음 일에도 적용해요."})),longer+" 먼저 맥락을 봐요. 다음 일에도 적용해요.");
});
test("non-Premium, timing decoration, location title and finale never gain narration",()=>{
 const s=make();
 for(const x of [{...s,spokenPremiumHeadline:false},{...s,heading:s.title},{...s,clip:"location"},{...s,finale:true},{...s,fork:true}])assert.equal(sceneNarrationText(x),s.text);
});
test("all Premium branches retain exact existing 18 and 4800 Bomi gates, server allowlist and opening prewarm hash with max validated headlines",async()=>{
 const f=await sample();
 const longest=key=>((key+" 자기 리듬을 살펴보는 한마디 ").padEnd(114,"가")+".");
 const add=record=>({...record,report:{...record.report,sections:record.report.sections.map(section=>({...section,headline:longest(section.key)}))}});
 const full=add(f.full),early=add(f.opening);
 assert(full.report.sections.every(section=>count(section.headline)===115));
 const allow=bomisoriAllowedScripts(full),allowEarly=bomisoriAllowedScripts(early);
 const open=openingVoiceScripts(early);assert.equal(open[0],openingVoiceScripts(full)[0]);
 assert(open.every(txt=>allowEarly.get(authHash(txt))===txt&&allow.get(authHash(txt))===txt));
 const first=consultationScenes(full).find(s=>s.key==="summary-0");
 assert(first.heading&&open[0].startsWith(first.heading));
 const qrOriginal=JSON.stringify(full.report.sections);
 for(const door of ["prosperity","career","bonds"]){
   const scenes=consultationScenes(full,door).map(vettedJourneyScene);
   const cues=[];
   for(let s=scenes[0],n=0;s&&n<scenes.length;s=nextJourneyScene(scenes,scenes.indexOf(s),door),n++){
    if(s.clip||s.fork||s.finale||!s.text)continue;
    const txt=sceneNarrationText(s);
    assert.equal(allow.get(authHash(txt)),txt,door+":"+s.key);
    assert(count(txt)<=bomisoriUsageLimits.scene,door+":"+s.key);
    if(s.spokenPremiumHeadline&&s.heading&&s.heading!==s.title)
      assert(txt.startsWith(s.heading),door+":"+s.key);
    cues.push(txt);
   }
   const distinct=[...new Set(cues)];
   assert.equal(cues.length,18,door);
   assert.equal(distinct.length,18,door);
   const spending=distinct.reduce((total,text)=>total+count(text),0)+count(PREMIUM_QR_SPOKEN);
   assert(spending<4800,door+":"+spending);
   const ledger={},policy={scope:"rehearsal",orderId:"synthetic:"+door,date:"2026-12-19",now:0};
   for(const txt of distinct)assert.equal(reserveBomisori(ledger,{...policy,hash:authHash(txt),characters:count(txt)}),"ok");
   assert.equal(reserveBomisori(ledger,{...policy,hash:authHash(PREMIUM_QR_SPOKEN),characters:count(PREMIUM_QR_SPOKEN),premiumQrNudge:true}),"ok");
   assert.equal(reserveBomisori(ledger,{...policy,hash:authHash("extra"),characters:5}),"budget_limit");
   console.log(door,JSON.stringify({cues:cues.length,charsIncludingQr:spending,maxCue:Math.max(...cues.map(count))}));
 }
 assert.equal(JSON.stringify(full.report.sections),qrOriginal);
});
