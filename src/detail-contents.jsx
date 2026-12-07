import React from "react";
import "./detail-contents.css";

export function DetailContents({sections,onChoose}){
  if(sections.length<2)return null;
  return <label className="detail-contents">상세 리포트 목차
    <select aria-label="상세 리포트 목차" value="" onChange={event=>{
      const key=event.target.value;
      if(!key)return;
      if(onChoose)return onChoose(key);
      const target=document.getElementById("detail-"+key);
      target?.scrollIntoView({block:"start"});
      target?.focus({preventScroll:true});
    }}>
      <option value="">항목 선택</option>
      {sections.map(({key,title})=><option key={key} value={key}>{title}</option>)}
    </select>
  </label>;
}
