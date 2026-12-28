const messages = {
  report_recovery_required:"이전 상담 처리 상태를 확인해야 합니다. 추가 결제나 재촬영 없이 접수 번호를 직원에게 알려 주세요. 직원이 상담 결과 확인 또는 환불 가능 여부를 안내합니다.",
  premium_attempt_unconfirmed:"이 접수의 이전 분석 상태를 확인하지 못해 중복 작업을 막았습니다. 접수 번호를 직원에게 알려 주세요.",
  rehearsal_login_required:"운영 권한을 확인해 주세요. 관리자에서 다시 로그인하면 상담을 시작할 수 있습니다.",
  rehearsal_product_disabled:"관리자 설정에서 이 콘텐츠가 꺼져 있습니다. 운영 콘텐츠 선택에서 확인해 주세요.",
  ai_budget_exceeded:"상담 처리 한도에 도달했습니다. 결제한 접수는 보존됩니다. 직원에게 이어서 받기 또는 환불 검토를 요청해 주세요.",
  ai_attempt_limit:"상담 재처리 한도에 도달했습니다. 접수 번호를 직원에게 알려 주세요.",
  ai_budget_unconfigured:"상담 처리 설정을 확인 중입니다. 결제한 접수는 보존됩니다.",
  report_generation_failed:"상담 서버에서 결과를 준비하지 못했습니다. 같은 접수로 다시 시도해 주세요.",
  provider_response_failed:"AI 제공사가 이번 요청을 완료하지 못했습니다. 같은 접수로 다시 시도해 주세요.",
  report_storage_unavailable:"상담 저장이 지연되었습니다. 결제한 접수에서 다시 시도해 주세요.",
  report_consultation_style:"개인별 상담의 문장을 다듬는 과정에서 지연이 생겼습니다. 같은 접수로 다시 시도해 주세요.",
  report_input_changed:"이 접수에 이미 작성된 상담이 있습니다. 처음 입력한 출생 정보로 다시 시도해 주세요.",
  report_title_or_period_mismatch:"상담 제목과 시기 설명을 함께 확인하는 중입니다. 미완료 상담을 다시 시도해 주세요.",
  ai_key_missing:"서버에 OpenAI API 키가 설정되어 있지 않습니다.",
  premium_live_not_isolated:"격리된 로컬 상담 서버를 확인하지 못했습니다.",
  premium_live_update_required:"프리미엄 12항목을 지원하는 최신 격리 API로 전환한 뒤 다시 시작해 주세요.",
  premium_live_wrong_model:"격리 서버에 프리미엄 Sol 모델이 설정되어 있는지 확인해 주세요.",
  provider_auth:"OpenAI가 서버의 API 자격 증명을 거부했습니다. 설정을 확인해 주세요.",
  provider_billing:"OpenAI API의 크레딧 또는 지출 한도 문제로 요청이 거절되었습니다.",
  provider_model_access:"현재 OpenAI 프로젝트에서 설정된 상담 모델에 접근할 수 없습니다.",
  provider_rate_limit:"OpenAI 요청 한도에 도달했습니다. 잠시 후 다시 시도해 주세요.",
  provider_connection:"상담 서버가 OpenAI에 연결하지 못했습니다.",
  provider_timeout:"OpenAI 응답 시간이 초과되었습니다.",
  provider_invalid_request:"OpenAI가 상담 모델 또는 요청 설정을 거부했습니다.",
  provider_unavailable:"OpenAI 서비스가 일시적으로 응답하지 않습니다.",
  server_connection:"키오스크가 상담 서버에 연결하지 못했습니다.",
  client_timeout:"키오스크가 상담 서버의 응답을 기다리는 시간이 초과되었습니다.",
  client_cancelled:"이 화면의 대기를 중단했습니다. 서버에서 기존 상담을 마무리 중일 수 있습니다. 같은 접수에서 결과를 다시 확인할 수 있어요.",
  invalid_response:"상담 서버 응답 형식이 올바르지 않습니다.",
  response_invalid_json:"AI 보고서의 JSON을 읽을 수 없습니다.",
  response_token_limit:"AI가 출력 한도에 도달해 보고서를 끝까지 작성하지 못했습니다.",
  response_missing_text:"AI가 완성된 보고서 본문을 반환하지 않았습니다.",
  response_refused:"AI가 이 상담 내용을 작성할 수 없다고 응답했습니다.",
  missing_sections:"AI 보고서에 필수 상담 항목이 빠져 있습니다.",
  length_outside_target:"AI 보고서가 상품별 분량 기준을 충족하지 못했습니다.",
  repeated_content:"AI 보고서에 반복되는 내용이 발견되었습니다.",
  card_grounding_mismatch:"AI 보고서의 카드 이름 또는 방향이 선택한 카드와 일치하지 않습니다.",
  raw_chart_repeated:"AI 보고서가 계산값 표시 규칙을 충족하지 못했습니다.",
  invalid_overview:"AI 보고서의 핵심 요약 또는 운세 항목을 확인하지 못했습니다.",
  tarot_scope_mismatch:"타로 해석에 상담과 무관한 사주 정보가 포함됐습니다.",
  report_evidence_missing:"상담 해석에 필요한 계산값 또는 선택 카드의 근거를 확인하지 못했습니다.",
  report_unfounded_prediction:"상담에 근거가 확인되지 않은 날짜 또는 확률이 포함됐습니다.",
  report_generic:"상담에 반복되는 일반적인 문구가 많아 품질 기준을 충족하지 못했습니다.",
  report_jargon:"일반 해석에 전문용어가 반복되어 읽기 기준을 충족하지 못했습니다.",
  invalid_input:"상담 데이터의 형식을 확인할 수 없습니다.",
  approval_required:"상담의 결제 승인 정보를 확인할 수 없습니다.",
  order_closed:"이미 취소 또는 환불된 접수입니다.",
  report_not_ready:"이 접수의 상담이 아직 완료되지 않았습니다.",
  invalid_mode:"이 상담 서버가 요청한 실행 모드를 지원하지 않습니다. 서버 버전과 실행 방식을 확인해 주세요.",
  reading_in_progress:"같은 상담의 보고서를 이미 작성하고 있습니다. 잠시 후 다시 확인해 주세요."
};

