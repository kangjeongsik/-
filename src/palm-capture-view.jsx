import React from "react";
import "./palm-capture-view.css";
import {palmPortraitAspect} from "./palm-capture-geometry.js";

const steps=[
  ["손바닥을 렌즈 쪽으로","촬영할 손을 고르고 손금이 보이도록 손바닥을 펴 주세요."],
  ["옆으로 내밀어도 돼요","손가락 끝부터 손목까지 화면 가운데에 보여 주세요."],
  ["숫자가 끝날 때까지 그대로","손바닥에 빛을 고르게 비추고 ‘3·2·1’ 동안 움직이지 마세요."]
];

const pct=n=>`${100*n}%`;
const clamp=(x,lo,hi)=>Math.min(hi,Math.max(lo,x));
export function PalmSensor({geometry,phase}){
  const raw=geometry?.bounds??geometry?.scanBounds;
  const tracked=raw&&["left","top","right","bottom"].every(key=>Number.isFinite(raw[key]));
  const left=tracked?clamp(raw.left-.045,.035,.90):.17;
  const top=tracked?clamp(raw.top-.045,.04,.89):.13;
  const right=tracked?clamp(raw.right+.045,left+.06,.965):.83;
  const bottom=tracked?clamp(raw.bottom+.045,top+.06,.96):.87;
  const center=geometry?.detailBounds;
  const x=center?(center.left+center.right)/2:(left+right)/2;
  const y=center?(center.top+center.bottom)/2:(top+bottom)/2;
  const details=geometry?.bounds?geometry.markers??[]:[];
  return <div className="palm-sensor" aria-hidden="true" data-track={tracked?"detected":"seeking"} data-scan-phase={phase}>
    <div className="palm-sensor-field" style={{left:pct(left),top:pct(top),width:pct(right-left),height:pct(bottom-top)}}>
      <span className="palm-sensor-grid"/><span className="palm-sensor-beam"/><span className="palm-sensor-brackets"/>
    </div>
    {tracked&&<span className="palm-sensor-reticle" style={{left:pct(clamp(x,.06,.94)),top:pct(clamp(y,.06,.94))}}/>}
    {details.map(({x,y},i)=><span className="palm-sensor-point" key={i} style={{left:pct(x),top:pct(y)}}/>)}
  </div>;
}

