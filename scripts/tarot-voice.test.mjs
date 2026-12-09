import test from "node:test";
import assert from "node:assert/strict";
import {createHash} from "node:crypto";
import {consultationScenes} from "../src/consultation-scenes.js";

import {bomisoriAllowedScripts} from "../server/bomisori-voice.js";
import {isTarotPriorityScene,tarotPriorityScripts,tarotNarrationText,
  TAROT_VOICE_START_DELAY_MS,TAROT_VOICE_WAIT_BUDGET_MS} from "../src/tarot-voice.js";


test("Tarot warms exact authorized past/future page text without changing the film sequence",()=>{
 const keys=["summary","past","present","direction","connection","caution","advice"];
 const result={type:"tarot",report:{mode:"ai",sections:keys.map((key,i)=>({key,body:"한 가지 상황을 구체적으로 떠올려 보세요. " + i + "번째 장면의 문장입니다."}))}};
 const scenes=consultationScenes(result);
 const targets=scenes.filter(isTarotPriorityScene);
 assert(targets.some(s=>s.key.startsWith("past-")));
 assert(targets.some(s=>s.key.startsWith("direction-")));
 assert(targets.length<=4);
 const server=bomisoriAllowedScripts(result);
 for(const text of tarotPriorityScripts(scenes)){
   assert.equal(server.get(createHash("sha256").update(text).digest("hex")),text);
 }
 assert.equal(tarotNarrationText({bridge:"A.",text:"B."}),"A. B.");
 assert.equal(isTarotPriorityScene({key:"present-0"}),false);
 assert.equal(isTarotPriorityScene({key:"past-0",clip:"fake"}),false);
 assert.deepEqual(tarotPriorityScripts([{key:"past-0",text:"same"},{key:"direction-0",text:"same"}]),["same"]);
 assert.equal(TAROT_VOICE_START_DELAY_MS,900);
 assert.equal(TAROT_VOICE_WAIT_BUDGET_MS,4500);
});
