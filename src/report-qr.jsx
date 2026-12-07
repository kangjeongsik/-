import React, {useEffect,useRef,useState} from "react";
import QRCode from "qrcode";
import {shareOrigin} from "../server/report-sharing";

const errors={
  share_no_lan:"공유에 사용할 LAN 주소를 자동으로 찾지 못했습니다. 같은 네트워크의 주소를 설정해 주세요.",
  share_lan_ambiguous:"여러 LAN 주소가 감지되었습니다. 휴대폰과 같은 네트워크의 주소를 지정해 주세요.",
  share_not_built:"모바일 보고서를 빌드한 뒤 공유 서버를 다시 시작해 주세요.",
  share_listener_failed:"LAN 공유 서버를 열 수 없습니다. 설정한 주소와 포트를 확인해 주세요.",
  share_disabled:"이 로컬 서버에서 LAN 공유가 꺼져 있습니다."
};

export function ReportQrCode({result,allowLan}){
  const [attempt,setAttempt]=useState(0);
  const [status,setStatus]=useState({image:"",error:""});
  useEffect(()=>{
    const controller=new AbortController();
    setStatus({image:"",error:""});
    async function generate(){
      if(result.previewUrl){
        try{
          const image=await QRCode.toDataURL(result.previewUrl,{width:420,margin:4});
          if(!controller.signal.aborted)setStatus({image,error:""});
        }catch{if(!controller.signal.aborted)setStatus({image,error:"로컬 샘플 QR을 만들지 못했습니다."});}
        return;
      }
      let settings;
      try{
        const response=await fetch("/api/settings",{signal:controller.signal,cache:"no-store"});
        if(!response.ok)throw new Error();
        settings=await response.json();
      }catch{
        if(!controller.signal.aborted)setStatus({image:"",error:"공유 설정을 읽지 못했습니다. 서버 연결을 확인하고 다시 시도해 주세요."});
        return;
      }
      const origin=shareOrigin(settings.shareOrigin||(!allowLan?location.origin:null));
      const unavailable=errors[settings.shareStatus]||"휴대폰에서 접근할 공유 주소가 설정되어 있지 않습니다.";
      if(controller.signal.aborted)return;
      if(!origin||(!allowLan&&new URL(origin).protocol!=="https:")){setStatus({image:"",error:origin?"운영 QR에 사용할 HTTPS 공유 주소가 필요합니다.":unavailable});return;}
      if(!/^[a-f0-9]{48}$/.test(result.viewToken||"")){setStatus({image:"",error:"서버가 이 보고서의 열람 토큰을 발급하지 못했습니다. 공유 설정을 확인해 주세요."});return;}
      try{
        const image=await QRCode.toDataURL(new URL("/view/"+result.viewToken,origin).href,{width:420,margin:4});
        if(!controller.signal.aborted)setStatus({image,error:""});
      }catch{
        if(!controller.signal.aborted)setStatus({image:"",error:"QR 이미지를 만들지 못했습니다. 다시 시도해 주세요."});
      }
    }
    void generate();
    return ()=>controller.abort();
  },[allowLan,attempt,result.viewToken,result.previewUrl]);
  if(status.image)return <img className="fortune-share-image" src={status.image} alt="상담 결과 열람 QR 코드" />;
  if(status.error)return <div className="fortune-share-feedback"><p role="alert">{status.error}</p><button className="secondary" onClick={()=>setAttempt(value=>value+1)}>QR 다시 시도</button></div>;
  return <p role="status">결과 수령 QR을 준비하고 있습니다.</p>;
}

export function ReportQrDialog({result,allowLan,close,certificate=false,privateDetail=false,leave,localOnly=false}){
  const ref=useRef(null);
  useEffect(()=>{
    ref.current.showModal();
    window.dispatchEvent(new Event("fortune-qr-open"));
    return ()=>window.dispatchEvent(new Event("fortune-qr-close"));
  },[]);
  return <dialog ref={ref} className="fortune-keyboard fortune-qr" onCancel={e=>{e.preventDefault();close();}}>
    <h2>{privateDetail?"개인 상담 전문 받기":certificate?"휴대폰으로 인연 증서 받기":"휴대폰으로 결과 받기"}</h2>
    <p>{localOnly?"개발용 QR입니다. 이 PC에서만 열립니다.":privateDetail?"두 사람의 상세 상담이 포함된 개인 링크입니다. 보관기간 내 링크를 가진 사람이 열 수 있으므로 공개 공유에 사용하지 마세요.":
      certificate?"카메라로 QR을 스캔하고 증서를 이미지로 저장하세요. 링크를 가진 사람은 보관기간 동안 두 사람의 애칭이 담긴 증서를 열 수 있습니다.":
        "카메라로 QR을 스캔하세요. 링크를 가진 사람은 보관기간 동안 결과를 열 수 있습니다."}</p>
    <ReportQrCode result={result} allowLan={allowLan}/>
    {leave&&<><p>지금 QR을 저장하면 체험을 마친 뒤에도 운명서를 받을 수 있습니다.</p><button className="secondary" onClick={leave}>체험 마치기</button></>}
    <button className="primary" onClick={close}>닫기</button>
  </dialog>;
}