export function PalmCaptureView({consent,ready,tracking,cameraFailed,image,aspect,geometry,count,capturing,busy,issue,error,
  quality,hand,palmMode,palmConfirmed,manualReview,nativeDetail,fieldCheck,preflight,camera,onBack,onChooseHand,onChooseMode,onConfirm,onStartCamera,onReconnect,
  onManual,onRetake,onContinue,onAnalyze,readinessText,canAnalyze,sampleAction,rehearsalExample}){
  const subject=hand==="left"?"왼손":"오른손";
  const vertical=palmMode==="portrait";
  const previewAspect=Number.isFinite(aspect)&&aspect>0?aspect:16/9;
  const running=count!==null||capturing;
  const phase=image?"review":running?"lock":geometry?.bounds?"align":consent?"seek":"idle";
  const recognized=geometry?.palmDetected||geometry?.bounds;
  const badge=image?"촬영 완료":capturing?"사진 찍는 중":count!==null?"자동 촬영 준비":
    !consent?"촬영 전 안내":!ready?(cameraFailed?"카메라 연결 확인":"카메라 연결 중"):
    !tracking?"손 위치 확인 준비":preflight?"카메라 연결 완료":!recognized?"손바닥 찾는 중":
    !nativeDetail?"손바닥 인식 · 해상도 확인":geometry?.error?"손바닥 인식 · 위치 조정":
    quality?"손바닥 인식 · 촬영 조건 확인":"손바닥 인식됨";
  const message=error||issue||(image?manualReview?
    "직접 촬영한 사진입니다. 손가락 끝부터 손목까지 보이고 손금이 선명할 때만 분석을 시작해 주세요.":
    "가운데와 엄지 아래 주름이 흐리거나 빛에 가려지지 않았는지 확인해 주세요.":
    !consent?"카메라를 켜면 여기에서 손바닥 위치를 바로 확인할 수 있어요.":
    !ready?"카메라 권한 창이 뜨면 허용을 선택해 주세요.":
    !nativeDetail?preflight?"카메라 설정에서 높은 해상도를 선택해 주세요.":"현재 해상도에서는 자동 촬영이 꺼져 있어요. 직접 촬영을 눌러 사진을 확인할 수 있어요.":
    preflight?"카메라가 준비됐습니다. 확인 후 다음 단계로 이동해 주세요.":
    !tracking?"손 위치 확인 기능을 불러오는 중입니다.":
    capturing?"사진을 확인하고 있습니다.":count!==null?"그대로 멈춰 주세요. 자동으로 촬영합니다.":
    geometry?.error||quality||"손바닥 위치와 초점이 맞으면 자동으로 촬영합니다.");
  return <section className="face-capture-desk palm-capture-desk" aria-labelledby="palm-capture-title">
    <div className="face-capture-title">
      <p className="photo-kicker">THE SECRET OF PALMISTRY</p>
      <h1 id="palm-capture-title">손바닥 촬영</h1>
      <p>{image?`촬영한 ${subject} 사진을 확인해 주세요.`:vertical?"손가락이 위로 가도록 손바닥을 편하게 보여 주세요.":"손을 옆으로 내밀어도 돼요. 카메라를 향해 편하게 펴 주세요."}</p>
    </div>
    <div className="face-capture-grid">
      <div className="face-capture-screen">
        <div className="face-capture-window" data-phase={phase} data-palm-mode={palmMode}>
          <div className="face-capture-feed" style={{"--face-feed-aspect":!image&&vertical?palmPortraitAspect:previewAspect}}>
            {consent&&camera}
            {image?<img src={image} alt={`${subject}의 손금이 보이는 촬영 사진`}/>:<>
              {consent&&ready?<PalmSensor geometry={geometry} phase={phase}/>:<span className="palm-camera-guide" aria-hidden="true"/>}
            </>}
            {Number.isInteger(count)&&<span className="face-capture-digit" key={count} role="status" aria-label={`촬영까지 ${count}초`}>{count}</span>}
            {!consent&&<span className="face-capture-placeholder">손가락 끝부터 손목까지</span>}
          </div>
          <span className="face-capture-corners" aria-hidden="true"/>
          <span className="face-capture-indicator" data-recognized={Boolean(geometry?.palmDetected||image)}><i aria-hidden="true"/>{badge}</span>
        </div>
        <p className="face-capture-message" role={issue||error?"alert":"status"}>{message}</p>
      </div>
      <aside className="face-capture-info" aria-label="손금 촬영 안내 및 동의">
        {sampleAction}
        <div className="face-capture-steps">
          <h2>{image?"주름이 또렷하게 보이나요?":"이렇게 맞춰 주세요"}</h2>
          {!image?<ol>{steps.map(([title,description],i)=><li key={title}><span aria-hidden="true">{String(i+1).padStart(2,"0")}</span>
            <div><b>{vertical&&i===1?"손을 세워 보여 주세요":title}</b><p>{description}</p></div>
          </li>)}</ol>:onAnalyze?<label className="palm-check"><input type="checkbox" checked={palmConfirmed}
            disabled={busy} onChange={e=>onConfirm(e.target.checked)}/> 손바닥 주름이 선명하게 보여요</label>:null}
        </div>
        {!image&&<div className="palm-pickers">
          <fieldset className="palm-hand-picker">
            <legend>촬영 모드</legend>
            {[["landscape","가로"],["portrait","세로"]].map(([value,label])=><button key={value} type="button" className="photo-secondary"
              aria-pressed={palmMode===value} disabled={running} onClick={()=>onChooseMode(value)}>{label}</button>)}
          </fieldset>
          {!preflight&&<fieldset className="palm-hand-picker">
            <legend>촬영할 손</legend>
            {["left","right"].map(value=><button key={value} type="button" className="photo-secondary"
              aria-pressed={hand===value} disabled={running} onClick={()=>onChooseHand(value)}>{value==="left"?"왼손":"오른손"}</button>)}
          </fieldset>}
        </div>}
        {!consent&&<div className="face-capture-policy">
          <b>사진 사용 안내</b>
          {rehearsalExample?<p>이 테스트에서 찍은 사진은 전송되지 않으며 결과는 가상 사례로 보여 드려요.</p>:<>
          <p>촬영 사진은 FORTUNE에 저장하지 않으며 QR과 PDF에는 풀이만 담습니다.</p>
          <p><b>분석 시작</b>을 누르면 사진 한 장을 OpenAI로 보냅니다. <a href="https://developers.openai.com/api/docs/guides/your-data" target="_blank" rel="noreferrer">공급자 데이터 정책</a></p></>}
        </div>}
        {image&&readinessText&&<p className="face-capture-readiness" role="status">{readinessText}</p>}
        <div className="face-capture-actions">
          {!consent&&<button type="button" className="photo-primary" onClick={onStartCamera}>동의하고 카메라 켜기</button>}
          {cameraFailed&&consent&&!image&&<button type="button" className="photo-primary" onClick={onReconnect}>카메라 다시 연결</button>}
          {preflight&&consent&&!cameraFailed&&<button type="button" className="photo-primary" disabled={!ready||!tracking||!nativeDetail} onClick={onContinue}>카메라 확인 · 결제로 이동</button>}
          {!preflight&&consent&&!image&&!cameraFailed&&<button type="button" className="photo-primary"
            disabled={!ready||capturing||busy} onClick={onManual}>직접 촬영</button>}
          {image&&onAnalyze&&<button type="button" className="photo-primary" disabled={busy||!canAnalyze||!palmConfirmed} onClick={onAnalyze}>{rehearsalExample?"가상 사례로 결과 보기":"동의하고 분석 시작"}</button>}
          {image&&<button type="button" className="photo-secondary" onClick={onRetake} disabled={busy}>다시 촬영</button>}
          <button type="button" className="photo-secondary" onClick={onBack} disabled={busy}>{fieldCheck?"점검 메뉴로 돌아가기":"상품 선택으로 돌아가기"}</button>
        </div>
      </aside>
    </div>
  </section>;
}
