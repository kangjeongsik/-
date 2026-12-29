import React,{useLayoutEffect,useRef,useState} from "react";

const labels={
 ko:["남은 시간","초","시간 내 미선택 시 자동 진행","시간 내 미선택 시 건너뜁니다","QR 확인 후 첫 화면으로 돌아갑니다","미선택 시 접수를 보관하고 종료합니다","음성 없이 풀이를 이어갑니다","시간 내 미선택 시 남은 카드를 자동 선택합니다"],
 en:["Time left","s","Continues automatically","Skipped if not selected","Scan now · Returns to home","No response: exit and keep receipt","Continue with text only","Unchosen cards are drawn automatically"],
 ja:["残り","秒","未選択の場合は自動で進みます","未選択の場合はスキップします","QRを読み取ってください。ホームに戻ります","未選択の場合は受付を保留して終了します","音声なしで読み進めます","未選択のカードは自動で引きます"],
 zh:["剩余时间","秒","未选择将自动继续","未选择将跳过","请扫码，倒计时结束后返回首页","未选择将保留订单并退出","将继续显示文字解读","未选的牌将自动抽取"]
};
export function Remaining({seconds,locale="ko",kind=2,quiet=false}){
 const l=labels[locale.split("-")[0]]??labels.ko;
 const returnAt=useRef(kind===4?Date.now()+seconds*1000:undefined);
 if(quiet)return <span hidden aria-hidden="true" data-kiosk-return-at={returnAt.current}/>;
 return <div data-kiosk-return-at={returnAt.current} role="timer" aria-live="off" data-stage-countdown={kind} style={{position:"fixed",insetBlockStart:"max(10px,env(safe-area-inset-top))",left:"50%",transform:"translateX(-50%)",zIndex:105,pointerEvents:"none",display:"flex",flexWrap:"wrap",justifyContent:"center",alignItems:"center",gap:"0 16px",width:"max-content",maxWidth:"94vw",boxSizing:"border-box",padding:"6px 16px",borderRadius:16,background:"#10192c",color:seconds<=5?"#ffe18d":"white",border:seconds<=5?"4px double #ffe18d":"2px solid #c3ad7d",lineHeight:1.25,textAlign:"center"}}>
  <strong style={{fontSize:"clamp(22px,3.25vmin,40px)",fontVariantNumeric:"tabular-nums",color:"inherit"}}>{seconds<=5?"! ":""}{l[0]} {seconds}{l[1]}</strong>
  <span style={{fontSize:"clamp(16px,1.9vmin,24px)",color:"inherit"}}>{l[kind]}</span>
 </div>;
}

// Mount once per order and step. Never synthesize a tap or consent.
export function StageClock({seconds=15,locale,kind,onElapsed,blocked,onAbandoned,quiet=false}){
 const action=useRef(null),[left,setLeft]=useState(seconds);
 useLayoutEffect(()=>{action.current={onElapsed,blocked,onAbandoned};});
 useLayoutEffect(()=>{
   const end=performance.now()+seconds*1000,abandonAt=Date.now()+600000;
   let live=true;
   const tick=()=>{
     if(!live)return;
     const n=Math.ceil((end-performance.now())/1000);
     if(n>0){setLeft(n);return;}
     const {onElapsed,blocked,onAbandoned}=action.current;
     const locked=blocked?.();
     // Wait for a transient lock only. Never retry a dispatched action.
     if(locked&&performance.now()-end<2000)return;
     live=false;clearInterval(id);
     if(onAbandoned&&(locked||Date.now()>=abandonAt))onAbandoned();
     else onElapsed?.();
   };
   const id=setInterval(tick,200);
   return()=>{live=false;clearInterval(id);};
 },[seconds]);
 return quiet&&kind!==4?null:<Remaining key={quiet?"loading":"visible"} quiet={quiet} seconds={quiet?seconds:Math.min(seconds,left)} locale={locale} kind={kind}/>;
}
