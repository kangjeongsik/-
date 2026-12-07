import React from "react";

export function PhotoPrivacy({diagnostic=false}){
  return <div className="photo-privacy">
    <svg width="28" height="32" viewBox="0 0 28 32" fill="none" aria-hidden="true">
      <path d="M14 2 25 6v9c0 7-5 12-11 15C8 27 3 22 3 15V6l11-4Z" stroke="currentColor" strokeWidth="2"/>
      <path d="m9 15 3 3 7-7" stroke="currentColor" strokeWidth="2"/>
    </svg>
    <div><strong>촬영 원본 보호</strong>
      <p>{diagnostic?"장비 점검용 사진은 이 화면에서만 확인합니다.":"FORTUNE은 촬영 사진을 분석 중에만 일시 처리하며 저장하지 않습니다. QR과 PDF에는 상담 결과만 제공됩니다."}</p>
      {!diagnostic&&<p>분석을 선택하면 사진 한 장이 OpenAI API로 전송됩니다. 공급자의 보관 및 데이터 처리는 별도 정책을 따릅니다. <a href="https://developers.openai.com/api/docs/guides/your-data" target="_blank" rel="noreferrer">공급자 데이터 정책</a></p>}
    </div>
  </div>;
}
