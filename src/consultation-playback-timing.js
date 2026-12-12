export const CONSULTATION_CHOICE_MS=22000;
export const PREMIUM_CHOICE_MS=15000;
export const PREMIUM_QR_VIEW_MS=60000;
export const PREMIUM_DEFAULT_DOOR="career";
export const PREMIUM_CHOICE_HINT="15초 안에 고르지 않으면 가운데 길로 상담을 이어갑니다.";
export const CONSULTATION_CHOICE_HINT="22초 안에 고르지 않으면 선택하지 않고 전체 풀이 보기로 넘어갑니다.";
export function annualReadLimit({speech="",body="",voice=false,leadMs=0}={}){
  const size=Array.from(voice?speech:body).length;
  return voice?Math.min(65000,Math.max(10000,Math.round(size/7.5*1000)+leadMs+3500)):
    Math.min(20000,Math.max(7000,size*100));
}
