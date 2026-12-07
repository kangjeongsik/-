import { Solar, Lunar } from "lunar-typescript";
import {termInKst,eightForKstSeason} from "./season-kst.js";
import { natalRelations, pillarRelations } from "./saju-relations.js";

const ganKo={"甲":"갑","乙":"을","丙":"병","丁":"정","戊":"무","己":"기","庚":"경","辛":"신","壬":"임","癸":"계"};
const zhiKo={"子":"자","丑":"축","寅":"인","卯":"묘","辰":"진","巳":"사","午":"오","未":"미","申":"신","酉":"유","戌":"술","亥":"해"};
const stemElement={"甲":"목","乙":"목","丙":"화","丁":"화","戊":"토","己":"토","庚":"금","辛":"금","壬":"수","癸":"수"};
const branchElement={"子":"수","丑":"토","寅":"목","卯":"목","辰":"토","巳":"화","午":"화","未":"토","申":"금","酉":"금","戌":"토","亥":"수"};
const hidden={"子":["癸"],"丑":["己","癸","辛"],"寅":["甲","丙","戊"],"卯":["乙"],"辰":["戊","乙","癸"],"巳":["丙","戊","庚"],"午":["丁","己"],"未":["己","丁","乙"],"申":["庚","壬","戊"],"酉":["辛"],"戌":["戊","辛","丁"],"亥":["壬","甲"]};
const stemYang={"甲":1,"乙":0,"丙":1,"丁":0,"戊":1,"己":0,"庚":1,"辛":0,"壬":1,"癸":0};
const generates={목:"화",화:"토",토:"금",금:"수",수:"목"}; const controls={목:"토",토:"수",수:"화",화:"금",금:"목"};
function tenGod(day,other){const me=stemElement[day],o=stemElement[other],same=stemYang[day]===stemYang[other];if(me===o)return same?"비견":"겁재";if(generates[me]===o)return same?"식신":"상관";if(generates[o]===me)return same?"편인":"정인";if(controls[me]===o)return same?"편재":"정재";if(controls[o]===me)return same?"편관":"정관";return ""}
function koGz(gz){return (ganKo[gz?.[0]]||gz?.[0]||"")+(zhiKo[gz?.[1]]||gz?.[1]||"")}
function parseDate(birth,time){if(!/^\d{4}-\d{2}-\d{2}$/.test(birth||"")||!/^\d{2}:\d{2}$/.test(time||""))throw Error("invalid");const [y,m,d]=birth.split("-").map(Number),[hh,mm]=time.split(":").map(Number);if(y<1900||y>2100||m<1||m>12||d<1||d>31||hh<0||hh>23||mm<0||mm>59)throw Error("range");return {y,m,d,hh,mm}}
export function calculateSaju(input){
 if(input?.timeUnknown===true){
  // Check the whole civil day, including the late Zi-hour boundary and any exact solar term.
  const initial=toCalendar({...input,time:"00:00"});
  const times=new Set(["00:00:00","23:00:00","23:59:59"]);
  for(const term of Object.values(initial.lunar.getJieQiTable())){
   const kst=termInKst(term);
   if(kst.toYmd()===initial.solar.toYmd())times.add(kst.toYmdHms().slice(11));
  }
  const samples=[...times].map(time=>calculateKnown({...input,time:time.slice(0,5)},Number(time.slice(6))));
  const first=samples[0];
  const stable=first.rawPillars.slice(0,3).map((pillar,i)=>samples.every(s=>s.rawPillars[i]===pillar));
  const counts={목:0,화:0,토:0,금:0,수:0};
  first.rawPillars.slice(0,3).forEach((pillar,i)=>{if(stable[i]){counts[stemElement[pillar[0]]]++;counts[branchElement[pillar[1]]]++;}});
  const raw=first.rawPillars.map((p,i)=>stable[i]?p:null);
  return {...first,timeUnknown:true,pillars:first.pillars.map((p,i)=>stable[i]?p:null),rawPillars:raw,tenGods:first.tenGods.map((p,i)=>stable[i]&&stable[2]?p:null),dayMaster:stable[2]?first.dayMaster:null,dayElement:stable[2]?first.dayElement:null,counts,luck:null,luckDirection:null,analysis:chartAnalysis(raw)};
 }
 return calculateKnown(input);
}

