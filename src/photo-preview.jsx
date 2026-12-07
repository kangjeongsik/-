import {authoredPhotoPreview} from "./photo-story-preview.js";
import React,{useEffect,useLayoutEffect,useRef,useState} from "react";
import {HomeScreen} from "./lobby";
import {products,isPhotoProduct} from "./product-catalog.js";
import {PhotoEntry} from "./photo-stage.jsx";
import {photoSample} from "./photo-design.js";
import {photoConsultationSample} from "./photo-scenarios.js";
import examples from "./preview-text-fixtures.json";
import "./portrait-preview.css";

const tiles=products.map(item=>[item.key,item.name,item.price,item]);
const price=([,,amount])=>amount.toLocaleString("ko-KR");
const faceTestPath=path=>path==="/preview/face/capture"||path==="/preview/face/live";
function faceTestQuery(path,mode,forceIntro=false){
  const q=new URLSearchParams();
  if(mode==="frame")q.set("_portrait","1");
  if(mode==="portrait")q.set("layout","portrait");
  if(faceTestPath(path)){
    const current=new URLSearchParams(location.search);
    const same=location.pathname===path;
    if(forceIntro||same&&current.get("intro")==="1")q.set("intro","1");
    if(same&&path.endsWith("/live")&&/^TEST-K[0-9]{8,24}$/u.test(current.get("resume")??""))
      q.set("resume",current.get("resume"));
  }
    if(path==="/preview/face/result"&&location.pathname===path){
    const current=new URLSearchParams(location.search);
    if(current.get("audit")==="1")q.set("audit","1");
    if(/^[1-5]$/u.test(current.get("case")??""))q.set("case",current.get("case"));
  }
  return path+(q.size?"?"+q:"");
}
const inside=path=>faceTestQuery(path,"frame");
const inFrame=new URLSearchParams(location.search).get("_portrait")==="1";
const go=path=>location.assign(inFrame?inside("/preview/"+path):"/preview/"+path);
const home=()=>go("products");
const AuditFacePreview=import.meta.env.DEV?React.lazy(async()=>{
  const {default:sections}=await import("../output/fortune-photo-audit-observations.json");
  return {default:function AuditFace({renderText,step,product}){
    const sample=photoConsultationSample("face",0);
    const result={...sample,scenario:"동일 관찰 비교용 · 저장된 관상 해설",previewUrl:new URL("/preview/face/detail?audit=1",location.origin).href,
      report:{...sample.report,sections,consultation:authoredPhotoPreview("face",sections)}};
    return renderText({preview:{product,result,mobile:step==="detail",home,photoStoryTest:true},initialScreen:"result"});
  }};
}):null;
const previewHref=(path,portrait)=>faceTestQuery(path,portrait?"portrait":"pc");
const ApprovedPhotoTestIntro=import.meta.env.DEV?React.lazy(()=>import("./fortune-photo-test-advisor.jsx")):null;

function PreviewTools({path,portrait=false}){
  const kind=path.split("/")[2];
  const link=step=>previewHref(`/preview/${kind}/${step}`,portrait);
  return <footer className="portrait-preview-tools">
    <span>{(path.endsWith("/live")||path==="/preview/face/capture")?"로컬 테스트 · 결제 없음 · 동의 후 분석 시 AI 호출":"로컬 미리보기 · 결제 및 AI 호출 없음"}</span>
    <nav aria-label="미리보기 링크">
      <a href={previewHref(path,!portrait)}>{portrait?"PC 가로형":"키오스크 세로형"}</a>
      {kind!=="products"&&<a href={previewHref("/preview/products",portrait)}>상품 목록</a>}
      {Object.hasOwn(examples,kind)&&<>
        <a href={link("input")} aria-current={!/\/(result|detail)$/u.test(path)?"page":undefined}>입력 화면</a>
        <a href={link("result")} aria-current={path.endsWith("/result")?"page":undefined}>시네마틱 결과</a>
        <a href={link("detail")} aria-current={path.endsWith("/detail")?"page":undefined}>QR 상세 · PDF</a>
      </>}
      {isPhotoProduct(kind)&&!(kind==="face"&&(path==="/preview/face"||path.endsWith("/capture")||path.endsWith("/live")))&&<>
        <a href={link("capture")}>촬영 안내</a>
        <a href={link("live")}>수동 분석 검증</a>
        {kind==="face"&&ApprovedPhotoTestIntro&&<>
          <a href={faceTestQuery("/preview/face/capture",portrait?"portrait":"pc",true)}>인사부터 카메라 점검</a>
          <a href={faceTestQuery("/preview/face/live",portrait?"portrait":"pc",true)}>인사부터 실제 분석</a>
        </>}
        <a href={link("result")}>샘플 리포트</a>
        {kind==="face"&&<a href={"/preview/face/result?audit=1"+(portrait?"&layout=portrait":"")}>개선된 상담 샘플 보기</a>}
        <a href={link("detail")}>QR 상세 · PDF</a>
      </>}
    </nav>
  </footer>;
}

