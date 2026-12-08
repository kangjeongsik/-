// Motions and score deliberately have different lifetimes. A monthly score loops until the reader advances.
export function createTheaterScore({url,Context=globalThis.AudioContext??globalThis.webkitAudioContext,transition=1.2,sharedContext}={}){
 let context,master,current,generation=0,disposed=false,volume=0.45,duck=false;
 const pending=new Map(),tails=new Set();
 const open=()=>{
  if(context||!Context&&!sharedContext||disposed)return context;
  context=sharedContext??new Context();
  master=context.createGain();master.gain.value=volume;
  master.connect(context.destination);
  return context;
 };
 async function unlock(){
  try{const ctx=open();if(ctx?.state==="suspended")await ctx.resume();return ctx?.state==="running";}catch{return false;}
 }
 function level(next,underVoice){
  const n=Number(next);volume=Number.isFinite(n)?Math.max(0,Math.min(1,n)):0.45;duck=Boolean(underVoice);
  if(context&&master){const now=context.currentTime;master.gain.setTargetAtTime(volume*(duck ? .3 : 1),now,duck ? .12 : .35);}
 }
 function fadeOut(track,secs=transition){
  if(!track||track.retiring)return;
  track.retiring=true;tails.add(track);
  const at=context.currentTime,p=track.gain.gain;
  if(typeof p.cancelAndHoldAtTime==="function")p.cancelAndHoldAtTime(at);
  else{const v=p.value;p.cancelScheduledValues(at);p.setValueAtTime(v,at);}
  p.linearRampToValueAtTime(0,at+secs);
  try{track.src.stop(at+secs+.05);}catch{}
 }
 function clear(secs=.5){generation++;if(context&&current){fadeOut(current,secs);current=null;}}
 async function play(id){
  if(!id||disposed){clear();return false;}
  if(current?.id===id){generation++;return true;}
  const ticket=++generation;
  try{
   const ctx=open();if(!ctx||ctx.state!=="running")return false;
   if(!pending.has(id)){
    const loaded=fetch(url(id)).then(r=>{if(!r.ok)throw Error("score unavailable");return r.arrayBuffer();}).then(buf=>ctx.decodeAudioData(buf));
    pending.set(id,loaded);
    loaded.catch(()=>{if(pending.get(id)===loaded)pending.delete(id);});
   }
   const buffer=await pending.get(id);
   if(disposed||ticket!==generation||ctx.state!=="running")return false;
   const at=ctx.currentTime,src=ctx.createBufferSource(),gain=ctx.createGain();
   src.buffer=buffer;src.loop=/^m(?:0[1-9]|1[0-2])$/.test(id);
   gain.gain.setValueAtTime(0,at);
   gain.gain.linearRampToValueAtTime(1,at+(current?transition:.65));
   src.connect(gain);gain.connect(master);
   const track={id,src,gain};
   src.onended=()=>{if(current===track)current=null;tails.delete(track);try{src.disconnect();gain.disconnect();}catch{}};
   const previous=current;current=track;src.start(at);
   if(previous)fadeOut(previous);
   return true;
  }catch{return false;}
 }
 function dispose(){
  if(disposed)return;
  clear();disposed=true;pending.clear();
  if(sharedContext){try{master?.disconnect();}catch{}}else if(context&&context.state!=="closed"){
   const ctx=context;setTimeout(()=>{Promise.resolve(ctx.close()).catch(()=>{});},620);
  }
 }
 return {unlock,play,clear,dispose,level};
}
