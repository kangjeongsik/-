import React,{useState} from "react";
import {products} from "./product-catalog.js";
export async function rehearsalMenuRequest(pin,selection){
 const response=await fetch("/api/admin/rehearsal-menu",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({pin,selection})});
 if(!response.ok)throw Error(response.status===429?"입력 횟수가 많습니다. 잠시 후 다시 시도해 주세요.":response.status===401?"관리자 PIN이 일치하지 않습니다.":"메뉴 설정을 처리하지 못했습니다.");
 return (await response.json()).selection;
}
async function setLiveSession(pin,live){
 const r=await fetch("/api/admin/rehearsal-menu",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({pin,live})});
 if(!r.ok)throw Error(r.status===503?"AI 제공사 또는 테스트 원가 한도를 확인해 주세요.":"AI 실연결 설정을 바꾸지 못했습니다. 관리자 화면을 다시 열어 주세요.");
 return r.json();
}
export default function RehearsalAdmin({pin,initial,onSaved,close,liveSession,onLiveSession}){
 const [selection,setSelection]=useState(initial),[busy,setBusy]=useState(false),[notice,setNotice]=useState("");
 const save=async()=>{if(busy)return;setBusy(true);setNotice("");try{setSelection(await rehearsalMenuRequest(pin,selection));await onSaved();setNotice("저장했습니다. 선택한 콘텐츠만 키오스크에 표시됩니다.");}catch(e){setNotice(e.message);}finally{setBusy(false);}};
 const changeLive=async()=>{if(busy)return;setBusy(true);setNotice("");try{
 const next=await setLiveSession(pin,!liveSession.enabled);onLiveSession(next);
 setNotice(next.enabled?"이 브라우저에서 30분간 실제 AI 풀이를 사용할 수 있습니다. 결제는 테스트입니다.":"이 브라우저의 실제 AI 테스트를 종료했습니다.");
 }catch(e){setNotice(e.message);}finally{setBusy(false);}};
 return <div className="app"><header><b>운명의 문 · 관리자</b><button onClick={close}>키오스크로 돌아가기</button></header>
 <main className="box admin"><h1>운영 콘텐츠 선택</h1><p>선택한 항목만 고객 화면에 표시합니다. 결제는 테스트이며 실제 청구되지 않습니다.</p>
 <div><button type="button" disabled={busy} onClick={()=>setSelection(products.map(x=>x.key))}>전체 선택</button> <button type="button" disabled={busy} onClick={()=>setSelection([])}>전체 해제</button></div>
 <section><h2>AI 풀이 실연결</h2><p>승인한 브라우저에서만 실제 풀이를 생성합니다. 실제 청구나 매출 기록은 생기지 않습니다. 테스트 보고서 링크는 약 30분 후 만료됩니다.</p>
 <button type="button" className="secondary" disabled={busy} onClick={changeLive}>{liveSession.enabled?"실제 AI 테스트 종료":"실제 AI 테스트 시작"}</button>
 {liveSession.enabled&&!liveSession.photoReady&&<p>이 서버에서 사진 분석 모델은 아직 준비되지 않았습니다.</p>}</section>
 <fieldset disabled={busy}><legend>고객 화면에 표시</legend>{products.map(item=><label className="check" key={item.key}><input type="checkbox" checked={selection.includes(item.key)} onChange={e=>setSelection(e.target.checked?[...selection,item.key]:selection.filter(key=>key!==item.key))}/>{item.name}</label>)}</fieldset>
 <button className="primary" type="button" disabled={busy} onClick={save}>{busy?"저장 중…":"콘텐츠 선택 저장"}</button>{notice&&<p role="status">{notice}</p>}</main></div>;
}
