import {FaceTransformFinale,FaceTransformConsent} from "./face-transform.jsx";
import {KioskPortraitReceipt} from "./face-portrait-kiosk.jsx";
import {faceTransformCue,faceTransformInput} from "./face-transform-client.js";
import React,{useEffect,useMemo,useRef,useState} from "react";
import QRCode from "qrcode";
import {PhotoStage} from "./photo-stage.jsx";
import {photoDesign} from "./photo-design.js";
import {ReportQrDialog} from "./report-qr";
import {DetailContents} from "./detail-contents";
import {PhotoPlainCards} from "./photo-plain-cards";
import {PhotoAtlas} from "./photo-atlas";
import {photoReportVersion} from "./photo-culture";
import {PhotoConsultationPlayer} from "./photo-consultation-player";
import {composePhotoNarration} from "./photo-consultation";
import {photoScenarioTitles} from "./photo-scenarios";
import {faceAdvisorId} from "./face-advisors.js";
import {FaceAdvisorPlayer} from "./face-advisor-player.jsx";
import {FaceFinale} from "./face-finale.jsx";
import {ConnectedEventFinale} from "./face-event-connected.jsx";
import {shouldShowFaceFinale} from "./face-finale-mode.js";
import {alternateFacePlayback,facePlaybackForReport} from "./face-stage-reading.js";
import {palmLineStory} from "./palm-line-story.js";
import {photoTestPresentation} from "./fortune-photo-test-presentation.js";

