import {FaceTransformConsent,FaceEndingChooser} from "./face-transform.jsx";
import React,{useState} from "react";
import {facePhotoAllowed} from "./face-age-gate.js";
import {FaceAgeForm} from "./face-age-form.jsx";
import {FaceScan} from "./captured-face-frame.jsx";
import {faceScanPhase} from "./face-scan-mesh.js";
import "./face-capture-view.css";

const steps=[
  ["눈높이를 맞춰 주세요","화면이 아니라 카메라 렌즈를 바라보고, 고개는 정면을 향하게 해 주세요."],
  ["이마부터 턱까지 보여 주세요","얼굴 전체를 타원 안에 넣고, 머리카락이나 모자로 눈과 이마를 가리지 않게 해 주세요."],
  ["빛을 고르게, 잠깐 그대로","창문을 등지지 말고 얼굴에 빛이 고르게 닿는 곳에서 ‘3·2·1’ 동안 움직이지 마세요."]
];
const phases={
  idle:"자동 촬영 준비", seek:"얼굴 위치 찾는 중", align:"위치와 초점 맞추는 중",
  sweep:"얼굴 윤곽 확인", detail:"눈·코·입 위치 확인", lock:"촬영 위치 고정", sample:"선명한 사진 고르는 중", review:"촬영 완료"
};
const guidance={
  idle:"동의한 뒤 카메라를 켜고 얼굴을 안내선에 맞춰 주세요.", seek:"카메라 렌즈를 보고 얼굴을 안내선 중앙에 맞춰 주세요.",
  align:"자세를 유지해 주세요. 위치와 초점이 맞으면 자동으로 촬영합니다.",
  sweep:"촬영을 시작합니다. 정면을 보고 움직이지 말아 주세요.", detail:"곧 촬영합니다. 그 자세를 유지해 주세요.",
  lock:"지금 자세를 유지해 주세요.", sample:"여러 장을 확인해 가장 선명한 사진을 고르고 있습니다.",
  review:"이마·눈·턱이 잘 보이고 흔들림이 없는지 확인해 주세요."
};
function FaceProviderNotice(){return <p>분석 시작을 선택하면 정면 사진 한 장이 AI 공급자에게 전송됩니다. Opus 분석은 Anthropic, 기존 방식은 OpenAI를 사용합니다. Anthropic 표준 API는 사진을 포함한 입력 데이터를 최대 30일 보관할 수 있으며, 공급자별 정책이 적용됩니다. <a href="https://platform.claude.com/docs/en/models/opus-5-6/overview" target="_blank" rel="noreferrer">Anthropic 안내</a> · <a href="https://developers.openai.com/api/docs/guides/your-data" target="_blank" rel="noreferrer">OpenAI 정책</a></p>}
function FaceConsent({diagnostic,rehearsalExample,offer,checked,setChecked}){
  return <div className="face-capture-consent">
    <div className="face-capture-policy">
      <b>사진 사용 안내</b>
      {rehearsalExample?<p>이 테스트에서 찍은 사진은 전송되지 않으며 결과는 가상 사례로 보여 드려요.</p>:diagnostic?<p>장비 점검용 사진은 이 화면에서만 확인합니다.</p>:<>
        <p>사진은 FORTUNE에 저장하지 않으며 QR·PDF에는 풀이만 담습니다.</p>
        <FaceProviderNotice/>
      </>}
    </div>
    {offer&&<label className="face-capture-portrait">
      <input type="checkbox" checked={checked} onChange={event=>setChecked(event.target.checked)}/>
      <span><b>AI 기념 초상 받기 <small>선택</small></b>
        <span>선택하면 초상 제작을 위해 같은 사진을 Google Gemini로도 보냅니다.</span>
      </span>
    </label>}
  </div>;
}

