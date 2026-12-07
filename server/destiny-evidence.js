import {lifeWindows,sectionPlan} from "./talent-destiny.js";
import { Solar } from "lunar-typescript";
import {termInKst,eightForKstSeason} from "./season-kst.js";
import { destinyChapters } from "../src/destiny-chapters.js";
import { cycleAgainstChart } from "./saju.js";
import { pillarRelations } from "./saju-relations.js";

export const destinyLabels = Object.fromEntries(destinyChapters.map(([key,title])=>[key,title]));
const fromIso = (date,hour=12) => Solar.fromYmdHms(...date.split("-").map(Number),hour,0,0);
const evidenceTime = solar => solar.toYmdHms();
const spring = year => termInKst(Solar.fromYmd(year,7,1).getLunar().getJieQiTable()["立春"]);
const focusRoles = {
  wealth:["정재","편재"], career:["정관","편관","식신","상관"],
  relationship:["비견","정인","정재"], support:["정인","편인"]
};

export function destinyTiming(today,natal,clock){
  const now=clock?Solar.fromYmdHms(...today.split("-").map(Number),...clock.split(":").map(Number)):fromIso(today);
  const stamp=evidenceTime(now);
  const periods=(natal.luck?.periods??[]).map(({raw,...period},i)=>({
    ...period,key:`period${i+1}`,interaction:cycleAgainstChart(natal,raw)
  }));
  const activeAt=stamp=>natal.luck?.periods.find(period=>period.starts<=stamp&&stamp<period.endsAt);
  const cycle=(raw,starts,endsAt)=>{
    const active=activeAt(starts);
    const change=active?.endsAt&&active.endsAt<endsAt?natal.luck.periods.find(p=>p.starts===active.endsAt):null;
    const coming=!active?natal.luck?.periods.find(period=>period.starts>starts&&period.starts<endsAt):null;
    const relate=period=>({ganZhi:period.ganZhi,starts:period.starts,relations:pillarRelations(period.raw,raw)});
    return {interaction:cycleAgainstChart(natal,raw),decades:[active,change,coming].filter(Boolean).map(relate)};
  };
  const annualYear=now.getYear()-Number(stamp<evidenceTime(spring(now.getYear())));
  const outlookEndsAt=evidenceTime(now.nextYear(10));
  const years=Array.from({length:10},(_,i)=>{
    const year=annualYear+i,start=spring(year),end=spring(year+1);
    const raw=Solar.fromYmd(year,7,1).getLunar().getEightChar().getYear();
    const starts=evidenceTime(start),endsAt=evidenceTime(end);
    const followingCycle=i===9&&outlookEndsAt>endsAt?{
      starts:endsAt,endsAt:outlookEndsAt,
      ...cycle(Solar.fromYmd(year+1,7,1).getLunar().getEightChar().getYear(),endsAt,outlookEndsAt)
    }:null;
    return {key:`year${i+1}`,year,starts,endsAt,displayStarts:i===0?stamp:starts,
      ...cycle(raw,i===0?stamp:starts,endsAt),...(followingCycle?{followingCycle}:{})};
  });
  const firstMonth=Solar.fromYmd(now.getYear(),now.getMonth(),1);
  const months=Array.from({length:12},(_,i)=>{
    const civil=firstMonth.nextMonth(i),nextCivil=civil.nextMonth(1);
    const begins=i===0?today:civil.toYmd();
    const ends=nextCivil.toYmd();
    const term=Solar.fromYmd(civil.getYear(),civil.getMonth(),15).getLunar().getPrevJie().getSolar();
    const boundary=evidenceTime(termInKst(term));
    const start=begins+" 00:00:00",end=ends+" 00:00:00";
    const cuts=boundary>start&&boundary<end?[start,boundary,end]:[start,end];
    const segments=cuts.slice(0,-1).map((starts,j)=>{
      const [date,time]=starts.split(" ");
      const eight=eightForKstSeason(Solar.fromYmdHms(...date.split("-").map(Number),...time.split(":").map(Number)));
      return {starts,endsAt:cuts[j+1],seasonalYear:cycleAgainstChart(natal,eight.getYear()).ganZhi,
        ...cycle(eight.getMonth(),starts,cuts[j+1])};
    });
    return {key:`month${i+1}`,label:`${civil.getYear()}년 ${civil.getMonth()}월`,starts:begins,endsAt:ends,segments};
  });
  const current=periods.find(period=>period.starts<=stamp&&stamp<period.endsAt);
  const next=periods.find(period=>period.starts>stamp);
  const transitionDays=next?Math.round((Date.parse(next.starts.slice(0,10))-Date.parse(today))/86400000):null;
  const candidates=Object.fromEntries(Object.entries(focusRoles).map(([field,roles])=>{
    const match=entries=>entries.flatMap(entry=>{
      if(!roles.includes(entry.interaction.stemGod))return [];
      const relations=entry.interaction.natalRelations.flatMap(item=>item.relations);
      const support=relations.some(type=>["천간합","육합"].includes(type))||
        (entry.decades??[]).some(item=>item.relations.some(type=>["천간합","육합"].includes(type)));
      return support?[{key:entry.key,starts:entry.displayStarts??entry.starts,endsAt:entry.endsAt,fullAgeAtStart:entry.fullAgeAtStart,
        signal:{role:entry.interaction.stemGod,relations},
        cautions:relations.some(type=>["충","형","파","해"].includes(type))}]:[];
    });
    return [field,[...match(periods.filter(period=>period.endsAt>stamp)).slice(0,2),...match(years).slice(0,2)]];
  }));
  return {profileVersion:15,referenceTime:stamp.slice(11),basis:"서울 기준. 세운은 입춘, 월운은 각 양력 월에서 실제 절입 시각으로 구분합니다. 대운 경계는 첫 기산 시각에 10년씩 더한 값입니다. 분야별 후보는 관련 십성과 합이 함께 확인된 구간이며 길흉 확정과 다릅니다.",
    asOf:years[0].interaction.ganZhi,annualStarts:years[0].starts,annualEndsAt:years[0].endsAt,
    annualInteraction:years[0].interaction,years,months,periods,current:current?.key??null,next:next?.key??null,
    transitionDays,candidates};
}

