import test from "node:test";
import assert from "node:assert/strict";
import React from "react";
import {renderToStaticMarkup} from "react-dom/server";
import {createServer} from "vite";
import {tarotQuestions} from "./tarot-question-bank.js";
import {foreignJourneyCopy,foreignJourneyProducts,foreignTopics,foreignTarotQuestion,foreignTopic} from "./foreign-journey-copy.js";

const server=await createServer({optimizeDeps:{noDiscovery:true,include:[]},server:{middlewareMode:true,watch:null},appType:"custom"});
const {ForeignJourney}=await server.ssrLoadModule("/src/foreign-journey.jsx");
const valid={name:"",birth:"1991-11-11",calendar:"solar",leap:false,time:"",timeUnknown:true,gender:"male"};
const render=(locale,screen,kind,props={})=>renderToStaticMarkup(React.createElement(ForeignJourney,{locale,screen,kind,price:"5,000",form:valid,partner:valid,relationship:"friends",tarotTopic:"general",tarotQuestionId:"start",...props}));
for(const locale of ["en","ja","zh-CN"]){
 const t=foreignJourneyCopy[locale];
 test(locale+" native birth form and validation",()=>{
  for(const kind of foreignJourneyProducts.filter(k=>k!=="tarot")){
   assert.ok(render(locale,"input",kind).includes(t.birth));
   assert.ok(render(locale,"input",kind,{form:{...valid,birth:"2020-02-31"}}).includes('disabled=""'));
  }
  assert.ok(render(locale,"input","couple").includes(t.second));
 });
 test(locale+" all forty tarot questions, no Hangul or changed identities",()=>{
  const korean=/\p{Script=Hangul}/u;
  for(const topic of Object.keys(foreignTopics)){
   assert.ok(foreignTopic(topic,locale)&&!korean.test(foreignTopic(topic,locale)));
   const bank=tarotQuestions(topic);assert.equal(bank.length,4);
   for(const [i,{id}] of bank.entries()){
    assert.ok(foreignTarotQuestion(topic,i,locale)&&!korean.test(foreignTarotQuestion(topic,i,locale)));
    assert.ok(render(locale,"pay","tarot",{tarotTopic:topic,tarotQuestionId:id}).includes(foreignTarotQuestion(topic,i,locale).replaceAll("'","&#x27;")));
   }
  }
  assert.ok(render(locale,"tarotPick","tarot",{tarotOrder:[{id:"card"}]}).includes(t.card+" 1"));
 });
 test(locale+" checkout keeps consent, unavailability, and same-order retry explicit",()=>{
  assert.match(render(locale,"pay","couple"),/disabled=""/);
  assert.match(render(locale,"pay","saju",{terminalUnavailable:true}),/disabled=""/);
  assert.ok(render(locale,"pay","saju",{noCharge:true}).includes(t.noCharge));
  assert.ok(render(locale,"reportError","saju",{orderId:"test-order"}).includes(t.retry));
  assert.ok(render(locale,"reportError","saju",{orderId:"test-order"}).includes("test-order"));
 });
}
await server.close();
