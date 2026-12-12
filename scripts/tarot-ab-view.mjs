import {check,roles} from "./tarot-ab-core.mjs";
import {tarotDeck} from "../src/tarot-data.js";
export const titles={
 summary:"질문에 대한 첫 답",past:"과거에 돌아볼 기준",present:"지금 확인할 단서",direction:"앞으로 볼 조건",
 connection:"세 장을 함께 읽으면",caution:"헷갈리기 쉬운 신호",advice:"세 문을 고르는 기준"};
export function accepted(sample,key){
 const entry=sample.results?.[key];
 if(!entry||entry.issue||entry.model!==entry.requested||entry.status!=="completed")return null;
 return check(sample.input,entry.data);
}
export function project(sample,model,selectedId,{qr=false,previewUrl}={}){
 const input=sample.input, data=accepted(sample,model);
 if(!data)throw Error("no verified reading");
 const choices=input.doors.map(({id,title,media},idx)=>({...data.doors[idx],id,title,media,body:data.doors[idx].spoken}));
 const selected=choices.find(d=>d.id===selectedId);
 if(qr&&selectedId&&!selected)throw Error("invalid door");
 const rows=roles.map(key=>({key,title:titles[key],body:key==="summary"?data.spoken.summary:data[qr?"qr":"spoken"][key]}));
 if(qr&&selected){rows.push({key:"selected-door",title:"내가 선택한 길 · "+selected.title,
   body:[selected.when,selected.tradeoff,selected.qr].join("\n\n")});}
 const cards=input.cards.map(({id,reversed})=>({...tarotDeck.find(c=>c.id===id),reversed}));
 return {id:"tarot-ab-"+model,type:"tarot",title:"타로 카드",question:input.question,createdAt:sample.createdAt,
   cards,previewUrl,report:{mode:"ai",editorialVersion:"card-answers-v3-preview",tarotQuestion:{id:input.questionId,title:input.question},
   sections:rows,...(!qr?{tarotEndings:choices}:{})}};
}
