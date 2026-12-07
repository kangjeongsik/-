import React,{useState} from "react";
import {photoReportVersion} from "./photo-culture";
import "./photo-atlas.css";

const faceMarks={forehead:[100,47],browCenter:[100,71],brows:[69,71],eyes:[67,83],nose:[100,112],cheeks:[145,115],lips:[100,145],chin:[100,179]};
const palmPaths={
  life:"M77 100 Q49 127 68 172",head:"M78 103 Q109 107 148 132",
  heart:"M144 82 Q102 98 76 91",fate:"M103 172 Q104 139 111 105",
  sun:"M125 139 Q129 113 130 94",mercury:"M142 147 Q151 129 149 108"
};

export function PhotoAtlas({kind,report,activeKey}){
  const palm=kind==="palm",modern=report.schemaVersion===photoReportVersion;
  const [selected,setKey]=useState(palm?"life":"balance");
  const key=activeKey??selected;
  if(!modern)return null;
  const entry=report.sections.find(item=>item.key===key);
  return <figure className="photo-atlas">
    <svg viewBox="0 0 200 204" role="img" aria-label={palm?"전통 손바닥 위치 도식":"삼정과 오악 전통 얼굴 도식"}>
      {palm?<g transform={report.hand==="left"?"translate(200 0) scale(-1 1)":undefined}>
        <path className="atlas-outline" d="M70 191 L61 156 Q57 143 42 125 L29 106 Q23 92 36 91 L59 110 L51 59 Q50 42 61 43 Q66 43 70 55 L78 83 L76 32 Q76 16 87 16 Q94 17 95 32 L99 75 L102 22 Q103 10 114 12 Q121 13 120 30 L119 75 L132 41 Q138 29 146 34 Q151 38 147 52 L138 82 L154 63 Q171 56 172 69 L160 97 Q152 112 151 139 Q149 161 130 178 L129 191 Z"/>
        {palmPaths[key]&&<path className="atlas-highlight" d={palmPaths[key]}/>}
      </g>:<>
        <path className="atlas-outline" d="M100 19 C54 19 39 46 43 97 Q48 148 70 173 Q85 190 100 190 Q115 190 130 173 Q152 148 157 97 C161 46 146 19 100 19Z M55 83 Q68 75 82 83 M118 83 Q132 75 145 83 M102 88 Q93 107 98 120 L108 120 M80 146 Q100 156 120 146"/>
        {key==="balance"&&<path className="atlas-highlight" strokeDasharray="4 4" d="M47 68H153 M48 124 H152"/>}
        {key==="peaks"&&[[100,47],[100,111],[145,115],[55,115],[100,179]].map(([x,y])=><circle key={x+":"+y} className="atlas-point" cx={x} cy={y} r="5"/>)}
        {faceMarks[key]&&<circle className="atlas-point" cx={faceMarks[key][0]} cy={faceMarks[key][1]} r="8"/>}
      </>}
    </svg>
    <figcaption><strong>전통 위치 안내도</strong><p>삽화는 일반적인 위치를 안내합니다. 개인의 실제 윤곽이나 손금을 재현한 그림이 아닙니다.</p>
      {activeKey?<p>{entry?.title}</p>:<label>부위 살펴보기 <select value={key} onChange={event=>setKey(event.target.value)}>
        {report.sections.map(({key,title})=><option key={key} value={key}>{title}</option>)}
      </select></label>}
      {entry&&<p role="status">{report.mode==="demo"?"합성 예시":entry.visibility==="visible"?"사진 관찰":"사진에서 확인 제한"} · {entry.observation}</p>}
    </figcaption>
  </figure>;
}