export function isReportRecoveryRequired(code) {return code==="report_recovery_required";}

export function reportErrorMessage(code) {
  return Object.hasOwn(messages,code)?messages[code]:"상담 서버에서 보고서를 준비하는 중 오류가 발생했습니다.";
}

export async function requestReport(url, payload, {timeout=payload.kind==="premium"?280000:200000,onFirstChapter,waitSignal,annualTrialReceipt}={}) {
  const receiptBound=typeof payload.orderId==="string"&&/^(?:TEST-)?K[0-9]{8,24}$/u.test(payload.orderId);
  let response;
  const timer=AbortSignal.timeout(timeout);
  const signal=waitSignal?AbortSignal.any([waitSignal,timer]):timer;
  const failed=error=>new Error(waitSignal?.aborted?"client_cancelled":error.name==="TimeoutError"||timer.aborted?"client_timeout":"server_connection");
  try {
    response=await fetch(url,{method:"POST",headers:{"Content-Type":"application/json",
        ...(annualTrialReceipt&&annualTrialReceipt===payload.orderId&&payload.kind==="annual"&&/^TEST-K[0-9]{8,24}$/.test(annualTrialReceipt)?{"X-Annual-Trial-Once":annualTrialReceipt}:{})},
      body:JSON.stringify(onFirstChapter?{...payload,progressive:true}:payload),signal});
  } catch(error) {
    throw failed(error);
  }
  let data;
  if(response.ok&&response.headers.get("Content-Type")?.includes("application/x-ndjson")){
    let pending="";
    try{
      reading: for await(const chunk of response.body.pipeThrough(new TextDecoderStream())){
        const lines=(pending+chunk).split("\n");
        pending=lines.pop();
        for(const line of lines){
          if(!line)continue;
          const message=JSON.parse(line);
          if(message.chapter?.partial&&(!receiptBound||message.chapter.id===payload.orderId&&message.chapter.type===payload.kind))onFirstChapter?.(message.chapter);
          if(message.result||message.code){
            data=message.result??{code:message.code};
            // Both products persist the result before sending a terminal frame.
            break reading;
          }
        }
      }
    }catch(error){if(!data)throw failed(error);}
    if(data?.code)throw new Error(data.code);
  }else data=await response.json().catch(error=>{if(signal.aborted)throw failed(error);return null;});
  if(!response.ok)throw new Error(Object.hasOwn(messages,data?.code)?data.code:(response.status>=500?"report_generation_failed":"invalid_response"));
  const {report}=data||{};
  const requestedMode=payload.mode==="demo"?"demo":"ai";
  const photo=payload.kind==="face"||payload.kind==="palm";
  if(receiptBound&&data?.id!==payload.orderId||data?.type!==payload.kind||data.partial===true||data.failed===true||report?.mode!==requestedMode||!Array.isArray(data.charts)||!photo&&!Array.isArray(data.cards)||
    !Array.isArray(report.sections)||!report.sections.length||!photo&&report.sections[0]?.key!=="summary"||
    report.sections.some(section=>typeof section?.key!=="string"||typeof section.title!=="string"||typeof section.body!=="string"||!section.body.trim())){
    throw new Error("invalid_response");
  }
  return data;
}

// A retry first checks the same receipt without sending birth details or starting AI.
// If it is still running, every poll is lookup-only; a click after a failed run can resume once.
export async function resumeReport(url,payload,{waitSignal,onFirstChapter,checkFirst=false,annualTrialReceipt,pollMs=2000,pollAttempts=15}={}){
  if(waitSignal?.aborted)throw new Error("client_cancelled");
  if(!checkFirst)return requestReport(url,payload,{waitSignal,onFirstChapter,annualTrialReceipt});
  const {input,...receipt}=payload;
  for(let attempt=0;attempt<pollAttempts;attempt++){
    try{return await requestReport(url,receipt,{waitSignal,timeout:8000});}
    catch(error){
      if(error.message==="report_not_ready")return requestReport(url,payload,{waitSignal,onFirstChapter});
      if(error.message!=="reading_in_progress"||attempt===pollAttempts-1)throw error;
    }
    await new Promise((resolve,reject)=>{
      if(waitSignal?.aborted){reject(new Error("client_cancelled"));return;}
      const abort=()=>{clearTimeout(timer);reject(new Error("client_cancelled"));};
      const timer=setTimeout(()=>{waitSignal?.removeEventListener("abort",abort);resolve();},pollMs);
      waitSignal?.addEventListener("abort",abort,{once:true});
    });
  }
  throw new Error("reading_in_progress");
}
