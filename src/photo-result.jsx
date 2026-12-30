import {StageClock} from "./stage-clock.jsx";
import {FaceTransformInline} from "./face-transform-inline.jsx";
import {FaceTransformFinale,FaceTransformationStatus} from "./face-transform.jsx";
import {KioskPortraitReceipt} from "./face-portrait-kiosk.jsx";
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
import {FaceAdvisorPlayer} from "./face-advisor-player.jsx";
import {FaceFinale} from "./face-finale.jsx";
import {shouldShowFaceFinale} from "./face-finale-mode.js";
import {alternateFacePlayback,facePlaybackForReport} from "./face-stage-reading.js";
import {palmLineStory} from "./palm-line-story.js";
import {photoTestPresentation} from "./fortune-photo-test-presentation.js";

export function PhotoResult({portrait,capturedPhoto,palmStoryDisplay,result,previewUrl,mobile,allowLan,finish,localValidation,shareLocalValidation=false,speak,stop,sound,onVoiceChange,advisor,faceVoiceRequest,faceVoiceVolume,faceVoiceOutput,faceFinaleMode,photoStoryTest=false,earlyTransformFinale=false,faceTransformInlineMode=false,allowInlineFaceTransform=false,staffInlineDuringVoice=false,onInlineFaceTransform,onInlineFaceSkip,faceTransformation,onFaceTransformShare,onFaceTransformDismiss,onFaceTransformSkip}){
  const kind=result.type,d=photoDesign[kind];
  const sample=Boolean(previewUrl)||result.report.mode==="demo";
  const liveFace=kind==="face"&&localValidation&&!sample&&result.report.mode==="ai";
  const [share,setShare]=useState(false),[code,setCode]=useState("");
  const [posterKey,setPosterKey]=useState(null),[preparingQr,setPreparingQr]=useState(false),[posterError,setPosterError]=useState(false);
  const mounted=useRef(true);
  useEffect(()=>{mounted.current=true;return()=>{mounted.current=false;};},[]);
  async function shareReport(){
    if(preparingQr&&!staffInlineDuringVoice)return;
    if(!staffInlineDuringVoice&&faceTransformation?.share&&faceTransformation.status==="ready"&&!posterKey){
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
  const finalePlayed=useRef(false),staffPlaybackDone=useRef(false),playbackEpoch=useRef(0);
  const activePlaybackEpoch=playbackEpoch.current;
  const [facePlaybackComplete,setFacePlaybackComplete]=useState(false);
  const stageHeading=useRef(null),reportHeading=useRef(null),transition=useRef(false);
  useEffect(()=>{
    if(!hasTheater||!transition.current)return;
    transition.current=false;
    const heading=(showReport?reportHeading:stageHeading).current;
    heading?.focus({preventScroll:true});
    window.scrollTo(0,0);
  },[hasTheater,showReport]);
  function openReport(open){
    playbackEpoch.current++;
    if(!open){staffPlaybackDone.current=false;setFacePlaybackComplete(false);}
    setShowFinale(false);transition.current=true;setShowReport(open);
  }
  function directReport(){
    if(earlyTransformFinale){onFaceTransformSkip?.();openReport(true);return;}
    if(staffInlineDuringVoice&&!staffPlaybackDone.current){onInlineFaceSkip?.();onFaceTransformSkip?.();openReport(true);return;}
    if(faceTransformation?.image||faceTransformation?.status==="pending"||faceTransformation?.status==="unavailable")completeConsultation();
    else openReport(true);
  }
  function finishTransform(){
    onFaceTransformDismiss?.(result.id);
    if(!faceTransformation?.share)onFaceTransformSkip?.();
    openReport(true);
  }
  function completeConsultation(){
    if(faceTransformInlineMode&&allowInlineFaceTransform){openReport(true);return;}
    if(!faceTransformInlineMode&&kind==="face"&&!mobile&&!sample&&faceTransformation&&!finalePlayed.current){
      finalePlayed.current=true;setShowFinale("transform");return;
    }
    if(shouldShowFaceFinale({mode:faceFinaleMode,kind,mobile,sample,complete:true,alreadyShown:finalePlayed.current})){
      finalePlayed.current=true;setShowFinale(true);return;
    }
    openReport(true);
  }
  useEffect(()=>{
    if(!hasTheater&&faceTransformation&&!showReport&&!finalePlayed.current)completeConsultation();
  },[hasTheater,faceTransformation?.status,showReport]);
  useEffect(()=>{if(showFinale!=="transform"||faceTransformation?.status!=="pending")return;const timer=setTimeout(()=>{onFaceTransformSkip?.();openReport(true);},15000);return()=>clearTimeout(timer);},[earlyTransformFinale,showFinale,faceTransformation?.status]);
  const homeControl=!mobile&&!sample&&finish&&!share&&<details className="kiosk-return-control photo-return-control"><summary>⌂ 처음으로</summary><div role="group" aria-label="상담 종료 확인"><p>상담을 중단하고 처음 화면으로 돌아갈까요? 결제된 접수는 유지됩니다.</p><button type="button" onClick={()=>finish(true)}>처음으로 이동</button><button type="button" onClick={event=>{event.currentTarget.closest("details").open=false;}}>계속 상담하기</button></div></details>;
  if(showFinale==="transform"){
    if(faceTransformation?.status==="ready"&&faceTransformation.image)return <>{homeControl}<FaceTransformFinale
      transformation={faceTransformation} source={capturedPhoto?.image} onContinue={finishTransform}/></>;
    return <>{homeControl}{faceTransformation?.status!=="pending"&&<StageClock onElapsed={()=>{onFaceTransformSkip?.();openReport(true);}}/>}<FaceTransformationStatus pending={faceTransformation?.status==="pending"} source={capturedPhoto?.image}
      onContinue={()=>{onFaceTransformSkip?.();openReport(true);}}/></>;
  }
  if(showFinale)return <>{homeControl}<FaceFinale onContinue={()=>openReport(true)}/></>;
  if(hasTheater&&!showReport&&!sample&&kind==="face"&&result.report.mode==="ai")return <>{homeControl}<FaceAdvisorPlayer
    report={result.report} consultation={consultation} request={faceVoiceRequest} voiceOutput={faceVoiceOutput} portrait={portrait}
    capturedPhoto={capturedPhoto} sound={sound} onVoiceChange={onVoiceChange} volume={faceVoiceVolume} advisor={advisor}
    onReport={directReport} onVoiceUnavailableReport={()=>earlyTransformFinale?completeConsultation():openReport(true)} onComplete={staffInlineDuringVoice?directReport:completeConsultation}
    onPlaybackComplete={()=>{
      if(!mounted.current||playbackEpoch.current!==activePlaybackEpoch||staffPlaybackDone.current)return;
      staffPlaybackDone.current=true;setFacePlaybackComplete(true);completeConsultation();
    }} focusRef={stageHeading}/>
    {staffInlineDuringVoice&&faceTransformation&&<aside className="face-transform-voice-dock">

      {faceTransformation&&<p role="status">{faceTransformation.status==="unavailable"?"사진을 변환하지 못했어요. 풀이는 계속됩니다.":"풀이가 끝난 뒤 사진을 확인할 수 있어요."}</p>}
    </aside>}
  </>;
  if(hasTheater&&!showReport)return <>{homeControl}<PhotoConsultationPlayer kind={kind} report={result.report} consultation={consultation}
    speak={speak} stop={stop} sound={faceBrief?false:sound} onVoiceChange={faceBrief?undefined:onVoiceChange} faceNotice={faceNotice} autoStart={kind==="face"} theater portrait={mobile?null:portrait} capturedPhoto={mobile?null:capturedPhoto} advisor={advisor} onReport={directReport} onComplete={completeConsultation} sample={sample} focusRef={stageHeading}/></>;
  const localUrl=localValidation&&/^[a-f0-9]{48}$/.test(result.viewToken??"")?
    new URL("/view/"+result.viewToken+"?source=photo-local",location.origin).href:null;
  return <PhotoStage kind={kind} phase="result">
    <article className="photo-report">
       {homeControl}
      {!mobile&&!sample&&kind==="face"&&!share&&!preparingQr&&finish&&<StageClock key={allowInlineFaceTransform&&!faceTransformation?"choose":"report"} seconds={allowInlineFaceTransform&&!faceTransformation?30:15} kind={allowInlineFaceTransform&&!faceTransformation?3:2} onElapsed={()=>{
        if(allowInlineFaceTransform&&!faceTransformation)onInlineFaceSkip?.();
        // Only display the existing report. Never generate a poster or grant photo sharing here.
        if(result.viewToken){setPosterKey(null);setShare(true);}else finish(true);
      }}/>}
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
      {faceTransformInlineMode&&facePlaybackComplete&&!mobile&&!sample&&allowInlineFaceTransform&&!faceTransformation&&<FaceTransformInline onApply={onInlineFaceTransform} onSkip={onInlineFaceSkip}/>}
      {faceTransformInlineMode&&!mobile&&faceTransformation?.status==="pending"&&<div role="status"><p>사진 변환 중이에요. 풀이를 계속 읽으셔도 됩니다.</p><button type="button" className="photo-secondary" onClick={onFaceTransformSkip}>사진 변환 취소</button></div>}
      {faceTransformInlineMode&&!mobile&&faceTransformation?.status==="ready"&&faceTransformation.image&&<FaceTransformFinale transformation={faceTransformation} onContinue={finishTransform}/>}
      {staffInlineDuringVoice&&faceTransformation?.status==="ready"&&faceTransformation.share&&<button type="button" className="photo-secondary" disabled={preparingQr} onClick={async()=>{
        setPreparingQr(true);const key=await onFaceTransformShare?.(result.id);
        if(!mounted.current||document.hidden)return;
        setPosterKey(key??null);setPosterError(!key);setPreparingQr(false);setShare(true);
      }}>변환 사진도 QR로 보기</button>}
      {faceTransformInlineMode&&!mobile&&faceTransformation?.status==="unavailable"&&<div role="status"><p>사진이 변환되지 않았어요. 풀이는 아래에서 볼 수 있어요.</p><button type="button" className="photo-secondary" onClick={onFaceTransformSkip}>닫기</button></div>}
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
        {!mobile&&(previewUrl||result.viewToken)&&<button type="button" className="photo-primary" disabled={preparingQr&&!staffInlineDuringVoice} onClick={()=>void shareReport()}>{preparingQr&&!staffInlineDuringVoice?"QR 준비 중…":"결과 QR 보기"}</button>}
        {!liveFace&&<button type="button" className="photo-secondary" disabled={saving} onClick={save}>{saving?"저장 중…":"리포트 저장"}</button>}
        {!mobile&&!sample&&kind==="face"&&portrait?.aiPortrait&&<KioskPortraitReceipt portrait={portrait} sections={sections} report={result.report}/>}
        {finish&&sample&&<button type="button" className="photo-secondary" onClick={()=>finish(false)}>처음으로</button>}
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
    {share&&!previewUrl&&<ReportQrDialog autoExit={!mobile&&!sample&&kind==="face"?finish:undefined} result={localUrl&&!shareLocalValidation?{...result,previewUrl:localUrl}:kind==="face"?{...result,facePosterShareKey:posterKey}:result} localOnly={Boolean(localUrl&&!shareLocalValidation)}
      allowLan={allowLan} close={()=>setShare(false)}/>}
  </PhotoStage>;
}
