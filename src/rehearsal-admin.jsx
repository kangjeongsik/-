import React,{useState} from "react";
import {products} from "./product-catalog.js";
import {recordingKeys} from "./catalog-policy.js";
const availableProducts=products.filter(item=>recordingKeys.includes(item.key));
import {FaceFinaleSettings} from "./face-finale-settings.jsx";
import {useRehearsalAdminSession} from "./use-rehearsal-admin-session.jsx";
import {rehearsalStatus} from "./rehearsal-status.js";
import {RehearsalTransactionHistory} from "./test-transaction-history.jsx";
export async function rehearsalMenuRequest(pin,selection){
 const response=await fetch("/api/admin/rehearsal-menu",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({pin,selection})});
 if(!response.ok)throw Error(response.status===429?"입력 횟수가 많습니다. 잠시 후 다시 시도해 주세요.":response.status===401?"관리자 PIN이 일치하지 않습니다.":"메뉴 설정을 처리하지 못했습니다.");
 return (await response.json()).selection;
}
const deviceStorageKey="fortuneRehearsalDeviceLabel";
function storedDeviceLabel(){
 try{return localStorage.getItem(deviceStorageKey)==="pc1"?"pc1":"";}catch{return "";}
}
async function setLiveSession(pin,live,deviceLabel){
 const r=await fetch("/api/admin/rehearsal-menu",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({pin,live,...(live&&deviceLabel==="pc1"?{deviceLabel}:{})})});
 if(!r.ok)throw Error(r.status===503?"AI 제공사 또는 테스트 원가 한도를 확인해 주세요.":"AI 실연결 설정을 바꾸지 못했습니다. 관리자 화면을 다시 열어 주세요.");
 return r.json();
}
export default function RehearsalAdmin({pin,initial,onSaved,close,onLiveSession,faceFinaleMode,eventSwitch}){
 const [selection,setSelection]=useState((initial??[]).filter(key=>recordingKeys.includes(key))),[busy,setBusy]=useState(false),[notice,setNotice]=useState("");
 const [deviceLabel,setDeviceLabel]=useState(storedDeviceLabel);
 const {session,failed,begin,finish,refresh}=useRehearsalAdminSession(onLiveSession);
 const status=rehearsalStatus(session,failed);
 const save=async()=>{if(busy)return;setBusy(true);setNotice("");try{setSelection(await rehearsalMenuRequest(pin,selection));await onSaved();setNotice("저장했습니다. 선택한 콘텐츠만 키오스크에 표시됩니다.");}catch(e){setNotice(e.message);}finally{setBusy(false);}};
 const changeLive=async()=>{if(busy||!status.canToggle)return;setBusy(true);setNotice("");begin();try{
 const next=await setLiveSession(pin,!session.enabled,deviceLabel);onLiveSession(next);
 setNotice(next.enabled?"이 브라우저에서 30분간 실제 AI 풀이를 사용할 수 있습니다. 결제는 테스트입니다.":"이 브라우저의 실제 AI 테스트를 종료했습니다.");
 }catch(e){setNotice(e.message);}finally{setBusy(false);finish();}};
 return <div className="app"><header><b>운명의 문 · 관리자</b><button onClick={close}>키오스크로 돌아가기</button></header>
 <main className="box admin"><h1>운영 콘텐츠 선택</h1><p>승인된 직원 시험에서만 선택한 콘텐츠를 사용합니다. 실제 고객 결제는 별도로 잠겨 있습니다.</p>
 <div><button type="button" disabled={busy} onClick={()=>setSelection(availableProducts.map(x=>x.key))}>전체 선택</button> <button type="button" disabled={busy} onClick={()=>setSelection([])}>전체 해제</button></div>
 <section aria-labelledby="rehearsal-status-title"><h2 id="rehearsal-status-title">실제 AI 테스트</h2>
 <p role="status" data-rehearsal-status>현재 상태: <strong>{status.label}</strong></p>
 <p>관리자 브라우저에서만 실제 풀이를 테스트합니다. 결제는 없으며, 활성화 후 30분 뒤 자동 종료됩니다.</p>
 <label>이 브라우저의 테스트 기기
   <select value={deviceLabel} disabled={busy||session?.enabled===true} onChange={event=>{
     const next=event.target.value==="pc1"?"pc1":"";
     setDeviceLabel(next);try{localStorage.setItem(deviceStorageKey,next);}catch{}
   }}>
     <option value="">일반 테스트</option><option value="pc1">1번 PC</option>
   </select>
 </label>
 <p>1번 PC에서만 ‘1번 PC’를 선택해 주세요. 설정은 다음 테스트를 시작할 때 적용됩니다.</p>
 <button type="button" className="secondary" disabled={busy||!status.canToggle} onClick={changeLive}>{session?.enabled?"실제 AI 테스트 종료":"실제 AI 테스트 시작"}</button>
 {failed&&<button type="button" className="secondary" disabled={busy} onClick={refresh}>상태 다시 확인</button>}
 {session?.ready===false&&<p>서버가 실제 AI 연결을 준비하지 못했습니다.</p>}
 {session?.enabled&&session.ready&&!session.photoReady&&<p>사진 분석은 현재 테스트할 수 없습니다.</p>}</section>
 <RehearsalTransactionHistory enabled={session?.enabled===true}/>
 <FaceFinaleSettings pin={pin} value={faceFinaleMode} onSaved={onSaved}/>{eventSwitch}
 <fieldset disabled={busy}><legend>직원 검증 화면에 표시</legend>{availableProducts.map(item=><label className="check" key={item.key}><input type="checkbox" checked={selection.includes(item.key)} onChange={e=>setSelection(e.target.checked?[...selection,item.key]:selection.filter(key=>key!==item.key))}/>{item.name}</label>)}</fieldset>
 <button className="primary" type="button" disabled={busy} onClick={save}>{busy?"저장 중…":"콘텐츠 선택 저장"}</button>{notice&&<p role="status">{notice}</p>}</main></div>;
}
