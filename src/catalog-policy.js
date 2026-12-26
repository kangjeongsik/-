// Separate actual new sales from staff verification; never rewrite stored price, override, or historical receipt.
export const recordingKeys=Object.freeze(["tarot","couple","premium","annual","face"]);
export const permanentlyHeldKeys=Object.freeze(["saju","palm"]);
export const saleHeld=key=>permanentlyHeldKeys.includes(key);
export function effectiveCatalog(items,{prelaunch=false,modelReady=()=>true,paymentReady=true,voiceReady=()=>true}={}){
 return items.map(item=>{
  const configuredSellable=Boolean(item.sellable);
  const blocker=saleHeld(item.key)?"판매 중지":prelaunch?"실제 결제 차단":item.key==="face"?"운영 판매 잠금":!configuredSellable?"판매 설정 중지/기간 외":!modelReady(item.key)?"AI 모델 준비 보류":!paymentReady?"결제 단말 준비 보류":!voiceReady(item.key)?"음성 준비 보류":null;
  return {...item,configuredSellable,customerSellable:!blocker,staffTestEligible:prelaunch&&recordingKeys.includes(item.key),saleBlockReason:blocker};
 });
}
export function catalogMenu(rows,{prelaunch=false,staff=false,selection=recordingKeys,ownerFace=false,annualYear}={}){
 const visible=rows.filter(item=>!saleHeld(item.key)&&(prelaunch?item.staffTestEligible&&(!ownerFace||item.key==="face"):item.customerSellable));
 return visible.map(item=>({...item,sellable:prelaunch?Boolean(staff&&selection.includes(item.key)):item.customerSellable,testOnly:prelaunch,...(prelaunch&&item.key==="annual"&&annualYear?{name:annualYear+" 신년운세 · 시간의 극장",annualMode:"seasonal"}:{})}));
}
const generalKeys=new Set(["storeName","idleSeconds","resultRetentionDays","paymentProvider","faceFinaleMode","reportModel","reportModelsByProduct","consultantVoiceEnabled","consultantVoice","consultantVoiceRate","storyVoiceVolume","storyEnabled","storyMusic","storyMusicVolume","filmSpeed","filmVoiceDefault","wishSealPrice"]);
export function changedAdminSettings(base,draft){return Object.fromEntries(Object.entries(draft).filter(([key,value])=>generalKeys.has(key)&&JSON.stringify(value)!==JSON.stringify(base[key])));}
export const allowedGeneralSetting=key=>generalKeys.has(key);
