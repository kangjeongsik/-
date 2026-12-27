// Only inspect a bounded prefix. A low confidence result keeps the original
// first-caption gate. No sample is removed or written to the playback blob.
// Keep the face path unchanged. Premium needs to distinguish silence from
// speech at zero. Bound that scan to 8 seconds and 320 KiB (including header
// headroom at 320 kbps). Cache separately so the two policies cannot mix.
const cache=new WeakMap(),premiumCache=new WeakMap();
export function audibleStart(buffer,premium=false){
  const unknown=premium?null:0;
  const rate=buffer.sampleRate,step=Math.round(rate/100);
  if(!Number.isFinite(step)||step<1||!buffer.numberOfChannels||buffer.numberOfChannels>2)return unknown;
  const channels=Array.from({length:buffer.numberOfChannels},(_,i)=>buffer.getChannelData(i));
  const end=Math.min(buffer.length,rate*(premium?8:2));
  let prior=false;
  for(let pos=0;pos+step<=end;pos+=step){
    let active=false;
    for(const data of channels){
      let power=0,count=0;
      for(let i=pos;i<pos+step;i+=4){power+=data[i]*data[i];count++;}
      if(!Number.isFinite(power))return unknown;
      if(power/count>1e-9)active=true;
    }
    if(active&&prior)return pos<3*step?0:(pos-step)/rate;
    prior=active;
  }
  return unknown;
}
export function clipOnset(blob,Context=globalThis.OfflineAudioContext??globalThis.webkitOfflineAudioContext,premium=false){
  const memo=premium?premiumCache:cache,unknown=premium?null:0;
  if(!Context)return Promise.resolve(unknown);
  if(!memo.has(blob))memo.set(blob,(async()=>{
    try{
      const data=await blob.slice(0,(premium?320:96)*1024).arrayBuffer();
      const context=new Context(1,1,24000);
      return audibleStart(await context.decodeAudioData(data),premium);
    }catch{return unknown;}
  })());
  return memo.get(blob);
}
export function firstSpeech(clip,point,text){
  if(clip.points[0]!==point)return Promise.resolve(0);
  const marks=point.tokenStarts,limit=point.end;
  if(marks?.length&&marks.length===Array.from(text.normalize("NFC").replace(/[^\p{L}\p{N}]/gu,"")).length&&
    marks.every((n,i)=>Number.isFinite(n)&&n>=point.start&&n<limit&&(!i||n>=marks[i-1])))
    return Promise.resolve(marks[0]);
  return clipOnset(clip.blob).then(t=>t>point.start&&t<limit?t:0);
}

// Poll only while the opening caption is waiting on advancing media.
// A seek can re-arm it. A stalled, paused or hidden clock cannot run ahead.
export function topicDue(position,at){
  // Bound the media lead to 200 ms for decoder and paint latency.
  return !(at>0)||position>=at||position>=Math.max(.01,at-.20);
}
export function followOnset(el,at,live,show,win=window){
  let frame,closed=false;
  function check(){
    win.cancelAnimationFrame(frame);
    if(closed||!live()||el.seeking)return;
    const reached=el.currentTime>=at;
    show(reached,!el.paused&&!el.ended&&topicDue(el.currentTime,at));
    if(!reached&&!el.paused&&!el.ended)frame=win.requestAnimationFrame(check);
  }
  const events=["playing","seeked","timeupdate","pause"];
  for(const name of events)el.addEventListener(name,check);
  check();
  return ()=>{closed=true;win.cancelAnimationFrame(frame);for(const name of events)el.removeEventListener(name,check);};
}
