import {readingBinding,readingFault} from "./reading-continuity.js";
import {clipOnset} from "./face-onset.js";
import {mediaReady,playedSeconds,sampleWhileVisible} from "./scene-output-clock.js";
import React,{useEffect,useRef,useState} from "react";
import {annualClipProgress} from './annual-caption-pacing.js';
import {alignedCharPosition,validatedTiming} from './bomisori-alignment.js';
import {armAnnualDecodedWatch} from "./annual-decoded-watch.mjs";
import {createLocalNarration} from "./result-narration-local.js";
import {bomisoriScriptPages,bomisoriSceneCharacterLimit,startBomisoriSequence} from "./bomisori-script-pages.js";

// Premium alignment is character-indexed, unlike face tokenStarts. The server
// checks exact characters; fetchScene checks the script hash and keys timing
// by the returned blob. Only the first page owns this scene's topic.
function premiumSpeechAt(caption,duration,decoded){
  if(caption?.product!=="premium"||caption.offset!==0||caption.page!==0||!caption.blob)return 0;
  const {timing,length,script}=caption;
  if(typeof script==="string"&&alignedCharPosition(timing,length,0,duration)!==null){
    // The first page is an unchanged prefix of the script, at most 700 code points.
    const chars=Array.from(script.slice(0,length*2)).slice(0,length);
    const first=chars.findIndex(ch=>/[\p{L}\p{N}]/u.test(ch));
    if(chars.length===length&&first>=0){
      const mark=timing.starts[first];
      if(mark>0&&mark<duration&&timing.ends[first]>mark)return mark;
    }
  }
  // Missing, zero or implausible marks retain the bounded audio estimate.
  return Number.isFinite(decoded)&&decoded>=0&&decoded<duration?decoded:null;
}

