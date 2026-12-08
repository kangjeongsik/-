import React,{useEffect,useRef,useState} from "react";
import {artwork,Stage,serviceDesign} from "./kiosk-design";
import {stories,storyIntros} from "./fortune-stories";
import {AnalysisWaitLoop} from "./analysis-wait-loop.jsx";

const readyText={
  saju:"오늘의 운명 이야기가 완성되었습니다.",
  tarot:"당신을 위한 운명의 메시지가 완성되었습니다.",
  couple:"두 분의 애정궁합 풀이가 완성되었습니다.",
  premium:"당신의 프리미엄 운세가 완성되었습니다."
};
const captionTime=text=>Math.max(1400,Math.ceil(Array.from(text).length/6)*1000);

export function FortuneStory({kind,topic,storyIndex,resultReady,narration,volume,onSpeaking=()=>{},onReady}) {
  const story=storyIndex===null?null:stories[kind][storyIndex];
  const scenes=story?.scenes;
  const [index,setIndex]=useState(-1);
  const [caption,setCaption]=useState({beat:"",line:""});
  const intro=index<0;
  const finished=index>=(scenes?.length||0);
  const current=scenes?.[Math.max(0,Math.min(index,scenes.length-1))];
  const text=intro?(story?storyIntros[kind]:"당신의 운명을 살펴보고 있습니다."):current?.caption;
  const audio=useRef(onSpeaking);
  audio.current=onSpeaking;
  const ready=useRef(onReady);
  ready.current=onReady;
  const released=useRef(false);
  const openResult=()=>{
    if(released.current)return;
    released.current=true;
    ready.current();
  };

  useEffect(()=>{
    if(!resultReady||!finished)return;
    const timer=setTimeout(openResult,story?1200:420);
    return ()=>clearTimeout(timer);
  },[resultReady,finished]);

  useEffect(()=>{
    for(const scene of scenes||[]){
      const image=new Image();
      image.src=artwork(scene.art);
    }
    window.speechSynthesis?.getVoices?.();
  },[scenes]);

  useEffect(()=>{
    if(finished||!text)return;
    let timer,utterance,live=true;
    const synthesizer=window.speechSynthesis;
    const sentences=text.split(/(?<=[.!?。])\s+/u);
    const allowVoice=narration&&synthesizer&&typeof SpeechSynthesisUtterance==="function";
    const play=(position,withVoice)=>{
      if(!live)return;
      if(position>=sentences.length){
        audio.current(false);
        setIndex(previous=>previous+1);
        return;
      }
      const line=sentences[position];
      setCaption({beat:text,line});
      const silent=()=>{
        audio.current(false);
        timer=setTimeout(()=>play(position+1,false),captionTime(line));
      };
      if(!withVoice){silent();return;}
      try{
        utterance=new SpeechSynthesisUtterance(line);
        utterance.lang="ko-KR";
        utterance.rate=.95;
        utterance.volume=volume;
        const voice=synthesizer.getVoices().find(v=>v.lang.toLowerCase().startsWith("ko"));
        if(voice)utterance.voice=voice;
        const fallback=()=>{
          if(!live)return;
          utterance.onstart=utterance.onend=utterance.onerror=null;
          synthesizer.cancel();
          silent();
        };
        utterance.onstart=()=>{
          if(!live)return;
          clearTimeout(timer);audio.current(true);
          timer=setTimeout(fallback,Math.max(15000,captionTime(line)*3));
        };
        utterance.onend=()=>{if(live){clearTimeout(timer);play(position+1,true);}};
        utterance.onerror=()=>{if(live){clearTimeout(timer);silent();}};
        timer=setTimeout(fallback,4500);
        synthesizer.speak(utterance);
      }catch{
        clearTimeout(timer);
        silent();
      }
    };
    play(0,allowVoice);
    return ()=>{
      live=false;
      clearTimeout(timer);
      if(utterance){
        utterance.onstart=utterance.onend=utterance.onerror=null;
        synthesizer.cancel();
      }
      audio.current(false);
    };
  },[text,finished,narration,volume]);

  return <Stage className={`fortune-story fortune-story-premiere${topic?" tarot-story":""}`} label={serviceDesign[kind].label} title={topic}>
    <AnalysisWaitLoop key={kind} kind={kind}/>
    <div className="fortune-story-scene" key={story?Math.min(index,scenes.length-1):"still"} style={{"--story-pan":index%2===0?1:-1}}>
      <div className={`fortune-story-art ${story?"fortune-effect-"+current.effect:""}`} aria-hidden="true">
        <img key={story&&!intro?current.art:kind} src={artwork(story&&!intro?current.art:kind)} alt=""
          onError={event=>{event.currentTarget.style.visibility="hidden";}}/>
        {story&&<><div className="fortune-story-shine"/><div className="fortune-story-orbit"/>
          <div className="fortune-story-stars">{Array.from({length:12},(_,i)=><i key={i} style={{"--x":`${15+(i*23)%72}%`,"--y":`${12+(i*31)%72}%`,"--delay":`${i*-.37}s`}}/>)}</div>
          {current.effect==="elements"&&<div className="fortune-story-elements">{[..."목화토금수"].map(value=><span key={value}>{value}</span>)}</div>}
          {current.effect==="balance"&&<i className="fortune-story-balance">☯</i>}
          {current.effect==="shuffle"&&<div className="fortune-story-spread">{[-1,0,1].map(n=><img key={n} style={{"--fan":n}} src={artwork("cards/back")} alt="" />)}</div>}
        </>}
      </div>
      <div className="fortune-story-copy">
        {story&&!intro&&<small>{story.type}</small>}
        {topic
          ? <h2 className="tarot-story-chapter">{intro||!story?"당신의 상담을 준비하고 있습니다":current.title}</h2>
          : <h1>{intro||!story?"당신의 상담을 준비하고 있습니다":current.title}</h1>}
        <p className="fortune-story-caption">{caption.beat===text?caption.line:text?.split(/(?<=[.!?。])\s+/u)[0]}</p>
        {!resultReady&&<div role="status" className="fortune-story-status"><span aria-hidden="true">✦</span>{finished?"상담 결과가 준비되면 화면에서 안내해 드립니다.":"당신의 상담 내용을 정리하고 있습니다"}</div>}
      </div>
    </div>
    {resultReady&&<aside className="fortune-story-ready" aria-label="상담 결과 준비 완료">
      <div><strong role="status">{readyText[kind]}</strong><p>{finished?"잠시 후 상담 결과가 열립니다.":"이야기를 끝까지 들으시거나 지금 상담 결과를 확인하실 수 있습니다."}</p></div>
      <button className="primary" onClick={openResult}>지금 결과 보러 가기 →</button>
    </aside>}
  </Stage>;
}

