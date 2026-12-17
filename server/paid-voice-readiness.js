// Release guards are independent of credentials and of the test/rehearsal URL.
export function paidVoiceConfigured(product, {commercialApproved, brandedEnabled, tarotEnabled, handbookEnabled, mock=false}={}){
  if(mock)return true; // Existing loopback-only rehearsal gate remains in the payment route.
  if(!commercialApproved||handbookEnabled===false)return false;
  if(product==="tarot")return tarotEnabled===true;
  return ["saju","premium","annual","couple"].includes(product)&&brandedEnabled===true;
}

// Read-only voice lookup. No text, order proof or customer data is sent; never generates audio.
// Concurrent prechecks share a read, and both success and failure expire.
export function createVoiceMetadataCheck({apiKey,voiceId,fetcher=globalThis.fetch,now=Date.now}={}){
  let previous,inFlight;
  return async function voiceStillReachable(){
    if(!apiKey||typeof voiceId!=="string"||!/^[A-Za-z0-9_-]{1,96}$/.test(voiceId)||typeof fetcher!=="function")return false;
    if(previous&&previous.until>now())return previous.ok;
    if(inFlight)return inFlight;
    inFlight=(async()=>{
      let ok=false;
      try{
        const response=await fetcher("https://api.elevenlabs.io/v1/voices/"+encodeURIComponent(voiceId),{
          method:"GET",headers:{"xi-api-key":apiKey},redirect:"error",signal:AbortSignal.timeout(3000)
        });
        ok=response.ok&&(await response.json()).voice_id===voiceId;
      }catch{}
      previous={ok,until:now()+(ok?20000:4000)};
      return ok;
    })();
    try{return await inFlight;}finally{inFlight=null;}
  };
}
