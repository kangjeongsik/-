// OFFLINE PROTOTYPE, not production. The application owns every conclusion, factual reason and memorable action.
import {annualR3Evidence} from "./annual-editorial-r3-guard.js";
import {annualPersonalPlan} from "./annual-personal-plan.js";
import {annualFocusOptions} from "./annual-personal-focus.js";
import {annualTopicNames,annualR5CardNote} from "../src/annual-focus.js";
const names={wealth:"재물운",career:"직업·학업운",love:"인연운",health:"건강운"};
const roleArea={정재:"wealth",편재:"wealth",겁재:"wealth",비견:"career",식신:"career",상관:"career",정관:"career",편관:"career",정인:"career",편인:"career"};
const images={갑:"큰 나무",을:"꽃과 덩굴",병:"햇빛",정:"등불",무:"큰 산",기:"논밭",경:"무쇠",신:"보석",임:"큰 강",계:"이슬비"},element={목:"나무",화:"불",토:"흙",금:"쇠",수:"물"};
const energies={정재:"꾸준히 일한 만큼 거두는 수입의 기운",편재:"새로운 수입과 기회를 넓히는 기운",겁재:"내 몫과 남의 몫이 섞이기 쉬운 기운",
 비견:"스스로 움직이고 자기 힘을 쓰는 기운",식신:"익힌 재능을 눈에 보이는 결과로 만드는 기운",상관:"생각과 표현을 밖으로 드러내는 기운",
 정관:"책임과 신뢰를 쌓는 기운",편관:"급한 요구와 책임에 응하는 기운",정인:"도움과 배움을 통해 성장하는 기운",편인:"낯선 것을 익히고 새 방식에 적응하는 기운"};
