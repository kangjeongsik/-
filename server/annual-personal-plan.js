import {annualR3Evidence} from "./annual-editorial-r3-guard.js";
import {withAnnualR5Basis} from "./annual-r5-evidence.js";
export {inspectPersonalOpening} from "./annual-personal-inspect.js";
// Editorial salience only. No biological, financial or statistical predictions.
const roles={
 비견:["ownership","relationship","비슷한 입장에서 자기 몫을 정하는 힘"],겁재:["ownership","money","함께 움직일 때 기여와 몫이 엇갈릴 수 있는 힘"],
 식신:["expression","career","꾸준히 익힌 것을 결과물로 내보이는 힘"],상관:["expression","career","기존 방식을 자기 언어로 바꾸어 제안하는 힘"],
 정재:["exchange","money","약속한 일과 대가를 맞추고 남기는 힘"],편재:["exchange","money","새 제안과 거래 사이에서 가치를 가려내는 힘"],
 정관:["standards","career","맡은 책임과 평가 기준을 또렷하게 하는 힘"],편관:["standards","career","갑작스러운 요구에 대응하고 책임의 경계를 잡는 힘"],
 정인:["learning","learning","배운 내용을 정리해 자기 기반으로 삼는 힘"],편인:["learning","learning","익숙하지 않은 자료에서 자기만의 해법을 찾는 힘"]
};
const affinity=new Set(["육합","천간합","삼합","방합"]), tension=new Set(["충","형","파","해","원진"]);
const places=new Set(["년주","월주","일주","시주"]);
const pairedYear=r=>Array.isArray(r)?r.filter(x=>places.has(x.place)&&Array.isArray(x.relations)):[];
const stageScenes={
 child:{ownership:["친구와 같은 역할을 고른다면 누가 먼저 해 볼지 정하는 장면","공동 과제를 혼자 마무리하려다 친구 차례까지 맡는 장면"],expression:["그림이나 만들기를 한다면 말로 설명하기 전 완성한 것을 보여 주는 장면","급히 고치느라 자기 작품의 마무리를 놓치는 장면"],exchange:["용돈으로 사고 싶은 것이 있다면 지금 살 것과 모을 돈을 나누는 장면","친구와 함께 사면서 자기 용돈까지 한꺼번에 다 쓰려는 장면"],standards:["교실에서 맡은 역할이 있다면 순서를 정해서 차례를 지키는 장면","다른 친구 역할까지 한꺼번에 맡으려는 장면"],learning:["새 단원을 배운다면 틀린 문제를 다시 자기 말로 설명하는 장면","새 교재를 연달아 시작해 복습을 밀어 두는 장면"]},
 teen:{ownership:["조별 발표라면 기여한 부분과 발표할 순서를 나누는 장면","친구 부탁으로 본인 발표 준비까지 뒤로 밀리는 장면"],expression:["탐구 발표를 준비한다면 의견을 덧붙이는 대신 직접 만든 도표를 보여 주는 장면","산출물 마감 앞에서 친구 아이디어까지 맡는 장면"],exchange:["동아리 행사라면 재료비 예산과 실제 지출을 맞추는 장면","공동구매를 부탁받아 자기 용돈부터 내주는 장면"],standards:["시험을 준비한다면 채점 기준을 읽고 풀이를 다듬는 장면","대회와 시험 일정이 겹쳐 둘 다 급해지는 장면"],learning:["시험을 앞두었다면 오답을 다시 설명해 막힌 개념을 찾는 장면","새 강의를 늘리느라 풀어 본 문제의 복습을 놓치는 장면"]},
 adult:{ownership:["누군가 협업을 제안한다면 각자가 책임질 몫부터 협의하는 장면","공동 제안을 받고 역할은 나누지 않은 채 본인 이름만 걸리는 장면"],expression:["제안을 준비한다면 긴 설명 대신 작은 시안 하나를 먼저 내보이는 장면","수정을 맡았다면 범위가 계속 늘어 자기 작업을 넘기기 어려워지는 장면"],exchange:["추가 의뢰를 받는다면 금액뿐 아니라 실제 대금이 들어올 조건을 맞추는 장면","매출 제안이라면 선지출할 돈과 남는 몫이 뒤바뀌는 장면"],standards:["새 역할을 제안받는다면 권한과 평가 기준이 명확한 일을 맡는 장면","대타를 부탁받았다면 결정권 없이 마감 책임만 본인에게 남는 장면"],learning:["새 분야를 배운다면 지난 실수를 사례 하나로 정리해 다음 일에 쓰는 장면","더 알아봐야 한다는 생각에 이미 준비된 제안을 미루는 장면"]},
 older:{ownership:["공동 활동을 한다면 맡을 일과 돌아갈 몫을 먼저 정하는 장면","도와달라는 요청에 오래 맡기로 한 일까지 떠안는 장면"],expression:["익힌 기술을 나눈다면 말로 가르치기보다 직접 시범을 보이는 장면","부탁받은 수정을 거듭해 자신의 일정을 밀어 두는 장면"],exchange:["거래 제안이 들어온다면 정기적으로 들어올 몫과 한 번뿐인 이익을 가르는 장면","가까운 사람 부탁이라 먼저 비용을 내고 정산을 미루는 장면"],standards:["모임에서 역할을 맡는다면 어디까지 책임질지 합의하는 장면","공동 행사 일정이 겹쳐 다른 사람의 책임까지 대신 맡는 장면"],learning:["새 기기를 익힌다면 자주 쓰는 기능 하나를 직접 해 보는 장면","배울 것을 한꺼번에 늘려 이미 익힌 과정을 놓치는 장면"]}
};
const priorityPlaces=["일주","월주","시주","년주"];
const stable=(a,b)=>a>b?1:a<b?-1:0;
function compare(a,b){
 // Compare independent source witnesses, never a calculated amount of 'luck'.
 for(let j=0;j<a.priority.length;j++)if(a.priority[j]!==b.priority[j])return b.priority[j]-a.priority[j];
 return stable(a.start,b.start)||stable(a.place??"",b.place??"")||stable(a.relation??"",b.relation??"");
}
export function annualPersonalPlan(prepared,{relationshipDaySeat=false}={}){
 const e=annualR3Evidence(prepared),raw=prepared?.evidence,c=raw?.charts?.[0], p=raw?.profiles?.[0],stage=prepared?.adaptation?.people?.[0]?.stage;
 const annualRow=raw?.timing?.years?.find(y=>y.year===e.year), y=annualRow?.interaction;
 if(!e.usable||!p?.season||!Object.hasOwn(roles,y?.stemGod??"")||!y?.ganZhi||!stage)return {usable:false,reason:"incomplete_chart"};
 const natal={dayMaster:c.dayMaster,dayElement:c.dayElement,seasonBranch:c.analysis.season.branch,seasonElement:c.analysis.season.element,pillars:c.pillars.map(x=>x?[...x]:null),timeKnown:c.timeUnknown===false};
 const annual={cycle:y.ganZhi,role:y.stemGod,start:annualRow.starts,end:annualRow.endsAt};
 const young=stage==="child"||stage==="teen", stageKey=young?stage:["older","mature"].includes(stage)?"older":"adult";
 const themeGroups=Object.values(p.themes??{}).filter(Array.isArray),yearRelations=pairedYear(y.natalRelations);
 const buckets={opportunity:[],caution:[]};
 for(const m of e.months){
  const n=Number(m.key.slice(5));
  for(const s of m.segments){
   // January and pre-Ipchun February belong to the previous seasonal year; do not apply the new-year relation there.
   if(s.seasonalYear!==annual.cycle||s.starts<annual.start||s.endsAt>annual.end||!Object.hasOwn(roles,s.stemGod))continue;
   const [axis,domain,meaning]=roles[s.stemGod],links=pairedYear(s.natalRelations).filter(x=>natal.timeKnown||x.place!=="시주").flatMap(x=>x.relations.map(relation=>({place:x.place,relation})));
   const rn=themeGroups.flat().filter(t=>t.role===s.stemGod&&(natal.timeKnown||t.place!=="시주"));
   for(const [type,compatible] of [["opportunity",affinity],["caution",tension]]){
    for(const {place,relation} of links.filter(l=>compatible.has(l.relation))){
     const annualAt=yearRelations.find(x=>x.place===place),sameRelation=Boolean(annualAt?.relations.includes(relation));
     const branchIndex=["년주","월주","일주","시주"].indexOf(place);
     const independent=rn.some(t=>t.place===place);
     const fullDays=(Date.parse(s.endsAt.replace(" ","T")+"Z")-Date.parse(s.starts.replace(" ","T")+"Z"))/86400000;
     const scene=stageScenes[stageKey][axis][type==="opportunity"?0:1];
     const base={month:n,start:s.starts,end:s.endsAt,cycle:s.ganZhi,role:s.stemGod,place,relation,axis,domain:young&&domain==="career"?"learning":domain,
       mechanism:meaning,scene,natalBranch:natal.pillars[branchIndex]?.[1],natalSign:natal.pillars[branchIndex]?.[relation==="천간합"?0:1],echo:annualAt?.relations??[]};
     buckets[type].push({...base,priority:[Number(sameRelation),Number(independent&&!!annualAt),Number(!!annualAt),Number(independent),Number(fullDays>=14),Number(s.stemGod===annual.role),4-priorityPlaces.indexOf(place)]});
    }
   }
  }
 }
 // Ties are alternatives, not a claim that one month is the strongest. Highlight the earliest comparable window for concise storytelling.
 const choose=(rows,exclude)=>{const sorted=rows.filter(r=>r.month!==exclude).sort(compare);if(!sorted.length)return null;const {priority,...first}=sorted[0];return first;};
 const opportunity=choose(buckets.opportunity), caution=choose(buckets.caution,opportunity?.month);
 const topics=Object.fromEntries(["wealth","career","love","health"].map(topic=>{const a=choose(buckets.opportunity.filter(r=>topicMatch(r,topic,relationshipDaySeat))); const b=choose(buckets.caution.filter(r=>topicMatch(r,topic,relationshipDaySeat)),a?.month);return [topic,{opportunity:a,caution:b}];}));
 const plan={usable:true,year:e.year,stage,natal,annual,opportunity,caution,topics,tiedMonthsMayExist:true};
 // Only p5 asks for relationshipDaySeat; p4 and older revisions keep the plan above unchanged.
 return relationshipDaySeat?withAnnualR5Basis(plan,{buckets,months:e.months,yearRelations,sides:{good:affinity,care:tension},compare}):plan;
}
export const personalAnnualDirection="각 장의 첫 문장은 이 사람이 이번 시기에 겪을 대조를 직설적으로 짚습니다. 먼저 원국과 연·월의 관계가 무엇을 뜻하는지, 그다음 실제 맞닥뜨릴 만한 조건부 한 장면을 쓰세요. 하지도 않은 일·직업·병·사건을 단정하지 않습니다. 단순 생활 조언은 필요할 때만 마지막 한마디로 둡니다. personalStory 두 구간은 복량의 순위가 아니라 실제 관계가 겹쳐 풀이할 수 있는 구간입니다. summary에서는 두 구간의 월을 밝히고 각 월의 실제 원국 자리와 관계를 그달에 맞물려 설명하고 서로 어떤 점에서 다른지 설명합니다. 각 분야는 topicWitnesses 해당 항목부터 보되 생활 조언으로 풀이를 대신하지 마세요. 긍정/주의 근거가 비면 임의로 채우거나 돈을 모든 분야의 결론으로 삼지 마세요. 건강은 실제 증상이나 의학적 예측이 아니라 일정의 부담과 회복 여지를 비교하는 상징적 풀이로 한정합니다. 올해·내년 대신 대상 연도를 한 번 쓰고, 숫자 일자는 검산용이므로 본문에 쓰지 말고, 초순 전환이면 ‘7월 초 이후’처럼 자연스러운 시기로 말하세요. 월 전체로 넓히지 마세요. 시주가 실제 근거가 아니면 태어난 시간이 다르다는 이유만으로 이야기를 바꾸지 마세요. scene은 사실이 아닌 예시 방향입니다. 그대로 베끼지 말고 문항마다 상황과 어투를 바꿉니다.";

