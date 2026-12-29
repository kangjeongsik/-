import {faceTransformInput} from "./face-transform-client.js";
import {makeFacePortrait} from "./face-portrait-geometry.js";
import {drawFacePortraitWash} from "./face-portrait-wash.js";
import {SessionFacePortrait} from "./face-portrait.jsx";
import {PalmCaptureView,PalmSensor} from "./palm-capture-view.jsx";
import {FaceCaptureView} from "./face-capture-view.jsx";
import React,{useEffect,useRef,useState} from "react";
import {PhotoStage} from "./photo-stage.jsx";
import {PhotoPrivacy} from "./photo-privacy";
import {photoDesign} from "./photo-design.js";
import {openPhotoTracker} from "./photo-landmarks.js";
import {cameraProblem,kioskCameraId,openKioskCamera,palmCaptureHasDetail,stopKioskCamera} from "./kiosk-devices.js";
import {measurePhoto,frameMovement,palmCrop,focusSupport,applyCameraFocus} from "./photo-quality.js";
import {palmAutoAnchor,palmDisplacement,palmCheckCanvas,palmExposureBlocked,palmStableReads} from "./palm-auto-capture.js";
import {palmViewRegion,palmSkinRegion} from "./palm-capture-geometry.js";
import {photoImageBounds} from "./photo-culture.js";
import {faceAgeGateVersion,facePhotoAllowed,adultFaceConsultationStage} from "./face-age-gate.js";
import {photoReadinessIssue,photoReadinessText} from "./photo-readiness";
import {createGuidedFaceCapture,guidedTurnLimit} from "./face-guided-capture.js";
import {FaceGuidedProgress} from "./face-guided-progress.jsx";
import {createFaceCaptureCue,faceCapturePrompt,guardVisibleCapture,startFaceCaptureCountdown} from "./photo-face-capture-cue.js";
import "./photo-capture.css";

