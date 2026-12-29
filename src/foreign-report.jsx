import {StageClock} from "./stage-clock.jsx";

import React,{useEffect,useMemo,useRef,useState} from "react";
import {isForeignLocale,localizedSections,canTranslatePrivateReport,readSubtitleLines,selectLocalVoice} from "./foreign-report-local.js";
import {createReportLocalizer} from "./report-localize.js";
import "./foreign-report.css";
import ForeignFixedNarration from "./foreign-fixed-narration.jsx";
import {fixedChapterCues} from "./fixed-language-voice.mjs";
import {ReportQrCode} from "./report-qr.jsx";

const copy={
  en:{title:"Your reading",start:"Start listening",next:"Next chapter",previous:"Previous chapter",finish:"Finish",ready:"Preparing narration…",voice:"Audio could not start on this device. You can still read your consultation.",note:"An entertainment reading inspired by tradition. It is not a prediction or professional advice.",expired:"This private reading has expired.",loading:"Loading your private reading…",failed:"This private reading could not be opened.",pendingRead:"Your reading is still being prepared. It will appear here automatically.",retryRead:"Try loading the reading again",staffRead:"The reading was interrupted. Please ask staff for help with the same receipt. Do not pay again.",unavailable:"The reading is not available in English. Please ask staff for help. Do not pay again.",stop:"Stop audio",qr:"Scan to read this privately on your phone",open:"Open your private reading",qrNote:"Anyone with this link can read it until it expires. Keep the link private.",translate:"View in English",translating:"Translating on this device…"},
  ja:{title:"あなたの鑑定結果",start:"音声で聞く",next:"次の章",previous:"前の章",finish:"終了する",ready:"音声を準備しています…",voice:"この端末では音声を再生できません。鑑定結果は文章で読めます。",note:"伝統文化をもとにした娯楽です。将来を予測するものではなく、専門的な助言でもありません。",expired:"この鑑定結果の閲覧期限が切れました。",loading:"鑑定結果を読み込んでいます…",failed:"鑑定結果を開けませんでした。",pendingRead:"鑑定を作成中です。完了するとこの画面に自動で表示されます。",retryRead:"鑑定結果をもう一度読み込む",staffRead:"鑑定が中断されました。同じ受付番号でスタッフにご相談ください。再度お支払いしないでください。",unavailable:"日本語の鑑定結果を表示できません。再度お支払いせず、スタッフにお尋ねください。",stop:"音声を停止",qr:"スマートフォンで鑑定結果を読む",open:"鑑定結果を開く",qrNote:"有効期限内はリンクを知っている方が閲覧できます。リンクは公開しないでください。",translate:"日本語で表示する",translating:"この端末で翻訳しています…"},
  "zh-CN":{title:"您的解读结果",start:"播放语音",next:"下一章",previous:"上一章",finish:"结束",ready:"正在准备语音…",voice:"此设备无法播放语音。您仍可阅读解读内容。",note:"本内容源自传统文化，仅供娱乐，不代表对未来的预测，也不构成专业建议。",expired:"此私人解读的查看期限已过。",loading:"正在加载您的私人解读…",failed:"无法打开此私人解读。",pendingRead:"解读正在生成，完成后会自动显示在此页面。",retryRead:"重新加载解读结果",staffRead:"解读已中断。请凭原订单联系工作人员，不要重复付款。",unavailable:"简体中文解读暂不可用。请勿重复付款，并联系工作人员。",stop:"停止语音",qr:"用手机扫码查看私人解读",open:"打开您的私人解读",qrNote:"链接到期前，任何持有此链接的人都可以查看。请勿公开分享。",translate:"查看简体中文解读",translating:"正在此设备上翻译…"}
};
export default function ForeignReport({result,locale,onFinish,voiceEnabled=true,mobile=false,error,readStatus,retryRead,expired=false,localize,voicePack}){
  const [chapter,setChapter]=useState(0),[caption,setCaption]=useState(""),[state,setState]=useState("idle");
  const [qrReady,setQrReady]=useState(false);
  const active=useRef(null); const [fixedComplete,setFixedComplete]=useState(false);
  const [skipped,setSkipped]=useState(null);
  const fixedSkipped=skipped===result;
  const [fixedFault,setFixedFault]=useState(null);
  const fixed=typeof voicePack==="function"&&!mobile;
  const fixedVoiceFailed=Boolean(fixed&&!fixedComplete&&result?.id&&fixedFault?.id===result.id&&fixedFault.locale===locale&&fixedFault.voicePack===voicePack);
  const readFixed=fixed&&(!voiceEnabled||fixedSkipped||fixedVoiceFailed);
  const [translation,setTranslation]=useState(null);
  const mobileRequest=useRef(null);
  const translated=translation?.source===result&&translation?.locale===locale;
  const pending=translated&&translation.pending;
  const localizedResult=translated&&translation.result?translation.result:result;
  const fullSections=useMemo(()=>localizedSections(localizedResult,locale),[localizedResult,locale]);
  const finished=fullSections.length>0;
  const early=!mobile&&translated&&!finished?translation.early:undefined;
  function clear(){
    if(!active.current)return;
    clearTimeout(active.current.timer);
    active.current=null;
    globalThis.speechSynthesis?.cancel();
  }
  useEffect(()=>()=>clear(),[]);
  useEffect(()=>()=>{mobileRequest.current=null;},[result,locale,expired]);
  useEffect(()=>{
    if(fixed||!result||!isForeignLocale(locale)||localizedSections(result,locale).length||!localize||expired||result.partial)return;
    const controller=new AbortController();
    const active=()=>!controller.signal.aborted;
    setTranslation({source:result,locale,pending:true});
    const ready=[];
    const onSection=mobile?undefined:({locale:partLocale,index,total,section})=>{
      if(!active())return;
      const partial=localizedSections({reportLocale:partLocale,localized:{sections:[section]}},locale);
      if(!partial.length||index!==ready.length||total<=index)throw new Error("Invalid translated chapter");
      ready.push(partial[0]);
      setTranslation({source:result,locale,pending:true,early:{sections:[...ready],total}});
    };
    Promise.resolve().then(()=>{
      controller.signal.throwIfAborted();
      return localize(result,{signal:controller.signal,onSection});
    }).then(next=>{
      if(!active())return;
      if(!localizedSections(next,locale).length)throw new Error("Missing complete translation");
      setTranslation({source:result,locale,result:next});
    }).catch(()=>{
      if(active())setTranslation(previous=>({source:result,locale,early:previous?.source===result?previous.early:undefined,failed:true}));
    });
    return ()=>controller.abort();
  },[result,locale,localize,expired,mobile,fixed]);

  const words=copy[locale],sections=finished?fullSections:early?.sections??[];
  const current=Math.min(chapter,Math.max(0,sections.length-1));
  const scene=sections[current];
  const numberedLines=useMemo(()=>fixed&&finished?(result.foreignQaLocale===locale?fixedChapterCues(fullSections,locale):fullSections.flatMap(({title,body})=>readSubtitleLines(title+(locale==="en"?". ":"\u3002")+body,locale))).map(text=>({text})):[],[fixed,finished,fullSections,locale]);
  useEffect(()=>{
    clear();setCaption("");setState("idle");
    if(fixed||!scene||mobile||!voiceEnabled||expired)return;
    const engine=globalThis.speechSynthesis;
    let started=false;
    const start=()=>{
      if(started||!selectLocalVoice(engine?.getVoices(),locale))return;
      started=true;speak();
    };
    const wait=setTimeout(()=>{if(!started){started=true;setState("failed");}},2500);
    engine?.addEventListener?.("voiceschanged",start);
    start();
    return ()=>{clearTimeout(wait);engine?.removeEventListener?.("voiceschanged",start);clear();};
  },[scene?.title,scene?.body,locale,mobile,voiceEnabled,expired,result?.id,current,fixed]);
  if(!isForeignLocale(locale))return null;
  async function translate(){
    const request={};mobileRequest.current=request;
    setTranslation({source:result,locale,pending:true});
    let handle;
    try{
      handle=await createReportLocalizer(locale);
      if(mobileRequest.current!==request)return;
      const next=await handle(result);
      if(!localizedSections(next,locale).length)throw Error("Missing complete translation");
      if(mobileRequest.current===request)setTranslation({source:result,locale,result:next});
    }catch{if(mobileRequest.current===request)setTranslation({source:result,locale,failed:true});}
    finally{handle?.dispose?.();}
  }
  if(expired||!result||!sections.length){
    const canTranslate=canTranslatePrivateReport({mobile,result,expired,pending});
    const message=expired?words.expired:!result?(readStatus==="pending"?words.pendingRead:readStatus==="staff"?words.staffRead:error?words.failed:words.loading):pending?words.translating:translated&&translation.failed?words.unavailable:canTranslate?words.title:words.unavailable;
    return <main className="mobile-reader mobile-reader-empty" lang={locale} data-foreign-report={locale}>
      <small>FORTUNE</small><h1 role="status">{message}</h1>
      {mobile&&!expired&&!result&&readStatus==="retryable"&&retryRead&&<button type="button" className="primary" onClick={retryRead}>{words.retryRead}</button>}
      {canTranslate&&<button type="button" className="primary" onClick={translate}>{translated&&translation.failed?({en:"Try translation again",ja:"翻訳を再試行","zh-CN":"重试翻译"}[locale]):words.translate}</button>}
      {onFinish&&<button type="button" className="secondary" onClick={onFinish}>{words.finish}</button>}
    </main>;
  }
  function go(index){setQrReady(false);clear();setCaption("");setState("idle");setChapter(index);}
  function speak(){
    clear();setCaption("");
    const engine=globalThis.speechSynthesis;
    const voice=selectLocalVoice(engine?.getVoices(),locale);
    if(!voice||!globalThis.SpeechSynthesisUtterance){setState("failed");return;}
    const run={timer:null};
    active.current=run;
    const queue=readSubtitleLines(sections[current].title+(locale==="en"?". ":"。")+sections[current].body,locale);
    const fail=()=>{if(active.current!==run)return;clear();setState("failed");};
    const play=index=>{
      if(active.current!==run)return;
      if(index===queue.length){active.current=null;setState("done");return;}
      const next=queue[index];
      let utterance;
      try{utterance=new SpeechSynthesisUtterance(next);utterance.voice=voice;utterance.lang=voice.lang;}catch{fail();return;}
      setState("preparing");
      run.timer=setTimeout(fail,4500);
      let audible=false;
      utterance.onstart=()=>{
        if(active.current!==run)return;
        audible=true;clearTimeout(run.timer);run.timer=setTimeout(fail,Math.max(20000,next.length*230));
        setCaption(next);setState("playing");
      };
      utterance.onend=()=>{
        if(active.current!==run)return;
        if(!audible){fail();return;}
        clearTimeout(run.timer);play(index+1);
      };
      utterance.onerror=fail;
      try{engine.speak(utterance);}catch{fail();}
    };
    play(0);
  }
  const atEnd=finished&&(fixed&&!readFixed?fixedComplete:current+1===sections.length);
  const idleText=readFixed||(!fixed&&(!voiceEnabled||state==="failed"||state==="done"));
  // Reading pace is independent of selection time and never advances a playing voice.
  const textSeconds=Math.max(15,Math.ceil(Array.from(scene.body).length/(locale==="en"?12:locale==="ja"?5:6)));
  const auto=Boolean(!mobile&&onFinish&&finished&&!result.partial);
  return <main className="mobile-reader foreign-report" lang={locale} data-foreign-report={locale}
    data-reader-page={auto&&idleText?current:undefined} data-fixed-status={fixed?(fixedSkipped?"skipped":fixedVoiceFailed?"incomplete":fixedComplete?"complete":!voiceEnabled?"muted":"pending"):undefined}>
    {auto&&idleText&&!atEnd&&<StageClock key={current} seconds={state==="done"?15:textSeconds} locale={locale} onElapsed={()=>go(current+1)}/>}
    {auto&&atEnd&&(idleText||fixedComplete)&&<StageClock key={qrReady?"scan":"loading"} seconds={qrReady?60:75} quiet={!qrReady} locale={locale} kind={4} onElapsed={()=>{clear();onFinish(!qrReady||fixedSkipped||fixedVoiceFailed||state==="failed");}}/>}
    <header><small>FORTUNE</small><h1>{words.title}</h1></header>
    {mobile?sections.map(({title,body},index)=><article key={index} className="mobile-reader-reading">
      <h2>{title}</h2><p>{body}</p>
    </article>):fixed&&!readFixed?<article className="mobile-reader-reading">
      {voiceEnabled?<ForeignFixedNarration key={result.id+locale} locale={locale} numberedLines={numberedLines} voicePack={voicePack} words={words} onSkip={()=>setSkipped(result)} onComplete={()=>setFixedComplete(true)} onFailure={()=>setFixedFault({id:result.id,locale,voicePack})}/>:<p role="status">{words.unavailable}</p>}
      {fixedComplete&&finished&&/^[a-f0-9]{48}$/u.test(result?.viewToken??"")&&<section className="foreign-qr"><h3>{words.qr}</h3><p>{words.qrNote}</p><ReportQrCode onImageReady={setQrReady} result={result} locale={locale} requireHttps openLabel={words.open}/></section>}
      {onFinish&&<button type="button" className="secondary" onClick={()=>onFinish(!fixedComplete)}>{words.finish}</button>}
    </article>:<article className="mobile-reader-reading">
      <span>{current+1} / {early?.total??sections.length}</span><h2>{sections[current].title}</h2>
      <p>{sections[current].body}</p>
      {fixedVoiceFailed&&<p role="status">{words.voice}</p>}
      {!fixed&&voiceEnabled&&<div className="foreign-voice">
        {state==="preparing"&&!caption&&<p role="status">{words.ready}</p>}
        {caption&&state!=="failed"&&<p className="foreign-caption" role="status">{caption}</p>}
        {state==="failed"&&<p role="status">{words.voice}</p>}
      </div>}
      {finished&&current+1===sections.length&&/^[a-f0-9]{48}$/u.test(result?.viewToken??"")&&<section className="foreign-qr">
        <h3>{words.qr}</h3><p>{words.qrNote}</p>
        <ReportQrCode onImageReady={setQrReady} result={result} locale={locale} requireHttps openLabel={words.open}/>
      </section>}
      {early&&pending&&current+1===sections.length&&<p role="status">{words.translating}</p>}
      {early&&translation.failed&&<p role="alert">{words.unavailable}</p>}
      <nav>
        {current>0&&<button type="button" className="secondary" onClick={()=>go(current-1)}>{words.previous}</button>}
        {current+1<sections.length&&<button type="button" className="primary" onClick={()=>go(current+1)}>{words.next}</button>}
        {finished&&current+1===sections.length&&onFinish&&<button type="button" className="primary" onClick={()=>{clear();if(fixedSkipped||fixedVoiceFailed||state==="failed")onFinish(true);else onFinish();}}>{words.finish}</button>}
      </nav>
    </article>}
    <footer>{words.note}</footer>
  </main>;
}
