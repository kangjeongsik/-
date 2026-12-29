// No text, QR token or capability is returned by the authorization check.
export function readingBinding(result){
  const {id,type,report,viewToken}=result??{};
  if(!id||report?.mode!=="ai"||result.partial||result.failed||result.failureRecoveryRequired||result.draftVersion||
     result.foreignQaLocale||result.localized||result.previewUrl||!/^[a-f0-9]{48}$/.test(viewToken??""))return null;
  const keys=type==="premium"&&report.schemaVersion==="premium-12-v1"
    ?"summary blessings past wealth career love family benefactors decade annual monthly closing"
    :type==="tarot"&&report.editorialVersion==="card-answers-v3-live"?"summary past present direction connection caution advice":null;
  const valid=(rows,ids,k)=>Array.isArray(rows)&&rows.length===ids.length&&ids.every(id=>rows.some(r=>r?.[k]===id&&typeof r.body==="string"&&r.body.trim()));
  if(!keys||!valid(report.sections,keys.split(" "),"key")||
    type==="tarot"&&!valid(report.tarotEndings,["advance","refine","pause"],"id"))return null;
  return JSON.stringify([id,type,viewToken,report,result.timing,result.cards,result.charts,result.topic,result.tarotShareKeys,result.lifeStage,result.talentFocus,result.focusYears],
    (_,v)=>v&&typeof v==="object"&&!Array.isArray(v)?Object.fromEntries(Object.keys(v).sort().map(k=>[k,v[k]])):v);
}
export function readingFault(error){
  const {voiceStatus:s,voiceCode:c}=error??{};
  return s===undefined?error?.name==="TimeoutError"||error?.name==="NotSupportedError"||error?.name==="NotAllowedError":
    s===0&&c==="network"||s===504&&!c||s===503&&(!c||c==="bomisori_disabled")||s===404&&c==="bomisori_missing"||
    s===502&&(!c||/^(bomisori_provider_5\d\d|bomisori_invalid_audio|bomisori_unavailable)$/.test(c))||
    s===429&&c==="bomisori_busy";
}
