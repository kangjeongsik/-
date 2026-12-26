
import {useEffect,useRef,useState} from "react";
import {publicReportToken} from "./report-view-token.js";

const status=(kind,message="")=>({kind,message});
const loading=()=>status("loading");
const retryable=()=>status("retryable","연결이 일시적으로 끊겼습니다. 결과를 다시 불러올 수 있어요.");
const invalid=()=>status("terminal","개인정보 보호를 위해 올바른 QR 열람 링크로 접속해 주세요.");
const pending=()=>status("pending","상담 작성 중입니다. 이 페이지에서 완성된 운명서를 자동으로 보여드립니다.");
const routeIdentity=()=>String(globalThis.location?.pathname??"")+String(globalThis.location?.search??"");

export function publicReportReadUrl(identity,api="",testMode=false){
  if(typeof identity!=="string"||!identity.startsWith("/view/"))return null;
  let path;
  try{path=new URL(identity,"https://local.invalid");}catch{return null;}
  const token=publicReportToken(path.pathname);
  if(!token)return null;
  const photoLocal=testMode&&path.searchParams.get("source")==="photo-local";
  const branch=photoLocal?null:path.searchParams.get("tarotPath");
  return api+(photoLocal?"/api/photo-live/public-result/":"/api/public-result/")+encodeURIComponent(token)+
    (branch&&/^[a-f0-9]{48}$/u.test(branch)?"?tarotPath="+encodeURIComponent(branch):"");
}

// One read-only GET at a time. A 202 may poll; a temporary fault requires explicit retry.
// Timeouts and cancelled/old requests cannot publish late results or schedule further reads.
export function startPublicReportRead({url,onState,onResult,send=fetch,pollMs=3500,timeoutMs=12000}){
  let disposed=false,generation=0,pollTimer=null,deadline=null,active=null;
  const cleanup=()=>{
    disposed=true;generation++;clearTimeout(pollTimer);clearTimeout(deadline);
    active?.abort();active=null;
  };
  if(!url){onState(invalid());return cleanup;}
  async function read(){
    if(disposed)return;
    const g=++generation,controller=new AbortController();
    active=controller;
    const current=()=>!disposed&&g===generation;
    const timeout=setTimeout(()=>{
      if(!current())return;
      generation++;controller.abort();onState(retryable());
    },timeoutMs);
    deadline=timeout;
    try{
      const response=await send(url,{signal:controller.signal,cache:"no-store",method:"GET"});
      if(!current())return;
      if(response.status===202){
        onState(pending());if(current())pollTimer=setTimeout(()=>{pollTimer=null;void read();},pollMs);return;
      }
      if(response.status===409){onState(status("staff","상담 작성 중 중단됐습니다. 같은 접수 번호로 직원에게 문의해 주세요. 다시 결제하지 마세요."));return;}
      if(response.status===404||response.status===410){onState(status("terminal","결과를 찾을 수 없거나 보관기간이 만료되었습니다."));return;}
      if([401,403].includes(response.status)){onState(status("terminal","이 QR의 열람 권한을 확인하지 못했습니다. 원래 QR 링크를 확인해 주세요."));return;}
      if(!response.ok){
        onState(response.status===408||response.status===429||response.status>=500?retryable():invalid());return;
      }
      const reading=await response.json();
      if(!current())return;
      if(!reading||typeof reading!=="object"||Array.isArray(reading)){onState(retryable());return;}
      onState(status("ready"));onResult(reading);
    }catch{
      if(current())onState(retryable());
    }finally{
      clearTimeout(timeout);
      if(deadline===timeout)deadline=null;
      if(active===controller)active=null;
    }
  }
  onState(loading());void read();
  return cleanup;
}

export function usePublicReportRead({enabled,api="",testMode=false,onResult}){
  const [identity,setIdentity]=useState(routeIdentity);
  const route=useRef(identity),latest=useRef(onResult),retryPending=useRef(true);
  latest.current=onResult;
  const [state,setState]=useState(loading),[attempt,setAttempt]=useState(0);
  useEffect(()=>{
    if(!enabled)return;
    const changed=()=>{
      const next=routeIdentity();
      if(next===route.current)return;
      route.current=next;retryPending.current=true;
      latest.current(null);setState(loading());setIdentity(next);
    };
    changed();globalThis.window?.addEventListener("popstate",changed);
    return ()=>globalThis.window?.removeEventListener("popstate",changed);
  },[enabled]);
  useEffect(()=>{
    if(!enabled)return;
    const owner=identity;
    const current=()=>route.current===owner;
    if(!current())return;
    return startPublicReportRead({
      url:publicReportReadUrl(identity,api,testMode),
      onState:next=>{if(current()){retryPending.current=next.kind!=="retryable";setState(next);}},
      onResult:reading=>{if(current())latest.current(reading);}
    });
  },[enabled,identity,api,testMode,attempt]);
  function retry(){
    if(!enabled||state.kind!=="retryable"||retryPending.current)return;
    retryPending.current=true;setState(loading());setAttempt(n=>n+1);
  }
  return {identity,status:state.kind,message:state.message,retry};
}
