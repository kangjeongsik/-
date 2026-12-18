import test from "node:test";
import assert from "node:assert/strict";
import {synthesizeFixedClip,planFixedNarration} from "./fixed-narration-provider.js";
import {fixedVoiceProfiles} from "../src/fixed-language-voice.mjs";
const copy={en:["Opening","Take time."],ja:["始まり","ゆっくり進みます。"],"zh-CN":["开场","慢慢来。"]};
const valid=Buffer.concat([Buffer.from("ID3"),Buffer.alloc(700)]);
for(const [locale,p] of Object.entries(fixedVoiceProfiles)){
 for(const type of ["saju","tarot","couple","annual","premium"]){
  test(locale+" "+type+" sends exact saved localized line and fixed voice only",async()=>{
   const [title,body]=copy[locale];
   const result={type,report:{mode:"ai"},reportLocale:locale,localized:{sections:[{title,body}]}};
   const cues=planFixedNarration({result,locale});assert.equal(cues[0].voice,p.name);assert.ok(cues.some(c=>c.text===body));
   const cue=cues.at(-1);
   const audio=await synthesizeFixedClip({cue,key:"fixture",fetcher:async(u,opt)=>{
    assert.equal(new URL(u).hostname,"api.elevenlabs.io");
    assert.deepEqual(JSON.parse(opt.body),{model_id:"eleven_v4",language_code:p.languageCode,inputs:[{text:body,voice_id:p.id}]});
    return Response.json({audio_base64:valid.toString("base64"),voice_segments:[{voice_id:p.id}]});
   }});assert.deepEqual(audio,valid);
   assert.throws(()=>planFixedNarration({result:{...result,partial:true},locale}),/ineligible/);
   assert.throws(()=>planFixedNarration({result,locale,privateTerms:[body]}),/sensitive/);
   assert.throws(()=>planFixedNarration({result:{...result,type:"palm"},locale}),/ineligible/);
  });
 }
}
test("wrong-speaker provider response fails before returning audio",async()=>{
 await assert.rejects(synthesizeFixedClip({cue:{locale:"en",voice:"Abigail",text:"Take time."},key:"fixture",fetcher:async()=>Response.json({
  audio_base64:valid.toString("base64"),voice_segments:[{voice_id:"other"}]
 })}),/mismatch/);
});
