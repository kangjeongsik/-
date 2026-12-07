import packageInfo from "../package.json" with {type:"json"};
import {photoOutputLimit,photoReportVersion} from "./photo-culture.js";

export function photoReadinessIssue(readiness){
  if(!readiness)return "checking";
  if(!readiness.version)return "offline";
  if(![packageInfo.version,"27.0.0-dev.97"].includes(readiness.version)||readiness.photoSchema!==photoReportVersion||
    readiness.maxOutputTokens!==photoOutputLimit)return "version_mismatch";
  if(readiness.budgetFrozen)return "budget_frozen";
  return readiness.ready===true&&readiness.keyConfigured===true&&readiness.manualEnabled===true?"":"disabled";
}

export const photoReadinessText={
  checking:"분석 준비 상태를 확인하고 있습니다.",
  offline:"분석 서버에 연결할 수 없습니다. 촬영은 확인할 수 있습니다.",
  version_mismatch:"분석 서버를 최신 버전으로 연결해야 합니다. 촬영은 확인할 수 있습니다.",
  budget_frozen:"사진 분석이 일시 중지됐습니다. 직원에게 알려 주세요.",
  disabled:"현재는 촬영만 확인할 수 있습니다. 분석 준비가 끝나면 진행할 수 있습니다."
};