export function PhotoCapture({kind,offerKioskPortrait=false,offerFaceTransform=false,transformPanel,transformReason,onTransformRetry,preflight,diagnostic=false,equipmentPreview,liveTest,readiness,fieldCheck=false,initialFaceCapture,onClearFaceCapture,onContinue,onSubmit,onBack,onFault,busy,error,onSample,onExample,captureVoiceVolume,faceAgeApproved=false,initialFaceStage=""}){
  const palm=kind==="palm";
  const remembered=initialFaceCapture?.expiresAt>Date.now()&&(kind!=="face"||initialFaceCapture.faceAgeGate===faceAgeGateVersion&&facePhotoAllowed(initialFaceCapture.faceAudience))?initialFaceCapture:null;
  const restored=useRef(Boolean(remembered)).current;
  const [faceAudience,setFaceAudience]=useState(()=>remembered?.faceAudience??(faceAgeApproved?"adult":""));
  const [faceStage,setFaceStage]=useState(()=>adultFaceConsultationStage(remembered?.faceExampleStage??initialFaceStage));
  const [selection,setSelection]=useState({});
  const [portraitConsent,setPortraitConsent]=useState(Boolean(remembered?.portraitConsent));
  const portraitFrameRef=useRef(remembered?.portraitImage??null);
  const expiresFace=useRef(remembered?.expiresAt??0);
  const portraitCheck=import.meta.env.DEV&&kind==="face"&&Boolean(equipmentPreview)
    &&new URLSearchParams(location.search).get("portraitCheck")==="1";
  const guidedFace=kind==="face"&&!preflight;
  const palmDesk=palm&&!diagnostic;
  const multiCapture=guidedFace&&!portraitCheck&&!diagnostic&&import.meta.env.DEV&&import.meta.env.VITE_FORTUNE_GUIDED_FACE_CAPTURE==="1";
  const scanRef=useRef(null);
  const [scanState,setScanState]=useState(null);
  if(multiCapture&&!scanRef.current)scanRef.current=createGuidedFaceCapture({onChange:setScanState});
  const faceTimer=useRef(null),faceCue=useRef(null),faceRetryAt=useRef(0);
  const faceVolume=useRef(captureVoiceVolume);
  useEffect(()=>{
    faceVolume.current=captureVoiceVolume;
    if(!captureVoiceVolume)faceCue.current?.stop();
  },[captureVoiceVolume]);
  function stopFaceCountdown(keepGuide=false){
    faceTimer.current?.();
    faceTimer.current=null;
    if(!keepGuide)faceCue.current?.stop();
  }
  function primeFaceCue(){
    if(!faceVolume.current)return;
    faceCue.current??=createFaceCaptureCue(()=>faceVolume.current,{recordings:true});
    faceCue.current.prime();
  }
  const design=photoDesign[kind];
  const video=useRef(null),stream=useRef(null),timer=useRef(null),startup=useRef(null);
  const tracker=useRef(null);
  const motion=useRef({bounds:null,stable:0}),burstEpoch=useRef(0);
  const [auto,setAuto]=useState(true),[capturing,setCapturing]=useState(false),[focus,setFocus]=useState(null);
  const [consent,setConsent]=useState(Boolean(remembered)),[ready,setReady]=useState(false),[image,setImage]=useState(remembered?.image??null);
  const [tracking,setTracking]=useState(false),[geometry,setGeometry]=useState(remembered?.geometry??null),[aspect,setAspect]=useState(remembered?.aspect??null);
  const [count,setCount]=useState(null),[issue,setIssue]=useState(""),[hand,setHand]=useState("right");
  const [connection,setConnection]=useState(0),[cameraFailed,setCameraFailed]=useState(false);
  const [nativeDetail,setNativeDetail]=useState(false);
  const [palmConfirmed,setPalmConfirmed]=useState(false),[palmMode,setPalmMode]=useState("landscape");
  const palmRegion=useRef(null);
  const [manualReview,setManualReview]=useState(false);
  const [deviceId,setDeviceId]=useState(kioskCameraId),[devices,setDevices]=useState([]);
  const [deviceInfo,setDeviceInfo]=useState(null),[qualityPreview,setQualityPreview]=useState("");
  useEffect(()=>{
    if(!image)return;
    const expiry=setTimeout(()=>{
      setImage(null);portraitFrameRef.current=null;setGeometry(null);setPalmConfirmed(false);
      if(guidedFace||palmDesk)setConsent(false);
      if(guidedFace)onClearFaceCapture?.();
      setIssue("촬영 확인 시간이 지나 임시 사진을 정리했습니다. 다시 촬영해 주세요.");
    },guidedFace&&expiresFace.current?Math.max(0,expiresFace.current-Date.now()):120000);
    return()=>clearTimeout(expiry);
  },[image,guidedFace,palmDesk]);
  useEffect(()=>{
    const clear=()=>{
      stopFaceCountdown();
      clearInterval(timer.current);
      setCount(null);setImage(null);portraitFrameRef.current=null;setGeometry(null);setPalmConfirmed(false);
      setConsent(false);setReady(false);scanRef.current?.clear();
    };
    const hide=()=>{if(document.hidden)clear();};
    document.addEventListener("visibilitychange",hide);
    window.addEventListener("pagehide",clear);
    return()=>{
      document.removeEventListener("visibilitychange",hide);
      window.removeEventListener("pagehide",clear);
      faceCue.current?.dispose();faceCue.current=null;
    };
  },[]);
  useEffect(()=>{
    if(!consent||kind==="face"&&!preflight&&!diagnostic&&!portraitCheck&&!facePhotoAllowed(faceAudience)||restored&&connection===0)return;
    let active=true;
    function disconnect(){
      stopFaceCountdown();
      active=false;
      burstEpoch.current++;
      clearInterval(timer.current);
      timer.current=null;
      clearTimeout(startup.current);
      stopKioskCamera(stream.current);
      stream.current=null;
      if(video.current)video.current.srcObject=null;
    }
    function failed(message){
      if(!active)return;
      disconnect();
      setCapturing(false);setReady(false);setTracking(false);setCount(null);setGeometry(null);setImage(null);portraitFrameRef.current=null;setPalmConfirmed(false);
      scanRef.current?.clear();setCameraFailed(true);setIssue(message);onFault?.();
    }
    startup.current=setTimeout(()=>failed("카메라 영상을 받지 못했습니다. USB 연결과 카메라 권한을 확인해 주세요."),25000);
    (async()=>{
      try{
        const media=await openKioskCamera(deviceId,{width:1920,height:1080});
        if(!active){stopKioskCamera(media);return;}
        if(!video.current){stopKioskCamera(media);return;}
        stream.current=media;video.current.srcObject=media;
        const input=media.getVideoTracks()[0];
        setFocus(focusSupport(input));
        if(focusSupport(input).modes.includes("continuous")){
          void applyCameraFocus(input,"continuous").then(()=>{if(active)setFocus(focusSupport(input));}).catch(()=>{});
        }
        if(equipmentPreview){
          const caps=input?.getCapabilities?.();
          setDeviceInfo({name:input?.label,max:caps?.width?.max&&caps?.height?.max?`${caps.width.max} × ${caps.height.max}`:null});
          void navigator.mediaDevices.enumerateDevices?.()
            .then(list=>{if(active)setDevices(list.filter(item=>item.kind==="videoinput"&&item.deviceId));}).catch(()=>{});
        }
        media.getVideoTracks().forEach(track=>track.addEventListener("ended",()=>failed("카메라 연결이 끊겼습니다. 연결한 뒤 다시 시작해 주세요."),{once:true}));
      }catch(error){failed(cameraProblem(error));}
    })();
    function clearCapture(){
      disconnect();
      setCapturing(false);setConsent(false);setImage(null);portraitFrameRef.current=null;setGeometry(null);setReady(false);setCount(null);setIssue("");setCameraFailed(false);
      setPalmConfirmed(false);
    }
    function suspendCapture(){
      if(document.hidden)clearCapture();
    }
    window.addEventListener("pagehide",clearCapture);
    document.addEventListener("visibilitychange",suspendCapture);
    return()=>{
      window.removeEventListener("pagehide",clearCapture);
      document.removeEventListener("visibilitychange",suspendCapture);
      disconnect();
    };
  },[consent,connection,deviceId,kind]);
  useEffect(()=>{
    if(!ready)return;
    let active=true;
    void openPhotoTracker(kind,multiCapture?{maxTurn:guidedTurnLimit}:undefined).then(detector=>{
      if(!active){detector.close();return;}
      tracker.current=detector;setTracking(true);
    }).catch(()=>{if(active)setIssue("촬영 위치 확인 기능을 불러오지 못했습니다. 직원에게 알려 주세요.");});
    return()=>{active=false;tracker.current?.close();tracker.current=null;setTracking(false);};
  },[preflight,ready,kind]);
  function frame(size){
    const input=video.current;
    if(!input?.videoWidth)return;
    const canvas=document.createElement("canvas");
    const {x,y,width,height}=palmViewRegion(input.videoWidth,input.videoHeight,palmDesk?palmMode:null);
    const scale=Math.min(1,size/Math.max(width,height));
    canvas.width=Math.round(width*scale);canvas.height=Math.round(height*scale);
    canvas.getContext("2d").drawImage(input,x,y,width,height,0,0,canvas.width,canvas.height);
    return canvas;
  }
  function evaluateQuality(canvas,measured){
    const sample=palm?palmCheckCanvas(canvas,720):canvas;
    try{return measurePhoto(sample,measured.detailBounds??measured.bounds,palm);}
    finally{if(sample!==canvas)sample.width=0;}
  }
  function detectPalmAtPreviewSize(canvas){
    if(!tracker.current)return null;
    const sample=palmCheckCanvas(canvas,1024);
    try{return tracker.current.detect(sample,hand);}
    finally{if(sample!==canvas)sample.width=0;}
  }
  useEffect(()=>{
    if(multiCapture||preflight||!tracking||!ready||image||capturing||count!==null)return;
    motion.current={bounds:null,stable:0};
    const interval=setInterval(()=>{
      if((guidedFace||palm)&&performance.now()<faceRetryAt.current)return;
      if(guidedFace&&faceCue.current?.preparing())return;
      const canvas=frame(palm?1024:512);
      if(!canvas)return;
      if(!tracker.current){canvas.width=0;return;}
      try{
        const measured=tracker.current.detect(canvas,hand);
        setGeometry(measured);
        const bounds=palm?palmAutoAnchor(measured):measured.bounds;
        const quality=bounds?evaluateQuality(canvas,measured):null;
        const blocked=palm?palmExposureBlocked(quality):Boolean(quality?.message);
        const shift=palm?palmDisplacement(motion.current.bounds,bounds):frameMovement(motion.current.bounds,bounds);
        const steady=!measured.error&&Boolean(bounds)&&!blocked&&shift<(palm ? .048 : .025);
        const stable=steady?motion.current.stable+1:0;
        motion.current={bounds,stable};
        setQualityPreview(blocked?quality.message:!steady&&bounds?(palm?"손바닥을 잠깐 그대로 유지해 주세요.":"화면을 보고 얼굴을 잠깐 그대로 유지해 주세요."):
          palm&&quality?.issue==="soft"?"손바닥이 안정되면 선명한 사진을 골라 먼저 보여 드릴게요.":"");
        if((guidedFace||auto)&&stable>=(palm?palmStableReads(quality):3)&&(!palm||nativeDetail)){
          clearInterval(interval);
          if(guidedFace||palm)guardedCountdown(bounds);
          else countdown();
        }
      }catch{setGeometry({error:"촬영 위치를 확인하지 못했습니다."});}
      finally{canvas.width=0;}
    },350);
    return()=>clearInterval(interval);
  },[preflight,tracking,ready,image,hand,auto,capturing,count,nativeDetail,palm,guidedFace,palmMode]);
  useEffect(()=>{
    if(!multiCapture||!tracking||!ready||image)return;
    const capture=scanRef.current;
    if(capture.snapshot().phase==="idle")capture.start(performance.now());
    let previousMediaTime=-1;
    const job=setInterval(()=>{
      const now=performance.now(), v=video.current;
      capture.tick(now);
      if(!["capture","retry"].includes(capture.snapshot().phase)||!v||v.currentTime===previousMediaTime)return;
      const canvas=frame(512);
      if(!canvas)return;
      previousMediaTime=v.currentTime;
      try {
        const measured=tracker.current?.detect(canvas,hand);
        if(!measured){setGeometry(null);return;}
        setGeometry(measured);
        const quality=measured.bounds&&!measured.error?evaluateQuality(canvas,measured):null;
        setQualityPreview(quality?.issue==="soft"?"초점이 맞도록 지금 자세로 잠깐 멈춰 주세요.":quality?.message||"");
        capture.feed({...measured,qualityOk:Boolean(quality&&!quality.issue)},now,()=>{
          const crisp=frame(960);
          if(!crisp)return null;
          const primary=makeAnalysisFrameFromPortrait(crisp,photoImageBounds.face);
          try {
            const jpg=encodeCandidate(primary);
            return jpg.length<=85000?{image:jpg,aspect:primary.width/primary.height,geometry:measured}:null;
          }finally{primary.width=0;crisp.width=0;}
        });
      }catch{setQualityPreview("얼굴 위치를 확인하지 못했어요. 카메라를 바라봐 주세요.");}
      finally{canvas.width=0;}
    },160);
    return()=>clearInterval(job);
  },[multiCapture,tracking,ready,image,hand,connection]);
  useEffect(()=>{
    if(!multiCapture||!["done","done-front"].includes(scanState?.phase)||image)return;
    const chosen=scanRef.current.images().front;
    if(!chosen)return;
    expiresFace.current=Date.now()+120000;
    portraitFrameRef.current=offerKioskPortrait?chosen.image:null;
    setImage(chosen.image);setAspect(chosen.aspect);setGeometry(chosen.geometry);setIssue("");setQualityPreview("");
    scanRef.current.clear();
    stopKioskCamera(stream.current);stream.current=null;
    if(video.current)video.current.srcObject=null;
    setReady(false);
  },[multiCapture,scanState?.phase,image]);
  function makeAnalysisFrameFromPortrait(source,size){
    if(!source)return null;
    const canvas=document.createElement("canvas");
    const scale=Math.min(1,size/Math.max(source.width,source.height));
    canvas.width=Math.round(source.width*scale);canvas.height=Math.round(source.height*scale);
    canvas.getContext("2d").drawImage(source,0,0,canvas.width,canvas.height);
    return canvas;
  }
  function encodeCandidate(candidate){
    const levels=palm?[.84,.76,.68,.60]:[.82,.72,.62,.54];
    let image;
    for(const compression of levels){
      image=candidate.toDataURL("image/jpeg",compression);
      if(image.length<=85000)break;
    }
    if(palm&&image.length>85000){
      const compact=palmCheckCanvas(candidate,720);
      try{if(compact!==candidate)image=compact.toDataURL("image/jpeg",.65);}
      finally{if(compact!==candidate)compact.width=0;}
    }
    return image;
  }
  async function take(manual=false){
    if(document.hidden)return;
    if(palm&&!manual&&!palmCaptureHasDetail(video.current?.videoWidth??0,video.current?.videoHeight??0)){
      setIssue("손바닥 주름이 선명하도록 더 높은 해상도의 카메라로 전환해 주세요.");return;
    }
    const epoch=++burstEpoch.current;
    const visibilityGate=guardVisibleCapture();
    const currentBurst=()=>epoch===burstEpoch.current&&visibilityGate.active();
    let best=null,fallback=null,lastIssue="촬영 대상을 안내선 안에 맞춰 주세요.";
    setCapturing(true);
    try{
      for(let i=0;i<4;i++){
        if(i)await new Promise(resolve=>setTimeout(resolve,115));
        if(!currentBurst())return;
        // The larger frame exists only for drawing on this PC.
        const portraitFrame=kind==="face"?frame(1280):null;
        const canvas=portraitFrame?makeAnalysisFrameFromPortrait(portraitFrame,photoImageBounds.face):frame(palm?1440:photoImageBounds.face);
        if(!canvas||(!tracker.current&&!manual)){
          if(canvas)canvas.width=0;
          if(portraitFrame)portraitFrame.width=0;
          break;
        }
        try{
          let measured;
          try{measured=palm?detectPalmAtPreviewSize(canvas):tracker.current.detect(canvas,hand);}
          catch(error){if(!manual)throw error;}
          const aligned=Boolean(measured?.bounds&&!measured.error);
          const cropPose=aligned?measured:manual&&palm?measured?.reviewPose:null;
          if(!aligned){
            lastIssue=measured?.error||lastIssue;
            if(!manual||best||fallback)continue;
          }
          const quality=aligned?evaluateQuality(canvas,measured):{score:0,message:""};
          if((palm?palmExposureBlocked(quality):quality.message)&&!manual){lastIssue=quality.message;continue;}
          if(best&&aligned&&best.score>=quality.score)continue;
          const candidate=palm?(cropPose?palmCrop(canvas,cropPose.bounds,photoImageBounds.palm,cropPose.palmPose):
            palmCheckCanvas(canvas,photoImageBounds.palm)):canvas;
          const aspect=candidate.width/candidate.height;
          let image;
          try{
            if(palm)image=encodeCandidate(candidate);
            else {
              for(const size of [photoImageBounds.face,768,640,512]){
                const still=makeAnalysisFrameFromPortrait(portraitFrame,size);
                try { image=still.toDataURL("image/jpeg",.84); }
                finally { still.width=0; }
                if(image.length<=85000)break;
              }
              if(image.length>85000){
                const compact=makeAnalysisFrameFromPortrait(portraitFrame,512);
                try{image=encodeCandidate(compact);}finally{compact.width=0;}
              }
            }
          }finally{if(candidate!==canvas)candidate.width=0;}
          if(image.length<=85000){
            let localDrawingFrame=null;
            if(portraitFrame)try{
              const data=portraitFrame.toDataURL("image/jpeg",.9);
              if(data.length<=520000)localDrawingFrame=data;
            }catch{}
            const region=palm&&cropPose?palmSkinRegion(cropPose.palmPose,canvas.width,canvas.height,photoImageBounds.palm):null;
            const result={image,score:quality.score,aspect,geometry:palm?null:measured,localDrawingFrame,region};
            if(aligned)best=result;
            else fallback=result;
          }
          else lastIssue="사진 용량이 큽니다. 배경을 단순하게 하고 다시 촬영해 주세요.";
        }catch{lastIssue="특징점을 확인하지 못했습니다. 다시 촬영해 주세요.";}
        finally{canvas.width=0;if(portraitFrame)portraitFrame.width=0;}
      }
      if(!currentBurst())return;
      best??=fallback;
      if(best){
        if(kind==="face"&&best.geometry){
          const drawing=await drawFacePortraitWash(best.localDrawingFrame??best.image,best.geometry,best.aspect);
          if(!currentBurst())return;
          if(drawing)best.geometry={...best.geometry,faceWash:drawing};
        }
        portraitFrameRef.current=kind==="face"&&offerKioskPortrait?best.localDrawingFrame??best.image:null;
        if(guidedFace)expiresFace.current=Date.now()+120000;
        palmRegion.current=best.region;
        setManualReview(manual);
        setIssue("");setGeometry(best.geometry);setAspect(best.aspect);setImage(best.image);
        if(guidedFace||palmDesk){
          stopKioskCamera(stream.current);stream.current=null;
          if(video.current)video.current.srcObject=null;
          setReady(false);
        }
      }else if(guidedFace||palm){
        faceRetryAt.current=performance.now()+800;
        setIssue(lastIssue+(auto||guidedFace?" 위치와 초점이 맞으면 다시 자동으로 촬영합니다.":""));
      }else{setIssue(lastIssue);setAuto(false);}
    }finally{visibilityGate.dispose();if(epoch===burstEpoch.current)setCapturing(false);}
  }
  function guardedCountdown(origin){
    if(document.hidden||!origin||count!==null||capturing||faceTimer.current)return;
    setIssue("");setQualityPreview("");
    faceCue.current??=createFaceCaptureCue(()=>faceVolume.current,{recordings:true});
    let reason="",misses=0;
    faceTimer.current=startFaceCaptureCountdown({
      prepareMs:3200,prepareMissTolerance:guidedFace?3:0,
      preparing:()=>guidedFace&&faceCue.current?.preparing(),
      isStable:()=>{
        reason="";
        const canvas=frame(palm?1024:512);
        if(!canvas)return false;
        try{
          if(!tracker.current)return false;
          const measured=tracker.current.detect(canvas,hand);
          setGeometry(measured);
          const bounds=palm?palmAutoAnchor(measured):measured.bounds;
          const shift=palm?palmDisplacement(origin,bounds):frameMovement(origin,bounds);
          reason=measured.error||(!bounds||shift>=(palm ? .095 : .055)
            ?(palm?"손이 움직였습니다. 안내 영역에 다시 맞춰 주세요.":"얼굴 위치가 바뀌어 촬영을 멈췄습니다. 안내선에 맞춰 주세요.")
            // Momentary blur during the palm countdown is not a pose loss.
            // The four final frames still have to pass the same focus check.
            :palm?"":evaluateQuality(canvas,measured).message);
          if(!reason){misses=0;return true;}
          return palm&&++misses<2;
        }finally{canvas.width=0;}
      },
      onStep:step=>{setCount(step);faceCue.current?.play(step);},
      onCancel:()=>{
        stopFaceCountdown(guidedFace&&!!reason&&!document.hidden&&faceCue.current?.preparing());setCount(null);
        faceRetryAt.current=performance.now()+(guidedFace?1200:500);
        setQualityPreview(reason||(palm?"손을 다시 안내 영역에 맞춰 주세요.":"얼굴 위치가 바뀌어 촬영을 멈췄습니다. 안내선에 맞춰 주세요."));
      },
      onCapture:()=>{stopFaceCountdown();setCount(null);void take();}
    });
  }
  function takePalmManually(){
    if(!palm||!ready||image||capturing||busy||!stream.current)return;
    stopFaceCountdown();
    setCount(null);setQualityPreview("");setIssue("");
    void take(true);
  }
  function countdown(){
    if(document.hidden||count!==null||capturing||timer.current!==null||faceTimer.current)return;
    primeFaceCue();
    faceTimer.current=startFaceCaptureCountdown({
      prepareMs:3200,
      preparing:()=>kind==="face"&&faceCue.current?.preparing(),
      isStable:()=>Boolean(stream.current)&&!document.hidden,
      onStep:step=>{setCount(step);faceCue.current?.play(step);},
      onCancel:()=>{stopFaceCountdown();setCount(null);},
      onCapture:()=>{stopFaceCountdown();setCount(null);void take();}
    });
  }
  function retake(){
    stopFaceCountdown();
    setSelection({});
    palmRegion.current=null;setManualReview(false);scanRef.current?.clear();
    setImage(null);portraitFrameRef.current=null;setGeometry(null);setIssue("");setPalmConfirmed(false);
    if(guidedFace||palmDesk){
      if(guidedFace)onClearFaceCapture?.();
      faceRetryAt.current=0;
      setQualityPreview("");
      if(!stream.current){setReady(false);setConnection(value=>value+1);}
    }else setAspect(video.current?.videoWidth/video.current?.videoHeight||null);
  }
  async function changeFocus(mode,value){
    const track=stream.current?.getVideoTracks()[0];
    try{
      const applied=await applyCameraFocus(track,mode,value);
      setFocus(focusSupport(track));
      if(!applied)setIssue("초점 설정을 적용하지 못했습니다. 거리를 조금 바꾼 뒤 잠시 멈춰 주세요.");
    }catch{setIssue("이 장치에서 초점 설정을 적용하지 못했습니다.");}
  }
  const kioskPortraitOffered=kind==="face"&&offerKioskPortrait&&Boolean(onSubmit)&&!preflight&&!diagnostic&&!portraitCheck;
  const kioskPortraitInput=()=>kioskPortraitOffered&&portraitConsent?
    {portraitConsent:true,portraitImage:portraitFrameRef.current||image}:{};
  const analysisIssue=liveTest&&!portraitCheck?photoReadinessIssue(readiness):"";
  const sampleAction=onExample&&!consent?<div className="photo-example-action">
    <p>사진을 찍지 않고 가상 사례의 결과를 볼 수 있어요.</p>
    <button type="button" className="photo-secondary" onClick={onExample} disabled={busy}>촬영 없이 예시 풀이 열기</button>
  </div>:null;
  if(palmDesk){
    const camera=<video ref={video} autoPlay muted playsInline hidden={Boolean(image)} onPlaying={event=>{
      const {videoWidth,videoHeight}=event.currentTarget;
      if(!stream.current||!videoWidth||!videoHeight)return;
      clearTimeout(startup.current);
      setReady(true);setAspect(videoWidth/videoHeight);setNativeDetail(palmCaptureHasDetail(videoWidth,videoHeight));
    }}/>;
    return <PhotoStage kind="palm" captureFocus>
      <PalmCaptureView {...{consent,ready,tracking,cameraFailed,image,aspect,geometry,count,capturing,busy,issue,error,
        hand,palmMode,palmConfirmed,manualReview,nativeDetail,fieldCheck,preflight,camera,onBack}} quality={qualityPreview} sampleAction={sampleAction} rehearsalExample={Boolean(onExample)}
        readinessText={photoReadinessText[analysisIssue]} canAnalyze={!analysisIssue}
        onChooseHand={value=>{setHand(value);setGeometry(null);setQualityPreview("");setIssue("");}}
        onChooseMode={value=>{
          if(capturing||count!==null||image||value===palmMode)return;
          motion.current={bounds:null,stable:0};faceRetryAt.current=0;
          setPalmMode(value);setGeometry(null);setQualityPreview("");setIssue("");
        }}
        onConfirm={setPalmConfirmed}
        onStartCamera={()=>{primeFaceCue();setIssue("");setCameraFailed(false);setConsent(true);}}
        onReconnect={()=>{primeFaceCue();setCameraFailed(false);setIssue("");setConnection(value=>value+1);}}
        onManual={takePalmManually} onRetake={retake} onContinue={onContinue}
        onAnalyze={onSubmit?()=>{if(image&&palmConfirmed&&!analysisIssue&&!busy)onSubmit({image,hand,consent:true},null,{image,aspect,region:palmRegion.current});}:undefined}/>
    </PhotoStage>;
  }
  if(guidedFace&&!portraitCheck){
    const camera=<video ref={video} autoPlay muted playsInline hidden={Boolean(image)} onPlaying={event=>{
      const input=event.currentTarget;
      if(!stream.current||!input.videoWidth||!input.videoHeight)return;
      clearTimeout(startup.current);
      setReady(true);setAspect(input.videoWidth/input.videoHeight);
    }}/>;
    return <PhotoStage kind="face" captureFocus>
      <FaceCaptureView consent={consent} ready={ready} cameraFailed={cameraFailed} tracking={tracking} image={image} aspect={aspect} geometry={geometry}
        count={count} capturing={capturing} busy={busy} issue={issue} error={error} quality={qualityPreview} diagnostic={diagnostic}
        readinessText={photoReadinessText[analysisIssue]} canAnalyze={!analysisIssue} portraitOffered={kioskPortraitOffered} sampleAction={sampleAction} rehearsalExample={Boolean(onExample)}
        faceAudience={faceAudience} ageGate={!diagnostic} setFaceAudience={(value,stage)=>{setSelection({});setFaceStage(adultFaceConsultationStage(stage));setFaceAudience(value);}} offerFaceTransform={offerFaceTransform} transformPanel={transformPanel} transformReason={transformReason} onTransformRetry={onTransformRetry} faceTransform={selection.generation===expiresFace.current?selection.value:null} onFaceTransform={value=>setSelection({generation:expiresFace.current,value})}
        portraitConsent={portraitConsent} setPortraitConsent={setPortraitConsent} camera={camera} fieldCheck={fieldCheck} restored={restored&&connection===0}
        multiCapture={multiCapture} guidePhase={scanState?.phase} guidePanel={multiCapture&&scanState&&!image&&scanState.phase!=="idle"?<FaceGuidedProgress state={scanState}
          onNext={()=>scanRef.current.next()} onRetry={()=>scanRef.current.retry(performance.now())}
          onFrontOnly={()=>scanRef.current.frontOnly()} onRestart={()=>scanRef.current.start(performance.now())}/>:null}
        onStartCamera={()=>{if(!diagnostic&&!facePhotoAllowed(faceAudience))return;primeFaceCue();if(restored&&connection===0)setConnection(value=>value+1);setIssue("");setCameraFailed(false);setConsent(true);}}
        onReconnect={()=>{primeFaceCue();setCameraFailed(false);setIssue("");setConnection(value=>value+1);}}
        onAnalyze={onSubmit?()=>{
          if(!image||analysisIssue||Date.now()>=expiresFace.current||!facePhotoAllowed(faceAudience))return;
          const transformation=faceTransformInput({...((selection.generation===expiresFace.current&&selection.value)||{}),available:offerFaceTransform&&faceAudience==="adult",kind});
          const extra=transformation?{}:kioskPortraitInput();
          const stage=faceStage?{faceExampleStage:faceStage}:{};
          const input={image,hand,consent:true,faceAudience,faceAgeGate:faceAgeGateVersion,...stage,...extra};
          onSubmit(input,makeFacePortrait(geometry,aspect),{image,geometry,aspect,expiresAt:expiresFace.current,faceAudience,faceAgeGate:faceAgeGateVersion,...stage,...extra},transformation);
        }:undefined} onRetake={retake} onBack={onBack}/>
    </PhotoStage>;
  }
  return <PhotoStage kind={kind}>
    <section className="photo-capture-panel">
    <p className="photo-kicker">{design.english}</p><h1>{design.capture}</h1>
    <p>{design.guide}</p>
    {sampleAction}
    {portraitCheck&&<p role="status">무료 선화 점검 · 촬영과 선화 변환은 이 PC에서만 진행하며 사진을 전송하지 않습니다.</p>}
    {liveTest&&!portraitCheck&&<p role="status">{photoReadinessText[analysisIssue]??"사진을 확인하고 동의하면 분석을 시작합니다."}</p>}
    {diagnostic&&readiness?.version&&<p>API {readiness.version} · {readiness.model??"모델 미설정"} · 이미지 {readiness.maxImageTokens??"—"} · 출력 {readiness.maxOutputTokens??"—"} 토큰</p>}
    {equipmentPreview&&consent&&<>
      <label>촬영 장치 <select aria-label="촬영 장치" value={deviceId} disabled={Boolean(image)||busy||count!==null}
        onChange={event=>{setReady(false);setGeometry(null);setQualityPreview("");setDeviceInfo(null);setCameraFailed(false);setIssue("");setDeviceId(event.target.value);}}>
        <option value="">시스템 기본 카메라</option>
        {deviceId&&!devices.some(item=>item.deviceId===deviceId)&&<option value={deviceId}>선택된 카메라</option>}
        {devices.map((item,index)=><option key={item.deviceId} value={item.deviceId}>{item.label||`USB 카메라 ${index+1}`}</option>)}
      </select></label>
      {ready&&<p role="status">{deviceInfo?.name||"카메라"} · 수신 {video.current?.videoWidth} × {video.current?.videoHeight}
        {deviceInfo?.max&&` · 장치 보고 최대 ${deviceInfo.max}`}</p>}
      {diagnostic&&ready&&<p>초점 모드 {focus?.modes.join(", ")||"제어 미지원"} · 현재 {focus?.current||"미보고"} · 거리 제어 {focus?.distance?"지원":"미지원"}</p>}
      {diagnostic&&ready&&focus?.modes.includes("continuous")&&<button className="photo-secondary" onClick={()=>void changeFocus("continuous")}>자동 초점</button>}
      {diagnostic&&ready&&focus?.modes.includes("manual")&&focus.distance&&<label>수동 초점 거리<input type="range" min={focus.distance.min} max={focus.distance.max} step={focus.distance.step||"any"} defaultValue={focus.value??focus.distance.min} onChange={event=>void changeFocus("manual",Number(event.target.value))}/></label>}
    </>}
    {palm&&!preflight&&<fieldset className="photo-hand">
      <legend>촬영할 손</legend>
      {["left","right"].map(value=><button key={value} type="button" className="photo-secondary"
        aria-pressed={hand===value} disabled={Boolean(image)||count!==null} onClick={()=>{setHand(value);setGeometry(null);setIssue("");}}>
        {value==="left"?"왼손":"오른손"}
      </button>)}
    </fieldset>}
    {!consent?<div aria-label="촬영 개인정보 보호 동의">
      <PhotoPrivacy diagnostic={diagnostic||Boolean(onExample)}/>
      {kioskPortraitOffered&&<label className="photo-detail-confirm"><input type="checkbox" checked={portraitConsent} onChange={event=>setPortraitConsent(event.target.checked)}/> AI 기념 초상 받기 · 선택 시 같은 촬영 사진을 초상 제작용으로 Google Gemini API에 추가 전송합니다. 선택하지 않아도 상담은 그대로 받을 수 있습니다.</label>}
      <ul className="photo-capture-tips">{design.instruction.map(tip=><li key={tip}>{tip}</li>)}</ul>
      <div className="photo-frame photo-guide-preview" data-palm={palm} aria-hidden="true"><div className="photo-guide"/></div>
      <p>얼굴과 손의 특징은 전통문화를 알아보는 오락용 콘텐츠에 쓰입니다.</p>
      <button className="photo-primary" onClick={()=>{setIssue("");setCameraFailed(false);setConsent(true);}}>동의하고 카메라 켜기</button></div>:<>
      {guidedFace&&ready&&!image&&count===null&&!capturing&&<p>안내선에 얼굴을 맞춰 주세요. 위치와 초점이 맞으면 자동으로 촬영합니다.</p>}
      {count==="prepare"&&<p role="status">{faceCapturePrompt} 정면을 보고 잠시 멈춰 주세요.</p>}
      {!guidedFace&&!preflight&&ready&&!image&&<label><input type="checkbox" checked={auto} disabled={count!==null||capturing} onChange={event=>setAuto(event.target.checked)}/> 위치와 초점이 안정되면 자동 촬영</label>}
      {!image&&qualityPreview&&<p role="status">{qualityPreview}</p>}
      {capturing&&<p role="status">가장 선명한 사진을 고르고 있습니다.</p>}
      {palm&&ready&&!nativeDetail&&<p role="status">손바닥의 주름이 보이도록 카메라를 HD 해상도로 전환해 주세요.</p>}
      {portraitCheck&&image&&<LocalFacePortraitCheck image={image} portrait={makeFacePortrait(geometry,aspect)}/>}
      <div className="photo-frame" style={{aspectRatio:aspect??"4/3",display:portraitCheck&&image?"none":undefined}} data-palm={palm}>
        <video ref={video} autoPlay muted playsInline onPlaying={event=>{
          const {videoWidth,videoHeight}=event.currentTarget;
          if(!stream.current||!videoWidth||!videoHeight)return;
          clearTimeout(startup.current);
          setReady(true);setAspect(videoWidth/videoHeight);setNativeDetail(palmCaptureHasDetail(videoWidth,videoHeight));
        }} hidden={Boolean(image)}/>
        {image?<img src={image} alt="분석 전 사진 확인"/>:palm&&ready?<PalmSensor geometry={geometry}
          phase={count!==null||capturing?"lock":geometry?.bounds?"align":"seek"}/>:<div className="photo-guide" aria-hidden="true"/>}
        {!palm&&geometry?.bounds&&<PhotoGeometry geometry={geometry}/>}
        {count!==null&&count!=="prepare"&&<strong aria-live="polite">{count}</strong>}
        {busy&&<div className="photo-scan" aria-hidden="true"/>}
      </div>
      {!ready&&!cameraFailed&&(!guidedFace||!image)&&<p role="status">카메라에 연결하고 있습니다.</p>}
      {ready&&!tracking&&!issue&&<p role="status">촬영 위치 확인 기능을 준비하고 있습니다.</p>}
      {preflight?<button className="photo-primary" disabled={!ready||!tracking||palm&&!nativeDetail} onClick={onContinue}>카메라 확인 · 결제로 이동</button>:
        image?<>{diagnostic&&<p role="status">{palm?"손가락과 손목 위치를 확인했습니다. 사진에서 손금이 선명한지 살펴봐 주세요.":"얼굴 윤곽과 주요 위치를 기기에서 확인했습니다."}</p>}
          {palm&&onSubmit&&<label className="photo-detail-confirm"><input type="checkbox" checked={palmConfirmed}
            onChange={event=>setPalmConfirmed(event.target.checked)}/> 사진에서 손바닥의 주름이 선명하게 보입니다.</label>}
          {!portraitCheck&&onSubmit&&<button type="button" className="photo-primary" disabled={busy||palm&&!palmConfirmed||Boolean(analysisIssue)}
            onClick={()=>{
              if(!portraitCheck)onSubmit({image,hand,consent:true,...kioskPortraitInput()},kind==="face"?makeFacePortrait(geometry,aspect):null);
              setImage(null);portraitFrameRef.current=null;setGeometry(null);setPalmConfirmed(false);
            }}>동의하고 분석 시작</button>}
          <button className="photo-secondary" disabled={busy} onClick={retake}>다시 촬영</button></>:
          guidedFace?null:<button className="photo-primary" disabled={palm?(!ready||capturing||busy):(!ready||!tracking||capturing||count!==null||!geometry?.bounds)} onClick={palm?takePalmManually:countdown}>직접 촬영</button>}
    </>}
    {(issue||error)&&<p role="alert">{issue||error}</p>}
    {consent&&cameraFailed&&<button className="photo-secondary" disabled={busy} onClick={()=>{setCameraFailed(false);setIssue("");setConnection(value=>value+1);}}>카메라 다시 연결</button>}
    {!preflight&&!image&&!issue&&geometry?.error&&<p role="status">{geometry.error}</p>}
    <div className="photo-actions">
      {!guidedFace&&onSample&&<a className="photo-secondary" href={`/preview/${kind}/live`}>실제 촬영 및 수동 분석으로</a>}
      {!guidedFace&&onSample&&<button type="button" className="photo-primary" onClick={onSample}>촬영 없이 샘플 결과 보기</button>}
      <button className="photo-secondary" disabled={busy} onClick={onBack}>{guidedFace?"상품 선택으로 돌아가기":onSample||preflight?"입장 화면으로":diagnostic?"사진을 지우고 장비 점검으로 돌아가기":"동의하지 않고 나가기"}</button>
    </div>
    </section>
  </PhotoStage>;
}

