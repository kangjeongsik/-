import React,{useEffect,useRef,useState} from "react";
import {KEEPSAKE_PRICE,KEEPSAKE_WISHES,KEEPSAKE_STYLES,keepsakeStyles,keepsakeSelection,keepsakeRecommendation,keepsakePreviewPath} from "./keepsake-offer-policy.js";
import "./keepsake-offer.css";
const OFFER_IDLE_MS=60000;
export function KeepsakeOffer({result,onContinue,onActive,sample=false}){
 const product=result.type,styles=keepsakeStyles(product),rec=keepsakeRecommendation(result);
 const [style,setStyle]=useState(styles[0]),[wish,setWish]=useState(rec?.wish??"wealth"),[touch,setTouch]=useState(0);
 const heading=useRef(null),finished=useRef(false),onExit=useRef(onContinue);
 onExit.current=onContinue;
 const done=()=>{if(finished.current)return;finished.current=true;onExit.current?.();};
 useEffect(()=>{heading.current?.focus({preventScroll:true});},[]);
 useEffect(()=>{onActive?.(true);return()=>onActive?.(false);},[onActive]);
 useEffect(()=>{if(sample)return;const timer=setTimeout(done,OFFER_IDLE_MS);return()=>clearTimeout(timer);},[sample,touch]);
 const selectStyle=(s)=>{if(styles.includes(s)){setStyle(s);setTouch(x=>x+1);}};
 const selectWish=(w)=>{if(keepsakeSelection(product,style,w)){setWish(w);setTouch(x=>x+1);}};
 const selected=KEEPSAKE_WISHES.find(w=>w.id===wish);
 const suggested=rec&&KEEPSAKE_WISHES.find(w=>w.id===rec.wish);
 if(!selected||!styles.length)return null;
 return <main className="keepsake-offer" data-keepsake-product={product} data-keepsake-style={style} data-keepsake-wish={wish}>
  <header><span>FORTUNE · 운명의 문</span>{sample&&<span className="keepsake-example">예시 화면 · 실결제 없음</span>}</header>
  <h1 ref={heading} tabIndex={-1}>{product==="annual"?"2027 행운을 간직하세요":"내 사주에 담긴 소망 한 가지"}</h1>
  {rec?<section className="keepsake-recommend"><p>{rec.text}</p><p><strong>{suggested.title}</strong>의 의미를 담아 마음에 새기고 싶은 소망으로 간직해 보세요.</p></section>
   :<p className="keepsake-recommend">올해 가장 간직하고 싶은 소망을 선택해 보세요. 하나의 운이 가장 약하다고 단정하지 않겠습니다.</p>}
  {product==="premium"&&<div role="group" aria-label="디자인 종류" className="keepsake-styles">{styles.map(s=><button key={s} type="button" aria-pressed={style===s} onClick={()=>selectStyle(s)}><strong>{KEEPSAKE_STYLES[s].title}</strong><span>{KEEPSAKE_STYLES[s].description}</span></button>)}</div>}
  <div className="keepsake-grid" role="group" aria-label="소망 선택">{KEEPSAKE_WISHES.map(w=><button key={w.id} type="button" aria-pressed={wish===w.id} onClick={()=>selectWish(w.id)}>
   <img src={keepsakePreviewPath(product,style,w.id)} alt={w.title+" 구매 전 흐린 미리보기"} draggable="false"/>
   <strong>{w.title}</strong><small>{w.meaning}</small>{rec?.wish===w.id&&<span className="keepsake-badge">추천</span>}</button>)}</div>
  <section className="keepsake-summary"><strong>{selected.title} · {KEEPSAKE_STYLES[style].title}</strong><b>{KEEPSAKE_PRICE.toLocaleString("ko-KR")}원</b><small>{style==="modern"?"고화질 맞춤 카드 + 휴대전화 잠금화면":"고화질 디지털 부적"}</small></section>
  <p id="keepsake-purchase-disabled" role="status" className="keepsake-ready">결제 단말기 연결 준비 중입니다. 현재 추가 결제되지 않습니다.</p>
  <nav><button className="keepsake-buy" type="button" disabled aria-describedby="keepsake-purchase-disabled">선택 상품 구매 · 2,000원</button>
   <button className="keepsake-next" type="button" onClick={done}>구매하지 않고 리포트 받기</button></nav>
  <p className="keepsake-note">구매 여부에 따라 상담 내용은 달라지지 않습니다. 전통 문화에서 영감을 받은 디지털 기념품으로, 운의 변화를 보장하지 않습니다.</p>
 </main>;
}
export default function KeepsakeExample(){
 const type=new URLSearchParams(location.search).get("product")==="premium"?"premium":"annual";
 const [closed,setClosed]=useState(false);
 const result={type,charts:[{counts:{"목":2,"화":2,"토":2,"금":2,"수":0}}]};
 return <>{!closed?<KeepsakeOffer result={result} sample onContinue={()=>setClosed(true)}/>:<main className="keepsake-offer" data-keepsake-demo-done="true"><h1>기존 리포트 화면으로 돌아갑니다</h1><p>실제 상담의 QR과 결제 내역은 변경되지 않았습니다.</p><button onClick={()=>setClosed(false)}>디자인 다시 보기</button></main>}<div className="keepsake-example-nav"><a href="/keepsake-preview?product=annual">신년운세 예시</a><a href="/keepsake-preview?product=premium">프리미엄 예시</a></div></>;
}
