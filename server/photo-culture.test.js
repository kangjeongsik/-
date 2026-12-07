import assert from "node:assert/strict";
import {test} from "node:test";
import {assemblePhotoCulture,photoCulturePrompt} from "./photo-culture.js";
import {createPhotoReport} from "./photo-report.js";
import {guardedProvider} from "./ai-budget.js";
import {photoCulture,photoOutputLimit,photoReportVersion} from "../src/photo-culture.js";
import {measurePhoto,frameMovement,focusSupport,applyCameraFocus} from "../src/photo-quality.js";

const fixture=(kind,observation)=>{
  const set=kind==="face"?["brows","nose"]:["life","head"];
  return {quality:"partial",hand:kind==="face"?"none":"right",
    chapters:Object.fromEntries(photoCulture[kind].map(([key])=>[key,{
      visibility:set.includes(key)?"visible":"limited",
      observation:key===set[0]?observation:key===set[1]?"중앙 쪽을 향하면서 오른쪽으로 부드럽게 방향이 바뀝니다.":"확인하지 못한 특징을 여기에 쓰더라도 공개하지 않습니다.",
      culture:""
    }]))};
};
test("both products ground different personal observations and suppress uncertain anatomy",()=>{
  const first=assemblePhotoCulture("face",fixture("face","눈썹의 바깥쪽 곡선이 아래를 향하고 안쪽은 비교적 곧습니다."));
  const second=assemblePhotoCulture("face",fixture("face","눈썹 가운데가 아치형으로 올라가고 끝은 수평 방향에 가깝습니다."));
  assert.notEqual(first.sections[5].observation,second.sections[5].observation);
  assert.equal(first.sections.length,12);
  assert.doesNotMatch(JSON.stringify(first),/공개하지 않습니다/);
  const palm=fixture("palm","엄지 밑을 감싸는 주름이 손목 쪽으로 완만하게 이어집니다.");
  palm.chapters.marriage={visibility:"visible",observation:"새끼손가락 아래에 굵은 선이 세 개 있습니다.",culture:""};
  const reading=assemblePhotoCulture("palm",palm,"right");
  assert.equal(reading.sections.find(section=>section.key==="marriage").visibility,"limited");
  assert.doesNotMatch(JSON.stringify(reading),/굵은 선이 세 개/);
  assert.throws(()=>assemblePhotoCulture("palm",palm,"left"),/photo_retake/);
});

test("official snapshot succeeds with a single 3500-token reservation for each photo product",async()=>{
  for(const kind of ["face","palm"]){
    const ledger={};
    let calls=0;
    const provider={responses:{create:async(request,options)=>{
      calls++;
      assert.equal(options.maxRetries,0);
      assert.equal(request.max_output_tokens,3500);
      assert.equal(request.store,false);
      assert.equal(request.input[0].content.filter(part=>part.type==="input_image").length,1);
      assert.deepEqual(request.text.format.schema,photoCulturePrompt(kind,"right").schema);
      return {model:"gpt-5.2-2025-12-11",status:"completed",
        output_text:JSON.stringify(fixture(kind,"가운데를 향하는 윤곽이 비교적 길고 끝부분은 아래쪽으로 이어집니다.")),
        usage:{input_tokens:2000,output_tokens:2100,input_tokens_details:{cached_tokens:0}}};
    }}};
    const guard=guardedProvider(provider,work=>work(ledger),{orderId:kind,orderLimit:1500000,maxInput:64000,
      maxOutput:photoOutputLimit,attemptLimit:1,verifiedImage:{model:"gpt-5.2",maxImageTokens:1081}});
    const {report}=await createPhotoReport(guard,"gpt-5.2",kind,{image:"data:image/jpeg;base64,/9j/AAAA",consent:true,hand:"right"},
      [1.75,14,.175],undefined,{premium:true});
    assert.equal(calls,1);
    assert.equal(report.schemaVersion,photoReportVersion);
    assert.doesNotMatch(JSON.stringify(report),/base64|"trace"|"x":|"y":/);
    assert.equal(Object.values(ledger.entries)[0].status,"settled");
    console.log(kind+" conservative reservation USD "+Object.values(ledger.entries)[0].amount/1e6);
  }
});

test("camera quality and focus distinguish low light, reflection, movement, and supported controls",async()=>{
  const canvas=fn=>({width:80,height:80,getContext:()=>({getImageData:()=>({data:Uint8Array.from({length:80*80*4},
    (_,index)=>fn((index>>2)%80,Math.floor((index>>2)/80)))})})});
  const roi={left:.2,right:.8,top:.2,bottom:.8};
  assert.match(measurePhoto(canvas(()=>20),roi,true).message,/빛이 부족/);
  assert.match(measurePhoto(canvas(()=>255),roi,true).message,/반사광/);
  assert.match(measurePhoto(canvas(()=>130),roi,true).message,/초점/);
  assert.equal(measurePhoto(canvas(x=>x%5===0?85:155),roi,true).message,"");
  assert.equal(frameMovement(roi,roi),0);
  assert.ok(frameMovement(roi,{...roi,left:.4})>.025);
  assert.equal(await applyCameraFocus(null,"continuous"),false);
  let mode;
  const track={getCapabilities:()=>({focusMode:["manual","continuous"],focusDistance:{min:1,max:10}}),
    getSettings:()=>({focusMode:mode,width:1920,height:1080}),applyConstraints:async({advanced})=>{mode=advanced[0].focusMode;}};
  assert.equal(await applyCameraFocus(track,"manual",11),false);
  assert.equal(await applyCameraFocus(track,"manual",4),true);
  assert.equal(focusSupport(track).width,1920);
});
