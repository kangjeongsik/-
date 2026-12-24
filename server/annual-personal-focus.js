import {supportedAreas} from "./annual-r5-evidence.js";
import {inspectPersonalOpening} from "./annual-personal-inspect.js";
import {annualTopicNames,normalizeAnnualFocus} from "../src/annual-focus.js";
// Calculation decides the month and the eligible areas. The prose may only choose among them;
// unbound, ambiguous or contradictory prose yields null instead of a recommendation.
const topicsFor=(plan,side)=>supportedAreas(plan.basis,side,side==="good"?plan.opportunity:plan.caution);
export function annualFocusOptions(plan){
 if(!plan?.usable||!plan.opportunity||!plan.caution)return null;
 const show=(side,w)=>({month:w.month,options:topicsFor(plan,side).map(topic=>annualTopicNames[topic][0])});
 return {favorable:show("good",plan.opportunity),tend:show("care",plan.caution)};
}
// “N월의 ○○운” in the opening or the closing is a conclusion, so that month must be a calculated month of that area.
const areaMonth=new RegExp("(?<!\\d)(1[0-2]|[1-9])\\s*월(?:의)?\\s*("+Object.values(annualTopicNames).flat().join("|")+")","gu");
export function unsupportedAreaMonths(plan,text){
 return [...String(text??"").matchAll(areaMonth)].filter(([,month,name])=>{
  const area=Object.keys(annualTopicNames).find(key=>annualTopicNames[key].includes(name)),facts=plan?.basis?.areas[area];
  return facts&&![...facts.good,...facts.care].some(row=>row.month===Number(month));
 }).map(([claim])=>claim);
}
// A favorable month told as a warning, or a caution told as a chance, is a contradiction, not a choice.
const reads={good:/살리|살릴|살려|기회|거두|거둘|펼치|펼칠|결실/u,care:/챙기|챙겨|챙길|돌보|돌봐|돌볼|살피|살펴|살필|조심|주의|지키|지켜|지킬/u};
const toldAs=text=>{const good=reads.good.test(text);return good===reads.care.test(text)?null:good?"good":"care";};
const areaNames=Object.values(annualTopicNames).flat().join("|"),areaOf=name=>Object.keys(annualTopicNames).find(key=>annualTopicNames[key].includes(name));
const areasIn=text=>Object.keys(annualTopicNames).filter(key=>annualTopicNames[key].some(name=>text.includes(name)));
const monthsIn=text=>[...text.matchAll(/(?<!\d)(1[0-2]|[1-9])\s*월(?!간)/gu)].map(([,month])=>Number(month));
const sentencesOf=text=>String(text??"").trim().split(/(?<=[.!?。！？])\s+|\n+/u);
function bindsTopic(text,year,month,topic){
 const re=new RegExp("(?<!\\d)"+month+"\\s*월(?:\\s*초\\s*(?:이후|부터))?\\s*(?:의|에는|에)?\\s*(?:"+annualTopicNames[topic].join("|")+")(?!\\s*(?:이|가|은|는)?\\s*아[니닙닌])","gu");
 return [...text.matchAll(re)].some(m=>{
  const stated=/(\d{4})\s*년(?:의|에는|에)?\s*$/u.exec(text.slice(0,m.index));
  return !stated||Number(stated[1])===year;
 });
}
// “가장” belongs to the first-ranked area, or to one whose basis is exactly as strong: the same scope and as many
// calculated months. Calculation alone decides that; the server, not the prose, explains the tie in the closing.
export function annualTiedAreas(plan,side){
 const options=topicsFor(plan,side),weight=key=>{const x=plan.basis.areas[key];return x.scope[side]+new Set(x[side].map(row=>row.month)).size;};
 return options.filter(key=>weight(key)===weight(options[0]));
}
// The first conclusion sentence declares one favorable and one caution area, each in its own clause and for that side's
// calculated focal row. Only the opening may leave the month out, and only for an explicit whole-year claim that the
// basis holds and whose focal month the existing evidence check confirms. Anything unclear declares nothing.
function declaredPair(plan,text,confirmed=()=>false){
 const sentence=String(text??"").trim().split(/(?<=[.!?。！？])\s+|\n+/u)[0],pair={};
 if([...sentence.matchAll(/(\d{4})\s*년/gu)].some(([,year])=>Number(year)!==plan.year))return null;
 for(const clause of sentence.split(/[,;]|(?<=[고며])\s(?!싶|있)/u)){
  const named=Object.keys(annualTopicNames).filter(key=>annualTopicNames[key].some(name=>clause.includes(name))),[area]=named;
  if(!area)continue;
  const good=reads.good.test(clause),side=good?"good":"care",{month}=good?plan.opportunity:plan.caution;
  const months=[...clause.matchAll(/(?<!\d)(1[0-2]|[1-9])\s*월(?!간)/gu)],yearly=/(?:한\s*해|일\s*년|1\s*년)\s*내내/u.test(clause);
  if(named.length>1||pair[side]||good===reads.care.test(clause)||/아[니닙닌]/u.test(clause)||!annualTiedAreas(plan,side).includes(area))return null;
  if(yearly&&plan.basis.areas[area].scope[side]!=="year")return null;
  if(months.length?months.length>1||!bindsTopic(clause,plan.year,month,area):!yearly||!confirmed(side))return null;
  pair[side]=area;
 }
 return pair.good&&pair.care?pair:null;
}
export function annualOpeningPair(plan,summary){
 return declaredPair(plan,summary,side=>inspectPersonalOpening(plan,summary).matched[side==="good"?"opportunity":"caution"]);
}
// The closing's own statements against the opening's two rows. Its conclusion is the first sentence that gives an area a
// month or a direction; a later sentence counts where it restates that, attaches a month to an area or picks an area.
// An area set aside (“○○운이 아니라”, “○○운보다”) is not stated, yet denying the opening's own area is a conflict.
const attached="(1[0-2]|[1-9])\\s*월(?:\\s*초\\s*(?:이후|부터))?\\s*(?:의|에는|에)?\\s*";
const tiedArea=new RegExp("(?<!\\d)(?:(1[0-2]|[1-9])\\s*월(?:과|와|이나|·)\\s*)?"+attached+"("+areaNames+")","gu");
const pairedAreas=new RegExp("(?:"+areaNames+")\\s*(?:과|와|이나|하고|및|·)\\s*(?:"+attached+")?(?:"+areaNames+")","u");
const setAside=new RegExp("(?:(?<!\\d)"+attached+")?("+areaNames+")(?:보다(?:는|도)?|\\s*대신(?:에)?|(?:이|가|은|는)?\\s*아[니닙닌][가-힣]*)\\s*","gu");
const due="(?:살릴|거둘|펼칠|챙길|돌볼|살필|조심할|주의할|지킬|야\\s*할)\\s*(?:기회|것|운|분야|쪽)",gap="\\s*(?:[가-힣]{1,3}\\s+){0,2}";
const restated=new RegExp(due+"(?:은|는|이|가|도)?"+gap+"(?:"+attached+")?(?:"+areaNames+")|(?:"+areaNames+")(?:(?:은|는|이|가|도)"+gap+due+"(?:입니다|이에요|예요|이고|이며)|"+
 "(?:을|를)"+gap+"(?:살리|거두|펼치|챙기|돌보|살피|조심하|주의하|지키)(?:세요|십시오))","u");
