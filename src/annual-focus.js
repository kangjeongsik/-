// R5 annual only. Structured, calculation-bound focus shared by server, kiosk and card screen.
// No scoring, no free-text inference: an invalid or missing value always resolves to null.
export const annualTopicNames=Object.freeze({
 wealth:["재물운","금전운"],
 career:["직업·사업·학업운","직업운","사업운","학업운"],
 love:["인연운","애정운"],
 health:["건강운"]
});
export const annualTopicWish=Object.freeze({wealth:"wealth",career:"achievement",love:"relationship",health:"peace"});
const cardNames={wealth:"재물복",career:"성취복",love:"인연복",health:"평안복"};
const places={"년주":"태어난 해의 자리","월주":"태어난 달의 자리","일주":"태어난 날의 자리","시주":"태어난 시간의 자리"};
const tensions={"충":"서로 맞부딪히는","파":"호흡이 어긋나는","해":"겉과 속이 엇갈리기 쉬운","형":"긴장이 되풀이되기 쉬운"};
const validMonth=m=>Number.isInteger(m)&&m>=1&&m<=12;
const validTopic=t=>typeof t==="string"&&Object.hasOwn(annualTopicNames,t);
export function normalizeAnnualFocus(value){
 const favorable=value?.favorable,tend=value?.tend;
 if(value?.version!==1||!Number.isInteger(value.year)||!validTopic(favorable?.topic)||!validTopic(tend?.topic)||
   !validMonth(favorable.month)||!validMonth(tend.month)||favorable.month===tend.month||
   !Object.hasOwn(places,String(tend.place))||!Object.hasOwn(tensions,String(tend.relation)))return null;
 return {version:1,year:value.year,favorable:{topic:favorable.topic,month:favorable.month},
   tend:{topic:tend.topic,month:tend.month,place:tend.place,relation:tend.relation}};
}
// The key itself marks an R5 report; null means "no recommendation", never "fall back to a guess".
export function isAnnualR5(result){
 return result?.type==="annual"&&result?.report?.mode==="ai"&&Object.hasOwn(result.report,"annualFocus");
}
export function annualFocusOf(result){
 if(!isAnnualR5(result))return null;
 const focus=normalizeAnnualFocus(result.report.annualFocus);
 return focus&&focus.year===result.annualYear?focus:null;
}
export function annualFocusReason(focus){
 return focus.tend.month+"월 무렵 "+places[focus.tend.place]+"가 "+tensions[focus.tend.relation]+" 관계를 만나요. "+
   topicCare[focus.tend.topic]+" "+annualTopicNames[focus.tend.topic][0]+"을 골랐고, 나쁜 운이라는 뜻은 아닙니다.";
}
const topicCare={wealth:"들어온 돈과 나갈 돈의 선을 지키자는 뜻에서",career:"맡을 일과 익힐 일의 순서를 살피자는 뜻에서",
 love:"가까운 사이의 기대와 서운함을 살피자는 뜻에서",health:"움직일 때와 쉴 때의 리듬을 챙기자는 뜻에서"};
const noteTail=" 2,000원 선택 상품이며, 효과를 보장하지 않는 기념품입니다. 구매하지 않아도 전체 풀이는 QR로 그대로 보실 수 있습니다.";
const namedNote=topic=>"앞에서 더 챙기자고 짚은 "+annualTopicNames[topic][0]+"에 어울리는 행운카드는 ‘"+cardNames[topic]+"’입니다."+noteTail;
const neutralNote="행운카드는 재물복·성취복·인연복·평안복 네 가지입니다. 한 가지 운을 꼽을 근거가 뚜렷하지 않아 따로 권하지 않습니다."+noteTail;
const notes=[...Object.keys(annualTopicNames).map(namedNote),neutralNote];
export const annualR5CardNote=focus=>focus?namedNote(focus.tend.topic):neutralNote;
export function stripAnnualR5CardNote(text){
 const value=String(text??"").trimEnd(),note=notes.find(n=>value.endsWith(n));
 return note?value.slice(0,-note.length).trimEnd():value;
}
