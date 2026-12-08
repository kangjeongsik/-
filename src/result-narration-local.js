const profiles=Object.freeze({
  tarot:{rate:1,pitch:.96,gap:240},
  annual:{rate:.98,pitch:.97,gap:330},
  premium:{rate:.96,pitch:.95,gap:360},
  default:{rate:1,pitch:.9,gap:0}
});
const segmenter=typeof Intl.Segmenter==="function"?new Intl.Segmenter("ko",{granularity:"sentence"}):null;
const clamp=(n,min,max)=>Math.max(min,Math.min(max,n));
export function localNarrationProfile(kind,requestedRate){
  const p=profiles[kind]??profiles.default;
  return {...p,rate:clamp((Number.isFinite(requestedRate)?requestedRate:.95)*p.rate,.78,1.1)};
}
export function koreanLocalVoice(voices){
  const korean=voices.filter(v=>v.localService&&/^ko(?:[-_]|$)/iu.test(v.lang??""));
  return korean.find(v=>/natural|neural|premium|자연스러운/iu.test(v.name??""))??
    korean.find(v=>v.default)??korean[0]??null;
}
export function narrationPhrases(text){
  if(typeof text!=="string"||!text.trim())return [];
  const sections=text.split(/\r?\n+/u).filter(x=>x.trim());
  const phrases=sections.flatMap(section=>{
    if(!segmenter)return [section.trim()];
    return [...segmenter.segment(section)].map(x=>x.segment.trim()).filter(Boolean);
  });
  // Do not truncate, rewrite, pronounce invented words, or insert filler.
  // For very long input, merge short adjacent phrases rather than queue
  // unlimited pauses; browsers can still read the whole original text.
  if(phrases.length<=18)return phrases;
  const group=Math.ceil(phrases.length/18);
  return Array.from({length:Math.ceil(phrases.length/group)},(_,i)=>phrases.slice(i*group,(i+1)*group).join(" "));
}

/** Drive the installed Korean voice only; never fetch or choose a remote voice. */
export function createLocalNarration({text,kind,rate,volume,synth,Utterance,
  onState,onActive,timers={set:(fn,ms)=>setTimeout(fn,ms),clear:id=>clearTimeout(id)}}){
  const profile=localNarrationProfile(kind,rate);
  const phrases=Object.hasOwn(profiles,kind)&&kind!=="default"
    ?narrationPhrases(text):typeof text==="string"&&text.trim()?[text]:[];
  let current=null, index=0, timer=null, timerAction=null, stopped=false, paused=false, active=false, state="idle";
  function clear(){if(timer!==null)timers.clear(timer);timer=null;timerAction=null;}
  function schedule(fn,ms){clear();timerAction={fn,ms};timer=timers.set(()=>{timer=null;timerAction=null;fn();},ms);}
  function set(next){state=next;onState(next);}
  function setActive(next){if(next!==active){active=next;onActive(next);}}
  function release(cancel){
    clear();
    if(current){current.onstart=null;current.onend=null;current.onerror=null;current=null;if(cancel)synth?.cancel();}
  }
  function finish(next){
    if(stopped)return;
    stopped=true;release(next!=="ended");setActive(false);set(next);
  }
  function arm(next,ms){schedule(()=>finish(next),ms);}
  let voice=null, waiting=null;
  function speak(){
    if(stopped||paused)return;
    if(index>=phrases.length){finish("ended");return;}
    try{
      const line=phrases[index];
      const u=new Utterance(line);
      current=u;u.lang="ko-KR";u.voice=voice;u.rate=profile.rate;u.pitch=profile.pitch;
      u.volume=clamp(Number.isFinite(volume)?volume:.9,0,1);
      u.onstart=()=>{
        if(stopped||current!==u)return;
        if(paused){synth.pause();return;}
        setActive(true);set("playing");
        arm("unavailable",Math.min(75000,Math.max(12000,Array.from(line).length*430)));
      };
      u.onend=()=>{
        if(stopped||current!==u)return;
        release(false);index++;
        if(index>=phrases.length){finish("ended");return;}
        if(paused){waiting={fn:speak,ms:profile.gap};return;}
        schedule(speak,profile.gap);
      };
      u.onerror=()=>{if(!stopped&&current===u)finish("unavailable");};
      arm("unavailable",4000);
      if(synth.paused)synth.resume();
      synth.speak(u);
    }catch{finish("unavailable");}
  }
  function waitForVoice(){
    try{
      voice=koreanLocalVoice(synth.getVoices());
      if(voice)speak();else finish("unavailable");
    }catch{finish("unavailable");}
  }
  return {
    start(){
      if(stopped||state!=="idle")return;
      if(!synth||!Utterance||!phrases.length){finish("unavailable");return;}
      set("loading");
      try{voice=koreanLocalVoice(synth.getVoices());}catch{finish("unavailable");return;}
      if(voice)speak();else schedule(waitForVoice,400);
    },
    pause(){
      if(stopped||paused||state!=="playing")return false;
      paused=true;waiting=timerAction;clear();if(current)synth.pause();setActive(false);set("paused");
      return true;
    },
    resume(){
      if(stopped||!paused)return false;
      paused=false;setActive(true);set("playing");
      if(current)synth.resume();
      if(waiting)schedule(waiting.fn,waiting.ms);
      else if(!current)speak();
      waiting=null;
      return true;
    },
    stop(){if(stopped)return;stopped=true;release(true);setActive(false);}
  };
}
