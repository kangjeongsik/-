import React,{useMemo,useState} from "react";
import {createRoot} from "react-dom/client";
import {ConsultationFilm} from "../src/consultation-film.jsx";
import MobileReport from "../src/mobile-report.jsx";
import {project} from "./tarot-ab-view.mjs";
import "../src/style.css";
import "./tarot-portrait-review.css";
const pause=()=>{};
const narration={enabled:false,state:"idle",stop:pause,playScene:pause};
const query=new URLSearchParams(location.search);
if(query.get("profile")==="portrait43")document.documentElement.classList.add("tarot-portrait-review");
const sample=await fetch("/tarot-ab-example.json",{cache:"no-store"}).then(r=>r.ok?r.json():null).catch(()=>null);
function Preview(){
 const [model,setModel]=useState(["astra","sol"].includes(query.get("model"))?query.get("model"):"astra");
 const [door,setDoor]=useState(query.get("door"));
 const [started,start]=useState(false);
 const isQr=query.get("view")==="qr";
 const path=(id)=>location.origin+location.pathname+"?view=qr&model="+model+(id?"&door="+encodeURIComponent(id):"");
 const result=useMemo(()=>{try{return project(sample,model,door,{qr:isQr,previewUrl:isQr?undefined:path(door)});}catch{return null;}},[model,door,isQr]);
 if(isQr)return result?<MobileReport result={result} preview backHref={location.pathname}/>:<main className="mobile-reader"><h1>선택한 타로 결과가 없어요.</h1></main>;
 if(started&&result)return <ConsultationFilm result={result} settings={{}} soundOn={false} narration={narration} onPreviewTarotDoor={setDoor} finish={()=>{setDoor(null);start(false);}}/>;
 return <main className="mobile-reader"><h1>운명의 문 · 타로 비교 테스트</h1>
 <p>실제 AI 응답을 불러와 재생합니다. 결제나 운영 데이터 변경이 없는 테스트입니다. 음성은 이 미리보기에서 재생하지 않습니다.</p>
 <label>모델 <select value={model} onChange={e=>setModel(e.target.value)}><option value="astra">Astra</option><option value="sol">Sol</option></select></label>
 {result?<><h2>{result.question}</h2><ol>{result.cards.map(x=><li key={x.id}>{x.name} {x.reversed?"역방향":"정방향"}</li>)}</ol>
 <button onClick={()=>start(true)}>상담 시작</button></>:<p role="status">검증된 풀이가 아직 없습니다.</p>}</main>;
}
createRoot(document.getElementById("root")).render(<Preview/>);
