import React,{useEffect,useRef,useState} from "react";
import {futureBirth,validBirth,validPerson} from "./birth-input";
import {tarotQuestions} from "./tarot-question-bank";
import {foreignJourneyCopy,foreignTopics,foreignTarotQuestion,foreignTopic} from "./foreign-journey-copy.js";
import "./foreign-journey.css";
import {playLocaleStage} from "./foreign-guidance.js";

const ready=person=>validPerson(person)&&!futureBirth(person);
function BirthFields({value,setValue,title,t}){
  const [pad,setPad]=useState(null);
  const update=fields=>setValue({...value,...fields});
  const dateFormat=d=>[d.slice(0,4),d.slice(4,6),d.slice(6,8)].filter(Boolean).join("-");
  const timeFormat=d=>[d.slice(0,2),d.slice(2,4)].filter(Boolean).join(":");
  const keypad=(field,format,max)=>pad===field&&<div className="foreign-cards" data-numeric-field={field}>
    {[..."1234567890","⌫","✓"].map(key=><button type="button" key={key} aria-label={key==="⌫"?t.erase:key==="✓"?t.done:key}
      onClick={()=>{if(key==="✓"){setPad(null);return;}const d=value[field].replace(/\D/g,"");update({[field]:format(key==="⌫"?d.slice(0,-1):(d+key).slice(0,max))});}}>{key}</button>)}
  </div>;
  return <fieldset><legend>{title}</legend>
    <label>{t.name}<input value={value.name} maxLength={24} autoComplete="off" onChange={e=>update({name:e.target.value})}/></label>
    <label>{t.calendar}<select value={value.calendar} onChange={e=>update({calendar:e.target.value,leap:false})}><option value="solar">{t.solar}</option><option value="lunar">{t.lunar}</option></select></label>
    {value.calendar==="lunar"&&<label className="foreign-check"><input type="checkbox" checked={Boolean(value.leap)} onChange={e=>update({leap:e.target.checked})}/>{t.leap}</label>}
    <label>{t.birth}<input aria-invalid={Boolean(value.birth&&!validBirth(value))} value={value.birth} placeholder="YYYY-MM-DD" onFocus={()=>setPad("birth")} onClick={()=>setPad("birth")} inputMode="none" autoComplete="off"
      onChange={e=>{const d=e.target.value.replace(/\D/g,"").slice(0,8);update({birth:[d.slice(0,4),d.slice(4,6),d.slice(6,8)].filter(Boolean).join("-")});}}/></label>{keypad("birth",dateFormat,8)}
    {value.birth.length===10&&!validBirth(value)&&<p role="alert">{t.invalid}</p>}
    {futureBirth(value)&&<p role="alert">{t.future}</p>}
    <label>{t.time}<input disabled={Boolean(value.timeUnknown)} value={value.time} placeholder="HH:MM" onFocus={()=>setPad("time")} onClick={()=>setPad("time")} inputMode="none" autoComplete="off" onChange={e=>{const d=e.target.value.replace(/\D/g,"").slice(0,4);update({time:[d.slice(0,2),d.slice(2)].filter(Boolean).join(":")});}}/></label>{!value.timeUnknown&&keypad("time",timeFormat,4)}
    <label className="foreign-check"><input type="checkbox" checked={Boolean(value.timeUnknown)} onChange={e=>update({timeUnknown:e.target.checked,time:""})}/>{t.unknown}</label>
    <label>{t.gender}<select value={value.gender} onChange={e=>update({gender:e.target.value})}><option value="male">{t.male}</option><option value="female">{t.female}</option></select></label>
  </fieldset>;
}
function BirthSummary({person,title,t}){
 return <dl aria-label={title}><dt>{title}{person.name&&(" · "+person.name)}</dt><dd>{person.birth} · {t[person.calendar]}{person.calendar==="lunar"&&person.leap&&(" · "+t.leap)} · {person.timeUnknown?t.unknown:person.time} · {t[person.gender]}</dd></dl>;
}
export function ForeignJourney({annualNotice,locale,screen,kind,title,price,noCharge,recovering,terminalUnavailable,busy,error,form,setForm,partner,setPartner,relationship,setRelationship,back,edit,next,approve,begin,retry,orderId,tarotTopic,setTarotTopic,tarotQuestionId,selectQuestion,tarotOrder=[],selectedCards=[],selectCard,readTarot,startShuffle,voiceEnabled=false,fixedQa=false}){
 const t=foreignJourneyCopy[locale];
 const [consent,setConsent]=useState(false);
 const heading=useRef(null);
 useEffect(()=>{setConsent(false);heading.current?.focus({preventScroll:true});window.scrollTo(0,0);},[screen,kind]);
 useEffect(()=>{if(screen==="tarotShuffle")startShuffle?.();},[screen,startShuffle]);
 useEffect(()=>voiceEnabled?playLocaleStage(locale,screen):undefined,[locale,screen,voiceEnabled]);
 if(!t)return null;
 const qaLabel={en:"Operator check: sample data only.",ja:"運営確認：サンプルデータのみ。","zh-CN":"运营验证：仅使用示例数据。"}[locale];
 const couple=kind==="couple", tariff="₩"+price;
 const personReady=kind==="tarot"?typeof tarotQuestionId==="string":validPerson(form)&&!futureBirth(form)&&(!couple||ready(partner));
 const bank=tarotQuestions(tarotTopic);
 const question=foreignTarotQuestion(tarotTopic,bank.findIndex(q=>q.id===tarotQuestionId),locale);
 const stop=<button type="button" className="secondary" disabled={busy} onClick={back}>{t.back}</button>;
 const shell=(label,body)=><main className="foreign-journey" lang={locale} data-stage={screen}><small>FORTUNE</small><h1 ref={heading} tabIndex={-1}>{label}</h1>{title&&<p>{title}</p>}{body}<p className="foreign-notice">{t.notice}</p></main>;
 switch(screen){
 case "input":return shell(t.birthInfo,<>{couple&&<label>{t.relationship}<select value={relationship} onChange={e=>setRelationship(e.target.value)}>{["partners","married","dating","friends"].map(id=><option key={id} value={id}>{t[id]}</option>)}</select></label>}
   {fixedQa?<><p role="note">{qaLabel}</p><BirthSummary person={form} title={couple?t.first:t.birthInfo} t={t}/>{couple&&<BirthSummary person={partner} title={t.second} t={t}/>}</>:<div className="foreign-form"><BirthFields value={form} setValue={setForm} title={couple?t.first:t.birthInfo} t={t}/>{couple&&<BirthFields value={partner} setValue={setPartner} title={t.second} t={t}/>}</div>}
   {annualNotice&&<p role="alert">{annualNotice}</p>}
   <div className="foreign-actions">{stop}<button type="button" className="primary" disabled={!personReady||Boolean(annualNotice)} onClick={next}>{t.confirm}</button></div></>);
 case "tarotTopics":return shell(t.topic,<><div className="foreign-options">{Object.keys(foreignTopics).map(id=><button type="button" key={id} onClick={()=>setTarotTopic(id)}>{foreignTopic(id,locale)}</button>)}</div>{stop}</>);
 case "tarotQuestions":return shell(t.question,<><p>{foreignTopic(tarotTopic,locale)}</p><div className="foreign-options">{bank.map(({id},i)=><button type="button" key={id} onClick={()=>selectQuestion(id)} disabled={!foreignTarotQuestion(tarotTopic,i,locale)}>{foreignTarotQuestion(tarotTopic,i,locale)}</button>)}</div>{stop}</>);
 case "pay":return shell(t.confirm,<>{kind==="tarot"?<p>{question}</p>:<><BirthSummary person={form} title={couple?t.first:t.birthInfo} t={t}/>{couple&&<><p>{t.relationship}: {t[relationship]}</p><BirthSummary person={partner} title={t.second} t={t}/><label className="foreign-check"><input type="checkbox" checked={consent} disabled={busy} onChange={e=>setConsent(e.target.checked)}/><span>{t.consent}<br/><small>{t.consentShare}</small></span></label></>}</>}
   {fixedQa&&<p role="note">{qaLabel}</p>}<p><strong>{noCharge?t.noCharge:t.price+": "+tariff}</strong></p>{terminalUnavailable&&<p role="status">{t.terminal}</p>}{error&&<p role="alert">{t.paymentError}</p>}
   <div className="foreign-actions"><button type="button" className="secondary" disabled={busy} onClick={edit||back}>{t.edit}</button>
   <button type="button" className="primary" disabled={busy||terminalUnavailable||!personReady||(couple&&!consent)||(kind==="tarot"&&!question)} onClick={approve}>{busy?t.pending:recovering?t.recover:noCharge?t.begin:t.pay}</button></div></>);
 case "approved":return shell(t.approved,<><p>{noCharge?t.noCharge:tariff}</p><button type="button" className="primary" disabled={busy} onClick={begin}>{t.begin}</button></>);
 case "tarotShuffle":return shell(t.shuffle,<p role="status">{t.pending}</p>);
 case "tarotPick":return shell(t.draw,<><p aria-live="polite">{selectedCards.length} / 3</p><div className="foreign-cards">{tarotOrder.map((card,i)=><button type="button" aria-label={t.card+" "+(i+1)} key={card.id}
  disabled={selectedCards.length>=3||selectedCards.some(picked=>picked.id===card.id)} onClick={()=>selectCard(card)}>✦ {i+1}</button>)}</div></>);
 case "tarotReveal":return shell(t.reveal,<><div className="foreign-cards chosen">{selectedCards.map(card=><figure key={card.id}>{card.image&&<img src={card.image} alt="" style={card.reversed?{transform:"rotate(180deg)"}:undefined}/>}<figcaption>{card.reversed?t.reversed:t.upright}</figcaption></figure>)}</div><button type="button" className="primary" disabled={busy||selectedCards.length!==3} onClick={readTarot}>{t.read}</button></>);
 case "loading":return shell(t.pending,<p role="status">{t.loading}</p>);
 case "reportError":return shell(t.failed,<>{orderId&&<p>{t.order}: <strong>{orderId}</strong></p>}<div className="foreign-actions"><button type="button" className="primary" disabled={busy} onClick={retry}>{t.retry}</button><button type="button" className="secondary" disabled={busy} onClick={back}>{t.finish}</button></div></>);
 default:return null;
 }
}
