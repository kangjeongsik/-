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
 let buffer;
 try{buffer=await context.decodeAudioData(group.bytes);}catch{throw Error("voice_batch_decode");}
 if(!Number.isFinite(buffer.duration)||buffer.duration<.15||buffer.duration>180||
  !Number.isFinite(buffer.sampleRate)||buffer.sampleRate<=0)throw Error("invalid_voice_duration");
 const trackCount=buffer.numberOfChannels??1;
 const tracks=Array.from({length:trackCount},(_,i)=>buffer.getChannelData(i));
 const samples=tracks[0],windows=[],cuts=[];let prior=0;
 const addSilenceCut=(left,right)=>{
  const start=Math.ceil(left*buffer.sampleRate),end=Math.floor(right*buffer.sampleRate);
  if(start>=end)return;
  for(const data of tracks)for(let i=start;i<end;i++)if(Math.abs(data[i])>=.004)throw Error("voice_batch_gap_has_audio");
  cuts.push({start,end});
 };
 for(let i=0;i<group.cues.length;i++){
  const cue=group.cues[i],order=offset+i,text=sections[order]?.text;
  const {start,end,alignedOnset}=cue??{};
  if(cue?.order!==order||cue.locale!==locale||cue.voice!==profile.name||typeof text!=="string"||cue.text!==text||
    ![start,end,alignedOnset].every(Number.isFinite)||start<prior||
    end-start<.15||alignedOnset<start||alignedOnset>=end-.03)throw Error("voice_batch_invalid");
  // MP3 alignment may include encoder padding outside the decoded duration.
  // Only accept the last boundary within 60 ms, and still require a spoken onset.
  if(end>buffer.duration+(i===group.cues.length-1?.06:.015))throw Error("voice_batch_invalid_bounds");
  if(start-prior>4)throw Error("voice_batch_invalid_gap");
  if(start-prior>1.25)addSilenceCut(prior+.22,start-.33);
  const limit=Math.min(samples.length,Math.floor(Math.min(end,alignedOnset+.8)*buffer.sampleRate));
  let index=Math.ceil(alignedOnset*buffer.sampleRate);
  for(;index<limit;index++)if(tracks.some(data=>Math.abs(data[index])>=.008))break;
  if(index>=limit)throw Error("silent_voice");
  windows.push({text,order,onset:index/buffer.sampleRate,end:Math.min(end,buffer.duration)});
  prior=end;
 }
 if(buffer.duration-prior>4)throw Error("voice_batch_invalid_tail");
 if(buffer.duration-prior>1.5)addSilenceCut(prior+.40,buffer.duration);
 signal?.throwIfAborted();
 if(!cuts.length)return {buffer,windows};
 const removed=cuts.reduce((n,c)=>n+c.end-c.start,0);
 const shorter=context.createBuffer(trackCount,samples.length-removed,buffer.sampleRate);
 for(let channel=0;channel<trackCount;channel++){
  const from=tracks[channel],to=shorter.getChannelData(channel);let before=0,out=0;
  for(const cut of cuts){const block=from.subarray(before,cut.start);to.set(block,out);out+=block.length;before=cut.end;}
  to.set(from.subarray(before),out);
 }
 const remap=time=>time-cuts.reduce((n,c)=>n+Math.max(0,Math.min(time*buffer.sampleRate,c.end)-c.start),0)/buffer.sampleRate;
 return {buffer:shorter,windows:windows.map(w=>({...w,onset:remap(w.onset),end:remap(w.end)}))};
}
