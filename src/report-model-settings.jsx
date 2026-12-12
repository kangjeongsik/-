import React from "react";

export function ReportModelSettings({settings,setSettings,status,products}){
  const choices=status?.choices??["gpt-6.2-astra","gpt-6.2-sol","gpt-5.2"];
  const availability=model=>!status?.available?"":status.available.includes(model)?" · 계정 목록 확인":" · 계정 목록에 없음";
  return <fieldset>
    <legend>상품별 AI 상담 모델</legend>
    <p>{status?.connection==="missing"?"서버 API 키 미설정":status?.connection==="connected"?"모델 목록 조회 성공":status?"모델 목록 조회 실패":"연결 상태 확인 중"}</p>
    <p>결과 낭독 · {status?.resultVoiceAvailable?"선택 음성 설정 확인 · 제공사 응답은 생성 시 확인":"기기 한국어 음성 사용"}</p>
    <label>공통 모델
      <select value={settings.reportModel||""} onChange={event=>setSettings({...settings,reportModel:event.target.value})}>
        <option value="">서버 기본값{status?.selected?` · ${status.selected}`:""}</option>
        {choices.map(model=><option key={model} value={model}>{model}{availability(model)}</option>)}
      </select>
    </label>
    {products.filter(([kind])=>kind!=="face"&&kind!=="palm").map(([kind,label])=>kind==="premium"?<p key={kind}>{label} · {status?.byProduct?.premium??"gpt-6.2-sol"} 우선 · Sol 재검증 실패한 편만 Astra{availability(status?.byProduct?.premium??"gpt-6.2-sol")}</p>:<label key={kind}>{label}
      <select value={settings.reportModelsByProduct?.[kind]||""} onChange={event=>setSettings({...settings,
        reportModelsByProduct:{...settings.reportModelsByProduct,[kind]:event.target.value}})}>
        <option value="">상속{status?.byProduct?.[kind]? ` · 현재 적용 ${status.byProduct[kind]}`:""}{status?.localDefaults?.[kind]? ` · 로컬 기본 ${status.localDefaults[kind]}`:""}</option>
        {choices.map(model=><option key={model} value={model}>{model}{availability(model)}</option>)}
      </select>
    </label>)}
    <p>관상·손금의 이미지 모델은 서버에서 따로 설정합니다.</p>
  </fieldset>;
}
