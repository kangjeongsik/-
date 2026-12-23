import React,{useEffect,useState} from "react";
const labels={wealth:"재물복",relationship:"인연복",achievement:"성취복",peace:"평안복"};
export default function KeepsakeDelivery({kind,preview=false,isSample=false}){
 const [grant,setGrant]=useState(null);
 const token=!preview&&!isSample&&["annual","premium"].includes(kind)?globalThis.location?.pathname?.match(/^\/view\/([a-f0-9]{48})\/?$/u)?.[1]:null;
 useEffect(()=>{
  setGrant(null);if(!token)return;
  const controller=new AbortController();let alive=true;
  fetch("/api/keepsake-delivery/"+token,{cache:"no-store",credentials:"same-origin",signal:controller.signal}).then(async r=>r.ok?r.json():null).then(value=>{
    if(alive&&value&&Object.hasOwn(labels,value.wish)&&["modern","traditional"].includes(value.style)&&value.revision==="2027-gold-v1"&&Array.isArray(value.assets))setGrant({token,value});
  }).catch(()=>{});return()=>{alive=false;controller.abort()};
 },[token]);
 if(grant?.token!==token||!grant?.value)return null;
 const {value}=grant,base="/api/keepsake-delivery/"+token+"/";
 const has=kind=>value.assets.some(a=>a.kind===kind);
 return <section className="mobile-reader-extra" aria-label="구매한 행운 기념품">
  <h2>{labels[value.wish]} · {value.style==="modern"?"2027 행운 카드":"전통 부적"}</h2>
  <p>구매하신 기념품이에요. 열람 기간 안에 보관해 주세요.</p>
  {has("video")&&<><video controls playsInline preload="none" src={base+"video"} style={{display:"block",maxWidth:"100%",maxHeight:"65vh",margin:"auto",borderRadius:"12px"}}/><p><a href={base+"video?download=1"} download>완성 영상 저장</a></p></>}
  {has("card")&&<p><a href={base+"card?download=1"} download>고화질 카드 저장</a></p>}
  {has("wallpaper")&&<p><a href={base+"wallpaper?download=1"} download>잠금화면 이미지 저장</a></p>}
  <small>이미 저장한 파일은 열람 기간이 지나도 보관할 수 있습니다.</small>
 </section>;
}
