import React,{useEffect,useMemo,useRef} from "react";
import {annualMobileReportModel} from "./annual-mobile-report-model.js";
import "./annual-mobile-report.css";

const clean=value=>typeof value==="string"?value.trim():"";
function Reading({section,label}){
 const title=clean(section.title);
 const headline=clean(section.headline);
 const titles=new Set([clean(label),title,clean(section.body)]);
 return <div className="annual-mobile-copy">
   {title&&title!==clean(label)&&<p className="annual-mobile-lead">{section.title}</p>}
   {headline&&!titles.has(headline)&&<p className="annual-mobile-lead">{section.headline}</p>}
   {clean(section.observation)&&<p className="annual-mobile-note">{section.observation}</p>}
   <p className="annual-mobile-body">{section.body}</p>
   {clean(section.glossary)&&<p className="annual-mobile-note">{section.glossary}</p>}
 </div>;
}
function BookGroup({id,title,items}){
 if(!items.length)return null;
 return <section className="annual-mobile-group" aria-labelledby={id}>
   <h2 id={id}>{title}</h2>
   <div className="annual-mobile-items">
     {items.map(({key,label,section})=><details key={key}><summary>{label}</summary><Reading section={section} label={label}/></details>)}
   </div>
 </section>;
}

export default function AnnualMobileReport({result}){
 const report=useMemo(()=>annualMobileReportModel(result),[result]);
 const monthNodes=useRef(new Map());
 const {year,summary,months,seasons,topics,closing,other}=report;
 function focusMonth(target,move=false){
   if(!target)return;
   target.open=true;
   const summary=target.querySelector("summary");
   if(move)target.scrollIntoView({block:"start"});
   summary?.focus({preventScroll:true});
 }
 useEffect(()=>{
   const followHash=()=>{
     const target=monthNodes.current.get(location.hash.slice(1));
     if(target)focusMonth(target,true);
   };
   followHash();
   window.addEventListener("hashchange",followHash);
   return ()=>window.removeEventListener("hashchange",followHash);
 },[months]);
 return <div className="annual-mobile-report" data-annual-report-year={year??undefined}>
   {summary&&<section className="annual-mobile-group annual-mobile-overview" aria-labelledby="annual-overview-heading">
     <h2 id="annual-overview-heading">{year?year+"년 ":""}한 해의 흐름</h2>
     <Reading section={summary}/>
   </section>}
   <section className="annual-mobile-group" aria-labelledby="annual-monthly-heading">
     <h2 id="annual-monthly-heading">{year?year+"년 ":""}월별 다시보기</h2>
     {months.length>0?<><nav aria-label="월별 풀이 바로가기" className="annual-month-links">
       {months.map(({month,id})=><a key={id} href={"#"+id} onClick={event=>{
         if(event.button!==0||event.metaKey||event.ctrlKey||event.shiftKey||event.altKey)return;
         const target=monthNodes.current.get(id);
         if(!target)return;
         event.preventDefault();
         if(location.hash!=="#"+id)history.pushState(history.state,"","#"+id);
         focusMonth(target,true);
       }}>{month}월</a>)}
     </nav>
     {months.length<12&&<p className="annual-mobile-note">이 리포트에 있는 월별 풀이만 표시합니다.</p>}
     <div className="annual-mobile-items">
       {months.map(({month,section,id})=><details key={id} id={id} data-annual-month={month}
         ref={node=>{if(node)monthNodes.current.set(id,node);else monthNodes.current.delete(id);}}>
         <summary>{month}월</summary>
         <Reading section={section} label={month+"월"}/>
       </details>)}
     </div></>:<p className="annual-mobile-note">이 리포트에는 월별 풀이가 아직 없습니다.</p>}
   </section>
   <BookGroup id="annual-seasons-heading" title="계절별 하이라이트" items={seasons}/>
   <BookGroup id="annual-topics-heading" title="궁금한 분야별 풀이" items={topics}/>
   {closing&&<section className="annual-mobile-group" aria-labelledby="annual-closing-heading">
     <h2 id="annual-closing-heading">한 해를 마무리하며</h2><Reading section={closing}/>
   </section>}
   <BookGroup id="annual-extra-heading" title="그 밖의 풀이" items={other.map((section,i)=>({section,key:section.key+i,label:clean(section.title)||clean(section.headline)||"추가 풀이"}))}/>
 </div>;
}
