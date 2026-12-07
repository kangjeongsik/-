import {destinyChapters} from "./destiny-chapters.js";

export const compactPremiumVersion="premium-12-v1";
const titles={
  past:"지나온 인생, 그리고 지금의 나",
  annual:"앞으로 10년, 어떤 삶이 펼쳐질까?",
  monthly:"앞으로 12개월, 기회와 주의할 시기"
};
export const compactPremiumChapters=destinyChapters.map(([key,title])=>[key,titles[key]??title]);
export const compactPremium=result=>result?.report?.schemaVersion===compactPremiumVersion;

export function compactTimeline(result,timing=result.timing){
  const selection=result.report?.timingSelection;
  if(!compactPremium(result)||!selection)return timing;
  return {...timing,periods:timing?.periods?.filter(item=>selection.periods.includes(item.key)),
    years:timing?.years?.filter(item=>selection.years.includes(item.key)),
    months:timing?.months?.filter(item=>selection.months.includes(item.key))};
}