function PortraitFrame(){
  const region=useRef(null);
  const [source]=useState(()=>inside(location.pathname));
  const [path,setPath]=useState(location.pathname);
  const [scale,setScale]=useState(0);
  useLayoutEffect(()=>{
    const area=region.current;
    const measure=()=>setScale(Math.min(1,area.clientWidth/1080,area.clientHeight/1920));
    const observer=new ResizeObserver(measure);
    observer.observe(area);measure();
    return()=>observer.disconnect();
  },[]);
  return <main className="portrait-preview">
    <section ref={region} className="portrait-preview-area" aria-label="1080 × 1920 키오스크">
      <div className="portrait-preview-screen" style={{width:1080*scale,height:1920*scale}}>
        <iframe title="세로형 FORTUNE 키오스크" src={source} allow="camera; autoplay"
          style={{transform:`scale(${scale})`}} onLoad={event=>{
            const loaded=event.currentTarget.contentWindow.location.pathname;
            setPath(loaded);
            if(loaded!==location.pathname)history.replaceState(null,"",previewHref(loaded,true));
          }}/>
      </div>
    </section>
    <PreviewTools path={path} portrait/>
  </main>;
}

function CustomerPreview({renderText}){
  const [, ,kind,step]=location.pathname.split("/");
  const product=tiles.find(item=>item[0]===kind);
  if(isPhotoProduct(kind)){
    if(AuditFacePreview&&kind==="face"&&["result","detail"].includes(step)&&new URLSearchParams(location.search).get("audit")==="1")
      return <React.Suspense fallback={<p role="status">비교 사례를 불러오는 중입니다.</p>}><AuditFacePreview renderText={renderText} step={step} product={product}/></React.Suspense>;
    if(!step&&kind==="face")return <PhotoEntry kind={kind} back={home} entryLabel="관상 풀이 시작"
      enter={()=>location.assign("/preview/face/live?intro=1"+(inFrame?"&_portrait=1":""))}/>;
    if(!step)return <PhotoEntry kind={kind} enter={()=>go(kind+"/pay")} back={home}/>;
    if(step==="live"||step==="capture")return <LivePhotoPreview product={product} renderText={renderText} diagnostic={kind!=="face"&&step==="capture"}/>;
    const caseNumber=Number(new URLSearchParams(location.search).get("case"))||1;
    const index=Math.min(5,Math.max(1,Math.trunc(caseNumber)));
    const result={...photoConsultationSample(kind,index-1),previewUrl:new URL(`/preview/${kind}/detail?case=${index}`,location.origin).href};
    if(kind==="palm"&&index===1)result.report={...result.report,consultation:authoredPhotoPreview("palm",result.report.sections)};
    return renderText({preview:{product,result,mobile:step==="detail",home,photoStoryTest:step==="result"},initialScreen:step==="capture"?"photo":step==="detail"?"result":step});
  }
  if(product&&Object.hasOwn(examples,kind)){
    const fullResult={...examples[kind],previewUrl:new URL(`/preview/${kind}/detail`,location.origin).href};
    const initialScreen=step==="result"||step==="detail"?"result":kind==="tarot"?"tarotTopics":"input";
    return renderText({preview:{product,result:fullResult,mobile:step==="detail",home},initialScreen});
  }
  return <div className="app fortune-kiosk"><HomeScreen products={tiles} price={price} choose={([key])=>go(key)} preview/></div>;
}

function LivePhotoPreview({product,renderText,diagnostic=false}){
  const [readiness,setReadiness]=useState(null);
  const [greeted,setGreeted]=useState(false),[advisorName,setAdvisorName]=useState(null);
  useEffect(()=>{
    const controller=new AbortController();
    fetch("/api/photo-live/readiness",{cache:"no-store",signal:AbortSignal.any([controller.signal,AbortSignal.timeout(5000)])})
      .then(response=>response.ok?response.json():{ready:false}).then(setReadiness)
      .catch(()=>{if(!controller.signal.aborted)setReadiness({ready:false});});
    return()=>controller.abort();
  },[]);
  const kind=product[0];
  if(ApprovedPhotoTestIntro&&kind==="face"&&!greeted&&new URLSearchParams(location.search).get("intro")==="1")
    return <React.Suspense fallback={<p role="status">인사 화면을 불러오는 중입니다.</p>}>
      <ApprovedPhotoTestIntro onBack={home} onComplete={name=>{setAdvisorName(name);setGreeted(true);}}/>
    </React.Suspense>;
  const result=diagnostic?{...(kind==="face"?photoConsultationSample(kind,0):photoSample(kind)),
    previewUrl:new URL(kind==="face"?"/preview/face/detail?case=1":`/preview/${kind}/detail`,location.origin).href}:undefined;
  return renderText({preview:{product,home,livePhoto:!diagnostic,readiness,result,photoStoryTest:true,advisorName},initialScreen:"photo"});
}

export default function PhotoPreview(props){
  if(inFrame)return <CustomerPreview {...props}/>;
  if(new URLSearchParams(location.search).get("layout")==="portrait")return <PortraitFrame/>;
  return <div className="customer-preview-pc">
    <CustomerPreview {...props}/>
    <details className="pc-preview-tools">
      <summary>미리보기 설정</summary>
      <PreviewTools path={location.pathname}/>
    </details>
  </div>;
}