// Staff rehearsal only. Fixed labels and scalar measurements; never log payloads or errors.
function staffTrace(stage,fields){
  try{console.info("[TAROT QA]",JSON.stringify({ms:Math.round(performance.now()),scene:"tarot/summary-0",stage,hidden:document.hidden,...fields}))}catch{}
}
export function useResultNarration({order,result,premium,sceneVoice=false,preferBrandVoice=false,enabled,volume,rate,onActive,beforePlay}){
  const staffQA=order?.rehearsalLive===true&&/^TEST-K[0-9]{8,24}$/.test(order.id)&&result?.staffVoicePaging===true&&result.report?.mode==="ai";
  const firstTrace=!staffQA?null:result.type==="tarot"?staffTrace:result.type==="premium"?(stage,fields)=>{
    try{console.info("[PREMIUM QA]",JSON.stringify({ms:Math.round(performance.now()),cue:"premium/summary-0",stage,
      reason:fields?.status??fields?.ready??fields?.ok??fields?.present??null}))}catch{}
  }:null;
  const [state,setState]=useState("idle");
  const [sceneId,setSceneId]=useState(null);
  const progressTimer=useRef(null),remotePaused=useRef(false),remoteIntent=useRef(0),remoteAttempt=useRef(0);
  const [fallback,setFallback]=useState(false);
  const audio=useRef(null);
  const objectUrl=useRef(null);
  const sceneObjectUrl=useRef(null);
  const verifiedOpening=useRef(null);
  const sceneCache=useRef(new Map()),sceneLoads=useRef(new Map()),sceneGeneration=useRef(0);
  const openingReceipt=useRef(null);
  const tarotErrors=useRef(new Map()),busyPage=useRef(null);
  const refused=useRef(null),firstFault=useRef(null),readFault=useRef(null),readOwner=useRef(null);
  readOwner.current={order,result};
  const request=useRef(null);
  const warmVoice=useRef(null);
  const local=useRef(null);
  const currentMode=useRef(null),manualRemote=useRef(null);
  const token=useRef(0),visualGate=useRef(null);
  const annualContext=useRef(null),annualNode=useRef(null),annualCleanup=useRef(null),sceneFinished=useRef(null);
 const failedAnnualClip=useRef(null),retryOwner=useRef(null);
 const captionEligible=["annual","premium","couple","tarot"].includes(result?.type);
 const annualCaptionPlan=useRef(null),annualCaptionClock=useRef(null),sceneTiming=useRef(new WeakMap());
 function annualCaptionProgress(cue,requireMotion=false){
   const c=annualCaptionClock.current;if(!c||c.token!==token.current||c.cue!==cue)return null;
   const position=playedSeconds(c);
   if(position===null||requireMotion&&(position<=0||position<(c.speechAt??0)))return null;
   const plan=annualCaptionPlan.current;
   if(plan?.token===c.token&&plan.offset===c.offset)plan.lastPosition=position;
   const duration=c.kind==="decoded"?c.duration:c.player.duration;
   return annualClipProgress({...c,position,duration});
 }
 retryOwner.current={enabled,orderId:order?.id,proof:order?.proof,resultId:result?.id,kind:result?.type};
 const matchesAnnualRetryOwner=entry=>{const v=retryOwner.current;return Boolean(entry&&v.enabled&&v.kind==="annual"&&entry.orderId&&entry.proof&&v.orderId===entry.orderId&&v.resultId===entry.orderId&&v.proof===entry.proof);};
 const canRetryAnnualClip=cue=>{const e=failedAnnualClip.current;return Boolean(e&&e.cue===cue&&e.token===token.current&&matchesAnnualRetryOwner(e)&&!document.hidden);};
  function unlock(){
    try{
      const Context=window.AudioContext??window.webkitAudioContext;
      if(!Context)return Promise.resolve(false);
      annualContext.current??=new Context();
      const ctx=annualContext.current;
      return ctx.state==="running"?Promise.resolve(true):ctx.resume().then(()=>ctx.state==="running",()=>false);
    }catch{return Promise.resolve(false);}
  }
  useEffect(()=>()=>{void annualContext.current?.close()?.catch(()=>{});},[]);
  function finishScene(id){
    if(id===token.current)sceneFinished.current?.();
  }
  const interrupted=useRef(null);
  const stop=()=>{
    readFault.current=null;busyPage.current=null;interrupted.current=null;
    visualGate.current?.cancel();visualGate.current=null;
    token.current++;remotePaused.current=false;remoteIntent.current++;
  failedAnnualClip.current=null;annualCaptionPlan.current=null;annualCaptionClock.current=null;
    clearTimeout(progressTimer.current);progressTimer.current=null;
    setSceneId(null);sceneFinished.current=null;
    annualCleanup.current?.(true);
  request.current?.abort();
    request.current=null;
    local.current?.stop();
    local.current=null;
    currentMode.current=null;
    manualRemote.current=null;
    audio.current?.pause();
    if(audio.current)audio.current.currentTime=0;
    if(sceneObjectUrl.current){
      audio.current?.removeAttribute("src");
      URL.revokeObjectURL(sceneObjectUrl.current);
      sceneObjectUrl.current=null;
    }
    onActive(false);
    setState("idle");
  };
  useEffect(()=>()=>{
    stop();
    audio.current?.removeAttribute("src");
    if(objectUrl.current)URL.revokeObjectURL(objectUrl.current);
    objectUrl.current=null;
    warmVoice.current?.controller.abort();
    warmVoice.current=null;
    verifiedOpening.current=null;
    refused.current=null;firstFault.current=null;sceneGeneration.current++;tarotErrors.current.clear();openingReceipt.current=null;
    for(const entry of sceneLoads.current.values())entry.controller.abort();
    sceneLoads.current.clear();sceneCache.current.clear();
    audio.current=null;
    setFallback(false);
  },[order?.id??result?.id]);
  useEffect(()=>{
    if(!enabled)stop();
  },[enabled]);
  function suspendScene(){
    if(interrupted.current)return;
    const plan=annualCaptionPlan.current,clock=annualCaptionClock.current;
    const same=plan&&plan.token===token.current&&plan.cue&&plan.script;
    const at=same&&clock?.token===plan.token&&clock.offset===plan.offset?playedSeconds(clock):null;
    // A browser may suspend audio before visibilitychange. Retain the last
    // media sample, never elapsed wall time or the previous page's clock.
    const bookmark=same?{...plan,seconds:at??plan.lastPosition??plan.seconds??0}:null;
    stop();
    interrupted.current=bookmark;
  }
  useEffect(()=>{
    const hide=()=>{if(document.hidden)suspendScene();};
    document.addEventListener("visibilitychange",hide);
    return ()=>document.removeEventListener("visibilitychange",hide);
  },[]);

  async function localSpeech(id,sceneText){
    const gate=visualGate.current;
    if(gate){
      const ok=await gate.ready;
      if(id!==token.current)return;
      if(!ok||!gate.valid()){setState("unavailable");return}
    }
    const report=result?.report;
    const summary=sceneText||report?.overview?.hook||report?.sections?.[0]?.body;
    const names=result?.certificate?.names;
    const text=!sceneText&&summary&&names?.length&&!names.some(name=>summary.includes(name))?`${names.join(" 님과 ")} 님의 인연 이야기입니다. ${summary}`:summary;
    currentMode.current="local";
    const session=createLocalNarration({text,kind:result?.type,rate,volume,
      synth:window.speechSynthesis,Utterance:window.SpeechSynthesisUtterance,
      onState:next=>{if(id===token.current){setState(next);if(next==="ended")finishScene(id);}},
      onActive:active=>{if(id===token.current)onActive(active);}});
    local.current=session;
    session.start();
  }
  const useBomisori=sceneVoice&&["tarot","annual","premium","saju","couple"].includes(result?.type)&&
    result.report?.mode==="ai"&&(!result.partial||["annual","premium"].includes(result.type))&&order?.id===result.id;
  async function playRemote(url,id,playbackRate,{watchProgress=false,diag}={}){
    if(id!==token.current)return;
    const player=audio.current??new Audio();
    audio.current=player;
    currentMode.current="remote";
    const caption=annualCaptionPlan.current;if(captionEligible&&caption?.token===id)annualCaptionClock.current={...caption,kind:"remote",player};
    let started=false,finished=false,usedRecovery=false,lastPosition=-1;
    const current=()=>id===token.current&&!finished&&audio.current===player;
    const disarm=()=>{clearTimeout(progressTimer.current);progressTimer.current=null;};
    const fail=()=>{if(current()&&!remotePaused.current){if(caption?.token===id||url==="/fortune-voice/bomisori/tarot-live-opening-v1.mp3")readFault.current={id,owner:order?.id,cue:caption?.cue??"opening:tarot"};
      diag?.("media-failed",{ready:player.readyState});disarm();finished=true;player.pause();onActive(false);setState("unavailable");}};
    async function recover(){
      if(usedRecovery||!current()||remotePaused.current)return false;
      usedRecovery=true;const intent=remoteIntent.current;disarm();onActive(false);setState("loading");
      await new Promise(resolve=>setTimeout(resolve,360));
      if(!current()||remotePaused.current||intent!==remoteIntent.current)return true;
      const attempt=++remoteAttempt.current;arm();try{await player.play();}catch(error){if(!current()||remotePaused.current||intent!==remoteIntent.current||attempt!==remoteAttempt.current)return true;throw error;}return true;
    }
    // A network stall may still leave buffered media playing. Check the media
    // clock again at expiry in case the browser coalesced timeupdate events.
    function renewOnProgress(){
      if(!current()||remotePaused.current||progressTimer.current===null||
         !started||player.paused||player.seeking||player.ended||!(player.currentTime>lastPosition))return false;
      disarm();arm();return true;
    }
    function stall(){
      if(!current()||remotePaused.current||renewOnProgress())return;
      // pause() rejects a pending play(). Only recovery owns the next attempt.
      remoteAttempt.current++;
      player.pause();
      const intent=remoteIntent.current,onFailure=()=>{if(intent===remoteIntent.current)fail();};void recover().then(ok=>{if(!ok)onFailure();},onFailure);
    }
    function arm(){
      if(!current()||remotePaused.current||progressTimer.current!==null)return;
      lastPosition=player.currentTime;
      progressTimer.current=setTimeout(stall,8500);
    }
    player.onplaying=()=>{if(current()&&remotePaused.current){player.pause();return;}if(current()){diag?.("media-playing");started=true;const clock=annualCaptionClock.current;if(clock?.player===player&&clock.token===id)clock.started=true;disarm();onActive(true);setState("playing");if(watchProgress)arm();}};
    player.ontimeupdate=renewOnProgress;
    // Preload stalls belong to mediaReady. Never retry play before the cue paints.
    let awaitingCaption=Boolean(visualGate.current?.caption);
    const waitForProgress=()=>{if(!awaitingCaption)arm()};
    player.onwaiting=waitForProgress;player.onstalled=waitForProgress;player.onerror=fail;
    player.onended=()=>{if(current()&&!remotePaused.current){if(!started){fail();return;}finished=true;disarm();onActive(false);setState("ended");finishScene(id);}};
    const gate=visualGate.current;
    const seconds=caption?.token===id?caption.seconds:0;
    if(gate||seconds)player.preload="auto";
    if(player.src!==url)player.src=url;
    if(gate||seconds){
      const [visible,ready,decodedOnset]=await Promise.all([gate?.ready??true,mediaReady(player,request.current?.signal),
        gate?.premiumTopic&&caption?.token===id&&caption.blob&&!caption.offset?clipOnset(caption.blob,undefined,true):0]);
      if(!current())return;
      if(!visible||!ready||(gate&&!gate.valid())||player.readyState<3){if(caption?.cue==="film:premium:summary-0")diag?.(!visible?"heading-not-ready":"media-not-ready");fail();return}
      if(seconds>0)player.currentTime=seconds;
      const clock=annualCaptionClock.current;
      const onset=gate?.premiumTopic&&clock?.token===id&&clock.player===player&&clock.blob===caption?.blob&&clock.cue===caption?.cue
        ?premiumSpeechAt(caption,player.duration,decodedOnset):0;
      // Unknown onset is not immediate speech. Use the existing unavailable
      // path without starting playback, recovery or another synthesis.
      if(onset===null){fail();return}
      // Fresh scenes have no saved resume point (undefined is not numeric zero).
      const lateTopic=onset>(seconds??0);
      if(lateTopic)clock.speechAt=onset;
      if(gate?.caption&&!lateTopic){
        const shown=await gate.caption();
        if(!current()||remotePaused.current)return;
        if(!shown||!gate.valid()||(!seconds&&player.readyState<3)){fail();return}
      }
    }
    awaitingCaption=false;
    player.volume=volume;player.playbackRate=playbackRate;const initialIntent=remoteIntent.current,initialAttempt=++remoteAttempt.current;arm();
    try{await player.play();}
    catch(error){if(!current()||remotePaused.current||initialIntent!==remoteIntent.current||initialAttempt!==remoteAttempt.current)return;try{if(await recover())return;}catch{}if(!current()||remotePaused.current||initialIntent!==remoteIntent.current)return;if(current()){finished=true;disarm();}throw error;}
  }

  async function playDecoded(blob,id,{cue=null,allowRetry=true}={}){
    const diag=cue==="film:tarot:summary-0"?firstTrace:null;
    const ctx=annualContext.current;
    if(ctx?.state!=="running")return false;
    let decoded;
    try{decoded=await ctx.decodeAudioData(await blob.arrayBuffer())}catch(error){diag?.("decode-failed");throw error}
    diag?.("decoded",{context:ctx.state});
    if(id!==token.current)return true;
    if(ctx.state!=="running")return false;
    const gate=visualGate.current;
    if(gate){
      const visible=await gate.ready;
      if(id!==token.current)return true;
      if(!visible||!gate.valid()){setState("unavailable");return true}
      if(gate.caption){
        const shown=await gate.caption();
        if(id!==token.current)return true;
        if(!shown||!gate.valid()||ctx.state!=="running"){setState("unavailable");return true}
      }
      if(ctx.state!=="running")return false;
    }
    const node=ctx.createBufferSource(),gain=ctx.createGain();
    const speed=.94;
  node.buffer=decoded;node.playbackRate.value=speed;gain.gain.value=volume;
  node.connect(gain);gain.connect(ctx.destination);
  annualNode.current=node;currentMode.current="annual";
  let disposed=false,announced=false,disarm=()=>{},stopSampling=()=>{};
  const owns=()=>annualNode.current===node&&id===token.current;
  const dispose=(stopNode=false)=>{
   if(disposed)return;
   disposed=true;disarm();stopSampling();node.onended=null;
   if(stopNode)try{node.stop();}catch{}
   try{node.disconnect();}catch{}
   try{gain.disconnect();}catch{}
   if(annualNode.current===node){annualCleanup.current=null;annualNode.current=null;currentMode.current=null;}
  };
  annualCleanup.current=dispose;
  node.onended=()=>{
   const same=owns();
   dispose();
   if(same&&gate&&!announced){
     if(caption?.token===id)readFault.current={id,owner:order?.id,cue:caption.cue};
     sceneFinished.current=null;onActive(false);setState("unavailable");return;
   }
   if(same){onActive(false);setState("ended");finishScene(id);}
  };
  const caption=annualCaptionPlan.current,seconds=caption?.token===id?caption.seconds||0:0;
  const start=ctx.currentTime;
  try{node.start(start,seconds);diag?.("play-start",{context:ctx.state});}catch(error){dispose(true);throw error;}
  if(captionEligible&&caption?.token===id)annualCaptionClock.current={...caption,kind:"decoded",context:ctx,start:start-seconds/speed,speed,duration:decoded.duration};
  if(result?.type==="annual")disarm=armAnnualDecodedWatch({
   seconds:decoded.duration,rate:speed,owns:()=>owns()&&!document.hidden,
   onStall:()=>{
    const candidate={blob,cue,token:id,orderId:order?.id,proof:order?.proof};
    if(allowRetry&&typeof cue==="string"&&cue.startsWith("annual:")&&matchesAnnualRetryOwner(candidate))failedAnnualClip.current=candidate;
    dispose(true);sceneFinished.current=null;onActive(false);setState("unavailable");
   }
  });
  const clock=annualCaptionClock.current;
  if(gate&&clock?.kind==="decoded"&&clock.token===id){
    stopSampling=sampleWhileVisible(()=>{
      if(announced||!owns()||playedSeconds(clock)===null)return;
      announced=true;stopSampling();onActive(true);setState("playing");
    });
    if(announced)stopSampling();
  }else{announced=true;onActive(true);setState("playing");}
  return true;
  }
  async function playTarotOpening({sceneId=null,onFinished}={}){
    if(!enabled)return;
    stop();setSceneId(sceneId);sceneFinished.current=onFinished;beforePlay();
    const id=token.current,controller=new AbortController();
    request.current=controller;setState("loading");
    const source="/fortune-voice/bomisori/tarot-live-opening-v1.mp3";
    try{
      if(annualContext.current?.state==="running"){
        const response=await audioFetch(source,{signal:AbortSignal.any([controller.signal,AbortSignal.timeout(4500)])});
        if(!response.ok)throw Object.assign(Error("opening_voice_unavailable"),{voiceStatus:response.status,voiceCode:response.status===404?"bomisori_missing":null});
        const blob=await response.blob().catch(error=>{
          if(!controller.signal.aborted&&error?.name==="TypeError")throw Object.assign(Error("network"),{voiceStatus:0,voiceCode:"network"});
          throw error;
        });
        if(id!==token.current)return;
        try{if(await playDecoded(blob,id))return;}catch{}
      }
      await playRemote(source,id,.94);
    }catch(error){if(id===token.current){if(readingFault(error))readFault.current={id,owner:order?.id,cue:sceneId};onActive(false);setState("unavailable");}}
    finally{if(request.current===controller)request.current=null;}
  }
  const sceneHash=async text=>Array.from(new Uint8Array(await crypto.subtle.digest(
    "SHA-256",new TextEncoder().encode(text))),byte=>byte.toString(16).padStart(2,"0")).join("");
  const fullPaidPaging=result?.paidVoicePaging===true&&!order?.rehearsalLive||result?.staffVoicePaging===true&&order?.rehearsalLive===true;
  const brandPages=text=>fullPaidPaging?bomisoriScriptPages(text):typeof text==="string"&&text.trim()&&Array.from(text).length<=bomisoriSceneCharacterLimit?[text]:[];
  const canUseBrand=text=>useBomisori&&!(order?.rehearsalLive&&result?.staffVoicePaging===true&&result?.staffVoicePlan?.ready!==true)&&brandPages(text).length>0&&globalThis.crypto?.subtle;
  async function audioFetch(url,opts){
    try{return await fetch(url,opts);}catch(error){
      if(!opts.signal.aborted&&error?.name==="TypeError")throw Object.assign(Error("network"),{voiceStatus:0,voiceCode:"network"});
      throw error;
    }
  }
  async function fetchScene(hash,signal,diag){
    const response=await audioFetch(result?.type==="tarot"&&result.report?.editorialVersion==="card-answers-v3-live"?"/api/tarot/bomisori-voice":"/api/bomisori-voice",{method:"POST",credentials:"same-origin",
      headers:{"Content-Type":"application/json",...(captionEligible?{Accept:"application/json"}:{})},body:JSON.stringify({orderId:order.id,
        ...(order.rehearsalLive?{}:{reportProof:order.proof}),scriptHash:hash}),
      signal:AbortSignal.any([signal,AbortSignal.timeout(["annual","premium"].includes(result?.type)?34000:14000)])});
    diag?.("http",{status:response.status,length:Number(response.headers.get("content-length"))||0});
    if([401,403,410].includes(response.status))refused.current=order.id;
    const timed=captionEligible&&response.ok&&response.headers.get("content-type")?.startsWith("application/json");
    if(!response.ok||!timed&&!response.headers.get("content-type")?.startsWith("audio/mpeg")){
      const code=!response.ok&&(response.headers.get("content-type")??"").startsWith("application/json")?(await response.json().catch(()=>null))?.code:null;
      if(["couple","tarot"].includes(result.type)&&response.status===429&&code==="bomisori_busy")throw Object.assign(Error(code),{busyBeforeReservation:true,voiceStatus:response.status,voiceCode:code});
      throw Object.assign(Error(typeof code==="string"&&/^bomisori_[a-z0-9_]{1,50}$/u.test(code)?code:"bomisori_unavailable"),{voiceStatus:response.status,voiceCode:code});
    }
    let blob,timing=null;
    if(timed){const payload=await response.json();const encoded=payload?.audioBase64;if(payload?.mime!=="audio/mpeg"||payload?.scriptHash!==hash||typeof encoded!=="string"||encoded.length>1048576||!/^[A-Za-z0-9+/]+={0,2}$/u.test(encoded))throw Error("bomisori_unavailable");const binary=atob(encoded);blob=new Blob([Uint8Array.from(binary,c=>c.charCodeAt(0))],{type:"audio/mpeg"});timing=payload.timing;}else blob=await response.blob();
    diag?.("blob",{bytes:blob.size,aligned:Boolean(timing)});
    if(blob.size<512||blob.size>768*1024)throw Error("bomisori_unavailable");
    if(!signal.aborted){
      if(sceneCache.current.size>=18)sceneCache.current.delete(sceneCache.current.keys().next().value);
      sceneCache.current.set(hash,blob);if(timing)sceneTiming.current.set(blob,timing);
    }
    return blob;
  }
  // Claims prevent a second POST. Only an actual matching clip authorizes playback.
  const checkedClips=new WeakSet();
  async function playableOpening(blob){
    if(checkedClips.has(blob))return true;
    if(!(blob instanceof Blob)||blob.size<512||blob.size>768*1024||!/^audio\/mpeg(?:;|$)/i.test(blob.type))return false;
    const probe=new Audio(),url=URL.createObjectURL(blob);
    try{
      probe.preload="auto";probe.src=url;
      if(!await mediaReady(probe)||probe.error||probe.readyState<3)return false;
      checkedClips.add(blob);
      return true;
    }finally{
      URL.revokeObjectURL(url);probe.removeAttribute("src");probe.load();
    }
  }
  async function guardedOpening(hash,signal,send,previous){
    // A draft revision can follow a verified draft, never an unresolved attempt.
    if(previous)await previous.promise;
    const [scope,key]=await Promise.all([
      sceneHash(JSON.stringify([order.id,result.type])),
      sceneHash(JSON.stringify([order.id,result.type,hash]))
    ]);
    const slot="opening-order-v1:"+scope,clip="opening-v1:"+key;
    if(!globalThis.navigator?.locks)throw Error("bomisori_uncertain");
    const owner="pending:"+crypto.randomUUID();
    let prior;
    // Only this invocation, before send(), can undo its own reservation.
    const releaseUnsent=()=>{
      const current=localStorage.getItem(slot),marker=localStorage.getItem(clip);
      if((current!==owner&&current!==prior)||(marker!==null&&marker!==owner))
        throw Error("bomisori_uncertain");
      if(marker===owner)localStorage.removeItem(clip);
      if(current===owner){
        if(prior===null)localStorage.removeItem(slot);
        else localStorage.setItem(slot,prior);
      }
      throw Object.assign(Error("bomisori_unsent"),{busyBeforeReservation:true});
    };
    await navigator.locks.request(slot,{ifAvailable:true},lock=>{
      if(!lock)throw Error("bomisori_uncertain");
      prior=localStorage.getItem(slot);
      const last=openingReceipt.current;
      const verified=last?.key===prior&&sceneCache.current.get(last.hash)===last.blob;
      if((prior!==null&&!verified)||localStorage.getItem(clip)!==null)
        throw Error("bomisori_uncertain");
      if(signal.aborted)releaseUnsent();
      try{
        localStorage.setItem(clip,owner);
        localStorage.setItem(slot,owner);
      }catch{releaseUnsent();}
    });
    if(signal.aborted){
      await navigator.locks.request(slot,{ifAvailable:true},lock=>{
        if(!lock)throw Error("bomisori_uncertain");
        releaseUnsent();
      });
      throw Error("bomisori_cancelled");
    }
    const blob=await send();
    if(signal.aborted||!await playableOpening(blob)||signal.aborted||sceneCache.current.get(hash)!==blob)
      throw Error("bomisori_unavailable");
    // If storage is unavailable, preserve playable audio and leave the guard closed.
    openingReceipt.current={key,hash,blob};
    try{if(localStorage.getItem(slot)===owner&&localStorage.getItem(clip)===owner)localStorage.setItem(slot,key);}catch{}
    return blob;
  }
  function loadPreparedScene(hash,diag,opening=false){
    diag?.(sceneCache.current.has(hash)?"cache-hit":tarotErrors.current.has(hash)?"cached-failure":sceneLoads.current.has(hash)?"in-flight":"fetch");
    if(sceneCache.current.has(hash))return Promise.resolve(sceneCache.current.get(hash));
    if(tarotErrors.current.has(hash))return Promise.reject(tarotErrors.current.get(hash));
    const inFlight=sceneLoads.current.get(hash);
    if(inFlight)return inFlight.promise;
    const controller=new AbortController(),entry={controller,promise:null};
    const guarded=opening&&["annual","premium"].includes(result.type);
    const send=()=>{entry.sent=true;return fetchScene(hash,controller.signal,diag);};
    entry.guarded=guarded;
    const previous=guarded&&Array.from(sceneLoads.current.values()).filter(item=>item.guarded).at(-1);
    entry.promise=(guarded?guardedOpening(hash,controller.signal,send,previous):send()).catch(error=>{
      diag?.(error?.busyBeforeReservation?"busy":error?.name==="TimeoutError"?"timeout":error?.name==="AbortError"?"aborted":"fetch-failure");
      // Preserve uncertain failures across prefetch, resume and rerenders. Never auto-charge again.
      if(((guarded&&entry.sent)||result.type==="tarot")&&!controller.signal.aborted&&sceneLoads.current.get(hash)===entry)tarotErrors.current.set(hash,error);
      throw error;
    }).finally(()=>{
      if(sceneLoads.current.get(hash)===entry)sceneLoads.current.delete(hash);
    });
    sceneLoads.current.set(hash,entry);
    return entry.promise;
  }
  async function preparePagedScene(text,opening=false){
    const generation=sceneGeneration.current;
    try{const part=brandPages(text)[0];if(!part||generation!==sceneGeneration.current)return false;const hash=await sceneHash(part);if(generation!==sceneGeneration.current)return false;await loadPreparedScene(hash,undefined,opening);return true;}catch{return false;}
  }
  function prepareTarotScene(text){
    if(result?.type!=="tarot"||!enabled||!canUseBrand(text))return;
    if(brandPages(text).length>1)return preparePagedScene(text);
    const generation=sceneGeneration.current;
    const diag=firstTrace&&result.report.sections?.[0]?.body===text?firstTrace:null;
    diag?.("prefetch");
    return sceneHash(text).then(hash=>generation===sceneGeneration.current?loadPreparedScene(hash,diag):null).then(Boolean,()=>false);
  }
  // Automatic admission requires verified bytes for the first actual page.
  async function prepareOpening(text,retryBusy=false,bind){
    firstFault.current=null;
    if(!enabled||!canUseBrand(text))return "failed";
    const generation=sceneGeneration.current;
    try{
      const hash=await sceneHash(brandPages(text)[0]);
      if(generation!==sceneGeneration.current)return "failed";
      if(retryBusy&&tarotErrors.current.get(hash)?.busyBeforeReservation)tarotErrors.current.delete(hash);
      const blob=await loadPreparedScene(hash,undefined,true);
      // Immutable blob identity ties the canplay probe to the exact cached page.
      const valid=()=>generation===sceneGeneration.current&&sceneCache.current.get(hash)===blob;
      if(!valid()||!await playableOpening(blob)||!valid()||!bind(valid))return "failed";
      verifiedOpening.current={hash,valid,blob};
      return "ready";
    }catch(error){
      if(generation===sceneGeneration.current&&readingFault(error))firstFault.current={cue:"first:"+result.type,owner:order.id};
      return error?.busyBeforeReservation===true?"busy":"failed";
    }
  }
  function prepareScene(text,opening=false){
    if(result?.type==="tarot")return prepareTarotScene(text);
    if(!enabled||!canUseBrand(text))return;
    if(brandPages(text).length>1)return preparePagedScene(text,opening);
    if(result?.type==="annual"||preferBrandVoice){
      const generation=sceneGeneration.current;
      return sceneHash(text).then(hash=>generation===sceneGeneration.current?loadPreparedScene(hash,undefined,opening):null).then(Boolean,()=>false);
    }
    if(warmVoice.current?.busy)return;
    const controller=new AbortController();
    warmVoice.current?.controller.abort();
    warmVoice.current={text,controller,busy:true};
    void sceneHash(text).then(hash=>{
      if(!controller.signal.aborted&&!sceneCache.current.has(hash))return fetchScene(hash,controller.signal);
    }).catch(()=>{}).finally(()=>{
      if(warmVoice.current?.controller===controller)warmVoice.current.busy=false;
    });
  }
  async function brandedSpeech(id,text,readyOnly=false,cue=null){
    const diag=cue==="film:tarot:summary-0"||cue==="film:premium:summary-0"?firstTrace:null;
    const exactTarotVoice=result?.type==="tarot"&&result.report?.mode==="ai";
    const premiumBrand=preferBrandVoice&&result?.type==="premium";
    const keepVoice=exactTarotVoice||preferBrandVoice||Boolean(order?.rehearsalLive&&result?.staffVoicePaging===true);
    if(!canUseBrand(text)||brandPages(text).length!==1){
      if(keepVoice){setState("unavailable");return;}
      localSpeech(id,text);return;
    }
    setState("loading");
    setFallback(false);
    const controller=new AbortController();
    request.current=controller;
    let scriptHash;
    try{
      scriptHash=await sceneHash(text);
      if(id!==token.current)return;
      const plan=annualCaptionPlan.current;
      const resumeBlob=plan?.token===id?plan.blob:null;
      const opening=verifiedOpening.current;
      // Only the current playback may retain the exact verified clip after cache loss.
      if(opening?.hash===scriptHash&&resumeBlob!==opening.blob&&!opening.valid()){
        setState("unavailable");return;
      }
      const retained=opening?.hash===scriptHash&&resumeBlob!==opening.blob?null:resumeBlob;
      let blob=retained||sceneCache.current.get(scriptHash);
      if(blob)diag?.(retained?"resume-hit":"cache-hit");
      if(!blob){
        if(readyOnly&&!keepVoice){setFallback(true);localSpeech(id,text);return;}
        // Reuse a prepared clip, or wait for that same bounded in-flight synthesis.
        // Do not issue another provider request on a slow response.
        if(result?.type==="annual"||preferBrandVoice||keepVoice)blob=await loadPreparedScene(scriptHash,diag);
        else blob=await fetchScene(scriptHash,controller.signal);
        if(id!==token.current)return;
      }
      if(captionEligible&&annualCaptionPlan.current?.token===id)annualCaptionPlan.current={...annualCaptionPlan.current,blob,timing:validatedTiming(sceneTiming.current.get(blob),Array.from(text).length)};
      if(result?.type==="annual"||exactTarotVoice){
        diag?.("play-attempt",{context:annualContext.current?.state??"none"});
        try{if(await playDecoded(blob,id,{cue}))return;}catch{}
        if(id!==token.current)return;
      }
      sceneObjectUrl.current=URL.createObjectURL(blob);
      // v4 speed control is not available via the provider; match the audition on playback.
      try{await playRemote(sceneObjectUrl.current,id,.94,{watchProgress:premiumBrand,diag});}catch(error){
        if(id===token.current&&error?.name==="NotAllowedError"){readFault.current={id,owner:order?.id,cue:cue??annualCaptionPlan.current?.cue};manualRemote.current=annualCaptionPlan.current;setState("unavailable");return;}
        throw error;
      }
    }catch(error){
      if(id===token.current){
        if(exactTarotVoice){
          const known=["bomisori_busy","bomisori_already_requested","bomisori_budget_limit","bomisori_missing","bomisori_invalid_audio","bomisori_disabled","bomisori_staff_voice_plan_hold","bomisori_staff_voice_route_hold"];
          const code=known.includes(error?.message)?error.message:error?.name==="TimeoutError"?"timeout":/^bomisori_provider_[0-9]{3}$/u.test(error?.message??"")?"provider_failure":"voice_unavailable";
          console.warn("[FORTUNE VOICE]",{product:"tarot",code});
          if(error?.busyBeforeReservation===true&&annualCaptionPlan.current?.page===0)busyPage.current={id,scriptHash};
        }
        if(premiumBrand)console.warn("[FORTUNE VOICE]",{product:"premium",code:/^bomisori_[a-z0-9_]{1,50}$/u.test(error?.message??"")?error.message:error?.name==="TimeoutError"?"timeout":"playback_unavailable"});
        if(keepVoice){
          if(readingFault(error))readFault.current={id,owner:order?.id,cue:cue??annualCaptionPlan.current?.cue};
          onActive(false);setState("unavailable");
        }
        else{setFallback(true);localSpeech(id,text);}
      }
    }finally{
      if(request.current===controller)request.current=null;
    }
  }
  // One visible scene can contain several exact audio requests. Each completed
  // chunk schedules the next; only the final chunk invokes the scene completion.
  // Same-result cache and server reservation keyed by exact chunk hash avoid duplicate synthesis.
  async function brandedSequence(id,text,readyOnly=false,cue=null,resume=null){
    const parts=brandPages(text);
    const total=Array.from(text??"").length;let offset=resume?.offset??0;
    let page=resume?.page??0;
    const captionPart=part=>{
      if(!captionEligible||!cue)return;
      const length=Array.from(part).length;
      annualCaptionPlan.current={token:id,cue,offset,length,total,page,script:text,
        owner:order?.id,resultId:result?.id,product:result?.type,blob:resume?.blob,seconds:resume?.seconds};
      page++;resume=null;offset+=length;
    };
    if(parts.length<=1){captionPart(text);return brandedSpeech(id,text,readyOnly,cue);}
    const finished=sceneFinished.current;
    return startBomisoriSequence(parts.slice(page),{
      isCurrent:()=>id===token.current&&!document.hidden,
      onPage:(part,next)=>{captionPart(part);sceneFinished.current=next;return brandedSpeech(id,part,readyOnly,null);},
      onRelease:()=>{visualGate.current?.cancel();visualGate.current=null;if(sceneObjectUrl.current){URL.revokeObjectURL(sceneObjectUrl.current);sceneObjectUrl.current=null;}},
      onEnd:()=>{sceneFinished.current=finished;finishScene(id);}
    });
  }
  async function play(){
    if(!enabled||state==="loading")return;
    if(state==="paused"){
      if(currentMode.current==="remote"&&audio.current){
        if(!remotePaused.current)return;
        const id=token.current,player=audio.current;remotePaused.current=false;
        const intent=++remoteIntent.current,attempt=++remoteAttempt.current;
        setState("loading");player.onwaiting?.();
        void player.play().catch(()=>{if(id===token.current&&intent===remoteIntent.current&&attempt===remoteAttempt.current&&!remotePaused.current){remoteIntent.current++;clearTimeout(progressTimer.current);progressTimer.current=null;player.pause();onActive(false);setState("unavailable");}});
      }else if(currentMode.current==="local")local.current?.resume();
      return;
    }
    stop();
    beforePlay();
    const id=token.current;
    if(useBomisori||preferBrandVoice||order?.rehearsalLive&&result?.staffVoicePaging===true){await brandedSequence(id,result?.report?.overview?.hook||result?.report?.sections?.[0]?.body);return;}
    if(!objectUrl.current&&premium&&order?.proof&&!fallback){
      const controller=new AbortController();
      request.current=controller;
      setState("loading");
      try{
        const response=await fetch("/api/report-narration",{method:"POST",headers:{"Content-Type":"application/json"},
          body:JSON.stringify({orderId:order.id,reportProof:order.proof}),
          signal:AbortSignal.any([controller.signal,AbortSignal.timeout(49000)])});
        if(!response.ok)throw new Error("narration_unavailable");
        const blob=await response.blob();
        if(id!==token.current)return;
        objectUrl.current=URL.createObjectURL(blob);
      }catch{
        if(id===token.current){setFallback(true);localSpeech(id);}
        return;
      }finally{
        if(request.current===controller)request.current=null;
      }
    }
    if(!objectUrl.current){localSpeech(id);return;}
    try{await playRemote(objectUrl.current,id,rate);}catch{if(id===token.current){onActive(false);setState("unavailable");}}
  }
  function pause(){
    if(currentMode.current==="local"){local.current?.pause();return;}
    if(currentMode.current!=="remote"||!audio.current)return;
    // A customer pause is not a stalled player. Cancel its watchdog and invalidate any delayed recovery.
    remotePaused.current=true;remoteIntent.current++;
    clearTimeout(progressTimer.current);progressTimer.current=null;
    audio.current.pause();
    onActive(false);
    setState("paused");
  }
  function playScene(text,{readyOnly=false,onFinished,sceneId=null,presentation=null}={}){
    if(!enabled||!text)return;
    // Always start a new generation, including a user retry after play() rejection.
    const prior=interrupted.current??manualRemote.current;
    const resume=prior&&prior.cue===sceneId&&prior.script===text&&prior.owner===order?.id&&
      prior.resultId===result?.id&&prior.product===result?.type?prior:null;
    stop();visualGate.current=presentation;setSceneId(sceneId);sceneFinished.current=onFinished;beforePlay();
    void brandedSequence(token.current,text,readyOnly,sceneId,resume);
  }
 function retryAnnualClip(cue,onFinished){
  if(!canRetryAnnualClip(cue))return false;
  const entry=failedAnnualClip.current,caption=annualCaptionPlan.current;
  stop();
  const id=token.current;
  if(caption?.cue===cue)annualCaptionPlan.current={...caption,token:id};
  setSceneId(cue);setState("loading");setFallback(false);
  sceneFinished.current=onFinished;
  beforePlay();
  const fail=()=>{if(id===token.current&&matchesAnnualRetryOwner(entry)){sceneFinished.current=null;onActive(false);setState("unavailable");}};
  void unlock().then(async ready=>{
   if(id!==token.current||!matchesAnnualRetryOwner(entry)||document.hidden)return;
   if(!ready||!await playDecoded(entry.blob,id,{cue,allowRetry:false}))fail();
  },fail).catch(fail);
  return true;
 }
  function releaseBusyPage(){
    const page=busyPage.current;
    if(!page||page.id!==token.current||document.hidden||!enabled||!tarotErrors.current.get(page.scriptHash)?.busyBeforeReservation)return false;
    busyPage.current=null;
    return tarotErrors.current.delete(page.scriptHash);
  }
  function readingAccess(cue){
    const first=cue==="first:"+result?.type;
    const fault=first?firstFault.current:readFault.current;
    if(refused.current===order?.id||!fault||(!first&&(fault.id!==token.current||sceneId!==cue||state!=="unavailable"))||
       fault.cue!==cue||!enabled||fault.owner!==order?.id||order?.id!==result?.id||!readingBinding(result)||
       !(first||cue==="opening:tarot"&&result.type==="tarot"||cue?.startsWith("film:"+result.type+":")))return null;
    const current=()=>!document.hidden&&refused.current!==order?.id&&(first?firstFault.current===fault:readFault.current===fault&&fault.id===token.current)&&
      readOwner.current.order===order&&readOwner.current.result===result;
    return async proceed=>{
      if(fault.checked||!current())return;
      fault.checked=true;
      const payload=readingBinding(result);
      const binding=await sceneHash(payload);
      const body=JSON.stringify({orderId:order.id,kind:result.type,binding,...(order.rehearsalLive?{}:{reportProof:order.proof})});
      for(let i=0;i<2&&current();i++){
        const signal=AbortSignal.timeout(5000),start=performance.now();
        let response;
        try{
          response=await fetch("/api/bomisori-reading-current",{method:"POST",cache:"no-store",credentials:"same-origin",redirect:"error",
            signal,headers:{"Content-Type":"application/json"},body});
        }catch(e){
          if(e?.name==="TimeoutError"||e?.name==="TypeError")continue;
          return;
        }
        if([502,503,504].includes(response.status))continue;
        if(response.status!==204)return;
        const elapsed=performance.now()-start;
        if(signal.aborted||elapsed>=5000)continue;
        if(Number(response.headers.get("X-Reading-Remaining"))>elapsed&&current()&&payload===readingBinding(result))proceed();
        return;
      }
    };
  }
  return {readingAccess,readingReady:Boolean(result?.report&&!result.partial&&!result.failed),firstTrace,state,sceneId,enabled,tarotBusy:state==="unavailable"&&busyPage.current?.id===token.current,releaseBusyPage,brandScene:useBomisori,play,pause,stop,suspendScene,playScene,playTarotOpening,prepareOpening,prepareScene,prepareTarotScene,canRetryAnnualClip,retryAnnualClip,unlock,audioContext:()=>annualContext.current,annualCaptionProgress,captionProgress:annualCaptionProgress,fallback};
}

export function ResultNarrationControls({narration}){
  if(!narration?.enabled)return null;
  const {state,play,pause,stop,fallback}=narration;
  const active=["loading","playing","paused"].includes(state);
  return <div className="result-narration">
    {state==="playing"?<button type="button" className="secondary" onClick={pause}>일시정지</button>:
      <button type="button" className="secondary" disabled={state==="loading"} onClick={play}>
        {state==="loading"?"음성 준비 중…":state==="paused"?"계속 듣기":state==="ended"?"다시 듣기":"요약 음성 듣기"}
      </button>}
    {active&&<button type="button" className="secondary" onClick={stop}>음성 멈춤</button>}
    {state==="unavailable"?<small role="status">지금은 음성을 재생할 수 없습니다. 상담 내용은 화면에서 읽으실 수 있습니다.</small>:
      fallback&&<small role="status">기기의 한국어 음성으로 안내합니다.</small>}
  </div>;
}
