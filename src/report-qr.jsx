import {StageClock} from "./stage-clock.jsx";
import {posterShareKey} from "./face-transform-client.js";
import React, {useEffect,useRef,useState} from "react";
import QRCode from "qrcode";
import "./report-qr-quick-link.css";
import {shareOrigin} from "../server/report-sharing";
import {isForeignLocale} from "./foreign-report-local.js";

const errors={
  share_no_lan:"공유에 사용할 LAN 주소를 자동으로 찾지 못했습니다. 같은 네트워크의 주소를 설정해 주세요.",
  share_lan_ambiguous:"여러 LAN 주소가 감지되었습니다. 휴대폰과 같은 네트워크의 주소를 지정해 주세요.",
  share_not_built:"모바일 보고서를 빌드한 뒤 공유 서버를 다시 시작해 주세요.",
  share_listener_failed:"LAN 공유 서버를 열 수 없습니다. 설정한 주소와 포트를 확인해 주세요.",
  share_disabled:"이 로컬 서버에서 LAN 공유가 꺼져 있습니다."
};

const localeQrCopy={
 en:{error:"The secure report QR code is temporarily unavailable.",wait:"Preparing your private report QR code…",retry:"Try QR code again",alt:"QR code for your private report"},
 ja:{error:"現在、安全な閲覧用QRコードを表示できません。",wait:"閲覧用QRコードを準備しています…",retry:"QRコードを再表示",alt:"鑑定結果の閲覧用QRコード"},
 "zh-CN":{error:"暂时无法显示可安全查看报告的二维码。",wait:"正在生成私人报告二维码…",retry:"重新生成二维码",alt:"私人报告二维码"}
};
export function ReportQrCode({result,allowLan,openLabel,requireHttps=false,onImageReady,locale}){
  const language=isForeignLocale(locale)?locale:null;
  const copy=language?localeQrCopy[language]:null;
  const [attempt,setAttempt]=useState(0);
  const [status,setStatus]=useState({image:"",error:"",href:""});
  useEffect(()=>{
    const controller=new AbortController();
    setStatus({image:"",error:"",href:""});
    const update=value=>{if(!controller.signal.aborted)setStatus({image:"",error:"",href:"",...value});};
    async function encode(href,preview=false){
      if(requireHttps){
        try{
          const url=new URL(href);
          if(url.protocol!=="https:"||url.username||url.password)throw Error();
          href=url.href;
        }catch{
          update({error:"안전한 전체 풀이 주소를 확인하지 못했습니다."});return;
        }
      }
      update({href});
      try{
        const image=await QRCode.toDataURL(href,{width:420,margin:4});
        update({image,href});
      }catch{update({href,error:preview?"미리 보기 QR을 만들지 못했습니다.":"QR 이미지를 만들지 못했습니다. 다시 시도해 주세요."});}
    }
    async function generate(){
      if(!language&&result.previewUrl){await encode(result.previewUrl,true);return;}
      const validToken=/^[a-f0-9]{48}$/.test(result.viewToken||"");
      if((requireHttps||language)&&!validToken){
        update({error:"전체 풀이 링크가 발급되지 않아 QR을 표시할 수 없어요.",retryable:false});return;
      }
      let settings;
      const timeout=setTimeout(()=>controller.abort("timeout"),10000);
      try{
        const response=await fetch("/api/settings",{signal:controller.signal,cache:"no-store"});
        if(!response.ok)throw Error();
        settings=await response.json();
      }catch{
        const error="공유 설정을 읽지 못했습니다. 서버 연결을 확인하고 다시 시도해 주세요.";
        if(controller.signal.reason==="timeout")setStatus({image:"",href:"",error});
        else update({error});
        return;
      }finally{clearTimeout(timeout);}
      const origin=shareOrigin(settings.shareOrigin||(!allowLan||requireHttps?location.origin:null));
      const unavailable=errors[settings.shareStatus]||"휴대전화에서 접속할 공유 주소가 설정되어 있지 않습니다.";
      if(!origin||((!allowLan||requireHttps)&&new URL(origin).protocol!=="https:")){
        update({error:origin?"운영 QR에는 안전한 HTTPS 공유 주소가 필요합니다.":unavailable});return;
      }
      if(!validToken){update({error:"결과를 받을 휴대전화용 토큰을 발급하지 못했습니다. 서버 연결을 확인해 주세요."});return;}
      const target=new URL("/view/"+result.viewToken,origin);
      if(language)target.searchParams.set("lang",language);
      if(result.type==="tarot"&&result.report?.editorialVersion==="card-answers-v3-live"&&/^[a-f0-9]{48}$/u.test(result.tarotSelectedShare??""))target.searchParams.set("tarotPath",result.tarotSelectedShare);
      if(result.type==="face"&&posterShareKey(result.facePosterShareKey))target.hash="poster="+result.facePosterShareKey;
      await encode(target.href);
    }
    void generate();
    return ()=>controller.abort();
  },[allowLan,attempt,result.viewToken,result.previewUrl,result.tarotSelectedShare,result.facePosterShareKey,requireHttps,language]);

  return <>
    {status.image&&<img className="fortune-share-image" onLoad={e=>{if(e.currentTarget.naturalWidth>0)onImageReady?.(true);}} src={status.image} alt={copy?.alt??(openLabel?"전체 풀이 QR 코드":"운세 결과 열람 QR 코드")}/>}
    {openLabel&&status.href&&<a className="time-qr-link" href={status.href} target="_blank" rel="noreferrer">{openLabel}</a>}
    {status.error&&<div className="fortune-share-feedback"><p role="alert">{copy?.error??status.error}</p>{status.retryable!==false&&<button type="button" className="secondary" onClick={()=>setAttempt(value=>value+1)}>{copy?.retry??"QR 다시 시도"}</button>}</div>}
    {!status.image&&!status.error&&<p role="status">{copy?.wait??"결과 열람 QR을 준비하고 있습니다."}</p>}
  </>;
}

