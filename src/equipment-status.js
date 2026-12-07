export const equipmentStates={
  camera:{unverified:"미확인",missing:"장치 없음",preview:"브라우저 영상 수신"},
  touch:{unverified:"미확인",input:"브라우저 터치 입력"},
  speaker:{unverified:"미확인",heard:"관리자 청취 확인"},
  network:{unverified:"미확인",reachable:"API 응답",unreachable:"API 응답 없음"},
  payment:{unverified:"미확인",unavailable:"실결제 미연동",mock:"모의 모드"}
};

export function validEquipmentSnapshot(checks){
  if(!checks||typeof checks!=="object"||Array.isArray(checks))return false;
  return Object.keys(checks).length===Object.keys(equipmentStates).length&&
    Object.entries(equipmentStates).every(([key,states])=>typeof checks[key]==="string"&&Object.hasOwn(states,checks[key]));
}
