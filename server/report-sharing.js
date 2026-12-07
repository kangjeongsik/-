export function shareOrigin(value) {
  if(!value)return null;
  try{
    const url=new URL(value);
    if(!["http:","https:"].includes(url.protocol)||url.username||url.password||url.pathname!=="/"||url.search||url.hash||
      /^(?:localhost|.*\.localhost|127\..*|0\.0\.0\.0|\[::1\])$/i.test(url.hostname))return null;
    return url.origin;
  }catch{return null;}
}

export function reportRetentionDays(settings){
  const days=Number(settings.resultRetentionDays);
  return Number.isFinite(days)&&days>0?days:30;
}

export function resultExpiry(result,days){
  if(!result)return 0;
  const stored=Date.parse(result.expiresAt),created=Date.parse(result.createdAt);
  return Number.isFinite(stored)?stored:Number.isFinite(created)?created+days*86400000:0;
}
export function stampResult(result,days){
  const expires=resultExpiry(result,days);
  return expires?{...result,expiresAt:new Date(expires).toISOString()}:result;
}
export function withoutPhotoOriginal(value){
  if(Array.isArray(value))return value.map(withoutPhotoOriginal).filter(item=>item!==undefined);
  if(typeof value==="string"&&/^data:image\//i.test(value))return undefined;
  if(value&&typeof value==="object")return Object.fromEntries(Object.entries(value)
    .filter(([key])=>!["localPhoto","photoGeometry","photoOriginal","imageInput","photo","rawImage","sessionFacePortrait","sessionFacePortraitStatus","aiPortrait","portraitImage"].includes(key))
    .map(([key,item])=>[key,withoutPhotoOriginal(item)]).filter(([,item])=>item!==undefined));
  return value;
}
export function cleanResults(results,days,now=Date.now()){
  let deleted=0;
  for(const [key,result] of Object.entries(results)){
    if(resultExpiry(result,days)<=now){delete results[key];deleted++;}
    else results[key]=withoutPhotoOriginal(stampResult(result,days));
  }
  return deleted;
}
export function createLocalResultCache(limit=100){
  const records=new Map();
  const sweep=(now=Date.now())=>{
    for(const [token,result] of records)if(resultExpiry(result,30)<=now)records.delete(token);
  };
  return {sweep,
    store(result,days){
      sweep();
      while(records.size>=limit)records.delete(records.keys().next().value);
      records.set(result.viewToken,stampResult(result,days));
    },
    get(token){sweep();return records.get(token)??null;}
  };
}