export {topicMatch as annualTopicMatch};
// Alternatives by topic; a witness is a date-bounded chart fact, not a fortune ranking.
const topicRoles={wealth:new Set(["정재","편재","겁재"]),career:new Set(["식신","상관","정관","편관","정인","편인"]),love:new Set(["비견","겁재","식신","편인","정인"]),health:null};
function topicMatch(r,topic,relationshipDaySeat){
 if(topic==="love")return r.place==="일주"&&(topicRoles.love.has(r.role)||(relationshipDaySeat&&["육합","삼합","방합"].includes(r.relation)));
 if(topic==="health")return ["standards","expression","learning"].includes(r.axis); // cadence only; never clinical state
 return topicRoles[topic].has(r.role);
}
const compactWitness=w=>w?{month:w.month,from:w.start.slice(0,16),untilExclusive:w.end.slice(0,16),monthCycle:w.cycle,role:w.role,natal:w.place+" "+w.natalSign,link:w.relation}:null;
export function compactPersonalStory(plan){
 if(!plan?.usable)return null;
 const show=w=>w&&{...compactWitness(w),annualAtSamePlace:w.echo,meaning:w.mechanism,conditionalScene:w.scene};
 return {natal:[plan.natal.dayMaster+plan.natal.dayElement,plan.natal.seasonBranch+plan.natal.seasonElement],annual:[plan.annual.cycle,plan.annual.role,plan.annual.start.slice(0,16)],opportunity:show(plan.opportunity),caution:show(plan.caution)};
}
export function compactTopicWitnesses(plan){
 return Object.fromEntries(Object.entries(plan.topics).map(([topic,pair])=>[topic,[compactWitness(pair.opportunity),compactWitness(pair.caution)]]));
}
export function inspectPersonalDomains(plan,rows){
 // Diagnostic only: natural Korean can express this without technical labels.
 // Unresolved here goes to a human, never silently becomes proof of personalization.
 const warnings=[];
 for(const [k,choices] of Object.entries(plan?.topics??{})){
   const b=k==="health"?rows.find(s=>s.key==="closing")?.body?.split(/\n\s*\n/u)[0]:rows.find(s=>s.key===k)?.body;
   const matches=Object.values(choices).filter(Boolean).filter(w=>
    String(b??"").split(/(?<=[.!?。！？])|[;\n]/u).some(clause=>new RegExp("(?<!\\d)"+w.month+"\\s*월").test(clause)&&
      (clause.includes(w.role)||clause.includes(w.cycle)&&clause.includes(w.relation)&&clause.includes(w.place))));
   if(!matches.length)warnings.push({key:k,code:"personal_topic_evidence_needs_reader"});
 }
 return warnings;
}
