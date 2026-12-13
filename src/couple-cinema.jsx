import React, {useEffect, useRef, useState} from "react";
import {Canvas, useFrame} from "@react-three/fiber";
import {AdditiveBlending, CatmullRomCurve3, Color, Vector3} from "three";
import {elementColors} from "./couple-result";
import "./couple.css";
import {useExtendedWait} from "./use-extended-wait.js";
import "./wait-continuity.css";
import {CinematicWaitLoop} from "./cinematic-wait-loop.jsx";
import "./cinema-video-fullbleed.css";

const scenes = [
  ["서로 다른 두 개의 운명","서로 다른 자리에서, 저마다의 빛이 태어납니다."],
  ["운명의 붉은 실","멀리 돌아온 한 줄기 빛이 두 별의 거리를 잇습니다."],
  ["두 운명의 만남","서로의 빛이 스치는 순간, 새로운 무늬가 만들어집니다."],
  ["오행의 조화","두 사람의 원국에서 확인된 오행이 각자의 궤도를 그립니다."],
  ["우리의 인연 이야기","오늘 나란히 마주한 두 사람의 이야기를 펼칩니다."]
];
const coupleFilm = "/fortune-art/couple/connection.mp4";
const shotSeconds = 3;
const colors = ["#ff7596","#ffd492"];
const stars = new Float32Array(Array.from({length:440}, (_,i)=>[
  10*Math.sin(i*31.3), 6*Math.cos(i*17.91), -1-(i%23)*.35
]).flat());
const sparks = new Float32Array(Array.from({length:230}, (_,i)=>{
  const phase=i*.38, radius=.1+(i%39)/26;
  return [Math.cos(phase)*radius, Math.sin(phase)*radius*.46, Math.sin(phase*.61)*radius];
}).flat());
const haloVertex=`
  varying vec2 haloUv;
  void main(){
    haloUv=uv-.5;
    vec4 center=modelViewMatrix*vec4(0.,0.,0.,1.);
    gl_Position=projectionMatrix*(center+vec4(position.xy,0.,0.));
  }
`;
const haloFragment=`
  uniform vec3 tint;
  varying vec2 haloUv;
  void main(){
    float radius=length(haloUv)*2.;
    float glow=exp(-radius*4.)*(1.-smoothstep(.25,1.,radius));
    gl_FragColor=vec4(tint,glow*.92);
  }
`;
const thread = new CatmullRomCurve3([
  new Vector3(-2.5,0,0),new Vector3(-1.5,.9,-.8),new Vector3(-.4,-.45,.7),
  new Vector3(.5,-.85,-.5),new Vector3(1.6,.65,.6),new Vector3(2.5,0,0)
]);
const constellation = new CatmullRomCurve3([
  new Vector3(-2,-.65,0), new Vector3(-1.2,.85,-.5), new Vector3(-.3,.35,.2),
  new Vector3(.6,.9,-.6), new Vector3(1.1,-.25,.3), new Vector3(2,.15,0)
]);

class SceneBoundary extends React.Component {
  state={failed:false};
  static getDerivedStateFromError(){return {failed:true};}
  render(){return this.state.failed?null:this.props.children;}
}

function Orbit({index,side,color,count}){
  const ref=useRef();
  useFrame(({clock})=>{
    const angle=clock.elapsedTime*(.28+count*.12)+index*Math.PI*2/5;
    ref.current.position.set(side*1.58+Math.cos(angle)*.7,Math.sin(angle)*.84,Math.sin(angle+.5)*.62);
  });
  return <mesh ref={ref}><sphereGeometry args={[.075+count*.068,24,16]}/><meshStandardMaterial emissive={color} color={color} emissiveIntensity={.8} roughness={.25}/></mesh>;
}

