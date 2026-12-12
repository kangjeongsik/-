export const CONSULTATION_CHOICE_MS=22000;
export const PREMIUM_CHOICE_MS=15000;
export const PREMIUM_QR_VIEW_MS=60000;
export const PREMIUM_DEFAULT_DOOR="career";
export const PREMIUM_FORK_PROMPT="어느 이야기부터 들을까요?";
export const PREMIUM_QR_SPOKEN="휴대전화 카메라로 QR코드를 스캔해 주세요.";
export function premiumNarrationLimit(duration,text){
  // Includes voice preparation, slower speakers and a safety exit for a stuck player.
  return Math.min(60000,Math.max(duration+14000,Array.from(text).length*220+12000));
}
export function premiumReadingFinished({elapsed,duration,limit,state,settled}){
  if(state==="ended"&&settled)return true;
  if(state==="unavailable")return elapsed>=duration;
  return elapsed>=limit;
}
export const PREMIUM_CHOICE_HINT="15초 안에 고르지 않으면 가운데 길로 상담을 이어갑니다.";
export const CONSULTATION_CHOICE_HINT="22초 안에 고르지 않으면 선택하지 않고 전체 풀이 보기로 넘어갑니다.";
export function annualReadLimit({speech="",body="",voice=false,leadMs=0}={}){
  const size=Array.from(voice?speech:body).length;
  return voice?Math.min(65000,Math.max(10000,Math.round(size/7.5*1000)+leadMs+3500)):
    Math.min(20000,Math.max(7000,size*100));
}
