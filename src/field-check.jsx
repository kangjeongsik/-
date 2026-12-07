import React,{useEffect,useState} from "react";
import packageInfo from "../package.json";
import {products} from "./product-catalog";
import {photoReadinessIssue,photoReadinessText} from "./photo-readiness";
import ApprovedAdvisorIntro from "./fortune-photo-test-advisor.jsx";
import examples from "./preview-text-fixtures.json";
import "./field-check.css";

const base="/field-check";
const cloud=!["localhost","127.0.0.1","[::1]"].includes(location.hostname);
const api=cloud?"/api/render-field":"/api/dev";
const requestStatus=cloud?api+"/readiness":api+"/photo-readiness";
const productsByKind=new Map(products.map(p=>[p.key,[p.key,p.name,p.price,p]]));
const samples=["saju","tarot","couple","premium","annual"].filter(key=>Object.hasOwn(examples,key));
const photoKinds=["face","palm"];
const home=()=>location.assign(base);

function Header({label,wide=false}){
  const fullscreen=()=>{
    try{
      if(document.fullscreenElement)void document.exitFullscreen()?.catch(()=>{});
      else void document.documentElement.requestFullscreen?.()?.catch(()=>{});
    }catch{}
  };
  return <header className="field-check-bar">
    <a href={base} aria-label="현장 점검 홈">FORTUNE <small>V{packageInfo.version}</small></a>
    <span>{label}</span>
    {wide&&<button type="button" onClick={fullscreen}>전체화면</button>}
  </header>;
}
function Frame({children,label,wide=false}){
  return <div className="field-check">
    <Header label={label} wide={wide}/>
    {children}
  </div>;
}
function Panel({title,children}){
  return <main className="field-check-panel"><h1>{title}</h1>{children}</main>;
}
export default function FieldCheck({renderText}){
  const kind=location.pathname.split("/")[2]||"";
  const [status,setStatus]=useState({loading:true,data:null});
  const [attempt,setAttempt]=useState(0);
  const [advisor,setAdvisor]=useState("");
  const [locked,setLocked]=useState(false),[busy,setBusy]=useState(false),[loginError,setLoginError]=useState("");
  async function login(event){
    event.preventDefault();
    if(busy)return;
    const input=event.currentTarget.elements.namedItem("key");
    const key=input.value;input.value="";
    setBusy(true);setLoginError("");
    try{
      const answer=await fetch(api+"/session",{method:"POST",headers:{"Content-Type":"application/json"},
        body:JSON.stringify({key}),signal:AbortSignal.timeout(8000)});
      if(answer.ok){setLocked(false);setAttempt(n=>n+1);}
      else setLoginError(answer.status===429?"잠시 후 다시 입력해 주세요.":"현장 체험 키를 확인해 주세요.");
    }catch{setLoginError("서버에 연결하지 못했습니다.");}
    finally{setBusy(false);}
  }
  async function logout(){
    try{
      const response=await fetch(api+"/session",{method:"DELETE",signal:AbortSignal.timeout(5000)});
      if(!response.ok)throw Error("logout");
      home();
    }catch{setLoginError("종료하지 못했습니다. 연결을 확인한 뒤 다시 누르세요.");}
  }
  useEffect(()=>{
    const controller=new AbortController();
    setStatus({loading:true,data:null});
    fetch(requestStatus,{cache:"no-store",signal:AbortSignal.any([controller.signal,AbortSignal.timeout(5000)])})
      .then(async r=>{
        if(!controller.signal.aborted)setLocked(cloud&&r.status===401);
        return r.ok?await r.json():null;
      })
      .then(data=>{if(!controller.signal.aborted)setStatus({loading:false,data});})
      .catch(()=>{if(!controller.signal.aborted)setStatus({loading:false,data:null});});
    return()=>controller.abort();
  },[attempt]);
  const {loading,data}=status;
  if(loading)return <Frame label="현장 점검 · 결제 없음"><Panel title="점검 서버 확인 중"><p role="status">준비 상태를 확인하고 있습니다.</p></Panel></Frame>;
  if(cloud&&locked)return <Frame wide label="직원용 현장 체험 · 결제 없음"><Panel title="직원용 현장 체험">
    <p>키오스크 담당자만 접속할 수 있습니다.</p>
    <form onSubmit={login}>
      <label htmlFor="field-key">현장 체험 키</label>
      <input id="field-key" name="key" type="password" autoComplete="off" required maxLength={128}/>
      <button className="photo-primary" disabled={busy}>{busy?"확인 중":"입장"}</button>
    </form>
    {loginError&&<p role="alert">{loginError}</p>}
  </Panel></Frame>;
  if(data?.fieldCheck!==true)return <Frame label="현장 점검 · 결제 없음"><Panel title="점검 서버에 연결되지 않았습니다">
    <p role="alert">{cloud?"Render의 현장 체험 모드가 열리지 않았습니다.":"Windows에서 FORTUNE-FIELD.cmd로 현장 점검 서버를 실행해 주세요."}</p>
    <button className="photo-secondary" onClick={()=>setAttempt(n=>n+1)}>연결 다시 확인</button>
  </Panel></Frame>;
  const issue=photoReadinessIssue(data);
  if(!kind)return <Frame wide label="현장 점검 · 결제 없음"><Panel title="키오스크 현장 점검">
    <p>관상과 손금은 실제 카메라로 점검합니다. 사진을 확인하고 분석 시작을 누르기 전에는 분석 API를 호출하지 않습니다.</p>
    <ul className="field-check-status">
      <li>사진 분석 <strong>{issue?photoReadinessText[issue]:"실제 분석 가능"}</strong></li>
      <li>AI 기념 초상 <strong>{data.portraitAvailable?"선택 가능":"사용 안 함"}</strong></li>
      <li>휴대폰 QR <strong>{cloud?"HTTPS 링크로 30분 동안 열람":data.lanShareAvailable?"같은 Wi-Fi에서 열람 가능":"이 PC에서만 점검"}</strong></li>
    </ul>
    <button className="photo-secondary" type="button" onClick={()=>setAttempt(n=>n+1)}>준비 상태 새로 확인</button>
    {cloud&&<button className="photo-secondary" type="button" onClick={logout}>직원 모드 종료</button>}
    {loginError&&<p role="alert">{loginError}</p>}
    <nav className="field-check-grid" aria-label="실제 촬영 점검">
      <a href={base+"/face"}>관상 실제 촬영</a><a href={base+"/palm"}>손금 실제 촬영</a>
    </nav>
    <h2>상품별 상담·영상 확인</h2>
    <p>아래는 화면과 리포트를 살펴보는 샘플입니다. 고객 정보 입력, 결제, 새 AI 분석은 하지 않습니다.</p>
    <nav className="field-check-grid" aria-label="상품 화면 샘플">
      {samples.map(key=><a key={key} href={base+"/"+key}>{productsByKind.get(key)?.[1]}</a>)}
    </nav>
  </Panel></Frame>;
  const product=productsByKind.get(kind);
  if(kind==="face"&&!advisor)return <Frame label="관상 현장 점검 · 결제 없음">
    <ApprovedAdvisorIntro onBack={home} onComplete={setAdvisor}/>
  </Frame>;
  if(photoKinds.includes(kind)&&product)return <Frame label="실제 촬영 · 분석은 선택 · 결제 없음">
    {renderText({preview:{fieldCheck:true,cloudField:cloud,product,home,livePhoto:true,readiness:data,advisorName:advisor,photoStoryTest:true},initialScreen:"photo"})}
  </Frame>;
  if(samples.includes(kind)&&product){
    const result={...examples[kind],previewUrl:new URL(base+"/"+kind,location.origin).href};
    return <Frame label="샘플 결과 · 결제 및 AI 호출 없음">
      {renderText({preview:{fieldCheck:true,product,result,home},initialScreen:"result"})}
    </Frame>;
  }
  return null;
}