const where={"년주":"오래된 인연과 익숙한 관계","월주":"일과 배움의 흐름","일주":"가까운 사람과 내 일상","시주":"앞날의 계획과 결과물"};
const tensions={"충":"정면으로 부딪히는","파":"익숙한 약속과 호흡이 어긋나는","해":"드러난 말과 속뜻이 엇갈리는","형":"비슷한 긴장과 부담이 되풀이되는","원진":"서로 섭섭함이 쌓이기 쉬운"};
const affinities=new Set(["천간합","육합","삼합","방합","반합"]);
const roleGood={
 정재:["큰 횡재를 노리기보다 꾸준히 해 온 일에서 돈을 모으기 좋은 때입니다.","들어온 돈을 새로운 일에 전부 써버리지 말고 재산으로 남기는 데 집중하세요."],
 편재:["새로운 수입 기회를 살펴보고 기존에 없던 수입원을 넓혀 보기 좋은 때입니다.","기회가 생기더라도 실제로 손에 남을 돈을 먼저 살피세요."],
 비견:["다른 사람의 결정을 기다리기보다 스스로 판단하고 능력을 발휘하기 좋은 때입니다.","자신이 잘하는 일을 주도적으로 해 보세요."],
 식신:["이미 익힌 재능을 실제 성과로 보여 주기 좋은 때입니다.","새 기술을 늘리기보다 잘하는 것을 하나 제대로 보여 주세요."],
 상관:["생각과 표현을 통해 새로운 가능성을 보여 주기 좋은 때입니다.","중요한 생각을 말이나 결과로 분명하게 전해 보세요."],
 정관:["처음부터 새로 시작하기보다 지금까지 해 온 일에서 능력과 신뢰를 인정받기 좋은 때입니다.","잘해 온 일을 꾸준히 이어가면서 신뢰를 쌓는 데 집중하세요."],
 편관:["어려운 요구에 대응하는 과정에서 역량을 드러낼 기회가 있습니다.","책임을 맡을 때 감당할 수 있는 범위를 먼저 정하세요."],
 정인:["좋은 도움을 받아 익힌 지식과 능력을 한 단계 키우기 좋은 때입니다.","믿을 만한 조언을 하나 골라 실제로 적용해 보세요."],
 편인:["새로운 방식이나 낯선 분야를 익히며 시야를 넓혀 보기 좋은 때입니다.","한꺼번에 바꾸기보다 부족했던 능력 한 가지를 보완해 보세요."],
 겁재:["함께하는 일에서 서로의 능력을 보탤 여지가 있습니다.","도움을 주고받을 범위를 먼저 정하세요."]
};
const roleCare={
 정재:["돈이 들어오더라도 수입과 실제 남는 재산 사이의 차이를 살펴야 하는 때입니다.","새 지출을 결정하기 전부터 남길 돈을 따로 마련하세요."],
 편재:["새로운 제안이 매력적으로 보여도 기존 수입이나 시간을 지나치게 내줄 수 있는 때입니다.","들어올 돈보다 실제로 남을 이익을 먼저 생각하세요."],
 겁재:["친한 사람의 부탁을 쉽게 받아들이지 마세요. 좋은 마음으로 도와주더라도 책임이나 비용까지 본인의 몫으로 굳어지기 쉬운 시기입니다.","대신 떠안을 수 있는 부담의 한계를 처음부터 분명히 말하세요."],
 비견:["스스로 해야 한다는 마음이 앞서 다른 사람의 도움을 놓치거나 부담을 떠안을 수 있습니다.","혼자 감당할 일을 무리하게 늘리지 마세요."],
 식신:["여러 가지를 만들어 내려고 하다가 정작 잘하는 일을 놓치기 쉬운 시기입니다.","지금 해 온 일에서 중요한 결과 하나에 집중하세요."],
 상관:["생각과 말을 거침없이 내놓다 가까운 사람과의 오해가 커질 수 있는 시기입니다.","중요한 이야기는 자신의 주장만 하기보다 상대의 뜻도 먼저 들어 보세요."],
 정관:["지나치게 책임을 떠맡아 자기 생활을 밀어내기 쉬운 때입니다.","감당할 수 있는 일과 그렇지 않은 일을 나누세요."],
 편관:["갑작스러운 요구 때문에 계획에 없던 일까지 떠맡기 쉬운 때입니다.","기존 일을 마칠 여유부터 확보하세요."],
 정인:["도움이나 배움이 많아져 중요한 선택이 오히려 늦어질 수 있는 때입니다.","필요한 조언 하나를 골라 직접 결정하세요."],
 편인:["새로운 방식과 기존 일을 한꺼번에 감당하려다 지치기 쉬운 시기입니다.","기존 일을 무리하게 늘리지 말고 새로 익힐 것 한 가지에 집중하세요."]
};
function lens(area,side,r,rel){
 if(area==="wealth"&&side==="care"&&r==="겁재")return ["친분 때문에 대신 내는 돈이나 함께 쓰는 비용이 늘어나기 쉬운 시기입니다.","돈을 쓰기 전에 어디까지 내 몫인지 먼저 정하세요."];
 if(area==="love"){
  if(side==="good")return ["가까운 사이에 신뢰가 생기거나 새로운 인연을 알아가기 좋은 때입니다.","새로운 만남과 이미 이어 온 약속 모두에서 진심을 작은 행동으로 보여 주세요."];
  if(r==="겁재")return roleCare.겁재;
  if(rel==="파")return ["가까운 사람과 당연하게 여기던 약속의 뜻이 달라지기 쉬운 시기입니다.","상대가 알아주리라 기대하기보다 서로 바라는 것을 말로 확인하세요."];
  if(rel==="충")return ["익숙한 인연과 서로 다른 요구가 정면으로 부딪히기 쉬운 때입니다.","가까운 사람의 생각을 몰아붙이지 말고 중요한 결정을 서두르지 마세요."];
  if(rel==="해")return ["겉으로는 괜찮아 보여도 가까운 사이의 속뜻을 서로 다르게 받아들일 수 있습니다.","혼자 짐작하기보다 먼저 마음을 전하세요."];
  return ["가까운 사람과 해결하지 못한 부담이 되풀이되기 쉬운 때입니다.","이미 마음에 걸린 문제 하나부터 차분하게 이야기하세요."];
 }
 if(area==="health"){
  if(side==="good")return ["생활의 리듬을 안정시키고 꾸준히 움직이기 좋은 때입니다.","무리한 목표보다 평소의 운동과 휴식을 꾸준히 이어가세요."];
  if(r==="편인")return ["새로운 일과 기존 일을 동시에 무리해서 감당하지 마세요. 일과 휴식의 균형이 깨지기 쉬운 시기입니다.","일정을 늘릴수록 쉬는 시간을 먼저 확보하세요."];
  if(r==="상관")return ["일과 생각이 끝난 뒤까지 이어져 쉬어야 할 때를 놓치기 쉬운 시기입니다.","마무리하지 못한 일은 짧게 기록하고 그날의 일은 거기서 닫아 보세요."];
  if(r==="편관"||r==="정관")return ["책임과 일정을 무리해서 감당하면 평소 생활의 리듬이 깨지기 쉬운 시기입니다.","급한 일을 추가하더라도 운동과 잠, 쉴 시간을 빼지 마세요."];
  return ["일과 일상의 긴장이 쉬는 시간을 침범하기 쉬운 시기입니다.","일정 사이에 쉴 시간을 먼저 마련하고 무리한 일을 피하세요."];
 }
 return (side==="good"?roleGood:roleCare)[r]??null;
}
const period=m=>m+"월";
const id=(year,m,row)=>[year,m,row?.role??"none",row?.place??"none",row?.relation??"none"].join(":");
function reason(row,identity){
 if(!row)return null;
 const energy=energies[row.role],place=where[row.place];
 if(!energy)return null;
 if(!row.relation||!place)return energy+"을 활용해 볼 만한 흐름입니다. 특별한 변화까지 단정할 근거는 없습니다.";
 if(row.relation==="천간합"&&row.place==="일주")return energy+"이 본인을 나타내는 "+identity+"과 직접 짝을 이루는 시기입니다.";
 if(affinities.has(row.relation))return energy+"이 들어오며, "+place+" 쪽과 잘 맞는 시기입니다.";
 if(tensions[row.relation])return energy+"이 들어오고 "+place+"에서는 "+tensions[row.relation]+" 일이 생기기 쉬운 때입니다.";
 return null;
}
function selectedRow(plan,area,side,m){return plan.basis.areas[area]?.[side]?.find(x=>x.month===m)??null;}
function focusedArea(plan,side){const name=annualFocusOptions(plan)?.[side]?.options?.[0];return Object.keys(annualTopicNames).find(k=>annualTopicNames[k].includes(name));}
function point(year,m,area,side,row,identity,{prefix=true,yearRepeat=false,secondary=null}={}){
 const words=lens(area,side,row?.role??"",row?.relation);
 if(!row||!words)return null;
 const why=reason(row,identity);if(!why)return null;
 const additional=secondary&&secondary.relation&&secondary.place!==row.place&&where[secondary.place]&&tensions[secondary.relation]?"다만 "+where[secondary.place]+"에서는 "+tensions[secondary.relation]+" 면도 있습니다.":null;
 return {witness:id(year,m,row),month:m,area,side,role:row.role,place:row.place??null,relation:row.relation??null,
  conclusion:(prefix?period(m)+"에는 ":"")+words[0],why:(yearRepeat?"한 해와 그달에 같은 기운이 겹치고, ":"")+why+(additional?" "+additional:""),action:words[1]};
}
function selectDomain(plan,area,identity){
 const a=plan.basis.areas[area];if(!a)return {good:null,care:null};
 const good=a.lead.good,care=a.lead.care.includes(plan.caution.month)?plan.caution.month:a.lead.care[0];
 const goodRow=good===plan.opportunity.month&&focusedArea(plan,"favorable")===area?plan.opportunity:selectedRow(plan,area,"good",good);
 const careRow=care===plan.caution.month&&focusedArea(plan,"tend")===area?plan.caution:selectedRow(plan,area,"care",care);
 return {good:good?point(plan.year,good,area,"good",goodRow,identity):null,
  care:care?point(plan.year,care,area,"care",careRow,identity,{yearRepeat:care===plan.caution.month&&plan.caution.cycle===plan.annual.cycle}):null};
}
function monthlyPoint(p,plan,e,n,identity){
 const m=e.months.find(x=>x.key==="month"+n),s=m.segments.at(-1),target=s.seasonalYear===plan.annual.cycle;
 let area=roleArea[s.stemGod],side="good",row=null;
 if(n===plan.opportunity.month){area=focusedArea(plan,"favorable");row=plan.opportunity;}
 else if(n===plan.caution.month){area=focusedArea(plan,"tend");side="care";row=plan.caution;}
 else if(target){
  if(plan.basis.areas.health.lead.care.includes(n)){area="health";side="care";}
  const own=plan.basis.areas[area];const good=own?.good?.find(x=>x.month===n),care=own?.care?.find(x=>x.month===n);
  if(care&&(!good||area==="health")){side="care";row=care;}else if(good)row=good;
 }
 // January or a role-only month never becomes a new annual lead; interpret only actual main segment/known layer.
 if(!row){
  const actual=s.natalRelations.filter(x=>plan.natal.timeKnown||x.place!=="시주").flatMap(x=>x.relations.map(relation=>({place:x.place,relation})));
  const firm=actual.filter(x=>x.place!=="시주"),expected=firm.find(x=>x.place==="일주"&&affinities.has(x.relation))??firm.find(x=>affinities.has(x.relation))??firm.find(x=>tensions[x.relation]);
  if(expected){row={role:s.stemGod,...expected};side=affinities.has(expected.relation)?"good":"care";}
  else row={role:s.stemGod};
 }
 const secondary=!target?s.natalRelations.filter(x=>x.place!=="시주").flatMap(x=>x.relations.map(relation=>({role:s.stemGod,place:x.place,relation}))).find(x=>tensions[x.relation]&&x.place!==row.place):null;
 const result=point(plan.year,n,area,side,row,identity,{prefix:false,yearRepeat:s.ganZhi===plan.annual.cycle&&target,secondary});
 if(!result)return null;
 if(!target){
  result.conclusion=s.stemGod==="정재"?"새해 운이 시작되기 전, 지금까지의 수입을 차분히 마무리할 때입니다.":"새해 운이 시작되기 전, 앞해의 흐름을 이어 가는 때입니다. "+result.conclusion;
  if(s.stemGod==="정재")result.action="이미 해 온 일의 대가를 차분히 정리하고, 무리하게 새 일부터 벌이지 마세요.";
 }
 return {...result,interval:{start:s.starts,end:s.endsAt,targetYear:target},roleOnly:!row.relation};
}
const renderPoint=x=>x?[x.conclusion,x.why,x.action].join(" "):"";
function renderDomain(pair){
 if(!pair.good&&!pair.care)return "이 분야는 한 시기를 특별히 좋거나 나쁘게 단정할 만큼 근거가 뚜렷하지 않습니다.";
 if(pair.good&&pair.care){
  const first=pair.good.month===pair.care.month?period(pair.good.month)+"에는 좋은 기회와 주의할 점이 함께 있습니다.":period(pair.good.month)+"의 기회를 살리고 "+period(pair.care.month)+"의 주의할 점을 기억하세요.";
  return [first,renderPoint(pair.good),pair.good.month===pair.care.month?"다만 같은 시기에는 "+renderPoint(pair.care):renderPoint(pair.care)].join("\n\n");
 }
 return [renderPoint(pair.good),renderPoint(pair.care)].filter(Boolean).join("\n\n");
}
// AI may select a preapproved bridge, NEVER send customer prose or replace any locked core string.
const bridgeChoices=Object.freeze({none:"",remember:"한 가지를 기억하세요.",contrast:"두 시기의 차이를 기억하세요."});
export function buildAnnualSemanticManifest(prepared){
 const plan=annualPersonalPlan(prepared,{relationshipDaySeat:true}),e=annualR3Evidence(prepared);
 if(!plan.usable||!plan.basis||!plan.opportunity||!plan.caution||!e.usable)return null;
 const identity=images[plan.natal.dayMaster]+" 같은 "+element[plan.natal.dayElement]+" 기운";
 const domains=Object.fromEntries(Object.keys(names).map(area=>[area,selectDomain(plan,area,identity)]));
 const months=Object.fromEntries(Array.from({length:12},(_,i)=>["month"+(i+1),monthlyPoint(prepared,plan,e,i+1,identity)]));
 const favorable=focusedArea(plan,"favorable"),tend=focusedArea(plan,"tend");
 if(!favorable||!tend||Object.values(months).some(x=>!x))return null;
 const good=point(plan.year,plan.opportunity.month,favorable,"good",plan.opportunity,identity),
 care=point(plan.year,plan.caution.month,tend,"care",plan.caution,identity,{yearRepeat:plan.caution.cycle===plan.annual.cycle});
 const summary={first:plan.year+"년에는 "+period(good.month)+"의 "+names[favorable]+"을 살리고, "+period(care.month)+"의 "+names[tend]+"은 특히 조심해서 챙기세요.",
  self:"사주에서 본인을 나타내는 기운은 "+identity+"입니다.",good,care};
 const natalConnections=prepared.evidence.charts?.[0]?.analysis?.connections??[];
 const personal=natalConnections.find(x=>x.places?.includes("일주")&&tensions[x.kind])??natalConnections.find(x=>x.places?.includes("일주")&&affinities.has(x.kind));
 if(personal){const places=personal.places.map(k=>where[k]).filter(Boolean);if(places.length===2)summary.natalTrait="타고난 흐름에서 "+places.join("과 ")+" 사이에는 "+(tensions[personal.kind]?tensions[personal.kind]+" 성향이 있어 두 면의 균형이 중요합니다.":"서로 돕는 면이 있어 이를 잘 살릴 수 있습니다.");}
 const focus={version:1,year:plan.year,favorable:{topic:favorable,month:good.month},tend:{topic:tend,month:care.month,place:care.place,relation:care.relation}};
 const seasons={spring:[3,4,5],summer:[6,7,8],autumn:[9,10,11],winter:[12]};
 const seasonPoints=Object.fromEntries(Object.entries(seasons).map(([k,ms])=>[k,months["month"+(ms.includes(good.month)?good.month:ms.includes(care.month)?care.month:ms.find(m=>months["month"+m].side==="good")??ms[0])]]));
 return {version:"semantic-lock-preview-1",year:plan.year,summary,domains,months,seasons:seasonPoints,focus,
   sceneSchema:{type:"object",properties:{bridge:{type:"string",enum:Object.keys(bridgeChoices)}},required:["bridge"],additionalProperties:false}};
}
export function renderAnnualSemanticPreview(prepared,manifest,aiChoice={}){
 if(!manifest||manifest.version!=="semantic-lock-preview-1")return null;
 const {summary,domains,months,seasons,focus}=manifest;
 const bridge=(Object.keys(aiChoice).every(k=>k==="bridge")&&Object.hasOwn(bridgeChoices,aiChoice.bridge))?bridgeChoices[aiChoice.bridge]:"";
 const sections={summary:[summary.first,[summary.self,summary.natalTrait].filter(Boolean).join(" "),period(summary.good.month)+"에는 "+summary.good.why,period(summary.care.month)+"에는 "+summary.care.why,summary.good.action+" "+summary.care.action].join("\n\n"),
  ...Object.fromEntries(Object.entries(seasons).map(([k,x])=>[k,period(x.month)+"에 "+names[x.area]+"의 "+(x.side==="good"?"살릴 기회가":"주의할 점이")+" 돋보이는 시기입니다. "+x.why+" "+x.action])),wealth:renderDomain(domains.wealth),career:renderDomain(domains.career),love:renderDomain(domains.love),
  closing:"건강운: "+renderDomain(domains.health)+" 병을 점치는 말이 아니라 타고난 하루의 리듬을 보는 전통 풀이입니다.\n\n한 해의 마무리: "+summary.first+" "+[summary.care.why,bridge,summary.care.action].filter(Boolean).join(" ")+"\n\n"+annualR5CardNote(focus),
  ...Object.fromEntries(Object.entries(months).map(([k,x])=>[k,renderPoint(x)]))};
 return {mode:"offline-semantic-preview",releaseAllowed:false,sections:Object.keys(prepared.labels).map(key=>({key,title:prepared.labels[key],body:sections[key]})),focus,
  locked:{summary,domains,months},bridgeChoice:bridge};
}
