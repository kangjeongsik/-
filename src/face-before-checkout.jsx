import React,{useRef,useState,useLayoutEffect} from "react";
import {FaceAgeForm} from "./face-age-form.jsx";
import {localPreview} from "./face-local-preview.js";

export function FaceBeforeCheckout({onAdult,onBack}){
  const [stage,setStage]=useState("");
  const [status,setStatus]=useState({phase:"off",message:""});
  const [verified,verify]=useState(false);
  const video=useRef(null),session=useRef(null);
  function stop(){session.current?.dispose();session.current=null;}
  useLayoutEffect(()=>stop,[]);
  if(!stage)return <FaceAgeForm onAdult={setStage} onBack={onBack}/>;
  function show(phase,message){
    if(phase!=="ready")verify(false);
    setStatus({phase,message});
  }
  function start(){
    stop();
    session.current=localPreview(video.current,show);
  }
  const active=status.phase!=="off",ready=status.phase==="ready";
  return <section className="face-capture-audience face-age-form" aria-label="무료 카메라 점검">
    <strong>접수 전 무료 카메라 점검</strong>
    <small>본인만 화면에 들어오세요. 이 기기에서만 정면·밝기·초점을 확인합니다. 영상과 특징을 저장하거나 전송하지 않습니다. 실제 분석은 접수 후 별도 동의하고 다시 촬영합니다.</small>
    <video ref={video} muted playsInline hidden={!active} style={{width:"100%",maxHeight:"28dvh",transform:"scaleX(-1)"}}/>
    <div role="status">{status.message}</div>
    {active&&<small>빛을 얼굴 앞에서 고르게 비추고 눈높이를 렌즈에 맞춰 주세요. 실제 분석 결과는 달라질 수 있습니다.</small>}
    {ready&&<label><input type="checkbox" checked={verified} onChange={event=>verify(event.target.checked)}/> 눈·코·턱을 가리지 않고 정면을 보았습니다.</label>}
    <div className="face-age-actions">
      {!active?<button type="button" className="photo-primary" onClick={start}>동의하고 카메라 켜기</button>:<>
        <button type="button" className="photo-primary" disabled={!ready||!verified} onClick={()=>{
          if(verified&&session.current?.confirm())onAdult(stage);
        }}>접수 안내 보기</button>
        <button type="button" className="photo-secondary" onClick={()=>{stop();show("off","무료로 다시 점검할 수 있습니다.");}}>다시 촬영</button>
      </>}
      <button type="button" className="photo-secondary" onClick={()=>{stop();onBack();}}>취소하고 돌아가기</button>
    </div>
  </section>;
}
