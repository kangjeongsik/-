import React,{useEffect,useRef,useState} from "react";
import {cameraProblem,kioskCameraId,openKioskCamera,saveKioskCamera,stopKioskCamera} from "./kiosk-devices.js";
import {PhotoCapture} from "./photo-capture.jsx";

export default function EquipmentCheck({api,pin,paymentStatus}){
  const [cameraId,setCameraId]=useState(kioskCameraId),[devices,setDevices]=useState([]);
  const [camera,setCamera]=useState("미확인"),[network,setNetwork]=useState("미확인");
  const [touch,setTouch]=useState(false),[volume,setVolume]=useState(.35),[audio,setAudio]=useState("idle");
  const [diagnostic,setDiagnostic]=useState(null);
  const [cameraCheck,setCameraCheck]=useState("unverified"),[networkCheck,setNetworkCheck]=useState("unverified");
  const [saveStatus,setSaveStatus]=useState(""),[saving,setSaving]=useState(false);
  const preview=useRef(null),stream=useRef(null),generation=useRef(0),speaker=useRef(null);
  function stop(){
    generation.current++;
    stopKioskCamera(stream.current);stream.current=null;
    if(preview.current)preview.current.srcObject=null;
  }
  async function enumerate(){
    if(!navigator.mediaDevices?.enumerateDevices)return;
    try{setDevices((await navigator.mediaDevices.enumerateDevices()).filter(d=>d.kind==="videoinput"&&d.deviceId));}
    catch{setDevices([]);}
  }
  useEffect(()=>{
    const hidden=()=>{
      if(!document.hidden)return;
      stop();setCamera("미리보기 종료");
    };
    void enumerate();
    navigator.mediaDevices?.addEventListener("devicechange",enumerate);
    window.addEventListener("pagehide",stop);
    document.addEventListener("visibilitychange",hidden);
    return()=>{
      navigator.mediaDevices?.removeEventListener("devicechange",enumerate);
      window.removeEventListener("pagehide",stop);
      document.removeEventListener("visibilitychange",hidden);
      stop();void speaker.current?.close().catch(()=>{});
    };
  },[]);
  async function start(){
    stop();
    const attempt=generation.current;
    setCameraCheck("unverified");
    setCamera("촬영 권한 및 장치 확인 중");
    try{
      const media=await openKioskCamera(cameraId);
      if(attempt!==generation.current){stopKioskCamera(media);return;}
      stream.current=media;preview.current.srcObject=media;
      for(const track of media.getVideoTracks())track.addEventListener("ended",()=>{
        if(attempt!==generation.current)return;
        stop();setCameraCheck("missing");setCamera("카메라 연결이 끊겼습니다.");
      },{once:true});
      await enumerate();
    }catch(error){if(attempt===generation.current){
      stop();setCameraCheck(["NotFoundError","OverconstrainedError"].includes(error.name)?"missing":"unverified");setCamera(cameraProblem(error));
    }}
  }
  async function ping(){
    setNetworkCheck("unverified");
    setNetwork("서버 응답 확인 중");
    try{
      const response=await fetch(api+"/api/health",{cache:"no-store",signal:AbortSignal.timeout(4000)});
      const health=await response.json();
      if(!response.ok||!health.ok)throw Error("unavailable");
      setNetworkCheck("reachable");setNetwork(`API 응답 · V${health.version}`);
    }catch{setNetworkCheck("unreachable");setNetwork("API 서버 응답 없음");}
  }
  async function saveChecks(){
    setSaving(true);setSaveStatus("");
    try{
      const checks={camera:cameraCheck,network:networkCheck,touch:touch?"input":"unverified",
        speaker:audio==="heard"?"heard":"unverified",payment:"unverified"};
      const response=await fetch(api+"/api/admin/equipment",{method:"POST",signal:AbortSignal.timeout(4000),
        headers:{"Content-Type":"application/json"},body:JSON.stringify({pin,checks})});
      if(!response.ok)throw Error("save failed");
      setSaveStatus("본사에 장비 점검 상태를 기록했습니다.");
    }catch{setSaveStatus("장비 점검 상태를 기록하지 못했습니다.");}
    finally{setSaving(false);}
  }
  async function tone(){
    try{
      speaker.current??=new AudioContext();
      const context=speaker.current;
      await context.resume();
      const oscillator=context.createOscillator(), level=context.createGain();
      const now=context.currentTime;
      level.gain.setValueAtTime(0,now);
      level.gain.linearRampToValueAtTime(volume*.15,now+.03);
      level.gain.linearRampToValueAtTime(0,now+.45);
      oscillator.connect(level);level.connect(context.destination);
      oscillator.onended=()=>{oscillator.disconnect();level.disconnect();};
      oscillator.start();oscillator.stop(now+.45);setAudio("played");
    }catch{setAudio("unavailable");}
  }
  if(diagnostic)return <PhotoCapture kind={diagnostic} diagnostic onBack={()=>setDiagnostic(null)}/>;
  return <details onToggle={event=>{if(!event.currentTarget.open){stop();setCamera("미확인");}}}><summary>키오스크 장비 점검</summary>
    <p>장비 점검 영상은 이 화면에서만 재생됩니다. 사진은 저장하거나 전송하지 않습니다.</p>
    <label>촬영 장치 <select value={cameraId} onChange={event=>{
      stop();setCameraCheck("unverified");const id=event.target.value;
      setCameraId(id);setCamera(saveKioskCamera(id)?"선택됨 · 미확인":"장치 선택을 저장하지 못했습니다.");
    }}>
      <option value="">시스템 기본 카메라</option>
      {cameraId&&!devices.some(device=>device.deviceId===cameraId)&&<option value={cameraId}>저장된 카메라 · 미확인</option>}
      {devices.map((device,i)=><option key={device.deviceId} value={device.deviceId}>{device.label||`USB 카메라 ${i+1}`}</option>)}
    </select></label>
    <div><button type="button" onClick={start}>카메라 시험</button>{" "}
      <button type="button" onClick={()=>{stop();setCamera("미리보기 종료");}}>미리보기 종료</button></div>
    <video ref={preview} autoPlay muted playsInline onPlaying={()=>{if(stream.current){setCameraCheck("preview");setCamera("카메라 영상 수신 중");}}} style={{width:"min(100%, 360px)",display:camera==="촬영 권한 및 장치 확인 중"||camera==="카메라 영상 수신 중"?"block":"none"}}/>
    <p role="status">카메라 · {camera}</p>
    <div>{[["face","관상"],["palm","손금"]].map(([kind,label])=><button key={kind} type="button" onClick={()=>{
      stop();setCamera("미확인");setDiagnostic(kind);
    }}>{label} 촬영 점검</button>)}</div>
    <button type="button" onPointerDown={event=>setTouch(event.pointerType==="touch")}>이 버튼을 손으로 터치</button>
    <p>터치 · {touch?"브라우저에서 터치 입력 감지":"터치 입력 미확인"}</p>
    <label>시험 음량<input type="range" min=".1" max="1" step=".05" value={volume} onChange={event=>setVolume(Number(event.target.value))}/></label>
    <button type="button" onClick={tone}>스피커 시험음 재생</button>{" "}
    {audio==="played"&&<button type="button" onClick={()=>setAudio("heard")}>소리가 들렸습니다</button>}
    <p>스피커 · {audio==="heard"?"관리자가 시험음을 확인했습니다.":audio==="unavailable"?"시험음을 재생하지 못했습니다.":"실제 소리 미확인"}</p>
    <button type="button" onClick={ping}>API 연결 확인</button><p role="status">네트워크 · {network}</p>
    <p>결제기 · {paymentStatus==="mock"?"모의 결제만 허용 · 실제 결제기 미연결":"실제 결제기 미연결 · 승인 요청 차단"}</p>
    <button type="button" onClick={saveChecks} disabled={saving}>장비 점검 상태를 본사에 기록</button>
    {saveStatus&&<p role="status">{saveStatus}</p>}
  </details>;
}
