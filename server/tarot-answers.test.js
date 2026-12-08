import assert from 'node:assert/strict';
import {randomInt} from 'node:crypto';
import {tarotDeck,tarotTopics} from '../src/tarot-data.js';
import {prepareReport,createReport,validateReportText} from './report.js';
import {composeTarotAnswers} from './tarot-answers.js';
import {cardAnswerPairs} from './tarot-answer-bank.js';
import {consultationScenes} from '../src/consultation-scenes.js';
let count=0;
const prep=(topic, cards)=>({...prepareReport('tarot',{topic,cards},'2026-12-08'),curatedTarot:true});
assert.equal(Object.keys(cardAnswerPairs).length,78);
for(const topic of Object.keys(tarotTopics))for(let j=0;j<78;j++)for(let n=0;n<2;n++){
 const cards=[j,(j+1)%78,(j+2)%78].map((k,i)=>({id:tarotDeck[k].id,reversed:Boolean((n+i)%2)}));
 const p=prep(topic,cards),report=composeTarotAnswers(p);
 assert.equal(report.sections.length,7);
 validateReportText(Object.fromEntries(report.sections.map(s=>[s.key,s.body])),p);
 assert(!report.sections.some(s=>/세계의 닫힌 원|심판의 나팔|과거와 원인의/u.test(s.body)));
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
console.log('PASS: '+count+' card/orientation/topic cases, direction and scene order; AI mocked and bounded.');
if(process.argv.includes('--sample')){
 const choices=[...tarotDeck];const cards=Array.from({length:3},()=>({id:choices.splice(randomInt(choices.length),1)[0].id,reversed:Boolean(randomInt(2))}));
 const p=prep('money',cards);const report=composeTarotAnswers(p,{nextAction:randomInt(2)?'first':'second',emphasis:'direction'});
 console.log(JSON.stringify({cards:p.cards.map(({name,reversed})=>[name,reversed]),sections:report.sections.map(({title,body})=>[title,body])}));
}