export function ReportQrDialog({result,allowLan,close,certificate=false,privateDetail=false,leave,localOnly=false,autoExit}){
  const [scannable,setScannable]=useState(false);
  const ref=useRef(null);
  useEffect(()=>{
    ref.current.showModal();
    window.dispatchEvent(new Event("fortune-qr-open"));
    return ()=>window.dispatchEvent(new Event("fortune-qr-close"));
  },[]);
  return <dialog ref={ref} aria-labelledby="qr-receive-heading" className="fortune-keyboard fortune-qr" onCancel={e=>{e.preventDefault();close();}}>
    <h2 id="qr-receive-heading">{privateDetail?"개인 상담 전문 받기":certificate?"휴대폰으로 인연 증서 받기":"휴대폰으로 결과 받기"}</h2>
    <p>{localOnly?"개발용 QR입니다. 이 PC에서만 열립니다.":privateDetail?"두 사람의 상세 상담이 포함된 개인 링크입니다. 보관기간 내 링크를 가진 사람이 열 수 있으므로 공개 공유에 사용하지 마세요.":
      certificate?"카메라로 QR을 스캔하고 증서를 이미지로 저장하세요. 링크를 가진 사람은 보관기간 동안 두 사람의 애칭이 담긴 증서를 열 수 있습니다.":
        "카메라로 QR을 스캔하세요. 링크를 가진 사람은 보관기간 동안 결과를 열 수 있습니다."}</p>
    {autoExit&&<StageClock key={String(scannable)} seconds={scannable?60:75} quiet={!scannable} kind={4} onElapsed={()=>autoExit(!scannable)}/>}
    <ReportQrCode result={result} onImageReady={autoExit?setScannable:undefined} allowLan={allowLan} requireHttps={!localOnly&&location.protocol==="https:"}
      openLabel={certificate?"증서 열기":privateDetail?"상세 궁합 열기":localOnly?"이 기기에서 열기":"전체 풀이 열기"}/>
    {leave&&<><p>지금 QR을 저장하면 체험을 마친 뒤에도 운명서를 받을 수 있습니다.</p><button className="secondary" onClick={leave}>처음으로</button></>}
     {autoExit&&<button className="primary kiosk-final-home" type="button" onClick={()=>autoExit(!scannable)}>⌂ 처음으로</button>}
    <button className="primary" onClick={close}>닫기</button>
  </dialog>;
}
