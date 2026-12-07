// The cues are local, finite, and cosmetic. They never delay the analysis request.
const sequence=[
  {at:.04,len:.50,from:188,to:284,gain:.075,type:"sine"},
  {at:.23,len:.77,from:312,to:584,gain:.043,type:"sine"},
  {at:.7,len:.29,from:602,to:494,gain:.032,type:"triangle"},
  {at:2.04,len:.31,from:433,to:610,gain:.04,type:"sine"},
  {at:3.42,len:.26,from:506,to:588,gain:.038,type:"sine"},
  {at:4.96,len:.39,from:372,to:418,gain:.044,type:"triangle"},
  {at:5.17,len:.29,from:557,to:558,gain:.034,type:"sine"}
];
export function startFaceAnalysisSound(volume,{Context=globalThis.AudioContext??globalThis.webkitAudioContext,
  schedule=setTimeout,unschedule=clearTimeout}={}){
  if(!Context||!Number.isFinite(volume)||volume<=0)return ()=>{};
  let context,closeTimer,closed=false;
  const stop=()=>{
    if(closed)return;
    closed=true;
    if(closeTimer)unschedule(closeTimer);
    try{void context?.close().catch(()=>{});}catch{}
  };
  try{
    context=new Context();
    Promise.resolve(context.resume()).then(()=>{
      if(closed||context.state!=="running"){stop();return;}
      const mix=context.createGain();
      mix.gain.value=Math.min(volume,1)*.78;
      mix.connect(context.destination);
      const base=context.currentTime;
      for(const note of sequence){
        const tone=context.createOscillator(),level=context.createGain();
        const start=base+note.at,end=start+note.len;
        tone.type=note.type;
        tone.frequency.setValueAtTime(note.from,start);
        tone.frequency.exponentialRampToValueAtTime(note.to,end);
        level.gain.setValueAtTime(.0001,start);
        level.gain.exponentialRampToValueAtTime(note.gain,start+.045);
        level.gain.exponentialRampToValueAtTime(.0001,end);
        tone.connect(level);level.connect(mix);
        tone.start(start);tone.stop(end+.01);
      }
      closeTimer=schedule(stop,5700);
    }).catch(stop);
  }catch{stop();}
  return stop;
}
