const astra="gpt-6.2-astra";
const sol="gpt-6.2-sol";
export const premiumReportModel="gpt-6.3-astra";
export const premiumStarterModel=sol;
export const premiumHybridPolicy="sol-first-v1";
export function usePremiumHybrid({kind,mode,compact,saved,sale,rehearsal,isolated}){
  if(kind!=="premium"||mode!=="live"||!compact)return false;
  if(saved?.draftVersion)return saved.draftVersion===20&&saved.premiumPolicy===premiumHybridPolicy;
  return Boolean(rehearsal||isolated||sale?.premiumPolicyAtPayment===premiumHybridPolicy);
}

export const localProductModels={saju:sol,premium:premiumStarterModel,tarot:sol,couple:sol,annual:astra};

export function resolveReportModel(settings,kind,{local=false,environment}={}){
  if(kind==="premium")return premiumStarterModel;
  return settings.reportModelsByProduct?.[kind]||settings.reportModel||environment||
    (local&&Object.hasOwn(localProductModels,kind)?localProductModels[kind]:astra);
}

export function orderReportModel(configured,{paidModel,comparison}={}){
  return comparison??paidModel??configured;
}