export function estimateUnknownLuck(input){
 if(input?.timeUnknown!==true)return null;
 const initial=toCalendar({...input,time:"00:00"});
 const timeSamples=new Set([0,86399,...Array.from({length:24},(_,hour)=>hour*3600)]);
 for(const term of Object.values(initial.lunar.getJieQiTable())){
  const kst=termInKst(term);
  if(kst.toYmd()!==initial.solar.toYmd())continue;
  const [h,m,s]=kst.toYmdHms().slice(11).split(":").map(Number);
  const second=h*3600+m*60+s;
  timeSamples.add(second);
  if(second>0)timeSamples.add(second-1);
 }
 const samples=[...timeSamples].map(second=>{
  const time=new Date(second*1000).toISOString().slice(11,19);
  return calculateKnown({...input,time:time.slice(0,5)},second%60).luck;
 });
 if(samples.some(luck=>!luck))return null;
 const bounds=field=>{
  const dates=samples.map(luck=>luck[field].slice(0,10)).sort();
  return [dates[0],dates.at(-1)];
 };
 return {firstStart:bounds("startDate"),sampleCount:samples.length,
  stableSequence:samples.every(luck=>luck.periods.every((period,index)=>period.raw===samples[0].periods[index]?.raw))};
}

function toCalendar(input,second=0){
 const {birth,time,calendar="solar",leap=false,gender="male"}=input||{};const {y,m,d,hh,mm}=parseDate(birth,time);
 if(!["solar","lunar"].includes(calendar)||!["male","female"].includes(gender)|| (calendar==="solar"&&leap))throw Error("invalid calendar or gender");
 if(calendar==="solar"&&new Date(Date.UTC(y,m-1,d)).getUTCDate()!==d)throw Error("invalid solar date");
 let lunar,solar;if(calendar==="lunar"){lunar=Lunar.fromYmdHms(y,leap?-m:m,d,hh,mm,second);solar=lunar.getSolar()}else{solar=Solar.fromYmdHms(y,m,d,hh,mm,second);lunar=solar.getLunar()}
 return {birth,calendar,leap,gender,lunar,solar};
}

function chartAnalysis(raw){
 const day=raw[2]?.[0], dayElement=stemElement[day], month=raw[1]?.[1];
 const monthElement=branchElement[month];
 const supports=element=>Boolean(dayElement)&&(element===dayElement||generates[element]===dayElement);
 const rootPlaces=raw.flatMap((pillar,i)=>pillar&&hidden[pillar[1]].some(stem=>stemElement[stem]===dayElement)?[["년지","월지","일지","시지"][i]]:[]);
 const supportStems=raw.flatMap((pillar,i)=>i!==2&&pillar&&supports(stemElement[pillar[0]])?[ganKo[pillar[0]]]:[]);
 const seasonSupports=day&&month?supports(monthElement):null;
 const strength=!day||!month||raw.some(p=>!p)?"판단 유보":
   seasonSupports&&rootPlaces.length&&supportStems.length?"신강 경향":
   !seasonSupports&&!rootPlaces.length&&!supportStems.length?"신약 경향":"복합 · 추가 검토";
 return {
  season:month?{branch:zhiKo[month],element:monthElement,mainStem:ganKo[hidden[month][0]],supportsDayMaster:seasonSupports}:null,
  strength:{reading:strength,rootPlaces,supportStems},
  daySeat:raw[2]?{branch:zhiKo[raw[2][1]],element:branchElement[raw[2][1]],mainGod:tenGod(day,hidden[raw[2][1]][0])}:null,
  ...natalRelations(raw)
 };
}