const pickWord=/골랐|고른|고릅|고르(?:라|자)면|(?<!손)꼽/u;
const pickedArea=new RegExp("("+areaNames+")(?:을|를)(?:(?!"+areaNames+")[^,.!?])*?(?:"+pickWord.source+"|뽑|택[했한합])","gu");
function readClosing(plan,opening,closing){
 const focal={good:plan.opportunity.month,care:plan.caution.month},found=new Set(),agreed=new Set(),picks=[];
 const concludes=text=>areasIn(text).length>0&&(reads.good.test(text)||reads.care.test(text)||monthsIn(text).length>0);
 const sentences=sentencesOf(String(closing??"").split(/한 해의 마무리\s*[:：]/u)[1]),conclusion=sentences.find(sentence=>concludes(sentence.replace(setAside,"")));
 for(const sentence of sentences)for(const clause of sentence.split(/[,;]|(?<=[고며]|지만|는데|면서)\s(?!싶|있)/u)){
  const text=clause.replace(setAside,""),told=toldAs(text),named=areasIn(text),alone=named.length===1;
  const full=sentence===conclusion||restated.test(text),side=full&&(alone||pairedAreas.test(text))?told:null;
  const tied=[...text.matchAll(tiedArea)].flatMap(([,other,month,name])=>[other,month].filter(Boolean).map(x=>({area:areaOf(name),months:[Number(x)]})));
  const stated=[...tied,...(full?named:[]).filter(area=>!tied.some(x=>x.area===area)).map(area=>({area,months:alone?monthsIn(text):[]}))];
  if(stated.length&&[...text.matchAll(/(\d{4})\s*년/gu)].some(([,year])=>Number(year)!==plan.year))found.add("month");
  if(told&&[...clause.matchAll(setAside)].some(([whole,,name])=>/아[니닙닌]/u.test(whole)&&areaOf(name)===opening[told]))found.add("topic");
  for(const {area,months} of stated)if(side||months.length){
   // Compared with the nearer row, so that one wrong word is named as the direction, the month or the topic.
   const [[faults,row]]=["good","care"].map(row=>[[side&&side!==row&&"direction",months.length&&!months.includes(focal[row])&&"month",opening[row]!==area&&"topic"].filter(Boolean),row])
    .sort(([a],[b])=>a.length-b.length||Number(b.includes("topic"))-Number(a.includes("topic")));
   faults.forEach(fault=>found.add(fault));
   if(!faults.length&&side&&months.length===1)agreed.add(row);
  }
  const direct=[...text.matchAll(pickedArea)].map(([,name])=>areaOf(name));
  for(const area of direct.length?direct:alone&&pickWord.test(text)?named:[])picks.push({area,told:told??(/좋은/u.test(text)?"good":null)});
 }
 // “골랐습니다” defends the area to watch. The opening's chance may be picked only as the good one or beside that area.
 if(picks.some(({area,told})=>area!==opening.care&&!(area===opening.good&&(told==="good"||!told&&picks.some(x=>x.area===opening.care)))))found.add("picked_topic");
 return {conflicts:[...found],agreed:agreed.size===2};
}
// Hard review of both conclusions. Only a closing that contradicts nothing and states no full pair may stay neutral.
export function annualFocusConflicts(plan,sections){
 const body=key=>sections.find(s=>s.key===key)?.body,summary=body("summary");
 if(!plan?.basis||!annualFocusOptions(plan)||typeof summary!=="string")return [];
 const opening=annualOpeningPair(plan,summary);
 if(!opening)return [{key:"summary",code:"annual_opening_pair_unsupported"}];
 // A luck name outside the opening's first sentence and the closing's declaration would be a second recommendation, so the
 // rest of the summary and the health paragraph may not name another area. This is the closed list of names, not wording.
 const health=String(body("closing")??"").split(/한 해의 마무리\s*[:：]/u)[0].replaceAll("건강운","");
 const outside=[["summary",sentencesOf(summary).slice(1).join(" ")],["closing",health]].filter(([,text])=>areasIn(text).length)
  .map(([key])=>({key,code:"annual_recommendation_outside_conclusion"}));
 return [...outside,...readClosing(plan,opening,body("closing")).conflicts.map(kind=>({key:"closing",code:"annual_closing_"+kind+"_conflict"}))];
}
export function resolveAnnualFocus(plan,sections){
 if(!annualFocusOptions(plan))return null;
 const body=key=>String(sections.find(s=>s.key===key)?.body??"");
 const summary=body("summary"),opening=annualOpeningPair(plan,summary);
 if(!opening||unsupportedAreaMonths(plan,summary).length)return null;
 // The report review rejects a conflict outright; here a conflict, like an unbound closing, gives no focus and no card.
 const {conflicts,agreed}=readClosing(plan,opening,body("closing"));
 if(conflicts.length||!agreed)return null;
 return normalizeAnnualFocus({version:1,year:plan.year,favorable:{topic:opening.good,month:plan.opportunity.month},
   tend:{topic:opening.care,month:plan.caution.month,place:plan.caution.place,relation:plan.caution.relation}});
}