export function destinyGroups({labels,evidence,charts,displayName,adaptation,validationBaseline=false}){
  const {profiles:[profile],timing}=evidence;
  const {themes,...common}=profile;
  const natal=(...keys)=>({dayMaster:common.dayMaster,season:common.season,roots:common.roots,privateLife:common.privateLife,
    themes:Object.fromEntries(keys.filter(key=>themes[key].length).map(key=>[key,
      themes[key].map(({place,layer,role})=>`${place} ${layer} ${role}`)]))});
  const fields=Object.keys(labels);
  const groups={
    A:{keys:["summary","blessings"],facts:{profile,limits:evidence.rules.strength,displayName}},
    B:{keys:["wealth","career"],facts:{profile:natal("resources","expression","responsibility","autonomy","reflection"),
      candidates:{wealth:timing.candidates.wealth,career:timing.candidates.career}}},
    C:{keys:["love","family","benefactors"],facts:{profile:natal("reflection","autonomy","expression","resources"),
      symbols:common.supportingSymbols,dynamics:common.dynamics,
      candidates:{relationship:timing.candidates.relationship,support:timing.candidates.support}}},
    D:{keys:["past","decade",...fields.filter(k=>/^period\d+$/u.test(k))],facts:{profile:natal("resources","responsibility","reflection"),
      direction:charts[0].luckDirection,
      periods:timing.periods,current:timing.current,next:timing.next,candidates:timing.candidates,
      uncertainty:timing.unknownLuck, scope:timing.periods.length?"확인된 구간별로 상담한다.":
        "시각 미상이다. 과거와 대운 장을 모두 작성하되 특정 과거 사건, 현재 대운, 교체 시각을 단정하지 않는다. 첫 시작 범위만 있으면 표본 추정으로 설명한다."}},
    E:{keys:["annual",...timing.years.map(y=>y.key)],facts:{profile:natal("resources","responsibility","expression","reflection"),
      current:timing.periods.find(period=>period.key===timing.current),years:timing.years}},
    F:{keys:["monthly",...timing.months.map(m=>m.key)],facts:{profile:natal("resources","expression","responsibility","autonomy"),months:timing.months}},
    G:{keys:["closing"],facts:{profile,dayElement:charts[0].dayElement,latePeriods:timing.periods.slice(-4),candidates:timing.candidates}}
  };
  const person=adaptation?.people[0];
  const birth=charts[0].solarDate;
  const stages=entries=>{
    const priorities={};
    const windows=entries.map(entry=>[entry.key,lifeWindows(birth,entry.displayStarts??entry.starts,entry.endsAt)
      .map(({age,stage,focus})=>{priorities[stage]=focus;return [age,stage];})]);
    return {windows,priorities};
  };
  const job=(id,keys,facts)=>({id,keys,input:{asOf:evidence.today,timeKnown:profile.timeKnown,facts,
    ...(person?{lifeStage:{age:person.age,stage:person.stage,guide:person.guide,focusYears:person.horizon},
      ...(facts.periods||facts.years||facts.months?.[0]?.starts?{targetLife:stages(facts.periods??facts.years??facts.months)}:{}),
      plan:sectionPlan(keys,person,facts,validationBaseline),...(id==="B"&&person.talent?{exploration:{
        school:person.school,domains:person.age<19?person.talent.domains.map(({id,title,subjects,exercise,anchors})=>({id,title,subjects,exercise,anchors})):undefined,
        careers:person.age<55?person.talent.careers.map(({domain,options,anchor,exercise})=>
          ({domain,options,...(person.age>=19?{anchor,exercise}:{})})):undefined,
        laterLife:person.age>=55?"관련 근거가 있는 전문성 활용·창작·지역 활동·멘토링·디지털 배움 또는 새 수익 활동을 가정 없이 풀어낸다.":undefined,
        trends:person.candidates}}:{})}:{})}});
  const {A,B,C,D,E,F,G}=groups;
  const annual=(items)=>({...E.facts,years:items});
  const monthly=(items)=>({...F.facts,months:items});
  const {periods,candidates,...periodContext}=D.facts;
  const nearPeriods=periods.filter(item=>[timing.current,timing.next].includes(item.key));
  const pastPeriods=periods.filter(item=>item.starts<`${evidence.today} ${timing.referenceTime}`);
  const periodDetails=D.keys.slice(2);
  const split=(keys,size)=>Array.from({length:Math.ceil(keys.length/size)},(_,i)=>keys.slice(i*size,(i+1)*size));
  return [
    job("opening",["summary"],{...A.facts,profile:{...natal("expression","reflection","autonomy"),
      pillars:common.pillars,distribution:common.distribution}}),
    job("A",["blessings"],{...A.facts,profile:natal("expression","reflection","responsibility","autonomy")}),
    job("D",["past"],{...periodContext,periods:pastPeriods}),job("E",["annual"],annual(timing.years.slice(0,2))),
    job("B",B.keys,B.facts),job("C",C.keys,C.facts),
    job("turning",["decade"],{...periodContext,periods:nearPeriods,candidates}),
    job("G",G.keys,{...G.facts,profile:natal("reflection","expression","autonomy"),latePeriods:nearPeriods}),
    ...split(periodDetails,4).map((keys,i)=>job("periods"+i,keys,{profile:D.facts.profile,direction:D.facts.direction,
      periods:timing.periods.filter(period=>keys.includes(period.key)),current:timing.current,next:timing.next})),
    ...split(timing.years,4).map((years,i)=>job("years"+i,years.map(y=>y.key),annual(years))),
    job("F",["monthly"],monthly(timing.months.map(({key,label,segments})=>({key,label,
      signals:segments.map(segment=>segment.interaction?.ganZhi)})))),
    ...split(timing.months,4).map((months,i)=>job("months"+i,months.map(m=>m.key),monthly(months)))
  ];
}