export function PhotoResult({portrait,capturedPhoto,palmStoryDisplay,result,previewUrl,mobile,allowLan,finish,localValidation,shareLocalValidation=false,speak,stop,sound,onVoiceChange,advisor,faceVoiceRequest,faceVoiceVolume,faceFinaleMode,eventLookalike,onEventDone,photoStoryTest=false,offerFaceTransform=false,onFaceTransformStart,faceTransformation,onFaceTransformShare,onFaceTransformDismiss,onFaceTransformSkip}){
  const kind=result.type,d=photoDesign[kind];
  const sample=Boolean(previewUrl)||result.report.mode==="demo";
  const liveFace=kind==="face"&&localValidation&&!sample&&result.report.mode==="ai";
  const [share,setShare]=useState(false),[code,setCode]=useState("");
  const [posterKey,setPosterKey]=useState(null),[preparingQr,setPreparingQr]=useState(false),[posterError,setPosterError]=useState(false);
  const mounted=useRef(true);
  useEffect(()=>{mounted.current=true;return()=>{mounted.current=false;};},[]);
  async function shareReport(){
    if(preparingQr)return;
    if(faceTransformation?.share&&faceTransformation.status==="ready"&&!posterKey){
      setPreparingQr(true);
      const key=await onFaceTransformShare?.(result.id);
      if(!mounted.current)return;
      if(document.hidden){setPreparingQr(false);return;}
      setPosterKey(key??null);setPosterError(!key);setPreparingQr(false);
    }
    setShare(true);
  }
  const [saving,setSaving]=useState(false),[saveError,setSaveError]=useState("");
  const [reportFile,setReportFile]=useState(null);
  useEffect(()=>()=>{if(reportFile)URL.revokeObjectURL(reportFile);},[reportFile]);
  async function save(){
    setSaving(true);setSaveError("");
    try{
      const {saveMobileReport}=await import("./mobile-report-pdf");
      const options={result,title:d.title,cover:undefined,
        created:result.createdAt?new Date(result.createdAt).toLocaleDateString("ko-KR",{timeZone:"Asia/Seoul"}):""};
      if(liveFace){
        setReportFile(URL.createObjectURL(await saveMobileReport({...options,returnBlob:true})));
      }else await saveMobileReport(options);
    }catch{setSaveError("리포트를 저장하지 못했습니다. 다시 시도해 주세요.");}
    finally{setSaving(false);}
  }
  useEffect(()=>{
    if(!share||!previewUrl)return;
    let active=true;
    QRCode.toDataURL(previewUrl,{width:320,margin:4}).then(url=>{if(active)setCode(url);}).catch(()=>{});
    return()=>{active=false;};
  },[share,previewUrl]);
  const modern=result.report.schemaVersion===photoReportVersion;
  const observed=sample?[]:result.report.sections.filter(section=>!modern||section.visibility==="visible");
  const sections=result.report.sections;
  const consultation=useMemo(()=>{
    if(!modern)return null;
    if(kind==="face")return mobile?null:facePlaybackForReport(result.report,{sample,hasFilmGreeting:Boolean(advisor)});
    if(kind==="palm"&&!mobile&&!sample&&result.report.mode==="ai")return palmLineStory(sections,palmStoryDisplay,result.report.palmReading);
    const reading=result.report.consultation?.version===3?result.report.consultation:composePhotoNarration(kind,sections);
    return photoStoryTest?photoTestPresentation(reading,sections,Boolean(advisor),kind):reading;
  },[kind,modern,mobile,sections,result.report.consultation,result.report.palmReading,result.report.mode,result.report.faceConsultationStatus,photoStoryTest,advisor,sample,palmStoryDisplay]);
  const faceScriptMissing=kind==="face"&&!sample&&result.report.faceConsultationStatus!=="ready";
  const faceBrief=kind==="face"&&!sample&&alternateFacePlayback(result.report.faceConsultationStatus);
  const faceNotice=faceBrief?(result.report.faceConsultationStatus==="shortened"?
    "전체 상담 대본은 준비되지 않아, 이 사진과 대조해 확인된 해설만 자막으로 보여 드립니다.":
    "이번에는 맞춤 해설 대본을 준비하지 못했습니다. 이 사진에서 실제로 확인한 부위와 관찰을 먼저 보여 드립니다."):"";
  const hasTheater=!mobile&&consultation?.version===3&&Array.isArray(consultation.scenes)&&consultation.scenes.length>0;
  const [showReport,setShowReport]=useState(false),[showFinale,setShowFinale]=useState(false);
  const [transformSelection,setTransformSelection]=useState({}),[choosing,setChoosing]=useState(false);
  const choiceUsed=useRef(false),choiceFocus=useRef(null),wasChoosing=useRef(false);
  const considering=Boolean(transformSelection.concept);
  const choiceAt=offerFaceTransform&&kind==="face"&&!mobile&&!sample&&result.report.faceConsultationStatus==="ready"?faceTransformCue(consultation?.scenes):null;
  const choiceScene=choiceAt===null?null:consultation.scenes[choiceAt];
  useEffect(()=>{
    if(!choosing)return;
    if(!considering)choiceFocus.current?.focus({preventScroll:true});
    const expire=setTimeout(()=>{setChoosing(false);setTransformSelection({});},considering?30000:15000);
    return()=>clearTimeout(expire);
  },[choosing,considering]);
  useEffect(()=>{
    if(wasChoosing.current&&!choosing)document.querySelector(".face-transform-player h1")?.focus({preventScroll:true});
    wasChoosing.current=choosing;
  },[choosing]);
  useEffect(()=>{if(!offerFaceTransform&&choosing){setChoosing(false);setTransformSelection({});}},[offerFaceTransform,choosing]);
  useEffect(()=>{
    if(showFinale!=="transform"||faceTransformation?.status!=="pending")return;
    const expire=setTimeout(()=>{onFaceTransformSkip?.();openReport(true);},18000);
    return()=>clearTimeout(expire);
  },[showFinale,faceTransformation?.status]);
  function naturalCue(scene){
    if(!choiceUsed.current&&choiceScene&&scene===choiceScene&&!document.hidden){
      choiceUsed.current=true;setChoosing(true);return true;
    }
    return false;
  }
  function showPlayer(player){
    if(kind!=="face")return player;
    const choice=faceTransformInput({...transformSelection,available:offerFaceTransform,kind});
    return <>
      <div className="face-transform-player" hidden={choosing}>{player}</div>
      {choosing&&<section className="face-transform-finale" role="dialog" aria-modal="true" aria-label="사진 엔딩 선택">
        <h1 ref={choiceFocus} tabIndex={-1}>어떤 모습으로 바뀔까요?</h1>
        <p>{considering?"고른 모습은 마지막에 보여 드려요. 동의하지 않으면 사진 없이 풀이를 이어갑니다.":"15초 안에 원하는 모습을 골라 주세요. 선택하지 않으면 사진 없이 풀이를 이어갑니다."}</p>
        <FaceTransformConsent value={transformSelection} onChange={setTransformSelection}/>
        <div className="face-transform-actions"><button type="button" className="photo-primary" disabled={!choice} onClick={()=>{onFaceTransformStart?.(choice);setChoosing(false);setTransformSelection({});}}>선택하고 풀이 계속 듣기</button>
        <button type="button" className="photo-secondary" onClick={()=>{setChoosing(false);setTransformSelection({});}}>선택 없이 이어 듣기</button></div>
      </section>}
    </>;
  }
  const finalePlayed=useRef(false);
  const stageHeading=useRef(null),reportHeading=useRef(null),transition=useRef(false);
  useEffect(()=>{
    if(!hasTheater||!transition.current)return;
    transition.current=false;
    const heading=(showReport?reportHeading:stageHeading).current;
    heading?.focus({preventScroll:true});
    window.scrollTo(0,0);
  },[hasTheater,showReport]);
  function openReport(open){setShowFinale(false);transition.current=true;setShowReport(open);if(open)onEventDone?.();}
  function directReport(){choiceUsed.current=true;setChoosing(false);if(faceTransformation)onFaceTransformSkip?.();openReport(true);}
  function finishTransform(){
    onFaceTransformDismiss?.(result.id);
    if(!faceTransformation?.share)onFaceTransformSkip?.();
    openReport(true);
  }
  function completeConsultation(){
    if(kind==="face"&&!mobile&&!sample&&faceTransformation&&!finalePlayed.current){
      finalePlayed.current=true;setShowFinale("transform");return;
    }
    if(eventLookalike&&!mobile&&!sample&&!finalePlayed.current){finalePlayed.current=true;setShowFinale("event");return;}
    if(shouldShowFaceFinale({mode:faceFinaleMode,kind,mobile,sample,complete:true,alreadyShown:finalePlayed.current})){
      finalePlayed.current=true;setShowFinale(true);return;
    }
    openReport(true);
  }
  if(showFinale==="transform"){
    if(faceTransformation?.status==="ready"&&faceTransformation.image)return <FaceTransformFinale
      transformation={faceTransformation} source={capturedPhoto?.image} onContinue={finishTransform}/>;
    const pending=faceTransformation?.status==="pending";
    return <section className="face-transform-finale"><p role="status">{pending?"선택한 사진 연출을 준비하고 있어요. 기다리지 않고 관상풀이를 볼 수도 있습니다.":"이번 사진 연출은 표시할 수 없어요. 관상풀이는 그대로 볼 수 있습니다."}</p><button type="button" className="photo-primary" onClick={()=>{onFaceTransformSkip?.();openReport(true);}}>사진 없이 리포트 보기</button></section>;
  }
  if(showFinale==="event"&&eventLookalike)return <ConnectedEventFinale match={eventLookalike} onContinue={()=>openReport(true)}/>;
  if(showFinale==="event")return <FaceEventEnded onContinue={()=>openReport(true)}/>;
  if(showFinale)return <FaceFinale onContinue={()=>openReport(true)}/>;
  if(hasTheater&&!showReport&&!sample&&kind==="face"&&(!faceBrief||Boolean(faceVoiceRequest))&&faceAdvisorId(result.report.faceAdvisorId))return showPlayer(<FaceAdvisorPlayer
    report={result.report} consultation={consultation} request={faceVoiceRequest} portrait={portrait}
    capturedPhoto={capturedPhoto} sound={sound} onVoiceChange={onVoiceChange} volume={faceVoiceVolume} advisor={advisor}
    onReport={directReport} onComplete={completeConsultation} focusRef={stageHeading} choicePaused={choosing} onNaturalCue={naturalCue}/>);
  if(hasTheater&&!showReport)return showPlayer(<PhotoConsultationPlayer kind={kind} report={result.report} consultation={consultation}
    speak={speak} stop={stop} sound={faceBrief?false:sound} onVoiceChange={faceBrief?undefined:onVoiceChange} faceNotice={faceNotice} autoStart={kind==="face"} theater portrait={mobile?null:portrait} capturedPhoto={mobile?null:capturedPhoto} advisor={advisor} onReport={directReport} onComplete={completeConsultation} sample={sample} focusRef={stageHeading} choicePaused={choosing} onNaturalCue={naturalCue}/>);
  const localUrl=localValidation&&/^[a-f0-9]{48}$/.test(result.viewToken??"")?
    new URL("/view/"+result.viewToken+"?source=photo-local",location.origin).href:null;
  return <PhotoStage kind={kind} phase="result">
    <article className="photo-report">
      <div className="photo-result-heading">
        <p className="photo-kicker">{d.name}</p>
        <h1 ref={reportHeading} tabIndex={-1}>{d.title}</h1>
        {sample&&<p className="photo-sample-label" role="status">미리보기 샘플 · 실제 촬영 및 분석 결과가 아닙니다.</p>}
        {liveFace&&<p className="photo-kicker">실제 촬영 · AI 분석 결과</p>}
        <p>{d.result}</p>
        {faceScriptMissing&&<p role="status">{faceNotice||(result.report.faceConsultationStatus==="unavailable"?
          "이번 사진의 AI 관찰은 완료했지만 상담 대본은 준비되지 않았습니다. 아래 리포트에서 사진 관찰과 전통 해설을 확인할 수 있습니다.":
          "이 결과에는 AI 상담 대본이 포함되어 있지 않습니다.")}</p>}
        {liveFace&&<div className="photo-actions photo-report-actions">
          <button type="button" className="photo-primary" disabled={saving} onClick={save}>{saving?"저장 중…":"리포트 저장"}</button>
          {reportFile&&<a className="photo-secondary" href={reportFile} download="FORTUNE-관상-리포트.pdf">PDF 다운로드</a>}
        </div>}
        {liveFace&&saveError&&<p role="alert">{saveError}</p>}
      </div>
      {result.scenario&&<nav className="photo-scenario-select" aria-label="합성 사례">
        <p>{result.scenario} · {photoScenarioTitles[kind].map((title,i)=><React.Fragment key={title}>
          {i>0&&" · "}<a href={"?"+new URLSearchParams({...Object.fromEntries(new URLSearchParams(location.search)),case:String(i+1)})}
            aria-label={title}>{i+1}</a></React.Fragment>)}</p></nav>}
      {hasTheater?<button type="button" className="photo-secondary" onClick={()=>openReport(false)}>{faceBrief?"사진 설명 다시 보기":"명인 상담 다시 보기"}</button>:
        consultation&&consultation.version!==3?<PhotoConsultationPlayer kind={kind} report={result.report} consultation={consultation} speak={speak} stop={stop} sound={sound} onVoiceChange={onVoiceChange}/>:
        <PhotoAtlas kind={kind} report={result.report}/>}
      {modern&&<PhotoPlainCards kind={kind} sections={sections} palmReading={result.report.palmReading} livePalm={!sample&&result.report.mode==="ai"} faceReport={kind==="face"?result.report:undefined}/>}
      <details className="photo-plain-original" open={!modern||faceScriptMissing}><summary>부위별 자세한 풀이</summary>
      <section className="photo-report-chapters">
        <h2>전통문화 해설</h2>
        {mobile&&<DetailContents sections={sections}/>}
        {observed.length>0&&<p className="photo-report-scope">사진에서 선명하게 확인한 {observed.length}곳을 바탕으로 해설합니다.</p>}
        {modern?sections.map(section=><details className="photo-report-chapter" key={section.key}>
          <summary>{section.title}</summary>
          <p className="photo-report-observed"><strong>{sample?"합성 관찰":section.visibility==="visible"?"사진 관찰":"관찰 범위"}</strong> · {section.observation}</p>
          <p className="photo-glossary">{section.glossary}</p><p><strong>전통문화 해설</strong> · {section.body}</p>
        </details>):sections.map(section=><section className="photo-report-chapter" key={section.key}
          id={mobile?"detail-"+section.key:undefined} data-detail-key={mobile?section.key:undefined} tabIndex={mobile?-1:undefined}>
          <h3>{section.title}</h3>
          {!sample&&section.observation&&<p className="photo-report-observed">{section.observation}</p>}
          <p>{section.body}</p>
        </section>)}
      </section>
      </details>
      <p className="photo-report-note">전통문화 기반 오락 콘텐츠입니다. 사진과 손금으로 실제 성격, 건강, 수명, 재산, 능력 또는 미래를 판단할 수 없습니다.</p>
      <div className="photo-actions photo-report-actions">
        {!mobile&&(previewUrl||result.viewToken)&&<button type="button" className="photo-primary" disabled={preparingQr} onClick={()=>void shareReport()}>{preparingQr?"QR 준비 중…":"결과 QR 보기"}</button>}
        {!liveFace&&<button type="button" className="photo-secondary" disabled={saving} onClick={save}>{saving?"저장 중…":"리포트 저장"}</button>}
        {!mobile&&!sample&&kind==="face"&&portrait?.aiPortrait&&<KioskPortraitReceipt portrait={portrait} sections={sections} report={result.report}/>}
        {finish&&<button type="button" className="photo-secondary" onClick={finish}>체험 마치기</button>}
      </div>
      {posterError&&<p role="status">사진 링크를 만들지 못했어요. QR에서 관상풀이를 확인할 수 있습니다.</p>}
      {!liveFace&&saveError&&<p role="alert">{saveError}</p>}
      {localUrl&&<p><a href={localUrl} target="_blank" rel="noreferrer">이 PC에서 상세 리포트 열기</a></p>}
      {share&&previewUrl&&<section className="photo-sample-qr" aria-label="샘플 결과 QR">
        {code&&<img src={code} alt="로컬 미리보기 결과 QR 코드"/>}
        <p>샘플 QR은 현재 기기의 로컬 미리보기 주소입니다.</p>
        <button type="button" className="photo-secondary" onClick={()=>setShare(false)}>닫기</button>
      </section>}
    </article>
    {share&&!previewUrl&&<ReportQrDialog result={localUrl&&!shareLocalValidation?{...result,previewUrl:localUrl}:kind==="face"?{...result,facePosterShareKey:posterKey}:result} localOnly={Boolean(localUrl&&!shareLocalValidation)}
      allowLan={allowLan} close={()=>setShare(false)}/>}
  </PhotoStage>;
}

function FaceEventEnded({onContinue}){return <section className="face-event finale-connected"><p>촬영 사진 표시가 종료되었습니다.</p><button type="button" onClick={onContinue}>리포트 보기</button></section>;}
