import React,{useEffect,useState} from "react";
import {celebrityFinaleAvailable,publicFaceFinaleMode} from "./face-finale-mode.js";

export function FaceFinaleSettings({api="",pin,value,onSaved}){
 const [mode,setMode]=useState(()=>publicFaceFinaleMode(value));
 const [busy,setBusy]=useState(false),[notice,setNotice]=useState("");
 useEffect(()=>setMode(publicFaceFinaleMode(value)),[value]);
 async function save(){
  if(busy||mode===publicFaceFinaleMode(value))return;
  setBusy(true);setNotice("");
  try{
   const r=await fetch(api+"/api/admin/settings",{method:"POST",headers:{"Content-Type":"application/json"},
    body:JSON.stringify({pin,settings:{faceFinaleMode:mode}}),signal:AbortSignal.timeout(10000)});
   if(!r.ok||!(await r.json()).ok)throw Error("not_saved");
   await onSaved?.();
   setNotice("관상 엔딩 설정을 저장했습니다.");
  }catch{setNotice("저장을 확인하지 못했습니다. 새로고침 후 설정을 확인해 주세요.");}
  finally{setBusy(false);}
 }
 return <section aria-label="관상 엔딩 설정">
  <h2>관상 엔딩</h2>
  <label>마지막 영상
   <select value={mode} onChange={e=>{setMode(e.target.value);setNotice("");}} disabled={busy}>
    <option value="off">꺼짐</option>
    <option value="animal">동물상 버전</option>
    <option value="celebrity" disabled={!celebrityFinaleAvailable}>유명인 버전 · 권리 확인 전</option>
   </select>
  </label>
  <p>동물상은 관상 상담 뒤에 나오는 상징 연출입니다. 얼굴을 분석해 동물을 판정하지 않습니다.</p>
  {!celebrityFinaleAvailable&&<p>유명인 버전은 이름·사진·합성의 운영 사용 권한을 확인한 뒤 활성화할 수 있습니다.</p>}
  <button type="button" className="secondary" onClick={save} disabled={busy||mode===publicFaceFinaleMode(value)}>{busy?"저장 중…":"관상 엔딩 저장"}</button>
  {notice&&<p role="status">{notice}</p>}
 </section>;
}
