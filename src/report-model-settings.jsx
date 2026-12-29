import React from "react";

export function ReportModelSettings({settings,setSettings,status,products,faceStatus}){
  const choices=status?.choices??["gpt-6.2-astra","gpt-6.2-sol","gpt-5.2"];
  const availability=model=>!status?.available?"":status.available.includes(model)?" · 계정 목록 확인":" · 계정 목록에 없음";
  return <fieldset>
    <legend>상품별 AI 상담 모델</legend>
    {status?.modelRoutes&&<section aria-label="서버 실제 적용 경로"><h3>서버 모델 경로 · 녹화 검증</h3>
      <p>신규 5종 Opus 필수 정책: {status.allFiveOpusRequired?"활성 · 모델 불가 시 신규 결제 보류":"미활성 · 기존 운영 정책"} · 기존 결제 영수증 모델은 유지됩니다.</p>
      {status.paidChargingBlocked&&<p>현재 실제 카드결제 차단 상태입니다. 아래는 신규 유료 주문에 요청되는 모델이며 실제 결제·공급자 잔액·호출 성공을 뜻하지 않습니다.</p>}
      {products.map(([kind,label])=>{const route=status.modelRoutes[kind];return route?<p key={kind}><b>{label}</b> · 유료 모델 설정 {route.paid??"미확인"} · {route.configured?"유료 모델 설정 조건 확인":"유료 모델 설정 조건 추가 확인 필요"}{route.newOpusRequired&&route.paid!=="claude-opus-5-6"&&<> · 신규 Opus 미준비(결제 보류)</>}{route.staff&&<><br/>직원 검증 모델 {route.staff} · {route.voice??"음성 미확인"}{kind!=="face"&&<><br/>{route.staffTestReady?"직원 유한 예산·모델·음성 조건 확인 (잔액/실제 공급자 응답 미확인)":"직원 검증 준비 보류 · 유한 예산/모델/음성 별도 확인 필요"}{Number.isFinite(route.requiredMaxOutput)&&route.staffMaxOutput<route.requiredMaxOutput&&<> · 출력 상한 {route.staffMaxOutput}/{route.requiredMaxOutput}</>}{Number.isFinite(route.analysisReserveMicroUsd)&&(!Number.isFinite(route.staffOrderLimitMicroUsd)||route.staffOrderLimitMicroUsd<route.analysisReserveMicroUsd)&&<> · 건별 예약 상한 미설정/부족</>}</>}</>}{kind==="face"&&route.staff&&<><br/>{route.singleRecording&&faceStatus&&<>관상 접수 상태 · {faceStatus}<br/>현재 비용 예약 상태 미확인 · 모델 조회 당시 </>}2,200원 내 예약 조건 {route.singleRecording?route.staffCostReady?"단일 녹화 준비 확인":"단일 녹화 보류/사용 완료":route.staffCostReady?"일부 확인":"추가 확인 필요"} · 실제 환율·잔액 확인 필요{route.singleRecording&&<><br/>기존 누적 원가는 그대로 보존 · 별도 승인 녹화 1건만 가능</>}</>}</p>:null;})}
      <p>직원 음성 검증은 전체 문장·장면 계획이 현재 상한에 맞을 때만 시작합니다. 유료 기준과 동일한 문장/장면을 사용하지만, 직원 검증은 완성본부터 재생하므로 시작 시간이 달라질 수 있습니다.</p>
    </section>}
    <p>아래 선택 항목은 GPT 기본/예외 경로 설정입니다. 별도 Claude 운영 정책이 우선 적용되는 상품의 실제 모델을 바꾸지는 않습니다.</p>
    <p>{status?.connection==="missing"?"서버 API 키 미설정":status?.connection==="connected"?"모델 목록 조회 성공":status?"모델 목록 조회 실패":"연결 상태 확인 중"}</p>
    <p>일반 기기 낭독/별도 제공자 설정 · {status?.resultVoiceAvailable?"선택 음성 설정 확인 · 제공사 응답은 생성 시 확인":"기기 한국어 음성 사용"}</p>
    <label>공통 모델
      <select value={settings.reportModel||""} onChange={event=>setSettings({...settings,reportModel:event.target.value})}>
        <option value="">서버 기본값{status?.selected?` · ${status.selected}`:""}</option>
        {choices.map(model=><option key={model} value={model}>{model}{availability(model)}</option>)}
      </select>
    </label>
    {products.filter(([kind])=>kind!=="face"&&kind!=="palm").map(([kind,label])=>kind==="premium"?<p key={kind}>{label} · 이전 GPT 복합 경로(Claude 정책 미적용 시): Sol 우선, 실패 편 Astra</p>:<label key={kind}>{label}
      <select value={settings.reportModelsByProduct?.[kind]||""} onChange={event=>setSettings({...settings,
        reportModelsByProduct:{...settings.reportModelsByProduct,[kind]:event.target.value}})}>
        <option value="">상속{status?.byProduct?.[kind]? ` · 현재 적용 ${status.byProduct[kind]}`:""}{status?.localDefaults?.[kind]? ` · 로컬 기본 ${status.localDefaults[kind]}`:""}</option>
        {choices.map(model=><option key={model} value={model}>{model}{availability(model)}</option>)}
      </select>
    </label>)}
    <p>관상·손금의 이미지 모델은 서버에서 따로 설정합니다.</p>
  </fieldset>;
}
