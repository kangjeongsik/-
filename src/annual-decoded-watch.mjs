// A missing native "ended" callback is failure, never successful completion.
export const annualDecodedWatchGraceMs=3500;

export function armAnnualDecodedWatch({seconds,rate,owns,onStall,schedule=setTimeout,cancel=clearTimeout}){
 const nominal=(Number.isFinite(seconds)&&seconds>0&&Number.isFinite(rate)&&rate>0)?seconds/rate*1000:45000;
 const bounded= nominal+annualDecodedWatchGraceMs;
 let live=true;
 const timer=schedule(()=>{
  if(!live)return;
  live=false;
  if(owns())onStall();
 },bounded);
 return ()=>{if(!live)return;live=false;cancel(timer);};
}