import React,{useState} from "react";
import {products} from "./product-catalog.js";
export async function rehearsalMenuRequest(pin,selection){
 const response=await fetch("/api/admin/rehearsal-menu",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({pin,selection})});
 if(!response.ok)throw Error(response.status===429?"입력 횟수가 많습니다. 잠시 후 다시 시도해 주세요.":response.status===401?"관리자 PIN이 일치하지 않습니다.":"메뉴 설정을 처리하지 못했습니다.");
 return (await response.json()).selection;
}
export default function RehearsalAdmin({pin,initial,onSaved,close}){
 const [selection,setSelection]=useState(initial),[busy,setBusy]=useState(false),[notice,setNotice]=useState("");
 const save=async()=>{if(busy)return;setBusy(true);setNotice("");try{setSelection(await rehearsalMenuRequest(pin,selection));await onSaved();setNotice("저장했습니다. 선택한 콘텐츠만 키오스크에 표시됩니다.");}catch(e){setNotice(e.message);}finally{setBusy(false);}};
 return <div className="app"><header><b>운명의 문 · 관리자</b><button onClick={close}>키오스크로 돌아가기</button></header>
 <main className="box admin"><h1>운영 콘텐츠 선택</h1><p>선택한 항목만 고객 화면에 표시합니다. 결제는 테스트이며 실제 청구되지 않습니다.</p>
 <div><button type="button" disabled={busy} onClick={()=>setSelection(products.map(x=>x.key))}>전체 선택</button> <button type="button" disabled={busy} onClick={()=>setSelection([])}>전체 해제</button></div>
 <fieldset disabled={busy}><legend>고객 화면에 표시</legend>{products.map(item=><label className="check" key={item.key}><input type="checkbox" checked={selection.includes(item.key)} onChange={e=>setSelection(e.target.checked?[...selection,item.key]:selection.filter(key=>key!==item.key))}/>{item.name}</label>)}</fieldset>
 <button className="primary" type="button" disabled={busy} onClick={save}>{busy?"저장 중…":"콘텐츠 선택 저장"}</button>{notice&&<p role="status">{notice}</p>}</main></div>;
}
