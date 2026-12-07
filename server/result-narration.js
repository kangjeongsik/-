const voiceKeys=["bomi","chungman","dahye"];
const api="https://api.dev.runwayml.com";
const model="eleven_v4";

export function resultVoice(settings,env=process.env){
  const key=voiceKeys.includes(settings.consultantVoice)?settings.consultantVoice:voiceKeys[0];
  const id=env[`FORTUNE_RUNWAY_VOICE_${key.toUpperCase()}`];
  return env.RUNWAYML_API_SECRET&&/^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i.test(id||"")?{key,id}:null;
}

export function narrationScript(result){
  const overview=result.report?.overview;
  const lines=[overview?.hook||result.report?.sections?.[0]?.body,overview?.opportunity,overview?.caution,overview?.closing];
  const privateValues=[result.question,...(result.certificate?.names??[]),...(result.charts??[]).flatMap(chart=>[chart.solarDate,chart.lunarDate])]
    .filter(value=>typeof value==="string"&&value.trim().length>1);
  const fragments=Array.from(new Set(lines.filter(line=>typeof line==="string").map(line=>line.trim()).filter(Boolean)));
  const summary=Array.from(fragments.join(" ").replace(/\b\d{4}\s*(?:년|[.\/-])\s*\d{1,2}\s*(?:월|[.\/-])\s*\d{1,2}(?:일)?/gu,"출생일")
    .replace(/\b\d{1,2}:\d{2}\b/gu,"해당 시각"))
    .slice(0,600).join("").split(/(?<=[.!?。])\s+/u)
    .filter(line=>!privateValues.some(value=>line.includes(value.trim()))).join(" ");
  const names=result.certificate?.names;
  if(!summary||!names?.length)return summary;
  return Array.from(`${names.join(" 님과 ")} 님의 인연 이야기입니다. ${summary}`).slice(0,600).join("");
}

export async function synthesizeNarration({voice,text,signal}){
  const headers={Authorization:`Bearer ${process.env.RUNWAYML_API_SECRET}`,"X-Runway-Version":"2024-11-06"};
  const request=async(path,options={})=>{
    const response=await fetch(api+path,{...options,headers:{...headers,...options.headers},signal});
    if(!response.ok)throw new Error(`provider_http_${response.status}`);
    return response.json();
  };
  const started=performance.now();
  const task=await request("/v1/text_to_speech",{method:"POST",headers:{"Content-Type":"application/json","X-Runway-Tags":"fortune,narration"},
    body:JSON.stringify({model,promptText:text,voice:{type:"custom",id:voice.id}})});
  if(!/^[0-9a-f-]{36}$/i.test(task.id||""))throw new Error("invalid_task");
  for(;;){
    await new Promise(resolve=>setTimeout(resolve,1800));
    const state=await request("/v1/tasks/"+task.id);
    if(state.status==="SUCCEEDED"){
      const output=new URL(state.output?.[0]);
      if(output.protocol!=="https:"||output.username||output.password||
        !/(?:^|\.)(?:cloudfront\.net|runwayml\.com|runway\.com)$/i.test(output.hostname))throw new Error("invalid_output");
      const response=await fetch(output,{signal,redirect:"error"});
      if(!response.ok||!/^audio\/|^application\/octet-stream/i.test(response.headers.get("content-type")||""))
        throw new Error("invalid_audio");
      const bytes=Buffer.from(await response.arrayBuffer());
      if(bytes.length<512||bytes.length>4*1024*1024)throw new Error("invalid_audio_length");
      const characters=Array.from(text).length;
      return {bytes,usage:{model,taskId:task.id,characters,estimatedCredits:Math.max(1,Math.ceil(characters/200)),elapsedMs:Math.round(performance.now()-started)}};
    }
    if(!["PENDING","THROTTLED","RUNNING"].includes(state.status))throw new Error("provider_task_failed");
  }
}
