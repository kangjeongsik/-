import assert from "node:assert/strict";
import test from "node:test";
import {premiumBranchHandoff,premiumBranchVoiceLoading,PREMIUM_BRANCH_STATUS_DELAY_MS} from "../src/premium-branch-handoff.js";
const eligible=door=>({premium:true,firstDoor:door,prior:{clip:"existing-film",theme:door},scene:{key:door+"-0",theme:door,still:"/existing-chapter-art.jpg",fiveMinute:true}});
test("only chosen Premium branch after existing clips gets its preloaded artwork",()=>{
  for(const door of ["career","prosperity","bonds"]){
    const a=eligible(door);
    assert.equal(premiumBranchHandoff(a),a.scene.still);
    for(const changed of [{premium:false},{firstDoor:null},{firstDoor:"different"},{prior:{theme:door}},{prior:{clip:"other",theme:"different"}},{scene:undefined},{scene:{...a.scene,fiveMinute:false}},{scene:{...a.scene,fork:true}},{scene:{...a.scene,finale:true}},{scene:{...a.scene,still:undefined}},{scene:{...a.scene,clip:"existing"}}])assert.equal(premiumBranchHandoff({...a,...changed}),null);
  }
});
test("no status outside the same in-flight cue or when playback is disabled, already revealed, or terminal",()=>{
 const valid={chapterStill:"/existing-chapter-art.jpg",expectsVoice:true,voiceCue:"film:premium:career-0",sceneId:"film:premium:career-0",state:"loading",failed:false,revealed:false};
 assert.equal(premiumBranchVoiceLoading(valid),true);
 assert.equal(PREMIUM_BRANCH_STATUS_DELAY_MS,500);
 for(const changed of [{chapterStill:null},{expectsVoice:false},{voiceCue:null},{sceneId:"other"},{failed:true},{revealed:true},...["playing","ended","unavailable","blocked","paused","idle"].map(state=>({state}))])assert.equal(premiumBranchVoiceLoading({...valid,...changed}),false);
});