function LocalFacePortraitCheck({image,portrait}){
  const [proof,setProof]=useState("woodcut");
  const grid={display:"grid",gridTemplateColumns:"repeat(auto-fit,minmax(min(100%, 250px),1fr))",gap:"16px",margin:"1rem 0"};
  const pane={margin:0,border:"1px solid #d8ab7750",borderRadius:16,padding:"14px",background:"#18141a"};
  const frame={height:"min(42vh, 360px)",display:"grid",placeItems:"center"};
  const caption={color:"#edce9e",margin:"0 0 .5rem"};
  return <section aria-label="촬영한 사진과 R3 선화 비교" style={grid}>
    <figure style={pane}>
      <figcaption style={caption}>촬영 원본</figcaption>
      <div style={frame}><img src={image} alt="이 PC에서 방금 촬영한 비교용 사진"
        style={{display:"block",maxWidth:"100%",width:"auto",height:"auto",maxHeight:"100%",objectFit:"contain"}}/></div>
    </figure>
    <figure style={pane} className="fortune-portrait-d2-pane">
      <figcaption style={caption}>촬영한 얼굴의 흑백 초상 · D2</figcaption>
      <div className="fortune-portrait-proof-tabs" aria-label="초상 미리보기 방식">
        <button type="button" className="photo-secondary" aria-pressed={proof==="woodcut"} onClick={()=>setProof("woodcut")}>흑백 판화</button>
        <button type="button" className="photo-secondary" aria-pressed={proof==="ink"} onClick={()=>setProof("ink")}>영수증 폭 미리보기</button>
      </div>
      <div style={frame}>{portrait?<SessionFacePortrait portrait={portrait} proof={proof}/>:<p role="status">얼굴 윤곽을 충분히 확인하지 못했어요. 정면을 보고 다시 촬영해 주세요.</p>}</div>
    </figure>
  </section>;
}

export function PhotoGeometry({geometry}){
  return <svg className="photo-geometry" viewBox="0 0 1 1" preserveAspectRatio="none" aria-hidden="true">
    {geometry.paths.map((path,i)=><polyline key={i} points={path.map(({x,y})=>x+","+y).join(" ")} />)}
    {geometry.markers.map(({x,y},i)=><circle key={i} cx={x} cy={y} r=".009"/>)}
  </svg>;
}
