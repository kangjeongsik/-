import {test} from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {authoredPhotoPreview} from '../src/photo-story-preview.js';
import {assemblePhotoStory} from '../src/photo-story-v3.js';
import {photoConsultationSample} from '../src/photo-scenarios.js';
import {photoCulturePrompt} from './photo-culture.js';
import {createPhotoReport} from './photo-report.js';
const audit=JSON.parse(fs.readFileSync(new URL('../output/fortune-photo-audit-observations.json',import.meta.url)));
test('authored previews preserve visible anchors and complete themes',()=>{
 for(const kind of ['face','palm']){const sections=kind==='face'?audit:photoConsultationSample(kind).report.sections;const plan=authoredPhotoPreview(kind,sections);assert.equal(plan.version,3);assert.ok(plan.scenes.every(s=>sections.some(x=>x.key===s.anchor&&x.visibility==='visible')));assert.equal(plan.scenes.at(-1).role,'closing');assert.equal(authoredPhotoPreview(kind,sections.map(s=>({...s,visibility:'limited'}))),null);}
});
test('story schema is opt-in and invalid anchors are rejected',()=>{
 assert.ok(!photoCulturePrompt('face').schema.properties.consultation);assert.ok(photoCulturePrompt('face',null,{story:true}).schema.properties.consultation);
 assert.equal(assemblePhotoStory('face',[{theme:'wealth',beats:[{anchor:'ear',text:'귀',delivery:'close'}]}],audit),null);
});
test('single mocked request carries story schema and preserves detailed chapters',async()=>{
 let calls=0;const plan=authoredPhotoPreview('face',audit);const themes={ '재물 이야기':'wealth','일과 성취':'work','인연 이야기':'relationships','인생 후반부':'later'};const chapters=[];for(const scene of plan.scenes){let c=chapters.at(-1);if(c?.theme!==themes[scene.label]){c={theme:themes[scene.label],beats:[]};chapters.push(c);}c.beats.push({anchor:scene.anchor,text:scene.text,delivery:scene.role==='closing'?'close':'calm'});}
 const parsed={quality:'partial',hand:'none',chapters:Object.fromEntries(audit.map(s=>[s.key,{visibility:s.visibility,observation:s.observation,culture:s.body}])),consultation:chapters};
 const ai={responses:{create:async req=>{calls++;assert.equal(req.max_output_tokens,6500);assert.ok(req.text.format.schema.properties.consultation);return {model:'gpt-5.2-2025-12-11',status:'completed',output_text:JSON.stringify(parsed),usage:{input_tokens:2000,output_tokens:3000,input_tokens_details:{cached_tokens:0}}};}}};
 const {report}=await createPhotoReport(ai,'gpt-5.2','face',{image:'data:image/jpeg;base64,/9j/AAAA',consent:true},[1.75,14,.175],undefined,{premium:true,story:true});assert.equal(calls,1);assert.equal(report.sections.length,12);assert.equal(report.consultation.version,3);
});
