import React,{useEffect,useRef} from "react";
import {kioskLanguageOptions,entryCopy,intlProducts,formatLocalePrice} from "./locale-entry.js";
import "./language-entry.css";

export function LanguagePicker({onChoose,onBack,available=false,audio}){
 const ref=useRef(null);useEffect(()=>{ref.current?.focus({preventScroll:true});globalThis.speechSynthesis?.getVoices?.();},[]);
 return <main className="fg-locale" data-locale-picker="" aria-labelledby="fg-language-title">
  <div className="fg-locale-shell"><span className="fg-locale-brand">FORTUNE · 운명의 문</span>
  <h1 id="fg-language-title" tabIndex="-1" ref={ref}>언어를 선택해 주세요</h1>
  <p className="fg-locale-desc"><span lang="en">Choose your language</span> · <span lang="ja">言語を選択</span> · <span lang="zh-CN">请选择语言</span></p>
  <div className="fg-lang-options">{kioskLanguageOptions.map(({tag,native,caption},n)=><button type="button" key={tag} lang={tag} data-lang={tag} disabled={tag!=="ko"&&!available} onClick={()=>onChoose(tag)}>
   <span className="fg-locale-number" aria-hidden="true">0{n+1}</span><strong>{tag==="zh-CN"?"中文":native}</strong>{tag!=="ko"&&!available?<span className="fg-language-unavailable">{{en:"Currently unavailable",ja:"現在ご利用いただけません","zh-CN":"暂不可用"}[tag]}</span>:<span aria-hidden="true" className="fg-locale-arrow">↗</span>}
  </button>)}</div><button type="button" className="fg-locale-back" onClick={onBack}>← 처음으로 · Back</button>
 </div>{audio&&<div className="fg-locale-audio" aria-label="소리 설정"><button type="button" onClick={audio.toggleSound}>{audio.soundOn?"🔊 음성 ON":"🔇 음성 OFF"}</button><button type="button" disabled={!audio.musicAvailable} onClick={audio.toggleBgm}>{audio.musicOn?"♫ 분위기 ON":"♪ 분위기 OFF"}</button></div>}</main>;
}
export function ForeignLobby({locale,ready,products,available,known,recoverable,recoveryUnlocked,unlockRecovery,voice,toggleVoice,onChoose,onBack}){
 const t=entryCopy[locale], ref=useRef(null);
 useEffect(()=>{ref.current?.focus({preventScroll:true});},[locale]);
 return <main lang={locale} className="fg-locale" data-foreign-lobby={locale} aria-labelledby="fg-foreign-title"><div className="fg-locale-shell">
 <div className="fg-lobby-top"><span className="fg-locale-brand">FORTUNE · {t.brand}</span><div className="fg-lobby-actions">{toggleVoice&&<button type="button" className="fg-locale-back" aria-pressed={voice} onClick={toggleVoice}>{voice?t.voiceOn:t.voiceOff}</button>}<button type="button" className="fg-locale-back" onClick={onBack}>← {t.back}</button></div></div>
 <h1 id="fg-foreign-title" tabIndex="-1" ref={ref}>{t.title}</h1><p className="fg-locale-desc">{t.sub}</p>
 {ready!=="ready"&&<p className="fg-locale-warning" role="status" data-locale-status={ready}>{ready==="checking"?t.tools:t.notready}</p>}
 {recoverable&&!recoveryUnlocked&&<p className="fg-locale-warning" role="status">{t.staff} <button type="button" className="fg-locale-back" onClick={unlockRecovery}>{t.staffAction}</button></p>}
 {!known&&<p role="status">{t.sale}</p>}
 <div className="fg-product-grid">{products.map((product,i)=>{
   const [key,,amount,offer]=product; if(!t.names[key])return null;
   const enabled=intlProducts.includes(key)&&ready==="ready"&&(recoverable?recoveryUnlocked&&recoverable.kind===key:known&&available.has(key));
   return <button type="button" data-product={key} disabled={!enabled} key={key} onClick={()=>enabled&&onChoose(product)}><span className="fg-locale-number">{String(i+1).padStart(2,"0")}{offer?.recommended?" · "+t.note:""}</span>
   <strong>{t.names[key]}</strong><span>{t.desc[key]}</span><span className="fg-card-foot">{formatLocalePrice(amount,locale)}<small>{!intlProducts.includes(key)?t.camera:enabled?"→":t.unavailable}</small></span></button>
 })}</div>{known&&!products.length&&<p role="status">{t.empty}</p>}<footer>{t.terms}</footer>
 </div></main>;
}
