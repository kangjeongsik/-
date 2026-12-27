import {calculateSaju} from "../server/saju.js";

const messages={
  ko:["이날은 절기가 바뀌어 출생시간이 필요합니다. 정확한 시간을 확인해 입력해 주세요.","신년운세를 계산할 수 없습니다. 생년월일과 달력 구분, 출생시간을 확인해 주세요."],
  en:["A solar term changes on this date. Enter the exact time of birth to continue.","We cannot calculate the annual reading. Check the birth date, calendar and time."],
  ja:["この日は節気が変わるため、正確な出生時刻を確認して入力してください。","年運を計算できません。生年月日、暦の種類、出生時刻を確認してください。"],
  "zh-CN":["这一天正逢节气交替，请确认并输入准确的出生时间。","无法计算年运，请核对出生日期、历法和出生时间。"]
};

// Same natal evidence as annualR3Evidence, before a new checkout only.
export function annualEvidenceNotice(person,locale){
  const [needsTime,invalid]=messages[locale]??messages.ko;
  try{
    const chart=calculateSaju(person);
    if(!chart.analysis?.season&&person.timeUnknown===true)return needsTime;
    if(!chart.analysis?.season||!chart.dayMaster||!chart.dayElement||chart.pillars?.length!==4)return invalid;
    return "";
  }catch{return invalid;}
}