function Space({scene, charts}){
  const stage=useRef();
  const pair=useRef([]);
  const ribbon=useRef();
  const cloud=useRef();
  const sceneStarted=useRef(0);
  const previousScene=useRef(-1);
  useFrame(({clock,camera,size},delta)=>{
    const t=clock.elapsedTime;
    if(previousScene.current!==scene){previousScene.current=scene;sceneStarted.current=t;}
    const elapsed=t-sceneStarted.current;
    camera.position.z=Math.max(7.8,6.8*size.height/size.width)+Math.cos(t*.36)*.42;
    camera.position.x=Math.sin(t*.37)*.72;
    camera.position.y=Math.cos(t*.42)*.34;
    camera.lookAt(0,0,0);
    stage.current.rotation.y=Math.sin(t*.55)*.22;
    stage.current.rotation.z=Math.sin(t*.33)*.09;
    pair.current.forEach((object,i)=>{
      if(!object)return;
      const side=i?1:-1;
      const goal=scene===2?side*(.42+.36*Math.cos(t*1.2)):side*2.5;
      object.position.x+=(goal-object.position.x)*Math.min(1,delta*3);
      object.position.y=scene===2?side*.62*Math.sin(t*1.35):0;
      object.position.z=scene===2?side*Math.cos(t)*.62:0;
    });
    if(ribbon.current){
      const geometry=ribbon.current.geometry;
      const progress=Math.min(1,elapsed/2.2);
      geometry.setDrawRange(0,Math.floor(geometry.index.count*progress/48)*48);
    }
    if(cloud.current){
      cloud.current.rotation.set(elapsed*.26,elapsed*.67,elapsed*.53);
      cloud.current.scale.setScalar(.28+Math.min(1.15,elapsed*.49));
    }
  });
  return <>
    <ambientLight intensity={.6}/><pointLight position={[0,2,3]} color="#ffbdc8" intensity={26}/>
    <points><bufferGeometry><bufferAttribute attach="attributes-position" args={[stars,3]}/></bufferGeometry><pointsMaterial color="#edb5bb" size={.026} transparent opacity={.66}/></points>
    <group ref={stage}>
      {scene<3&&colors.map((color,i)=><group key={color} position={[i?2.5:-2.5,0,0]} ref={node=>{pair.current[i]=node;}}>
        <mesh><sphereGeometry args={[.29,32,24]}/><meshStandardMaterial color={color} emissive={color} emissiveIntensity={1.25}/></mesh>
        <mesh><planeGeometry args={[2.5,2.5]}/><shaderMaterial uniforms={{tint:{value:new Color(color)}}} vertexShader={haloVertex} fragmentShader={haloFragment} transparent depthWrite={false} blending={AdditiveBlending}/></mesh>
      </group>)}
      {(scene===1||scene===4)&&<mesh ref={ribbon}>
        <tubeGeometry args={[scene===4?constellation:thread,90,scene===4?.028:.043,8,false]}/>
        <meshStandardMaterial color={scene===4?"#ffdb9d":"#ff284e"} emissive={scene===4?"#ffbb69":"#e90034"} emissiveIntensity={.84}/>
      </mesh>}
      {scene===2&&<points ref={cloud}><bufferGeometry><bufferAttribute attach="attributes-position" args={[sparks,3]}/></bufferGeometry><pointsMaterial transparent color="#fbbf9d" opacity={.78} size={.047} blending={AdditiveBlending} depthWrite={false}/></points>}
      {scene===4&&constellation.points.map((p,i)=><mesh key={i} position={p}><sphereGeometry args={[.09+i%2*.04,20,12]}/><meshBasicMaterial color="#ffe4a9"/></mesh>)}
      {scene===3&&charts?.map((chart,i)=>Object.entries(elementColors).map(([key,color],index)=>
        chart.counts[key]>0&&<Orbit key={i+key} index={index} side={i?1:-1} color={color} count={chart.counts[key]}/>
      ))}
    </group>
  </>;
}

function playNotes({context,master}, notes, volume){
  if(volume<=0)return;
  notes.forEach((frequency,index)=>{
    const time=context.currentTime+index*.18;
    const tone=context.createOscillator(), gain=context.createGain();
    tone.frequency.value=frequency;
    gain.gain.setValueAtTime(.0001,time);
    gain.gain.exponentialRampToValueAtTime(volume,time+.12);
    gain.gain.exponentialRampToValueAtTime(.0001,time+1.9);
    tone.connect(gain).connect(master);
    tone.start(time);
    tone.stop(time+2);
    tone.onended=()=>{tone.disconnect();gain.disconnect();};
  });
}

