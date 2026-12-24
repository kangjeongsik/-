// R5 only. The one calculated basis behind rank, area leads, the prompt, the opening and closing guards, the stored
// focus and the card. A row is month + role + seat + relation + side, read from a month's main solar-term segment.
// An area owns a row only through `fits`, so no later step can pair an area with another month, seat or relation.
const money=["정재","편재"],cadence=["식신","상관","정관","편관","정인","편인"];
// The birth-hour seat only adds a remark; it never carries a lead, a rank or a card.
const firm=new Set(["년주","월주","일주"]);
// 천간합 on the day pillar is about the person, not the seat of close people and daily life.
const on=(row,...seats)=>seats.includes(row.place)&&!(row.place==="일주"&&row.relation==="천간합");
// good and care name the roles that speak to the area by themselves. Without a relation they stay context (roleOnly).
const areaRules={
 wealth:{good:money,care:["겁재"],fits:(row,side)=>money.includes(row.role)||side==="care"&&row.role==="겁재"},
 career:{good:cadence,care:[],seat:"월주",fits:row=>cadence.includes(row.role)||on(row,"월주")},
 love:{good:[],care:[],seat:"일주",fits:row=>on(row,"일주","년주")},
 // Daily rhythm: among its own rows, months that bring a role of duty, expression or learning are read first.
 health:{good:[],care:[],seat:"일주",first:cadence,fits:row=>on(row,"일주")}
};
const monthsOf=rows=>[...new Set(rows.map(row=>row.month))];
const light=({side,month,role,place,relation,topics})=>({side,month,role,place,relation,topics});
const witness=row=>{
 if(!row)return null;
 const {priority,side,topics,...rest}=row;
 return rest;
};
// Areas whose own lead is exactly this calculated row, best supported first: a whole-year basis before a window, then
// more calculated months. A row outside the basis, or one that rests on the birth-hour seat, supports no area.
export function supportedAreas(basis,side,w){
 const row=basis?.rows.find(x=>x.side===side&&firm.has(x.place)&&["month","role","place","relation"].every(key=>x[key]===w?.[key]));
 if(!row)return [];
 const yearly=area=>Number(basis.areas[area].scope[side]==="year"),size=area=>monthsOf(basis.areas[area][side]).length;
 return row.topics.filter(area=>[basis.areas[area].lead[side]].flat().includes(row.month))
  .sort((a,b)=>yearly(b)-yearly(a)||size(b)-size(a));
}
export function withAnnualR5Basis(plan,{buckets,months,yearRelations,sides,compare}){
 // The first days of a month still carry the previous month's pillar, which is already that month's own row.
 // January's main segment belongs to the previous seasonal year, so it never becomes a row of this year.
 const mains=months.map(m=>({month:Number(m.key.slice(5)),segment:m.segments.at(-1)}))
  .filter(x=>x.segment.seasonalYear===plan.annual.cycle);
 const starts=new Map(mains.map(x=>[x.month,x.segment.starts]));
 const all=[["good",buckets.opportunity],["care",buckets.caution]].flatMap(([side,rows])=>rows
  .filter(row=>row.start===starts.get(row.month))
  .map(row=>({...row,side,topics:Object.keys(areaRules).filter(area=>areaRules[area].fits(row,side))})));
 const yearRows=yearRelations.filter(x=>firm.has(x.place))
  .flatMap(x=>x.relations.map(relation=>({role:plan.annual.role,place:x.place,relation})));
 const best={};
 const areas=Object.fromEntries(Object.entries(areaRules).map(([area,rule])=>{
  const own=(side,hour=false)=>all.filter(row=>row.side===side&&row.topics.includes(area)&&firm.has(row.place)!==hour);
  const good=own("good"),care=own("care");
  // Kinds of evidence are compared one after another, never added up into a luck score.
  const sorted=(rows,kinds)=>rows.map(row=>({...row,priority:[Number(Boolean(rule.first?.includes(row.role))),...kinds(row)]})).sort(compare);
  const repeats=row=>row.echo.includes(row.relation)||rule.care.includes(row.role)&&row.role===plan.annual.role;
  const goods=sorted(good,row=>row.priority);
  const cares=sorted(care,row=>[Number(repeats(row)),Number(row.relation==="충"),Number(row.place===rule.seat)]);
  best[area]={good:goods[0],care:cares[0]};
  const yearly=side=>yearRows.some(row=>sides[side].has(row.relation)&&rule.fits(row,side));
  const roleOnly=side=>mains.filter(x=>rule[side].includes(x.segment.stemGod)&&!own(side).some(row=>row.month===x.month))
   .map(x=>({month:x.month,role:x.segment.stemGod}));
  return [area,{good:good.map(light),care:care.map(light),
   hour:{good:own("good",true).map(light),care:own("care",true).map(light)},
   roleOnly:{good:roleOnly("good"),care:roleOnly("care")},
   lead:{good:goods[0]?.month??null,care:monthsOf(cares).slice(0,2).sort((a,b)=>a-b)},
   mixed:monthsOf(good).filter(month=>care.some(row=>row.month===month)),
   scope:{good:!good.length?null:yearly("good")&&!yearly("care")&&monthsOf(good).length>1?"year":"window",
    care:!care.length?null:yearly("care")?"year":"window"}}];
 }));
 const held=side=>monthsOf(all.filter(row=>row.side===side&&firm.has(row.place))),careMonths=held("care");
 const basis={rows:all.filter(row=>row.topics.length).map(light),areas,mixedMonths:held("good").filter(month=>careMonths.includes(month))};
 // The report's two focal rows are chosen among the areas' own leads, so every option for them is that same row.
 const focal=(side,other)=>all.filter(row=>row.side===side&&row.month!==other&&supportedAreas(basis,side,row).length).sort(compare)[0]??null;
 const opportunity=focal("good"),caution=focal("care",opportunity?.month);
 const lead=(area,side,row)=>row&&supportedAreas(basis,side,row).includes(area)?row:best[area][side];
 // An area without any calculated row is left out here: it is told as calm, not as missing evidence.
 const topics=Object.fromEntries(Object.keys(areas).map(area=>
  [area,{opportunity:witness(lead(area,"good",opportunity)),caution:witness(lead(area,"care",caution))}])
  .filter(([,pair])=>pair.opportunity||pair.caution));
 return {...plan,opportunity:witness(opportunity),caution:witness(caution),topics,basis};
}
