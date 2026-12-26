import React,{useEffect,useId,useState} from "react";
import {lobbyProductNames} from "./kiosk-catalog.js";
import "./test-transaction-history.css";

const labels={pending:"진행 중",complete:"분석 완료",failed:"분석 실패"};
const dateFormat=new Intl.DateTimeFormat("ko-KR",{
  timeZone:"Asia/Seoul",month:"2-digit",day:"2-digit",year:"numeric",hour:"2-digit",minute:"2-digit"
});
const validAmount=value=>Number.isSafeInteger(value)&&value>=0;
const won=value=>validAmount(value)?value.toLocaleString("ko-KR")+"원":"미확인";

export function TestTransactionHistory({transactions,showTitle=true,children}){
  const titleId=useId();
  const rows=Array.isArray(transactions)?transactions:[];
  return <section aria-label={showTitle?undefined:"테스트 결제 내역"} aria-labelledby={showTitle?titleId:undefined} className="test-history">
    {showTitle&&<h2 id={titleId}>테스트 결제 내역</h2>}
    <p className="test-history-note"><strong>테스트 · 실청구 0원</strong> 표시 판매가와 AI 사용 비용은 별도이며, 운영 매출이나 정산에 포함되지 않습니다. AI 원가는 사용량 기준 추정치이며 실제 청구서 금액과 다를 수 있습니다.</p>
    {children}
    {transactions!=null&&(rows.length===0?<p className="test-history-note">아직 기록된 테스트 결제가 없습니다.</p>:
      <ul className="test-history-list" aria-label="테스트 거래 목록">{rows.map(row=>{
        const timestamp=Date.parse(row.createdAt);
        return <li className="test-history-card" key={row.id}>
          <div className="test-history-head">
            <strong>{Object.hasOwn(lobbyProductNames,row.productKey)?lobbyProductNames[row.productKey]:row.productKey??"상품 미확인"}</strong>
            <span className="test-history-status">{Object.hasOwn(labels,row.status)?labels[row.status]:"상태 미확인"}</span>
          </div>
          <p className="test-history-meta">
            {Number.isFinite(timestamp)&&<time dateTime={row.createdAt}>{dateFormat.format(timestamp)}</time>}
            {row.deviceId&&<> · 기기 {row.deviceId}</>}
          </p>
          <dl className="test-history-amounts">
            <div><dt>표시 판매가</dt><dd>{won(row.listPriceKrw)}</dd></div>
            <div><dt>실제 결제</dt><dd>{won(row.chargedKrw)}</dd></div>
            <div><dt>분석 원가 추정</dt><dd>{validAmount(row.estimatedCostKrw)?won(row.estimatedCostKrw):"확인 대기"}
              {row.fxRateDate&&<small>{row.fxRateDate} 기준</small>}</dd></div>
            <div><dt>음성 원가 추정</dt><dd>{validAmount(row.estimatedVoiceCostKrw)?won(row.estimatedVoiceCostKrw):"확인 대기"}
              {row.voiceCostUnpriced&&<small>일부 음성 비용 확인 대기</small>}</dd></div>
            {row.scopedVoiceReservedMicroUsd!=null&&<div><dt>관상 음성 예약액 (청구 미확정)</dt><dd>{validAmount(row.scopedVoiceReservedKrw)?won(row.scopedVoiceReservedKrw):"환율 확인 필요"}<small>실제 공급자 청구액 아님</small></dd></div>}
            {row.ecbReference&&<div><dt>ECB 참고 추정 (정산 제외)</dt><dd>분석 {validAmount(row.ecbReference.analysisKrw)?won(row.ecbReference.analysisKrw):"확인 대기"} · 음성 {validAmount(row.ecbReference.voiceKrw)?won(row.ecbReference.voiceKrw):"확인 대기"}
              <small>고시일 {row.ecbReference.publicationDate} · 현재 한국환율 아님</small></dd></div>}
            {row.hasUnconfirmedCost===true&&<div><dt>미확정 비용</dt>
              <dd>확인 대기{validAmount(row.unconfirmedCostKrw)&&row.unconfirmedCostKrw>0&&
              <small>예약 {won(row.unconfirmedCostKrw)} · 확정 청구 아님</small>}</dd></div>}
          </dl>
          <p className="test-history-id">거래 ID: <code>{row.id}</code></p>
        </li>;
      })}</ul>)}
  </section>;
}

export function RehearsalTransactionHistory({enabled}){
  const [query,setQuery]=useState(0);
  const [data,setData]=useState(null);
  useEffect(()=>{
    if(!enabled){setData(null);return;}
    const controller=new AbortController();
    setData(null);
    fetch("/api/rehearsal/transactions",{credentials:"same-origin",cache:"no-store",signal:controller.signal}).then(async response=>{
      if(!response.ok)throw Object.assign(Error(),{status:response.status});
      const body=await response.json();
      if(!Array.isArray(body.transactions))throw Error();
      if(!controller.signal.aborted)setData({rows:body.transactions});
    }).catch(error=>{
      if(!controller.signal.aborted)setData({error:error.status===401||error.status===403?
        "이 브라우저에서 실제 AI 테스트를 다시 시작해 주세요.":"테스트 결제 내역을 불러오지 못했습니다."});
    });
    return ()=>controller.abort();
  },[enabled,query]);
  return <TestTransactionHistory transactions={enabled?data?.rows:null}>
    {!enabled?<p className="test-history-note">이 기기에서 실제 AI 테스트를 시작하면 결제 내역을 확인할 수 있습니다.</p>:
      <><button type="button" className="secondary" disabled={!data} onClick={()=>setQuery(n=>n+1)}>테스트 내역 새로고침</button>
      {!data&&<p className="test-history-note" role="status">불러오는 중…</p>}
      {data?.error&&<p className="test-history-note" role="alert">{data.error}</p>}</>}
  </TestTransactionHistory>;
}
