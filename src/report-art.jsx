import React from "react";
import { artwork } from "./kiosk-design";
import { SajuCosmos } from "./saju-cosmos";
const pillars=["년주","월주","일주","시주"];
const elementColors={목:"#8dc59c",화:"#ec907a",토:"#d8b06f",금:"#dbd8ed",수:"#899fcf"};

export function Chart({chart,title,part}){
  const total=Object.values(chart.counts).reduce((sum,count)=>sum+count,0);
  return <section className="fortune-chapter">
    <h2>{title}</h2>
    {part!=="elements"&&<>
    {chart.timeUnknown&&<p>출생시간 미상. 시주와 대운을 제외하고, 출생일 안에서 변할 수 있는 기둥은 미확정으로 표시합니다.</p>}
    <p>{chart.calendar==="lunar"?(chart.leap?"음력 윤달":"음력"):"양력"} 입력 · 일간(나를 나타내는 글자) {chart.dayMaster||"미확정"}</p>
    <div className="fortune-table"><table><thead><tr><th>구분</th>{pillars.map(label=><th key={label}>{label}</th>)}</tr></thead><tbody>
      <tr><th>간지</th>{chart.pillars.map((item,i)=><td key={i}>{item?.join("")||"미확정"}</td>)}</tr>
      <tr><th>천간 십성</th>{chart.tenGods.map((item,i)=><td key={i}>{item?.stem||"—"}</td>)}</tr>
      <tr><th>지지 장간</th>{chart.tenGods.map((item,i)=><td key={i}>{item?.branch.map(x=>`${x.stem} ${x.god}`).join(" · ")||"—"}</td>)}</tr>
    </tbody></table></div></>}
    {part!=="table"&&<>
    <h3>오행 구성</h3>
    <p>확정된 기둥에서 위 글자(천간)와 아래 글자(지지)를 각각 한 번 셌습니다. 총 {total}개이며 지지에 담긴 글자(장간)와 계절 가중치는 제외했습니다. 개수만으로 사주의 강약을 판단할 수 없습니다.</p>
    {Object.entries(chart.counts).map(([key,count])=><div className="fortune-element" key={key}><b>{key}</b><span aria-hidden="true"><i style={{width:`${total?100*count/total:0}%`,background:elementColors[key]}} /></span><strong>{count}</strong></div>)}</>}
  </section>;
}

export function ReportArt({result,kiosk=false}){
  if(result.type==="saju")return <SajuCosmos chart={result.charts?.[0]} compact/>;
  if(result.type!=="tarot")return <img className="report-product-art" src={artwork(result.type)} alt="" />;
  return <ol className="fortune-report-cards">
    {result.cards.map(card=><li key={card.id}>
      <img className={card.reversed?"fortune-reversed":""} src={artwork(card.artKey)} alt={card.name} />
      <div><small>{card.position}</small><b>{card.name}</b>{!kiosk&&<span>{card.english}</span>}<small>{card.reversed?"역방향":"정방향"}{!kiosk&&" · "+card.meaning}</small></div>
    </li>)}
  </ol>;
}