export function FaceCaptureView({consent,ready,cameraFailed,tracking,image,aspect,geometry,count,capturing,busy,issue,error,quality,
  readinessText,canAnalyze,diagnostic,portraitOffered,portraitConsent,setPortraitConsent,
  faceAudience,setFaceAudience,ageGate,offerFaceTransform,transformPanel,transformReason,onTransformRetry,faceTransform,onFaceTransform,camera,onStartCamera,onReconnect,onAnalyze,onRetake,onBack,fieldCheck,restored,multiCapture=false,guidePanel,guidePhase,sampleAction,rehearsalExample}){
  const [photoConsent,setPhotoConsent]=useState(false);
  const [step,setStep]=useState("photo");
  const offered=Boolean(image&&onAnalyze&&canAnalyze&&!diagnostic&&!rehearsalExample&&offerFaceTransform&&faceAudience==="adult");
  React.useLayoutEffect(()=>{setStep("photo");},[image]);
  React.useEffect(()=>{if(!offered)setStep("photo");},[offered]);
  const phase=faceScanPhase({image,ready,count,capturing,geometry});
  const liveScanning=multiCapture&&consent&&ready&&!image&&(guidePhase==="capture"||guidePhase==="retry");
  const shownPhase=consent&&!ready&&!image?(cameraFailed?"카메라 연결 확인":"카메라 연결 중"):
    consent&&ready&&!tracking?"촬영 위치 확인 준비":liveScanning?"얼굴 스캔 중":phases[phase];
  const message=issue||error||(!image&&(quality||geometry?.error))||
    (consent&&!ready&&!image&&!cameraFailed?"잠시 기다려 주세요. 카메라 권한 창이 뜨면 허용을 선택하세요.":guidance[phase]);
  if(offered&&step==="examples")return <FaceEndingChooser disabled={busy} available={offered}
    value={faceTransform?.concept} onBack={()=>setStep("photo")}
    onChange={choice=>{onFaceTransform(choice);setStep("confirm");}}/>;
  return <section className="face-capture-desk" aria-labelledby="face-capture-title">
    <div className="face-capture-title">
      <p className="photo-kicker">THE MIRROR OF DESTINY</p>
      <h1 id="face-capture-title">얼굴 촬영</h1>
      <p>{image?"사진을 확인하고 아래 안내에 따라 진행해 주세요.":multiCapture?"정면과 좌우를 차례로 보여 주세요. 자세를 확인하고, 풀이는 선명한 정면 사진 한 장으로 진행합니다.":"화면을 보며 얼굴을 안내선에 맞춰 주세요. 정면 한 장만 자동으로 찍어요."}</p>
    </div>
    <div className="face-capture-grid">
      <div className="face-capture-screen">
        <div className="face-capture-window" data-phase={phase}>
          <div className="face-capture-feed" style={{"--face-feed-aspect":Number.isFinite(aspect)&&aspect>0?aspect:16/9}}>
            {consent&&camera}
            {image?<img src={image} alt="분석 전 확인할 촬영 사진"/>:<>
              {(!geometry?.bounds||phase==="seek"||phase==="idle")&&<span className="face-capture-oval" aria-hidden="true"/>}
              <FaceScan geometry={geometry} phase={phase} visibleSideOnly={multiCapture} liveSweep={liveScanning}/>
            </>}
            {Number.isInteger(count)&&<span className="face-capture-digit" key={count} role="status" aria-label={"촬영까지 "+count+"초"}>{count}</span>}
            {!consent&&<span className="face-capture-placeholder">카메라를 켜면 이곳에 얼굴이 보입니다</span>}
          </div>
          <span aria-hidden="true" className="face-capture-corners"/>
          <span className="face-capture-indicator"><i aria-hidden="true"/>{shownPhase}</span>
        </div>
        <p className="face-capture-message" role={issue||error?"alert":"status"}>{message}</p>
      </div>
      <aside className="face-capture-info" aria-label="촬영 안내 및 동의">
        {(!ageGate||facePhotoAllowed(faceAudience))&&sampleAction}
        {guidePanel??(!image?<div className="face-capture-steps">
          <h2>이렇게 맞춰 주세요</h2>
          <ol>{steps.map(([title,line],i)=><li key={title}><span aria-hidden="true">{String(i+1).padStart(2,"0")}</span>
            <div><b>{title}</b><p>{multiCapture&&i===2?"빛을 고르게 받고 안내하는 방향을 잠깐 유지해 주세요.":line}</p></div>
          </li>)}</ol>
        </div>:<div className="face-capture-steps">
          <h2>사진을 확인해 주세요</h2>
          <p>눈·코·입과 얼굴 윤곽이 선명하게 보이면 분석을 시작하세요. 흐리거나 가려졌다면 다시 촬영할 수 있습니다. {multiCapture&&"이번 풀이는 정면 사진 한 장으로 진행합니다. 옆모습은 촬영 안내에만 사용해요."}</p>
        </div>)}
        {!consent&&ageGate&&!facePhotoAllowed(faceAudience)&&<FaceAgeForm onAdult={stage=>setFaceAudience("adult",stage)} onBack={onBack}/>}
        {!consent&&(!ageGate||facePhotoAllowed(faceAudience))&&<FaceConsent diagnostic={diagnostic} rehearsalExample={rehearsalExample} offer={portraitOffered&&!rehearsalExample} checked={portraitConsent} setChecked={setPortraitConsent}/>}

        {(!offered||step==="confirm")&&image&&onAnalyze&&canAnalyze&&!diagnostic&&!rehearsalExample&&(offerFaceTransform||transformPanel)&&faceAudience==="adult"&&<FaceTransformConsent onChoose={()=>setStep("examples")} value={offerFaceTransform?faceTransform:null} onChange={onFaceTransform} busy={busy} status={offerFaceTransform?"ready":transformPanel} reason={transformReason} onRetry={onTransformRetry}/>}
        {image&&!diagnostic&&!rehearsalExample&&<div className="face-capture-policy"><FaceProviderNotice/></div>}
        {image&&readinessText&&<p className="face-capture-readiness" role="status">{readinessText}</p>}
        {!consent&&ageGate&&facePhotoAllowed(faceAudience)&&<label className="face-capture-portrait"><input type="checkbox" checked={photoConsent} onChange={event=>setPhotoConsent(event.target.checked)}/><span>얼굴 사진 수집·이용 및 안내된 AI 분석을 위한 처리에 동의합니다.</span></label>}
        <div className="face-capture-actions">
          {!consent&&(!ageGate||facePhotoAllowed(faceAudience))&&<button type="button" className="photo-primary" disabled={ageGate&&!photoConsent} onClick={()=>{if(!ageGate||photoConsent){setPhotoConsent(false);onStartCamera();}}}>동의하고 카메라 켜기</button>}
          {offered&&step==="photo"?<button type="button" className="photo-primary" disabled={busy} onClick={()=>setStep("examples")}>다음 · 사진 연출 선택</button>:image&&onAnalyze&&<button type="button" className="photo-primary" disabled={busy||!canAnalyze||Boolean(offered&&faceTransform?.concept&&(!faceTransform.adult||!faceTransform.edit))} onClick={onAnalyze}>{rehearsalExample?"가상 사례로 결과 보기":restored?"같은 사진으로 다시 분석":"동의하고 분석 시작"}</button>}
          {image&&<button type="button" className="photo-secondary" disabled={busy} onClick={onRetake}>다시 촬영</button>}
          {cameraFailed&&!image&&<button type="button" className="photo-primary" disabled={busy} onClick={onReconnect}>카메라 다시 연결</button>}
          <button type="button" className="photo-secondary" disabled={busy} onClick={onBack}>{fieldCheck?"점검 메뉴로 돌아가기":"상품 선택으로 돌아가기"}</button>
        </div>
      </aside>
    </div>
  </section>;
}
