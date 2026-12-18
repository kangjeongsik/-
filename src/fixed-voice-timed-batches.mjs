export async function prepareTimedBatches({sections,load,context,locale,signal,profile}){
 if(sections.length>40)throw Error("invalid_voice_plan");
 const groups=await load.batches({locale,signal});
 if(!Array.isArray(groups)||!groups.length||groups.length>10)throw Error("voice_batch_invalid");
 let order=0;const ready=[];
 for(let i=0;i<groups.length;i+=2){
  const work=groups.slice(i,i+2).map(group=>{
   const offset=order;order+=group?.cues?.length??0;
   return verifyTimedBatch({group,sections,offset,context,profile,locale,signal});
  });
  ready.push(...await Promise.all(work));
 }
 if(order!==sections.length)throw Error("voice_batch_invalid");
 signal?.throwIfAborted();
 return ready;
}
async function verifyTimedBatch({group,sections,offset,context,profile,locale,signal}){
 signal?.throwIfAborted();
 if(!Array.isArray(group?.cues)||!group.cues.length||group.cues.length>10||
  !(group.bytes instanceof ArrayBuffer)||group.bytes.byteLength<512||group.bytes.byteLength>3*1024*1024)throw Error("voice_batch_invalid");
 const buffer=await context.decodeAudioData(group.bytes);
 if(!Number.isFinite(buffer.duration)||buffer.duration<.15||buffer.duration>180||
  !Number.isFinite(buffer.sampleRate)||buffer.sampleRate<=0)throw Error("invalid_voice_duration");
 const samples=buffer.getChannelData(0),windows=[];let prior=0;
 for(let i=0;i<group.cues.length;i++){
  const cue=group.cues[i],order=offset+i,text=sections[order]?.text;
  const {start,end,alignedOnset}=cue??{};
  if(cue?.order!==order||cue.locale!==locale||cue.voice!==profile.name||typeof text!=="string"||cue.text!==text||
    ![start,end,alignedOnset].every(Number.isFinite)||start<prior||start-prior>1.25||end>buffer.duration+.015||
    end-start<.15||alignedOnset<start||alignedOnset>=end-.03)throw Error("voice_batch_invalid");
  const limit=Math.min(samples.length,Math.floor(Math.min(end,alignedOnset+.8)*buffer.sampleRate));
  let index=Math.ceil(alignedOnset*buffer.sampleRate);
  for(;index<limit;index++)if(Math.abs(samples[index])>=.008)break;
  if(index>=limit)throw Error("silent_voice");
  windows.push({text,order,onset:index/buffer.sampleRate,end:Math.min(end,buffer.duration)});
  prior=end;
 }
 if(buffer.duration-prior>1.5)throw Error("voice_batch_invalid");
 signal?.throwIfAborted();
 return {buffer,windows};
}