export const sajuRules={
 pillars:"생년·생월은 절기 시각 기준. 야자시 일주 환산은 기본 2식(자정), 선택 1식(23시). 출생지 진태양시 보정 없음.",
 strength:"월지 계절의 생조, 지장간 통근, 다른 천간의 생조가 같은 방향일 때만 강약 경향을 표시. 용신·격국은 산정하지 않음.",
 relations:"육합·완성된 삼합/삼회, 충·형·파·해 병존 허용. 인사신·축술미는 완성 조건. 합화와 반합을 가정하지 않음.",
 stars:"도화·역마·화개는 년지/일지 기준으로 다른 자리 검사. 홍염은 일간-지지 대조표 적용. 학파별 분류와 표 차이 있음.",
 luck:"대운은 lunar-typescript 기본 기산법과 출생 년간 음양·성별 순역 적용. 시간 미상 시 산출 보류."
};

export function cycleAgainstChart(chart,raw){
 const day=chart.rawPillars[2]?.[0];
 return {ganZhi:koGz(raw),stemGod:day?tenGod(day,raw[0]):null,
  daySeatRelations:pillarRelations(chart.rawPillars[2],raw).filter(kind=>kind!=="천간합"),
  natalRelations:chart.rawPillars.flatMap((pillar,index)=>{
   const relations=pillarRelations(pillar,raw);
   return relations.length?[{place:["년주","월주","일주","시주"][index],relations}]:[];
  })};
}

function calculateKnown(input,second=0){
 const {birth,calendar,leap,gender,lunar,solar}=toCalendar(input,second);
 const ec=lunar.getEightChar(); if(input?.ziSect===1||input?.ziSect===2)ec.setSect?.(Number(input.ziSect));
 const seasonal=eightForKstSeason(solar);
 const seasonalChange=seasonal.getYear()!==ec.getYear()||seasonal.getMonth()!==ec.getMonth();
 const raw=[seasonal.getYear(),seasonal.getMonth(),ec.getDay(),ec.getTime()], labels=["년주","월주","일주","시주"], counts={목:0,화:0,토:0,금:0,수:0};
 raw.forEach(gz=>{counts[stemElement[gz[0]]]++;counts[branchElement[gz[1]]]++}); const day=raw[2][0];
 const tenGods=raw.map((gz,i)=>({pillar:labels[i],stem:i===2?"일간":tenGod(day,gz[0]),branch:hidden[gz[1]].map((h,j)=>({stem:ganKo[h],god:tenGod(day,h),role:["본기","중기","여기"][j]||"장간"}))}));
 let luck=null,luckDirection=null;
 try{
  if(seasonalChange)throw Error("luck_requires_kst_boundary_review");
  const yun=ec.getYun(gender==="female"?0:1),start=yun.getStartSolar(),ds=yun.getDaYun(13).slice(1);
  luckDirection=yun.isForward()?"순행":"역행";
  const fullAge=date=>Number(date.slice(0,4))-solar.getYear()-Number(date.slice(5,10)<solar.toYmd().slice(5));
  luck={startOffset:{years:yun.getStartYear(),months:yun.getStartMonth(),days:yun.getStartDay(),hours:yun.getStartHour()},
   startAge:ds[0]?.getStartAge(),startDate:start.toYmdHms(),periods:ds.map((period,i)=>{
    const starts=start.nextYear(i*10).toYmdHms(),endsAt=start.nextYear((i+1)*10).toYmdHms();
    return {ganZhi:koGz(period.getGanZhi()),raw:period.getGanZhi(),startAge:period.getStartAge(),startYear:period.getStartYear(),
     endYear:period.getEndYear(),starts,endsAt,fullAgeAtStart:fullAge(starts)};
   })};
 }catch{}
 return {analysis:chartAnalysis(raw),rules:sajuRules,pillars:raw.map(g=>[ganKo[g[0]]||g[0],zhiKo[g[1]]||g[1]]),rawPillars:raw,counts,dayMaster:ganKo[day],dayElement:stemElement[day],tenGods,luck,luckDirection,solarDate:solar.toYmd?.()||birth,lunarDate:lunar.toString(),calendar,leap:!!leap,gender,engine:"lunar-typescript / EightChar",basis:"절기 기반 사주 원국. 십성은 일간 대비 천간과 지지 장간(본기·중기·여기)을 계산합니다.",warning:"본 결과는 전통 명리 계산을 바탕으로 한 참고·오락용 콘텐츠입니다. 출생지역에 따른 진태양시 보정은 적용하지 않았습니다."};
}
