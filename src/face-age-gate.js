export const faceAgeGateVersion="dob-v1";

export function seoulBirthDate(now=new Date()){
  const parts=Object.fromEntries(new Intl.DateTimeFormat("en-CA",{
    timeZone:"Asia/Seoul",calendar:"gregory",numberingSystem:"latn",year:"numeric",month:"2-digit",day:"2-digit"
  }).formatToParts(now).map(({type,value})=>[type,value]));
  return [parts.year,parts.month,parts.day].join("-");
}

function faceAgeYears(value,now){
  if(typeof value!=="string"||!/^\d{4}-\d{2}-\d{2}$/.test(value))return "";
  const [y,m,d]=value.split("-").map(Number);
  const feb=y%4===0&&(y%100!==0||y%400===0)?29:28;
  if(y<1900||m<1||m>12||d<1||d>[31,feb,31,30,31,30,31,31,30,31,30,31][m-1])return "";
  const today=seoulBirthDate(now);
  if(value>today)return "";
  const age=Number(today.slice(0,4))-y-Number(today.slice(5)<value.slice(5));
  return age;
}

export function faceAgeBand(value,now){
  const age=faceAgeYears(value,now);
  return age===""?"":age<14?"child":age<19?"teen":"adult";
}

// DOB remains on the kiosk. Only this coarse adult example category travels.
export function faceConsultationStage(value,now){
  const age=faceAgeYears(value,now);
  return age===""||age<19?"":age<35?"young":age<55?"midlife":"later";
}
export function adultFaceConsultationStage(value){
  return ["young","midlife","later"].includes(value)?value:"";
}

export function facePhotoAllowed(band){
  return band==="adult";
}

export function facePhotoGatePassed(input){
  return input?.faceAgeGate===faceAgeGateVersion&&input?.consent===true&&facePhotoAllowed(input?.faceAudience);
}