const astra="gpt-6.2-astra";
const sol="gpt-6.2-sol";

export const localProductModels={saju:sol,premium:sol,tarot:sol,couple:sol,annual:astra};

export function resolveReportModel(settings,kind,{local=false,environment}={}){
  return settings.reportModelsByProduct?.[kind]||settings.reportModel||environment||
    (local&&Object.hasOwn(localProductModels,kind)?localProductModels[kind]:astra);
}

export function orderReportModel(configured,{paidModel,comparison}={}){
  return comparison??paidModel??configured;
}
