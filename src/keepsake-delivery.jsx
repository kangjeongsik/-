import React,{useEffect,useState} from "react";
import {KEEPSAKE_REVISION,KEEPSAKE_WISHES,KEEPSAKE_STYLES,keepsakeSelection,keepsakeAssetKinds} from "./keepsake-offer-policy.js";
const labels=Object.fromEntries(KEEPSAKE_WISHES.map(w=>[w.id,w.title]));
export function normalizeKeepsakeDelivery(kind,value){
 if(!value||typeof value!=="object"||Array.isArray(value)||!keepsakeSelection(kind,value.style,value.wish)||value.revision!==KEEPSAKE_REVISION||!Array.isArray(value.assets))return null;
 const expected=keepsakeAssetKinds(value.style);
 const seen=new Set();
 for(const a of value.assets){
  if(!a||typeof a!=="object"||Array.isArray(a)||!expected.includes(a.kind)||!Number.isSafeInteger(a.length)||a.length<=0||seen.has(a.kind))return null;
  seen.add(a.kind);
 }
 return {style:value.style,wish:value.wish,revision:value.revision,assets:expected.filter(k=>seen.has(k)),complete:seen.size===expected.length};
}
export default function KeepsakeDelivery({kind,preview=false,isSample=false}){
 const [grant,setGrant]=useState(null),[retry,setRetry]=useState(0);
 const token=!preview&&!isSample&&["annual","premium"].includes(kind)?globalThis.location?.pathname?.match(/^\/view\/([a-f0-9]{48})\/?$/u)?.[1]:null;
 useEffect(()=>{
  setGrant(null);if(!token)return;
  const controller=new AbortController();let alive=true;
  const publish=value=>{if(alive)setGrant({token,kind,retry,...value});};
  fetch("/api/keepsake-delivery/"+token,{cache:"no-store",credentials:"same-origin",signal:controller.signal}).then(async r=>{
    if([401,403,404,410].includes(r.status))return;
    if(!r.ok){publish({unavailable:true});return;}
    const value=normalizeKeepsakeDelivery(kind,await r.json());
    publish(value?{value}:{unavailable:true});
  }).catch(()=>publish({unavailable:true}));
  return()=>{alive=false;controller.abort()};
 },[token,kind,retry]);
 if(grant?.token!==token||grant?.kind!==kind||grant?.retry!==retry)return null;
 const retryButton=<button type="button" onClick={()=>setRetry(n=>n+1)}>기념품 다시 확인</button>;
 if(grant.unavailable)return <section className="mobile-reader-extra" aria-label="행운 기념품 확인"><p role="status">기념품 확인을 완료하지 못했어요. 구매하셨다면 통신 상태와 QR 열람 기간을 확인한 후 다시 시도해 주세요.</p>{retryButton}</section>;
 if(!grant.value)return null;
 const {value}=grant,base="/api/keepsake-delivery/"+token+"/";
 const has=k=>value.assets.includes(k);
 const assetNames={video:"완성 영상",card:value.style==="modern"?"고화질 카드":"고화질 부적",wallpaper:"잠금화면 이미지"};
 const missing=keepsakeAssetKinds(value.style).filter(k=>!has(k)).map(k=>assetNames[k]);
 const cardTitle=value.style==="modern"?"고화질 카드 저장":"고화질 부적 저장";
 return <section className="mobile-reader-extra" aria-label="구매한 행운 기념품">
  <h2>{labels[value.wish]} · {KEEPSAKE_STYLES[value.style].title}</h2>
  <p>구매하신 기념품이에요. QR 열람 기간 안에 원하는 파일을 내려받아 보관해 주세요.</p>
  {!value.complete&&<div role="status"><p>{value.assets.length?'모든 파일을 아직 확인할 수 없어요. 아래에 확인된 파일을 먼저 저장하거나 다시 확인해 주세요.':'저장할 파일을 아직 확인할 수 없어요. 잠시 뒤 다시 확인해 주세요.'}</p><p>아직 확인되지 않은 파일: {missing.join(' · ')}</p>{retryButton}</div>}
  {has("video")&&<><video controls playsInline preload="none" src={base+"video"} style={{display:"block",maxWidth:"100%",maxHeight:"65vh",margin:"auto",borderRadius:"12px"}}/><p><a href={base+"video?download=1"} download>완성 영상 저장</a></p></>}
  {has("card")&&<p><a href={base+"card?download=1"} download>{cardTitle}</a></p>}
  {has("wallpaper")&&<p><a href={base+"wallpaper?download=1"} download>잠금화면 이미지 저장</a></p>}
  <small>저장한 파일은 열람 기간이 지나도 보관할 수 있어요. 휴대전화의 다운로드 폴더 또는 사진 앱에서 저장 여부를 확인해 주세요.</small>
 </section>;
}