export function CoupleCinema({result,person,partner,enabled,sound,music,volume,duck=1,onReady}){
  const reduced=matchMedia("(prefers-reduced-motion: reduce)").matches;
  const motion=enabled&&!reduced;
  const [scene,setScene]=useState(0);
  const [film,setFilm]=useState("loading");
  const [waitFilmActive,setWaitFilmActive]=useState(false);
  const [waitAtmosphere,setWaitAtmosphere]=useState(0);
  const [previewCharts,setPreviewCharts]=useState(null);
  const video=useRef(null);
  const audio=useRef(null);
  const charts=result?.charts||previewCharts;
  useEffect(()=>{
    if(!motion||result)return;
    const controller=new AbortController();
    Promise.all([person,partner].map(async ({birth,time,timeUnknown,calendar,leap,gender,ziSect})=>{
      const response=await fetch("/api/saju",{method:"POST",headers:{"Content-Type":"application/json"},
        signal:controller.signal,body:JSON.stringify({birth,time,timeUnknown,calendar,leap,gender,ziSect})});
      if(!response.ok)throw new Error("chart_unavailable");
      return response.json();
    })).then(values=>{
      if(!controller.signal.aborted&&values.every(chart=>chart.ok&&chart.counts))setPreviewCharts(values);
    }).catch(()=>{});
    return ()=>controller.abort();
  },[motion,person,partner,result]);
  useEffect(()=>{
    const element=video.current;
    if(!motion||!element||film==="fallback"||film==="ended")return;
    let previousTime=element.currentTime;
    const timer=setInterval(()=>{
      if(!element.ended&&element.currentTime<=previousTime)setFilm("fallback");
      previousTime=element.currentTime;
    },4500);
    void element.play().catch(error=>{if(error.name!=="AbortError")setFilm("fallback");});
    return ()=>clearInterval(timer);
  },[motion,film]);
  useEffect(()=>{
    const Audio=window.AudioContext||window.webkitAudioContext;
    if(!motion||(!sound&&!music)||!Audio)return;
    const context=new Audio();
    const master=context.createGain();
    master.connect(context.destination);
    audio.current={context,master};
    const resume=()=>void context.resume().catch(()=>{});
    resume();
    window.addEventListener("pointerdown",resume,{passive:true});
    return ()=>{
      window.removeEventListener("pointerdown",resume);
      audio.current=null;
      master.gain.setTargetAtTime(0,context.currentTime,.028);
      setTimeout(()=>{void context.close().catch(()=>{});},120);
    };
  },[motion,sound,music]);
  useEffect(()=>{
    const engine=audio.current;
    engine?.master.gain.setTargetAtTime(duck,engine.context.currentTime,.065);
  },[duck,motion,sound,music]);
  useEffect(()=>{
    const engine=audio.current;
    if(!engine||!music||volume<=0)return;
    const chords=[[130.81,196,261.63,329.63],[110,164.81,220,261.63],[87.31,130.81,174.61,220],[98,146.83,196,293.66]];
    let beat=0;
    const play=()=>playNotes(engine,chords[beat++%chords.length],volume*.17);
    play();
    const timer=setInterval(play,2200);
    return ()=>clearInterval(timer);
  },[motion,sound,music,volume]);
  useEffect(()=>{
    if(sound&&audio.current)playNotes(audio.current,[[392,523.25],[440,659.25],[349.23,523.25,698.46],[329.63,440,554.37],[261.63,392,523.25,783.99]][scene],Math.min(.035,volume*.25));
  },[motion,scene,sound,music,volume]);
  useEffect(()=>{
    if(!motion||film!=="fallback"||scene===4)return;
    const timer=setTimeout(()=>setScene(value=>value+1),scene===3?4600:3500);
    return ()=>clearTimeout(timer);
  },[scene,film,motion]);
  const videoVisible=motion&&film==="playing";
  const showOrbit=motion&&(film==="fallback"||film==="ended");
  const waiting=!result&&(!motion||scene>=3);
  const finalWait=waiting&&(!motion||film==="ended"||film==="fallback"&&scene===4);
  const extendedWait=useExtendedWait(!result,35000);
  return <main className="couple-stage couple-cinema" data-film={film} data-cinema-video-visible={videoVisible||undefined}>
    {motion&&film!=="fallback"&&film!=="ended"&&<video data-cinema-fit="cover" ref={video} className="couple-film" src={coupleFilm} muted autoPlay playsInline
      aria-hidden="true" onPlaying={()=>setFilm("playing")} onError={()=>setFilm("fallback")}
      onTimeUpdate={event=>setScene(Math.min(4,Math.floor(event.currentTarget.currentTime/shotSeconds)))}
      onEnded={()=>{setFilm("ended");setScene(4);}}/>}
    {motion&&finalWait&&<CinematicWaitLoop kind="couple" onActive={setWaitFilmActive} onAtmosphere={setWaitAtmosphere}/>}
    {showOrbit&&!waitFilmActive&&<div className="couple-space" aria-hidden="true"><SceneBoundary><Canvas dpr={[1,1.5]} camera={{position:[0,0,9],fov:48}}><Space scene={scene} charts={charts}/></Canvas></SceneBoundary></div>}
    <header className="couple-brand">FORTUNE · 운명의 문</header>
    <div className="couple-scene-copy" aria-live="polite" data-couple-final-wait={finalWait||undefined}>
      {finalWait&&<span className="couple-wait-continuity" data-animated={motion||undefined} aria-hidden="true"><i/><i/></span>}
      <h1>{motion?scenes[scene][0]:scenes[4][0]}</h1><p>{waiting
        ?(extendedWait?"관계 풀이가 조금 더 걸리고 있어요. 다시 신청하지 않아도 준비되는 대로 이어집니다.":"두 사람의 이야기를 나란히 살펴보고 있어요. 잠시 후, 닮은 점과 서로 다른 점을 함께 짚어볼게요.")
        :scenes[motion?scene:4][1]}</p>
      {finalWait&&waitAtmosphere>0&&<p className="couple-wait-cue" aria-hidden="true">{waitAtmosphere%2?"풀이가 준비되면 두 분의 이야기를 들려드려요.":"다시 신청하지 않아도 상담으로 이어집니다."}</p>}
      {scene===3&&result&&<div className="couple-scene-elements">{result.charts.map((chart,i)=><div key={i}><b>{result.certificate.names[i]}</b>{Object.entries(elementColors).map(([key,color])=><span key={key} style={{color}}>{key} {chart.counts[key]}</span>)}</div>)}</div>}
      {result&&<button className="couple-button" onClick={onReady}>{!motion||scene===4?"우리의 인연 이야기 펼치기":"결과 바로 보기"}</button>}
    </div>
  </main>;
}
