import {randomInt} from "node:crypto";
import {writeFileSync} from "node:fs";
import {tarotDeck} from "../src/tarot-data.js";
import {tarotQuestion} from "../src/tarot-question-bank.js";
import {tarotQuestionMedia} from "../src/tarot-door-media.js";
import {tarotChoiceInput} from "../server/tarot-answers.js";
export function drawInput(topic="business",questionId="launch",cards){
 const focus=tarotQuestion(topic,questionId);
 if(!focus)throw Error("unknown question");
 if(!cards){const deck=[...tarotDeck];cards=Array.from({length:3},()=>({...deck.splice(randomInt(deck.length),1)[0],reversed:Boolean(randomInt(2))}));}
 if(new Set(cards.map(c=>c.id)).size!==3)throw Error("draw duplicates");
 const brief=tarotChoiceInput({cards,evidence:{topicKey:topic,questionId}});
 const media=tarotQuestionMedia(topic,questionId);
 return {topic,questionId,question:focus.title,questionContext:brief.questionContext,
 cards:cards.map((c,i)=>({id:c.id,name:c.name,reversed:c.reversed,position:["과거","현재","미래"][i],canonical:c.meaning,questionMeaning:brief.cards[i].meaning})),
 doors:focus.doors.map((d,i)=>({id:["advance","refine","pause"][i],title:d.title,meaning:d.body,media:media?.[i]}))};
}
if(process.argv.includes("--draw")){
 const input=drawInput();writeFileSync("scripts/tarot-ab-input.local.json",JSON.stringify(input,null,2));console.log(input.cards.map(({name,reversed})=>[name,reversed]));
}
