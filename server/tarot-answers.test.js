import assert from 'node:assert/strict';
import {randomInt} from 'node:crypto';
import {tarotDeck,tarotTopics} from '../src/tarot-data.js';
import {prepareReport,createReport,validateReportText} from './report.js';
import {composeTarotAnswers} from './tarot-answers.js';
import {cardAnswerPairs} from './tarot-answer-bank.js';
import {consultationScenes} from '../src/consultation-scenes.js';
import {tarotQuestions} from '../src/tarot-question-bank.js';
import {bomisoriAllowedScripts} from './bomisori-voice.js';
import {createHash} from 'node:crypto';
let count=0;
const prep=(topic,cards,questionId)=>({...prepareReport('tarot',{topic,cards,questionId},'2026-12-08'),curatedTarot:true});
assert.equal(Object.keys(cardAnswerPairs).length,78);
for(const topic of Object.keys(tarotTopics))for(let j=0;j<78;j++)for(let n=0;n<8;n++){
 const cards=[j,(j+1)%78,(j+2)%78].map((k,i)=>({id:tarotDeck[k].id,reversed:Boolean(n&(1<<i))}));
 const p=prep(topic,cards),report=composeTarotAnswers(p);
 assert.deepEqual(report.sections.map(s=>s.key),['summary','past','present','direction','connection','caution','advice']);
 const sectionValues=Object.fromEntries(report.sections.map(s=>[s.key,s.body]));
 validateReportText(sectionValues,p);
 const scenes=consultationScenes({type:'tarot',cards:p.cards,report});
 const normalize=s=>s.replace(/\s+/gu,' ').trim();
 for(const key of ['past','present','direction']){
   const pages=scenes.filter(s=>s.key.startsWith(key+'-'));
   assert(pages.length>=2&&pages.length<=4,key);
   assert(pages.every(s=>s.text.length<=160),key);
   assert.equal(normalize(pages.map(s=>s.text).join(' ')),normalize(sectionValues[key]));
   assert(sectionValues[key].split(String.fromCharCode(10,10)).at(-1).length>=65,key);
 }
 assert(!report.sections.some(s=>/세계의 닫힌 원|심판의 나팔|과거와 원인의/u.test(s.body)));
 assert(!scenes.some(s=>s.tarotDoors));
 count++;
}
const mk=(id,reversed=false)=>({id,reversed});
const first=prep('love',[mk('2-8',true),mk('M20',true),mk('1-1')]);
const reverse=prep('crush',[mk('2-8',true),mk('M20',true),mk('1-1',true)]);
assert.match(composeTarotAnswers(first).sections.find(s=>s.key==='direction').body,/^고백해 보세요\. 컵 2 카드가 그렇게 이야기하네요/);
assert.match(composeTarotAnswers(reverse).sections.find(s=>s.key==='direction').body,/^지금 고백하는 건 좋은 생각이 아니라고 컵 2 카드가 이야기하네요/);
const study=composeTarotAnswers(prep('study',[mk('1-6',true),mk('2-2',true),mk('1-3',true)]));
const studyText=Object.fromEntries(study.sections.map(s=>[s.key,s.body]));
assert.match(studyText.past,/손에 있는 교재에서 한 단원/);
assert.match(studyText.present,/자꾸 틀리는 유형/);
assert.match(studyText.direction,/읽는 공부에서 직접 푸는 공부로/);
assert.match(studyText.connection,/답의 이유/);
assert.match(studyText.caution,/답을 가리고/);
assert.match(studyText.advice,/내일은 해설 없이/);
const studyScenes=consultationScenes({type:'tarot',cards:prep('study',[mk('1-6',true),mk('2-2',true),mk('1-3',true)]).cards,report:study});
assert.deepEqual([...new Set(studyScenes.map(s=>s.title))].slice(-4),['미래','세 장이 잇는 이야기','카드가 남기는 질문','당신의 이야기는 계속됩니다.']);
assert(studyScenes.some(s=>s.key==='direction-0'&&s.text.includes('읽는 공부에서 직접 푸는 공부로')));
assert.equal(studyScenes.at(-1).finale,true);
assert.notEqual(studyText.direction,composeTarotAnswers(prep('study',[mk('1-6',true),mk('2-2',true),mk('1-3')])).sections.find(s=>s.key==='direction').body);
let calls=0;
const ai={responses:{create:async req=>{
 calls++;assert.equal(req.max_output_tokens,300);assert.match(req.instructions,/문장을 작성하지 않는다/);
 return {model:'gpt-6.2-sol',status:'completed',output_text:JSON.stringify({nextAction:'second',emphasis:'present',injected:'DO_NOT_DISPLAY'}),usage:{input_tokens:500,output_tokens:28}};
}}};
const out=await createReport(ai,'gpt-6.2-sol',first);
assert.equal(calls,1);assert.equal(out.mode,'ai');assert(!JSON.stringify(out.sections).includes('DO_NOT_DISPLAY'));
assert.deepEqual([...new Set(consultationScenes({type:'tarot',cards:first.cards,report:out}).map(s=>s.title).filter(Boolean))].filter(k=>['과거','현재','미래'].includes(k)),['과거','현재','미래']);
const demoCards=[mk('1-6',true),mk('2-2',true),mk('1-3',true)];
assert.throws(()=>prep('study',demoCards,'not-a-question'),/invalid_tarot_question/);
assert.throws(()=>prep('study',demoCards,null),/invalid_tarot_question/);
const focusStories=[];
for(const topic of Object.keys(tarotTopics)){
 const qs=tarotQuestions(topic);
 assert.equal(qs.length,4,topic);
 assert.equal(new Set(qs.map(q=>q.id)).size,4,topic);
 for(const q of qs)for(let n=0;n<8;n++){
   const p=prep(topic,demoCards.map((c,i)=>({...c,reversed:Boolean(n&(1<<i))})),q.id);
   const report=composeTarotAnswers(p,{},"ai");
   const bodies=Object.fromEntries(report.sections.map(({key,body})=>[key,body]));
   validateReportText(bodies,p);
   assert(bodies.summary.startsWith(q.title),q.id);
   for(const stage of ['past','present','direction'])assert(bodies[stage].includes(q[stage]),q.id+' '+stage);
   assert.deepEqual(report.tarotEndings.map(o=>o.id),['advance','refine','pause']);
   assert.equal(new Set(report.tarotEndings.map(o=>o.title)).size,3);
   report.tarotEndings.forEach((o,i)=>{
     assert.equal(o.title,q.doors[i].title);
     const exactStudy=topic==='study'&&q.id==='exam'&&n===7&&i===1;
     assert(o.body.startsWith(exactStudy?'지금은 새 문제집보다':q.doors[i].body.split(/[.!?]/u)[0]),o.title);
     assert(o.body.includes(p.cards[2-i].name),o.title);
     assert(o.body.includes(p.cards[2-i].reversed?'역방향':'정방향'),o.title);
   });
   const example={type:'tarot',cards:p.cards,report};
   const scenes=consultationScenes(example);
   assert.deepEqual([...new Set(scenes.map(s=>s.title))].slice(-3),['카드가 남기는 질문','선택의 갈림길','당신의 이야기는 계속됩니다.']);
   assert.equal(scenes.filter(s=>s.tarotDoors).length,1);
   assert(!scenes.some(s=>s.text&&report.tarotEndings.some(o=>s.text.includes(o.body))));
   const allowed=bomisoriAllowedScripts(example);
   for(const {body} of report.tarotEndings)assert.equal(allowed.get(createHash('sha256').update(body).digest('hex')),body);
   if(n===7&&topic==='study')focusStories.push({question:q.title,past:bodies.past,endings:report.tarotEndings});
 }
}
assert.equal(new Set(focusStories.map(s=>s.past)).size,4);
assert.equal(new Set(focusStories.map(s=>s.endings.map(o=>o.title).join('|'))).size,4);
console.log('PASS: '+count+' card/orientation/topic cases, plus 320 exact-question stories and the selected-ending voice allowlist.');
if(process.argv.includes('--study-sample')){
 console.log(JSON.stringify(focusStories));
}
if(process.argv.includes('--sample')){
 const choices=[...tarotDeck];const cards=Array.from({length:3},()=>({id:choices.splice(randomInt(choices.length),1)[0].id,reversed:Boolean(randomInt(2))}));
 const p=prep('money',cards);const report=composeTarotAnswers(p,{nextAction:randomInt(2)?'first':'second',emphasis:'direction'});
 console.log(JSON.stringify({cards:p.cards.map(({name,reversed})=>[name,reversed]),sections:report.sections.map(({title,body})=>[title,body])}));
}
