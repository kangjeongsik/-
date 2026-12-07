import React,{useEffect,useRef,useState} from "react";
import QRCode from "qrcode";
import { wishSealFields, wishSealLink, wishSeals } from "./wish-seal-data.js";
import "./wish-seal.css";

function drawSeal(canvas,fields){
  const ctx=canvas.getContext("2d");
  const seal=wishSeals.find(item=>item.id===fields.type);
  const bg=ctx.createRadialGradient(450,470,20,450,470,720);
  bg.addColorStop(0,"#4b3041");bg.addColorStop(1,"#140f1e");
  ctx.fillStyle=bg;ctx.fillRect(0,0,900,1120);
  ctx.strokeStyle=seal.color;ctx.lineWidth=2;
  ctx.strokeRect(35,35,830,1050);
  ctx.globalAlpha=.35;ctx.strokeRect(54,54,792,1012);ctx.globalAlpha=1;
  ctx.save();ctx.translate(450,455);
  for(const radius of [230,252]){
    ctx.beginPath();ctx.arc(0,0,radius,0,Math.PI*2);ctx.stroke();
  }
  for(let i=0;i<seal.petals;i++){
    ctx.save();ctx.rotate(i*Math.PI*2/seal.petals+seal.twist);
    ctx.beginPath();ctx.moveTo(0,-45);ctx.bezierCurveTo(-114,-130,-42,-179,0,-218);
    ctx.bezierCurveTo(54,-158,111,-101,0,-45);ctx.stroke();ctx.restore();
  }
  ctx.restore();
  ctx.textAlign="center";ctx.fillStyle=seal.color;
  ctx.font="26px sans-serif";ctx.fillText("FORTUNE · 운명의 문",450,135);
  ctx.font="52px Batang, serif";ctx.fillText(seal.title+"의 인장",450,195);
  ctx.font="65px Batang, serif";ctx.fillText(fields.element||"願",450,479);
  ctx.fillStyle="#fff1db";ctx.font="bold 42px sans-serif";
  ctx.fillText(fields.name?`${fields.name}님의 소망`:"나의 소망",450,785,735);
  ctx.font="29px sans-serif";ctx.fillText(fields.wish||seal.meaning,450,855,735);
  ctx.fillStyle=seal.color;ctx.font="21px sans-serif";ctx.fillText("디지털 기념품 · 디자인 미리보기",450,1000);
}

export function WishSealPreview(){
  const [fields,setFields]=useState(()=>wishSealFields(Object.fromEntries(new URLSearchParams(location.hash.slice(1)))));
  const [qr,setQr]=useState("");
  const [error,setError]=useState("");
  const canvas=useRef(null);
  const revision=useRef(0);
  useEffect(()=>{drawSeal(canvas.current,wishSealFields(fields));},[fields]);
  const edit=(key,value)=>{
    revision.current++;
    setQr("");setError("");setFields(current=>({...current,[key]:value}));
  };
  const share=async()=>{
    const request=++revision.current;
    try{
      const code=await QRCode.toDataURL(wishSealLink(location.origin,fields),{width:340,margin:2,errorCorrectionLevel:"M"});
      if(request===revision.current)setQr(code);
    }catch{if(request===revision.current)setError("QR을 만들지 못했습니다. 잠시 후 다시 시도해 주세요.");}
  };
  const save=()=>{
    const link=document.createElement("a");link.download="FORTUNE-wish-seal.png";
    link.href=canvas.current.toDataURL("image/png");link.click();
  };
  return <main className="wish-seal">
    <header><span>FORTUNE · 운명의 문</span><h1>소망의 인장</h1>
      <p>간직하고 싶은 마음을 담는 디지털 기념품입니다. 이 화면은 디자인 검토용이며 판매와 실물 제작은 준비 중입니다.</p></header>
    <div className="wish-seal-layout">
      <canvas ref={canvas} width={900} height={1120} role="img" aria-label="소망의 인장 미리보기"/>
      <section className="wish-seal-controls">
        <fieldset><legend>인장 선택</legend>{wishSeals.map(seal=><button key={seal.id} type="button"
          aria-pressed={fields.type===seal.id} onClick={()=>edit("type",seal.id)}>{seal.title}</button>)}</fieldset>
        <label>이름 또는 별칭<input value={fields.name} maxLength={12} onChange={event=>edit("name",event.target.value)}/></label>
        <label>오행 상징<select value={fields.element} onChange={event=>edit("element",event.target.value)}>
          <option value="">선택 안 함</option>{["목","화","토","금","수"].map(item=><option key={item}>{item}</option>)}
        </select></label>
        <label>간직할 소망<input value={fields.wish} maxLength={24} onChange={event=>edit("wish",event.target.value)}/></label>
        <div className="wish-seal-actions"><button type="button" onClick={save}>PNG 저장</button>
          <button type="button" onClick={share}>입력 내용으로 QR 만들기</button></div>
        <small>QR을 받은 사람은 이름과 소망을 볼 수 있습니다. 공유해도 괜찮은 별칭과 소망을 넣고, 같은 개발 서버에 접속해 주세요.</small>
        {qr&&<img src={qr} alt="현재 인장 미리보기 QR"/>}{error&&<p role="alert">{error}</p>}
      </section>
    </div>
  </main>;
}
