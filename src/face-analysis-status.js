const reasons={
  photo_retake:"이 사진에서 얼굴의 세부 특징을 충분히 확인하지 못했습니다. 빛을 고르게 하고 다시 촬영해 주세요.",
  invalid_input:"사진을 읽지 못했습니다. 다시 촬영해 주세요.",
  provider_auth:"OpenAI가 API 키를 승인하지 않았습니다. 실행 창에서 키를 확인해 주세요.",
  provider_billing:"OpenAI 프로젝트의 결제 상태나 사용 예산을 확인해 주세요.",
  provider_model_access:"이 OpenAI 프로젝트에 관상 분석 모델을 사용할 권한이 없습니다.",
  provider_rate_limit:"OpenAI 요청 한도에 걸렸습니다. 잠시 후 다시 분석해 주세요.",
  ai_budget_unconfigured:"분석 서버의 사용량 설정이 빠져 있습니다.",
  ai_budget_exceeded:"이 점검의 분석 예산 한도에 도달했습니다.",
  ai_attempt_limit:"같은 접수의 분석 횟수 한도에 도달했습니다. 점검 메뉴에서 새로 시작해 주세요.",
  ai_input_limit:"사진 분석에 필요한 입력 한도를 초과했습니다.",
  ai_output_limit:"사진 분석 출력 한도 설정이 낮습니다.",
  ai_price_unverified:"서버가 분석 모델의 요금 기준을 확인하지 못했습니다. API 키 입력 오류와는 다릅니다.",
  camera_analysis_unavailable:"분석 서버의 카메라 분석 또는 모델 설정을 확인해 주세요.",
  vision_configuration_invalid:"서버의 분석 모델·이미지 한도 설정을 확인해 주세요.",
  manual_analysis_disabled:"현장 점검 서버에서 실제 분석이 켜져 있지 않습니다. 실행 도구의 2번으로 시작해 주세요.",
  manual_consent_missing:"사진 전송 동의가 확인되지 않았습니다. 점검 화면에서 다시 시도해 주세요.",
  request_origin_rejected:"사진 전송 출처를 확인하지 못했습니다. 같은 PC에서 현장 점검 주소를 직접 열어 주세요.",
  provider_invalid_request:"분석 API가 요청 형식을 거절했습니다. 점검 코드를 개발 담당자에게 알려 주세요.",
  provider_connection:"분석 서버가 OpenAI에 연결되지 않았습니다. 인터넷 연결을 확인해 주세요.",
  provider_unavailable:"OpenAI 분석 서비스가 응답하지 않았습니다. 잠시 후 다시 분석해 주세요.",
  provider_timeout:"OpenAI 응답이 늦어 분석을 마치지 못했습니다.",
  request_timeout:"서버 응답이 늦어 분석을 마치지 못했습니다.",
  reading_in_progress:"같은 사진을 아직 분석하고 있습니다. 잠시 뒤 결과를 다시 요청해 주세요.",
  response_refused:"분석 서비스가 이 사진의 해설을 제공하지 않았습니다.",
  response_token_limit:"해설 응답이 끝까지 돌아오지 않았습니다.",
  report_storage_unavailable:"결과 저장소에 기록하지 못했습니다.",
  invalid_response:"서버에서 받은 분석 결과의 형식이 맞지 않았습니다.",
  network_error:"점검 서버에 연결되지 않았습니다. 실행 창이 켜져 있는지 확인해 주세요."
};
const retake=new Set(["photo_retake","invalid_input"]);
const retakeMessages=Object.freeze({
  uncover_nose:"코 주변이 가려져 세부 특징을 확인하기 어려웠습니다. 코가 가려지지 않도록 하고 정면에서 다시 촬영해 주세요.",
  look_forward:"얼굴이 기울어져 정확한 확인이 어려웠습니다. 카메라를 정면으로 바라보고 얼굴을 화면 가운데에 맞춰 다시 촬영해 주세요.",
  show_details:"얼굴의 세부 특징을 충분히 확인하지 못했습니다. 얼굴 전체가 화면에 들어오고 조명과 초점이 선명하도록 다시 촬영해 주세요."
});
export function faceRetakeDetails(kind,code,hint){
  return kind==="face"&&code==="photo_retake"&&typeof hint==="string"&&Object.hasOwn(retakeMessages,hint)?{retakeHint:hint}:{};
}
export function faceAnalysisIssue(code,field=false,hint){
  const reason=Object.hasOwn(reasons,code)?code:"report_generation_failed";
  const safe=faceRetakeDetails("face",reason,hint).retakeHint;
  const text=(safe?retakeMessages[safe]:reasons[reason])??"분석을 완료하지 못했습니다. 잠시 후 다시 시도해 주세요.";
  return {text:field?text+" · 점검 코드 "+reason:text,retake:retake.has(reason)};
}
