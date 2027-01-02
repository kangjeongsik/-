import {StageClock} from "./stage-clock.jsx";
import {ReportQrCode as IdleReportQr} from "./report-qr.jsx";
import {resumeLobbyContext,prepareAfterWelcome} from "./lobby-context.js";
import {annualEvidenceNotice} from "./annual-checkout-evidence.js";
import {welcomeAfterPaint} from "./welcome-after-paint.js";
import {guidanceVoiceScreen,runGuidanceVoiceEffect} from "./film-voice-lifecycle.js";
import {kioskBuildStale,mayRefreshKioskBuild} from "./kiosk-build-refresh.js";
import {usePublicReportRead} from "./public-report-read.js";
import {foreignLanguage,intlProducts,entryCopy,publicLocaleEnabled} from "./locale-entry.js";
import {confirmLocaleVoice} from "./foreign-guidance.js";
import {prepareLanguageDevice,waitForLocaleVoice} from "./locale-devices.js";
import {selectLocalVoice} from "./foreign-report-local.js";
import OperatorBenchmark from "./operator-benchmark.jsx";
const INLINE_FACE_ENDINGS=import.meta.env.VITE_FORTUNE_FACE_INLINE_ENDINGS==="1";
import {useFaceTransformJob} from "./face-transform-session.js";
import './consultation-wait-mute.css';
import './kiosk-return-control.css';
import {sessionPortrait} from "./face-portrait-session.js";
import {faceAnalysisIssue} from "./face-analysis-status.js";
import {palmAnalysisImage} from "./palm-photo-contrast.js";
import {preparePalmReading} from "./palm-line-scan.js";
import {palmLineEvidence} from "./palm-line-evidence.js";
import {prepareFaceAnalysisPhoto} from "./face-analysis-media.js";
import {CommonWaitMusic} from "./common-wait-music.jsx";
import {startFaceAnalysisSound} from "./face-analysis-audio.js";
import {isPhotoProduct} from "./product-catalog";
import {PhotoCapture} from "./photo-capture";
import {FaceBeforeCheckout} from "./face-before-checkout.jsx";
import {photoReadinessIssue,photoReadinessText} from "./photo-readiness";
import {PhotoPrivacy} from "./photo-privacy";
import {PhotoInterlude} from "./photo-stage.jsx";
import {photoPoster} from "./photo-film.js";
import {PhotoResult} from "./photo-result.jsx";
import {faceAdvisors,faceAdvisorId,customerFaceAdvisor,staffFaceRecordingAdvisorOnly} from "./face-advisors.js";
import {facePhotoGatePassed} from "./face-age-gate.js";
import {speakPhotoNarration} from "./photo-narration-voice.js";
import {products as catalogProducts} from "./product-catalog";
import {CatalogAdmin} from "./catalog-admin";
import EquipmentCheck from "./equipment-check.jsx";


import {primeFaceVoiceOutput,releaseFaceVoiceOutput} from "./face-voice-output.js";
import React,{lazy,Suspense,useCallback,useEffect,useRef,useState}from"react";import{createRoot}from"react-dom/client";import packageInfo from "../package.json";import"./style.css";
import { artwork, serviceDesign, Stage, TarotSpread, TarotReveal, TarotTopics, prepareTarotDeck, tarotRevealArt } from "./kiosk-design";
import { AttractScreen, HomeScreen, lobbyTransitionMs } from "./lobby";
import { createLobbyAudio, lobbyCanAnimate } from "./lobby-media";
import { tarotDeck, tarotTopics } from "./tarot-data";
import {tarotQuestion,tarotQuestions} from "./tarot-question-bank.js";
import {TarotQuestionPick} from "./tarot-question-pick.jsx";
import {FortuneOrbitInterlude} from "./fortune-orbit.jsx";
import { createTarotAudio } from "./tarot-media";
import { tarotShuffleTime } from "./tarot-shuffle.js";
import { BirthInput, birthTimeLabel, futureBirth, validPerson } from "./birth-input";
import { SajuCosmos } from "./saju-cosmos";
import "./kiosk-polish.css";
import "./tarot-deck.css";
import "./fortune-editorial.css";
import "./saju-cosmos.css";
import "./kiosk-transaction.css";
import "./kiosk-legibility-43.css";
import "./kiosk-navigation-layout.css";
import "./admin-dashboard.css";
import {createPortal} from "react-dom";
import {Checkout, CheckoutBirth} from "./kiosk-checkout";
import { FortuneStory } from "./fortune-story";
import { nextStoryIndex } from "./fortune-stories";
import { checkKioskPayment,createKioskOrder,readKioskOrder,clearKioskOrderIfOwned,claimKioskOrder } from "./kiosk-order";
import {kioskCatalog,readKioskSettings} from "./kiosk-catalog.js";
import {changedAdminSettings} from "./catalog-policy.js";
import {FaceFinaleSettings} from "./face-finale-settings.jsx";
import {isCustomerValidation,isKioskReview,isPublicPrelaunch,kioskAnnualYear,loopbackHost,reviewReportMode,terminalPending} from "./kiosk-review.js";
import {rehearsalOffers} from "./rehearsal-menu.js";
import { useResultNarration } from "./result-narration";
import {consultationScenes} from "./consultation-scenes.js";
import {canReleasePremiumOpening,canStartPremiumOpening,consultationPreludeDuration,openingVoiceScripts} from "./consultation-start.js";
import { ReportModelSettings } from "./report-model-settings";
import { ConsultantSettings } from "./consultant-settings";
import { guidanceClip, guidanceForScreen } from "./voice-guidance";
import { requestReport, resumeReport, reportErrorMessage, isReportRecoveryRequired } from "./report-request";
import { annualJourneyReady } from "./annual-theater.js";
import { premiumJourneyReady } from "./premium-chapter-state.js";
import { checkPremiumLive, premiumLiveApi, premiumLivePath, premiumMetricsKey, premiumTestMetrics } from "./premium-live-test.js";
const loadCoupleInput=()=>import("./couple-input");
const loadCoupleCinema=()=>import("./couple-cinema");
const CoupleInput=lazy(()=>loadCoupleInput().then(m=>({default:m.CoupleInput})));
const CouplePayment=lazy(()=>loadCoupleInput().then(m=>({default:m.CouplePayment})));
const CoupleCinema=lazy(()=>loadCoupleCinema().then(m=>({default:m.CoupleCinema})));
const ContinueReading=lazy(()=>import("./consultation-film").then(m=>({default:m.ContinueReading})));
const ConsultationOpening=lazy(()=>import("./consultation-film").then(m=>({default:m.ConsultationOpening})));
const FaceAdvisorIntro=lazy(()=>import("./fortune-photo-test-advisor.jsx"));
const ConsultationFilm=lazy(()=>import("./consultation-film").then(m=>({default:m.ConsultationFilm})));
const AnnualTheater=lazy(()=>import("./annual-theater.jsx").then(m=>({default:m.AnnualTheater})));
const AnnualWaiting=lazy(()=>import("./annual-theater.jsx").then(m=>({default:m.AnnualWaiting})));
const loadPremium=()=>import("./premium-experience");
const PremiumCinema=lazy(()=>loadPremium().then(m=>({default:m.PremiumCinema})));
const MobileReader=lazy(()=>import("./mobile-report"));
const loadLanguages=()=>import("./language-entry.jsx");
import {LanguagePicker} from "./language-entry.jsx";
const ForeignLobby=lazy(()=>loadLanguages().then(m=>({default:m.ForeignLobby})));
const ForeignJourney=lazy(()=>import("./foreign-journey.jsx").then(m=>({default:m.ForeignJourney})));
import {fetchFixedVoicePack} from "./foreign-qa-voice-client.js";
import {syntheticPeople} from "./foreign-qa-fixtures.js";
const ForeignReport=lazy(()=>import("./foreign-report.jsx"));
const languageLoading=<main role="status" aria-label="Loading · 読み込み中 · 加载中">FORTUNE · …</main>;
const productLoading=<main className="fortune-screen-recovery" role="status"><h1>상담 화면을 준비하고 있습니다</h1><p>잠시만 기다려 주세요. 결제 버튼을 다시 누르지 않아도 됩니다.</p></main>;
class KioskScreenBoundary extends React.Component{
  state={failed:false};
  static getDerivedStateFromError(){return {failed:true};}
  render(){
    if(!this.state.failed)return this.props.children;
    const order=readKioskOrder();
    return <main className="fortune-screen-recovery" role="alert"><h1>상담 화면을 열지 못했습니다</h1><p>이미 결제하셨다면 다시 결제하지 마세요. 저장된 접수는 유지됩니다.</p>{order&&<p>접수 번호: <strong>{order.id}</strong></p>}<button type="button" className="primary" onClick={()=>location.reload()}>화면 다시 열기</button></main>;
  }
}
const VERSION="V"+packageInfo.version;
function kioskSignal(fault){
  if(KIOSK_REVIEW||REHEARSAL)return Promise.resolve();
  return fetch("/api/kiosk/heartbeat",{method:"POST",headers:{"Content-Type":"application/json"},
    body:JSON.stringify({version:packageInfo.version,fault}),signal:AbortSignal.timeout(5000)}).catch(()=>{});
}
const KIOSK_REVIEW=isKioskReview(location.hostname,location.pathname);
const CUSTOMER_VALIDATION=isCustomerValidation(import.meta.env.VITE_FORTUNE_SITE_MODE);
const PUBLIC_PRELAUNCH=isPublicPrelaunch(location.hostname,import.meta.env.VITE_FORTUNE_SITE_MODE);
const REHEARSAL=PUBLIC_PRELAUNCH&&!location.pathname.startsWith("/view/");
const PAYMENT_TEST_MODE=KIOSK_REVIEW||REHEARSAL||(import.meta.env.DEV&&loopbackHost(location.hostname));
const API=import.meta.env.DEV ? "" : location.origin;
const products=catalogProducts.map(item=>[item.key,item.name,item.price,item]);
const deck=tarotDeck.map(card=>({...card,image:artwork(card.artKey)}));
const idleScreens=new Set(["language","home","faceAge","input","tarotTopics","tarotQuestions","pay","photo","reportError","result"]);
const sectionLabels={hiddenPattern:"👀 남들은 잘 모르는 나",decisionStyle:"🧭 결정을 앞두면 나오는 습관",stressPattern:"⚡ 압박받을 때 드러나는 모습",personality:"타고난 성향",strengths:"강점",weaknesses:"보완할 점",money:"재물운",moneyHabits:"돈 관리 성향",career:"사업 · 직업운",workplace:"직장 · 조직운",love:"연애 · 배우자운",relationships:"대인관계",health:"건강 · 생활"};

function ageBandFromBirth(birth){
 const y=Number(String(birth||"").slice(0,4)), a=y?new Date().getFullYear()-y:30;
 if(a<=6)return "child"; if(a<=12)return "elementary"; if(a<=15)return "middle"; if(a<=18)return "high"; if(a<=24)return "young"; if(a<=49)return "adult"; if(a<=64)return "middleage"; return "senior";
}
function premiumLabelsFor(band){
 if(band==="elementary")return {...sectionLabels,money:"용돈 · 소비 습관",moneyHabits:"물건을 고르고 아끼는 방식",career:"재능 · 관심 분야",workplace:"학교 · 학급생활",love:"친구 · 또래 관계",relationships:"선생님 · 친구 관계",health:"생활 리듬"};
 if(band==="middle")return {...sectionLabels,money:"용돈 · 소비 습관",moneyHabits:"돈을 쓰고 모으는 방식",career:"재능 · 진로 탐색",workplace:"학교 · 학급 · 동아리",love:"💗 이성친구 · 호감 관계",relationships:"친구 · 또래 관계",health:"생활 리듬"};
 if(band==="high")return {...sectionLabels,money:"용돈 · 소비 · 돈관리",career:"학업 · 진로",workplace:"학교 · 단체생활",love:"이성관계 · 호감 표현",relationships:"친구 · 대인관계",health:"생활 리듬"};
 if(band==="young")return {...sectionLabels,career:"전공 · 진로 · 취업",workplace:"학교 · 조직생활",love:"연애 · 가까운 관계",health:"생활 리듬"};
 if(band==="child")return {...sectionLabels,money:"용돈 · 물건 습관",moneyHabits:"고르고 나누는 방식",career:"좋아하는 것 · 재능",workplace:"학교 · 생활",love:"친구 관계",relationships:"가족 · 선생님 · 친구",health:"생활 리듬"};
 return sectionLabels;
}
function dailyFortuneLabelsFor(band){
 if(band==="child")return [["🎒 물건 · 용돈","money"],["🎨 놀이 · 배움","work"],["👩‍🏫 가족 · 선생님","love"],["🤝 친구","social"],["🌿 생활 리듬","condition"]];
 if(band==="elementary")return [["🎒 용돈 · 준비물","money"],["📚 공부 · 학교","work"],["👩‍🏫 선생님","love"],["🧑‍🤝‍🧑 친구","social"],["🌿 생활 리듬","condition"]];
 if(band==="middle")return [["💰 용돈 · 소비","money"],["📚 공부 · 학교","work"],["💗 이성친구 · 호감","love"],["🧑‍🤝‍🧑 친구 · 또래","social"],["🌿 생활 리듬","condition"]];
 if(band==="high")return [["💰 용돈 · 소비","money"],["📚 학업 · 진로","work"],["💗 이성관계","love"],["🤝 친구 · 대인","social"],["🌿 생활 리듬","condition"]];
 if(band==="young")return [["💰 돈 관리","money"],["💼 전공 · 진로","work"],["💗 연애","love"],["🤝 대인","social"],["🌿 생활 리듬","condition"]];
 return [["💰 재물","money"],["💼 일 · 사업","work"],["💗 애정","love"],["🤝 대인","social"],["🌿 생활 리듬","condition"]];
}

const coupleLabels={uncannyPattern:"👀 우리 둘에게 반복되기 쉬운 장면",contrast:"↔️ 서로 다르게 받아들이는 지점",attraction:"서로 끌리는 이유",loveStyle:"연애 스타일",communication:"대화 · 갈등 궁합",intimacy:"친밀감",lifestyle:"생활 궁합",money:"재물 궁합",longTerm:"결혼 · 장기 관계"};
const godHelp={비견:"나와 비슷한 힘 · 독립심과 동료 경쟁",겁재:"경쟁과 승부 · 사람과 돈의 변동",식신:"재능과 표현 · 꾸준히 만들어내는 힘",상관:"아이디어와 표현력 · 틀을 깨는 힘",편재:"기회를 잡는 돈 · 사업과 활동적인 재물",정재:"차곡차곡 모으는 돈 · 안정적인 재물",편관:"도전과 압박 · 책임을 이겨내는 힘",정관:"원칙과 책임 · 조직과 사회적 역할",편인:"직관과 독창성 · 깊게 파고드는 힘",정인:"배움과 보호 · 지식과 안정의 힘",일간:"나 자신을 나타내는 중심 기운"};
const elementHelp={목:"성장과 확장",화:"표현과 활력",토:"안정과 축적",금:"판단과 정리",수:"유연함과 흐름"};
const godLong={비견:"내 힘으로 결정하고 밀고 나가는 성향을 뜻합니다. 비슷한 사람과 협력하거나 경쟁하는 모습으로도 나타납니다.",겁재:"경쟁 속에서 빠르게 움직이는 힘을 뜻합니다. 사람·돈과 관련해 변화가 커질 때는 역할과 기준을 분명히 하는 것이 중요합니다.",식신:"꾸준히 만들고 표현하며 결과를 쌓는 힘을 뜻합니다. 재능을 생활과 일의 성과로 연결하는 성향과 관련됩니다.",상관:"생각을 밖으로 표현하고 기존 방식에 변화를 주는 힘을 뜻합니다. 아이디어가 장점이지만 말이 너무 직선적이면 마찰이 생길 수 있습니다.",편재:"고정적으로 모으는 돈보다 사람·정보·사업기회를 통해 움직이며 만드는 재물 성향을 뜻합니다.",정재:"계획적으로 벌고 쓰며 차곡차곡 관리하는 재물 성향을 뜻합니다. 안정적인 현금흐름과 생활 관리에 가깝습니다.",편관:"경쟁·압박·책임이 있는 상황에서 행동력이 살아나는 힘을 뜻합니다. 잘 쓰면 결단력, 지나치면 부담과 조급함으로 나타날 수 있습니다.",정관:"규칙과 책임을 지키며 신뢰를 쌓는 힘을 뜻합니다. 조직·직책·사회적 역할을 중요하게 보는 성향과 연결됩니다.",편인:"남들과 다른 관점으로 깊게 파고드는 힘을 뜻합니다. 직관과 독창성이 장점이지만 생각이 많아질 수 있습니다.",정인:"배우고 익히며 보호받고 안정시키는 힘을 뜻합니다. 지식·문서·학습과 차분한 판단에 연결됩니다.",일간:"사주에서 나 자신을 대표하는 기준입니다. 다른 기운과의 관계를 해석할 때 중심점으로 사용합니다."};
function shuffleDeck(items){const a=[...items];for(let i=a.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[a[i],a[j]]=[a[j],a[i]]}return a}
function TarotWaitNote({question}){
 const [step,setStep]=useState(0);
 useEffect(()=>{
   const first=setTimeout(()=>setStep(1),10000),second=setTimeout(()=>setStep(2),28000),last=setTimeout(()=>setStep(3),55000);
   return ()=>{clearTimeout(first);clearTimeout(second);clearTimeout(last);};
 },[]);
 const lines=["고른 세 장으로 질문에 답할 준비를 하고 있어요.","카드의 앞뒤 방향이 질문에서 어떤 뜻인지 풀고 있어요.","세 장을 연결해 지금 해볼 수 있는 선택을 정리하고 있어요.","풀이가 조금 더 걸리고 있어요. 다시 누르거나 결제할 필요는 없어요."];
 return <p className="analysis-request-status" role="status">{question&&<strong>{question}<br/></strong>}{lines[step]}</p>;
}
function App({initialScreen="attract",posterOnly=false,preview,livePremium=false}){const mobileView=preview?.mobile||location.pathname.startsWith("/view/")||new URLSearchParams(location.search).has("result");const blank={name:"",birth:"",time:"",calendar:"solar",leap:false,gender:"male",ziSect:2};const[details,setDetails]=useState(false),[screen,setScreen]=useState(initialScreen),[paymentError,setPaymentError]=useState(""),[p,setP]=useState(()=>livePremium?products.find(([key])=>key==="premium"):preview?.product??null),[form,setForm]=useState(blank),[partner,setPartner]=useState({...blank,gender:"female"}),[result,setResult]=useState(initialScreen==="result"?preview?.result??null:null),[admin,setAdmin]=useState(false),[pin,setPin]=useState(""),[loginError,setLoginError]=useState(""),[loginBusy,setLoginBusy]=useState(false),[stats,setStats]=useState(null),[settings,setSettings]=useState({storeName:"오늘의 운세",idleSeconds:120,prices:{saju:5000,tarot:5000,couple:7000,premium:9000},paymentProvider:"mock"}),[online,setOnline]=useState(navigator.onLine),[idle,setIdle]=useState(120),[busy,setBusy]=useState(false),[tarotOrder,setTarotOrder]=useState([]),[paidOrder,setPaidOrder]=useState(null),[selectedCards,setSelectedCards]=useState([]),[tarotTopic,setTarotTopic]=useState("general"),[tarotQuestionId,setTarotQuestionId]=useState(null),[failures,setFailures]=useState(0);
const [annualTrialReceipt,setAnnualTrialReceipt]=useState(null);
const [rehearsalLive,setRehearsalLive]=useState({enabled:false,photoReady:false});
const showLanguages=!preview&&!livePremium&&!mobileView;
const languageMenu=(publicLocaleEnabled(import.meta.env.VITE_FORTUNE_MULTILINGUAL_RELEASE)||REHEARSAL&&rehearsalLive.foreignQaReady===true)&&!preview&&!livePremium&&!mobileView;
const [locale,setLocale]=useState("ko"),[languageReady,setLanguageReady]=useState("idle");
const foreign=languageMenu&&foreignLanguage(locale);
const languageDevice=useRef(null),foreignVoicePack=useRef(null);
function clearLanguageDevice(){foreignVoicePack.current=null;const old=languageDevice.current;languageDevice.current=null;old?.controller.abort();old?.localize?.dispose?.();}
function openLanguages(){clearLanguageDevice();setLocale("ko");setLanguageReady("idle");setScreen("language");}
async function selectLanguage(tag){
  if(!showLanguages||!(tag==="ko"||languageMenu&&foreignLanguage(tag)))return;
  clearLanguageDevice();setLocale(tag);
  if(tag==="ko"){setLanguageReady("idle");openLobby();return;}
  // Do not store language, names or report data across customers. Keep the Korean
  // audio engine shut down from the first tap; do not unlock it for a foreign session.
  stopVoice();setLobbyUnlocked(true);setLanguageReady("checking");setScreen("home");
  const controller=new AbortController(),entry={controller,localize:null,locale:tag};
  languageDevice.current=entry;
  if(REHEARSAL&&rehearsalLive.foreignQaReady===true){entry.fixed=true;setForm({...syntheticPeople[0]});setPartner({...syntheticPeople[1]});setLanguageReady("ready");return;}
  const timer=setTimeout(()=>{controller.abort();if(languageDevice.current===entry)setLanguageReady("unavailable");},10000);
  try{
    const voice=()=>confirmLocaleVoice(tag,controller.signal);
    const spoken=!soundOn||settings.consultantVoiceEnabled===false||settings.storyVoiceVolume===0?Promise.resolve():selectLocalVoice(globalThis.speechSynthesis?.getVoices(),tag)?voice():waitForLocaleVoice(tag,globalThis.speechSynthesis,controller.signal).then(v=>{if(!v)throw Error("no_language_voice");return voice();});
    const [pack,greeting]=await Promise.allSettled([prepareLanguageDevice(tag,controller.signal),spoken]);
    if(pack.status!=="fulfilled")throw Error("language_engine_missing");
    const localize=pack.value;
    if(languageDevice.current!==entry||controller.signal.aborted||greeting.status!=="fulfilled"){localize.dispose();if(languageDevice.current===entry)setLanguageReady("unavailable");return;}
    entry.localize=localize;setLanguageReady("ready");
  }catch{if(languageDevice.current===entry)setLanguageReady("unavailable");}
  finally{clearTimeout(timer);}
}
useEffect(()=>()=>{clearLanguageDevice();},[]);
useEffect(()=>{if(mobileView)return;const old=document.documentElement.lang;
  document.documentElement.lang=locale;return()=>{document.documentElement.lang=old;};},[locale,mobileView]);
const selectedTarotQuestion=tarotQuestion(tarotTopic,tarotQuestionId);
const tarotReadingTitle=selectedTarotQuestion?.title??tarotTopics[tarotTopic];
const [relationship,setRelationship]=useState("partners");
const [entering,setEntering]=useState(false);
const welcomed=useRef(false),welcomeRun=useRef(0);
const reportTiming=useRef(null);
 const mobileRead=usePublicReportRead({enabled:mobileView&&!preview,api:API,testMode:PAYMENT_TEST_MODE,onResult:reading=>{setResult(reading);if(reading)setScreen("result");}});
 const viewError=mobileRead.message;
 const [recoverable,setRecoverable]=useState(()=>preview||livePremium||PAYMENT_TEST_MODE?null:readKioskOrder());
const photoRequest=useRef(null),faceRetryFrame=useRef(null),faceVoiceOutput=useRef(null);
const [facePortraitSession,setFacePortraitSession]=useState(null);
const faceTransform=useFaceTransformJob(API);
const [transformAvailability,setTransformAvailability]=useState(null);
const [transformRetry,setTransformRetry]=useState(0);
const staffOneEdit=Boolean(REHEARSAL&&rehearsalLive.staffFaceScoped&&!rehearsalLive.customerFacePreview&&paidOrder?.rehearsalLive);
const faceTransformOrder=p?.[0]==="face"&&!mobileView&&!preview&&(!PAYMENT_TEST_MODE||paidOrder?.rehearsalLive)&&["photo","photoReveal","result"].includes(screen)?paidOrder?.id:null;
const transformPanel=faceTransformOrder?
  (transformAvailability?.order===faceTransformOrder&&transformAvailability.retry===transformRetry?transformAvailability.state:"checking"):null;
const offerFaceTransform=transformPanel==="ready";
 const [faceChoiceMeta,setFaceChoiceMeta]=useState(null);
 const faceChoiceClaim=useRef(null);
 function clearFaceChoice(){faceChoiceClaim.current=null;setFaceChoiceMeta(null);setAnalysisPhoto(null);}
 useEffect(()=>{if(!faceChoiceMeta)return;const timer=setTimeout(clearFaceChoice,Math.max(0,faceChoiceMeta.until-Date.now()));return()=>clearTimeout(timer);},[faceChoiceMeta]);
 function beginInlineFace(choice){
   if(!INLINE_FACE_ENDINGS||!offerFaceTransform||!faceChoiceMeta||faceChoiceMeta.until<=Date.now()||document.hidden||screen!=="result"||result?.type!=="face"||!analysisPhoto?.image||faceChoiceMeta.id!==result.id||paidOrder?.id!==result.id||!(faceChoiceMeta.staff?paidOrder.rehearsalLive===true:Boolean(paidOrder.proof))||!faceAgeApproved.current||faceChoiceClaim.current!==result.id||choice?.adult!==true||choice?.consent!==true)return;
   faceChoiceClaim.current=null;
   faceTransform.start({orderId:result.id,reportProof:paidOrder.proof,style:choice.concept,share:choice.share,adult:true,consent:true,photo:analysisPhoto.image,staff:faceChoiceMeta.staff});
   clearFaceChoice();
 }
useEffect(()=>{
  if(!faceTransformOrder)return;
  const abort=new AbortController();
  const checked=(state,reason)=>{if(!abort.signal.aborted)setTransformAvailability({order:faceTransformOrder,retry:transformRetry,state,reason});};
  const signal=AbortSignal.any([abort.signal,AbortSignal.timeout(6000)]);
  fetch(API+"/api/face-transform/status",{signal,cache:"no-store"})
    .then(async response=>{
      const status=response.ok?await response.json():null;
      checked(status?.enabled===true&&(!staffOneEdit||status.singleRecording===true)?"ready":"unavailable",status?.reason);
    })
    .catch(()=>checked("unavailable"));
  return()=>abort.abort();
},[faceTransformOrder,transformRetry,staffOneEdit]);
const [analysisPhoto,setAnalysisPhoto]=useState(null);
const [palmStoryDisplay,setPalmStoryDisplay]=useState(null);
const analysisSound=useRef(null),analysisMediaEpoch=useRef(0);
const consultationConceal=useRef({until:0,timer:null});
const [consultationPhotoHidden,setConsultationPhotoHidden]=useState(false);
function stopAnalysisSound(){analysisSound.current?.();analysisSound.current=null;}
function clearAnalysisMedia(){
  analysisMediaEpoch.current++;faceTransform.clear();stopAnalysisSound();setAnalysisPhoto(null);if(INLINE_FACE_ENDINGS){faceChoiceClaim.current=null;setFaceChoiceMeta(null);}
  clearTimeout(consultationConceal.current.timer);consultationConceal.current={until:0,timer:null};setConsultationPhotoHidden(false);
}
const [offerKioskPortrait,setOfferKioskPortrait]=useState(false);
useEffect(()=>{
  setOfferKioskPortrait(false);
  if(screen!=="photo"||p?.[0]!=="face"||mobileView)return;
  if(preview){
    setOfferKioskPortrait(preview.livePhoto===true&&preview.readiness?.portraitAvailable===true);
    return;
  }
  if(PAYMENT_TEST_MODE||!paidOrder)return;
  const controller=new AbortController();
  fetch(API+"/api/face-portrait/status",{cache:"no-store",signal:controller.signal})
    .then(r=>r.ok?r.json():null).then(data=>{if(!controller.signal.aborted)setOfferKioskPortrait(data?.portraitAvailable===true);}).catch(()=>{});
  return()=>controller.abort();
},[screen,p?.[0],preview?.livePhoto,preview?.readiness?.portraitAvailable,Boolean(preview),mobileView,paidOrder?.id]);
useEffect(()=>{
  if(screen!=="photoReveal"&&screen!=="result"){setFacePortraitSession(null);clearAnalysisMedia();}
},[screen]);
useEffect(()=>{
  const clear=()=>{faceRetryFrame.current=null;setFacePortraitSession(null);clearAnalysisMedia();};
  const conceal=()=>{
    const keepForConsultation=screen==="result"&&isPhotoProduct(p?.[0])&&!mobileView;
    if(document.hidden){
      faceTransform.clear();
      if(INLINE_FACE_ENDINGS&&p?.[0]==="face"){clear();return;}
      if(!keepForConsultation){clear();return;}
      if(consultationConceal.current.until)return;
      // Mask immediately, preserve only ephemeral media while switching tabs.
      setConsultationPhotoHidden(true);
      stopAnalysisSound();
      consultationConceal.current.until=Date.now()+60000;
      consultationConceal.current.timer=setTimeout(clear,60000);
    }else if(consultationConceal.current.until){
      if(Date.now()>=consultationConceal.current.until){clear();return;}
      clearTimeout(consultationConceal.current.timer);
      consultationConceal.current={until:0,timer:null};
      setConsultationPhotoHidden(false);
    }
  };
  document.addEventListener("visibilitychange",conceal);
  window.addEventListener("pagehide",clear);
  conceal();
  return()=>{document.removeEventListener("visibilitychange",conceal);window.removeEventListener("pagehide",clear);};
},[screen,p?.[0],mobileView]);
useEffect(()=>()=>{stopAnalysisSound();clearTimeout(consultationConceal.current.timer);},[]);

const photoTestOrder=useRef(null);
const paymentLock=useRef(null);
const sessionEpoch=useRef(0);
const [recoveryUnlocked,setRecoveryUnlocked]=useState(false);
const [intro,setIntro]=useState(false);const introducedOrder=useRef(null);
const [tarotQrChoice,setTarotQrChoice]=useState(null);
const [keepsakeOfferActive,setKeepsakeOfferActive]=useState(false);const finishing=useRef(false);const finishIntent=useRef(null);const annualQrReadyOrder=useRef(null);const readingLock=useRef(null);const [storyIndex,setStoryIndex]=useState(null);const narratedOrder=useRef(null);
const [soundOn,setSoundOn]=useState(()=>localStorage.getItem("kioskSound")!=="off"),[bgmOn,setBgmOn]=useState(()=>{const saved=localStorage.getItem("kioskBgm");return saved===null?null:saved==="on";}),[voiceStatus,setVoiceStatus]=useState("");
const [tarotAudio]=useState(createTarotAudio);
const voicePlayer=useRef(null),welcomeAudio=useRef(null);
const [voiceActive,setVoiceActive]=useState(false);
const [lobbyAudio]=useState(createLobbyAudio);
const [lobbyUnlocked,setLobbyUnlocked]=useState(false);
const faceAgeApproved=useRef(false),faceConsultationStage=useRef("");
const [lobbyEffects]=useState(lobbyCanAnimate);
const menuTransition=useRef(null);
const shuffleStarted=useRef(null);
const shuffleTimer=useRef(null);
const shuffleRendererReady=useRef(false);
const [shuffleFallback,setShuffleFallback]=useState(false);
const [apiStatus,setApiStatus]=useState("checking");
const tarotShuffling=screen==="tarotShuffle";
const tarotActive=tarotShuffling||["tarotPick","tarotReveal"].includes(screen);
const lobbyActive=screen==="attract"||screen==="home";
const oracleResult=screen==="result"&&result?.type==="saju";
const ambientActive=lobbyActive||oracleResult;
const musicEnabled=bgmOn??(tarotActive||ambientActive||(["couple","premium"].includes(p?.[0])&&screen==="loading"));
const tarotEffects=!matchMedia("(prefers-reduced-motion: reduce)").matches;
const cueTarot=useCallback(name=>{if(soundOn)tarotAudio.cue(name);},[soundOn,tarotAudio]);
const startTarotShuffle=useCallback(()=>{
  if(shuffleStarted.current!==null)return;
  shuffleStarted.current=performance.now();
  cueTarot("shuffle");
  shuffleTimer.current=setTimeout(()=>setScreen("tarotPick"),tarotEffects?tarotShuffleTime:250);
},[cueTarot,tarotEffects]);
const bgmTimer=useRef(null),voiceTimer=useRef(null),audioEngine=useRef(null),speechToken=useRef(0);
const musicVolume=Number.isFinite(settings.storyMusicVolume)?Math.max(0,Math.min(settings.storyMusicVolume,100))/100*.025:.012;
const voiceVolume=Number.isFinite(settings.storyVoiceVolume)?Math.max(0,Math.min(settings.storyVoiceVolume,100))/100:.9;
const lobbyMusicAllowed=settings.storyMusic!==false&&musicEnabled;
const lobbyVolume=(screen==="attract"?.12:.16)*musicVolume/.025;
const voiceAllowed=!foreign&&soundOn&&settings.consultantVoiceEnabled!==false;
const consultationVoiceAvailable=settings.consultantVoiceEnabled!==false&&voiceVolume>0;
const consultationVoice=!foreign&&consultationVoiceAvailable&&soundOn;
// Warm only the bundled greeting during attract. A cancelled navigation never starts it.
useEffect(()=>{
  if(mobileView||foreign||!voiceAllowed||voiceVolume<=0||!["attract","home"].includes(screen)||welcomed.current){
    welcomeAudio.current=null;
    return;
  }
  const source=guidanceClip(settings.consultantVoice,"welcome");
  if(source&&welcomeAudio.current?.source!==source){
    const player=new Audio(source);
    player.preload="auto";
    welcomeAudio.current={source,player};
  }
},[screen,mobileView,foreign,voiceAllowed,voiceVolume,settings.consultantVoice]);
function setSessionVoice(enabled){
  openingMuted.current=false;
  if(enabled&&consultationVoiceAvailable&&!foreign)void narration.unlock();
  else stopVoice();
  setSoundOn(Boolean(enabled));
  try{localStorage.setItem("kioskSound",enabled?"on":"off");}catch{}
}
const voiceRate=Math.min(1.1,Math.max(.8,Number(settings.consultantVoiceRate)||.95));
const duck=voiceActive?.26:1;
function storySpeechChanged(active){const engine=audioEngine.current;if(engine)engine.gain.gain.setTargetAtTime(active?musicVolume*.25:musicVolume,engine.context.currentTime,.2);}
function stopBgm(){try{if(audioEngine.current){audioEngine.current.oscillators.forEach(o=>{try{o.stop()}catch{}});audioEngine.current.context.close();audioEngine.current=null}}catch{}}
function startBgm(){try{stopBgm();const C=window.AudioContext||window.webkitAudioContext;if(!C){setVoiceStatus("이 기기에서는 배경음악을 지원하지 않습니다.");return false}const context=new C();const gain=context.createGain();gain.gain.value=musicVolume;gain.connect(context.destination);const oscillators=[174.61,261.63,349.23].map((hz,i)=>{const o=context.createOscillator();o.type="sine";o.frequency.value=hz;const g=context.createGain();g.gain.value=i===0?.4:.18;o.connect(g);g.connect(gain);o.start();return o});audioEngine.current={context,gain,oscillators};return true}catch{setVoiceStatus("배경음악을 시작할 수 없습니다.");return false}}

const liveTarotVoice=p?.[0]==="tarot"&&Boolean(settings.tarotBomisoriVoiceAvailable);
const sceneVoice=REHEARSAL?Boolean(paidOrder?.rehearsalLive&&rehearsalLive.bomisoriReady):Boolean((settings.bomisoriVoiceAvailable||liveTarotVoice)&&paidOrder?.proof);
const preferBrandVoice=Boolean((p?.[0]!=="premium"||sceneVoice)&&paidOrder&&(REHEARSAL?paidOrder.rehearsalLive:paidOrder.proof||result?.report?.mode==="ai")&&["tarot","annual","premium","saju","couple"].includes(p?.[0]??result?.type));
const [preludeUntil,setPreludeUntil]=useState(0);
const [preludeDone,setPreludeDone]=useState(true);
function startPrelude(kind,isLive){
  const minimum=consultationPreludeDuration(kind,isLive);
  setPreludeDone(!minimum);
  setPreludeUntil(minimum?performance.now()+minimum:0);
}
useEffect(()=>{
  if(!preludeUntil||!(screen==="loading"||screen==="photoReveal"))return;
  const timer=setTimeout(()=>setPreludeDone(true),Math.max(0,preludeUntil-performance.now()));
  return()=>clearTimeout(timer);
},[preludeUntil,screen]);
const [voicePreparedFor,setVoicePreparedFor]=useState(null);
const voicePreparation=useRef(null);
const openingMuted=useRef(false);
const [unvoiced,setUnvoiced]=useState(null);
function readWithoutAudio(){openingMuted.current=true;stopVoice();setSoundOn(false);setUnvoiced(result.id);}
const [openingIssue,setOpeningIssue]=useState(null);
const [openingRetry,setOpeningRetry]=useState(null);
const gatedOpening=result?.report?.mode==="ai"&&!result.partial&&!result.failed&&["couple","tarot","annual","premium"].includes(result.type);
const protectedVoice=gatedOpening&&["premium","tarot"].includes(result.type)&&!foreign&&!preview&&!KIOSK_REVIEW&&(!REHEARSAL||paidOrder?.rehearsalLive);
const blockedOpening=(!protectedVoice||!intro)&&gatedOpening&&screen==="loading"&&consultationVoice&&sceneVoice&&voiceVolume>0&&!mobileView&&openingIssue?.owner===result;
const bufferedPremium=useRef(null);
const [bufferedPremiumId,setBufferedPremiumId]=useState(null);
const narration=useResultNarration({order:paidOrder,result,sceneVoice,preferBrandVoice,premium:!REHEARSAL&&settings.resultVoiceAvailable&&result?.report?.mode==="ai",
  enabled:(!mobileView&&(intro||screen==="result"||screen==="loading")?consultationVoice:voiceAllowed)&&voiceVolume>0,
  volume:voiceVolume,rate:voiceRate,onActive:setVoiceActive,beforePlay:stopFixedVoice});
// Warm only validated scripts from the existing voice caller; never play a draft.
const warmNarration=useRef(narration);warmNarration.current=narration;
useEffect(()=>{
  if(screen!=="loading"||!result?.report||!consultationVoice||!sceneVoice||voiceVolume<=0||mobileView)return;
  const scripts=openingVoiceScripts(result),voice=warmNarration.current;
  if(!scripts.length||!voice.enabled){
    if(gatedOpening)setOpeningIssue({owner:result,status:"failed"});
    return;
  }
  const identity=result.id;
  if(voicePreparation.current?.identity!==identity)voicePreparation.current={identity,pending:new Map()};
  const work=voicePreparation.current;
  if(gatedOpening){
    // Keep one promise per script. Only an explicit pre-reservation busy retry can replace it.
    const first=scripts[0],retry=openingRetry?.owner===result&&work.retry!==openingRetry;
    if(!work.first||work.first.text!==first||(retry&&work.first.status==="busy")){
      work.retry=openingRetry;
      const item=work.first={text:first,status:"pending"};
      item.promise=Promise.resolve(voice.prepareOpening(first,Boolean(retry),valid=>{if(voicePreparation.current!==work||work.first!==item)return false;item.valid=valid;return true;})).catch(()=>"failed").then(status=>item.status=status);
    }
    const item=work.first;
    let current=true;
    const issue=status=>{if(current)setOpeningIssue({owner:result,status});};
    // A waiting notice never authorizes playback. Long-form audio may take 34s.
    const timer=setTimeout(()=>issue("waiting"),14000);
    void item.promise.then(status=>{
      clearTimeout(timer);
      if(!current)return;
      if(status!=="ready"){issue(status);return;}
      if(!item.valid?.()){issue("failed");return;}
      setOpeningIssue(null);setVoicePreparedFor(result);
      // Spare work cannot withhold the first clip; the player coalesces by hash.
      if(warmNarration.current.sceneId==="opening:tarot"&&warmNarration.current.state==="unavailable")return;
      for(const script of scripts.slice(1))if(!work.pending.has(script))
        work.pending.set(script,Promise.resolve(voice.prepareScene(script)).catch(()=>false));
    });
    return()=>{current=false;clearTimeout(timer);};
  }
  const tasks=scripts.map(script=>{
    if(!work.pending.has(script)){
      const task=Promise.resolve(voice.prepareScene(script,script===scripts[0])).then(ok=>{
        if(!ok&&work.pending.get(script)===task)work.pending.delete(script);
        return ok;
      },()=>{if(work.pending.get(script)===task)work.pending.delete(script);return false;});
      work.pending.set(script,task);
    }
    return work.pending.get(script);
  });
  const early=result.partial===true;
  // Partial scripts may warm the cache. Only the terminal scripts can release the voice gate.
  if(early&&(result.type==="premium"||!canStartPremiumOpening(result)))return;
  let current=true;
  // Do not let a failed synthesis keep a complete report stuck on the wait screen.
  const release=()=>{if(current)setVoicePreparedFor(identity);};
  const timer=early?null:setTimeout(release,8000);
  void Promise.allSettled(tasks).then(results=>{
    if(!early||results.every(answer=>answer.status==="fulfilled"&&answer.value===true))release();
  });
  return()=>{current=false;clearTimeout(timer);};
},[screen,result,consultationVoice,sceneVoice,voiceVolume,mobileView,gatedOpening,openingRetry]);
const voiceGateOpen=mobileView||!consultationVoice||!sceneVoice||voiceVolume<=0||(!gatedOpening&&!openingVoiceScripts(result).length)||(gatedOpening?voicePreparedFor===result&&voicePreparation.current?.first?.text===openingVoiceScripts(result)[0]&&voicePreparation.current?.first?.valid?.()===true:voicePreparedFor===result?.id);
useEffect(()=>{
  if(screen!=="loading"||mobileView||intro||foreign||!canReleasePremiumOpening(result,preludeDone,voiceGateOpen))return;
  bufferedPremium.current=result.id;
  setBufferedPremiumId(result.id);
},[screen,mobileView,intro,foreign,result,preludeDone,voiceGateOpen]);
const premiumAlreadyPlaying=Boolean(result?.id&&result.id===bufferedPremiumId&&!result.partial&&!result.failed&&premiumJourneyReady(result));
const reportReadyToPresent=Boolean(preludeDone&&result?.report&&!result.partial&&!result.failed&&
  (!["annual","premium"].includes(result.type)||(result.type==="annual"?annualJourneyReady(result):premiumJourneyReady(result)))&&
  ((!gatedOpening&&premiumAlreadyPlaying)||voiceGateOpen));
useEffect(()=>{
  if(screen==="loading"&&gatedOpening&&voicePreparedFor===result&&!voiceGateOpen){
    setOpeningIssue({owner:result,status:"failed"});
  }
},[screen,gatedOpening,voicePreparedFor,result,voiceGateOpen]);
useEffect(()=>{
  if(screen!=="loading"||!reportReadyToPresent||(!foreign&&result.type==="annual"))return;
  if(result.type==="premium"&&premiumAlreadyPlaying)console.info("[FORTUNE FILM]",{product:"premium",stage:"full-report-handoff",voiceState:narration.state});
  stopBgm();setScreen("result");
},[screen,reportReadyToPresent,foreign,result?.type]);
function stopVoice(){narration.stop();stopFixedVoice();}
function stopFixedVoice(){
  if(voicePlayer.current){voicePlayer.current.onended=null;voicePlayer.current.pause();voicePlayer.current=null;}
  setVoiceActive(false);
  try{speechToken.current++;clearTimeout(voiceTimer.current);window.speechSynthesis.onvoiceschanged=null;window.speechSynthesis.cancel();setVoiceStatus("");if(audioEngine.current)audioEngine.current.gain.gain.setTargetAtTime(musicVolume,audioEngine.current.context.currentTime,.2)}catch{}}
function playGuidance(cue){
  if(foreign||screen==="language")return;
  const source=guidanceClip(settings.consultantVoice,cue);
  stopVoice();
  if(!(p?consultationVoice:voiceAllowed)||!source||!voiceVolume)return;
  const warm=cue==="welcome"?welcomeAudio.current:null;
  const player=warm?.source===source&&!warm.player.error?warm.player:new Audio(source);
  if(warm)welcomeAudio.current=null;
  voicePlayer.current=player;
  player.volume=voiceVolume;
  player.playbackRate=voiceRate;
  const done=()=>{if(voicePlayer.current===player){voicePlayer.current=null;setVoiceActive(false);}};
  const prepare=cue==="welcome"?prepareAfterWelcome(player,voicePlayer,narration):null;
  player.onplaying=()=>{
    if(voicePlayer.current!==player)return;
    setVoiceActive(true);
    prepare?.();
  };
  player.onended=done;player.onerror=done;
  void player.play().catch(done);
}
function directSpeak(text,rate=.88,pitch=.88,force=false,done,localOnly=false){
  if(foreign||(!voiceAllowed&&!force)||!text)return false;
  stopVoice();
  if(!("speechSynthesis" in window)){setVoiceStatus("음성 엔진을 사용할 수 없습니다");return false}
  if(localOnly&&!window.speechSynthesis.getVoices().some(v=>v.localService&&v.lang.toLowerCase().startsWith("ko")))return false;
  try{
    clearTimeout(voiceTimer.current);
    const token=++speechToken.current;
    const run=()=>{
      if(token!==speechToken.current)return;
      window.speechSynthesis.cancel();
      const u=new SpeechSynthesisUtterance(text);
      u.lang="ko-KR";u.rate=rate*voiceRate/.95;u.pitch=pitch;u.volume=voiceVolume;
      const voices=window.speechSynthesis.getVoices().filter(voice=>!localOnly||voice.localService);
      const ko=voices.find(v=>(v.lang||"").toLowerCase().startsWith("ko")&&/google|korean|한국|natural/i.test(v.name))||voices.find(v=>(v.lang||"").toLowerCase().startsWith("ko"));
      if(ko)u.voice=ko;
      u.onstart=()=>{if(token!==speechToken.current)return;setVoiceActive(true);setVoiceStatus("🔊 안내 음성 재생 중");if(audioEngine.current)audioEngine.current.gain.gain.setTargetAtTime(musicVolume*.25,audioEngine.current.context.currentTime,.15)};
      u.onend=()=>{if(token!==speechToken.current)return;done?.();setVoiceActive(false);setVoiceStatus("");if(audioEngine.current)audioEngine.current.gain.gain.setTargetAtTime(musicVolume,audioEngine.current.context.currentTime,.3)};
      u.onerror=()=>{if(token!==speechToken.current)return;done?.();setVoiceActive(false);setVoiceStatus("음성 재생 오류 · 기기 한국어 TTS 확인");if(audioEngine.current)audioEngine.current.gain.gain.setTargetAtTime(musicVolume,audioEngine.current.context.currentTime,.3)};
      window.speechSynthesis.resume();
      window.speechSynthesis.speak(u);
    };
    run();
    // Chromium/Windows occasionally drops a first utterance while voices initialize.
    if(!window.speechSynthesis.getVoices().length){
      window.speechSynthesis.onvoiceschanged=()=>{window.speechSynthesis.onvoiceschanged=null;run()}
    }
    return true;
  }catch(e){setVoiceStatus("음성 재생 오류");return false}
}
function speak(text,rate=.88,pitch=.88){return directSpeak(text,rate,pitch,false)}

 useEffect(()=>{if(!REHEARSAL||mobileView)return;
  const c=new AbortController();
  (async()=>{
    const key=window.location.hash.match(/^#face-preview=([a-f0-9]{64})$/u)?.[1];
    if(key){
      const cleaned=window.location.pathname+window.location.search;
      const granted=await fetch("/api/customer-preview/face",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({key}),cache:"no-store",signal:c.signal});
      if(granted.ok)window.history.replaceState(window.history.state,"",cleaned);
    }
    const r=await fetch("/api/rehearsal/session",{cache:"no-store",signal:c.signal});
    if(r.ok&&!c.signal.aborted)setRehearsalLive(await r.json());
  })().catch(()=>{});
  return()=>c.abort();
 },[mobileView]);
const localReviewSettings=KIOSK_REVIEW?{...settings,catalogPolicy:0,menuOffers:[],offers:rehearsalOffers(catalogProducts,undefined,kioskAnnualYear(undefined,true))}:settings;
const catalog=kioskCatalog(localReviewSettings,REHEARSAL||KIOSK_REVIEW);
const shownOffers=rehearsalLive.customerFacePreview?catalog.cards.filter(([key])=>key==="face"):catalog.cards;
const available=rehearsalLive.customerFacePreview?new Set([...catalog.available].filter(key=>key==="face")):catalog.available;
function price(product){return Number(recoverable?.kind===product[0]?recoverable.amount:(product[2])).toLocaleString("ko-KR")}
function openLobby(){
  if(entering)return;
  setEntering(screen==="attract");
  if(consultationVoiceAvailable&&!foreign)resumeLobbyContext(narration);
  setLobbyUnlocked(true);
  if(soundOn)lobbyAudio.cue("touch");
  if(lobbyMusicAllowed)lobbyAudio.music(.17*musicVolume/.025);
  setScreen("home");
}
const [faceAdvisor,setFaceAdvisor]=useState("");
function faceVoiceRequest(result){
  if(result?.staffFaceAnalysisOnly&&!result.staffFaceBomiVoice)return null;
  const shortTrial=REHEARSAL&&paidOrder?.rehearsalLive&&result?.report?.faceConsultationStatus==="shortened";
  if(result?.type!=="face"||(!shortTrial&&result.report?.faceConsultationStatus!=="ready")||!faceAdvisorId(result.report?.faceAdvisorId))return null;
  if(preview?.cloudField&&photoTestOrder.current?.id===result.id)
    return {endpoint:"/api/render-field/face-voice",orderId:result.id};
  if(REHEARSAL&&paidOrder?.rehearsalLive&&paidOrder.id===result.id)
    return {endpoint:API+"/api/rehearsal/face-voice",orderId:result.id};
  if(!REHEARSAL&&!preview&&paidOrder?.id===result.id)
    return {endpoint:API+"/api/face-voice",orderId:result.id,reportProof:paidOrder.proof};
  return null;
}
function chooseProduct(x,effects){
  if(!recoverable&&!paidOrder&&!mobileView&&!preview&&!KIOSK_REVIEW&&kioskBuildStale(packageInfo.version,settings.kioskBuildVersion))return;
  if(rehearsalLive.customerFacePreview&&x[0]!=="face")return;
  if(foreign&&(!intlProducts.includes(x?.[0])||languageReady!=="ready"||!(languageDevice.current?.localize||languageDevice.current?.fixed)||(recoverable&&(!recoveryUnlocked||recoverable.kind!==x[0]))))return;
  setFaceAdvisor("");
  if(menuTransition.current!==null)return;
  if(recoverable&&(!recoveryUnlocked||recoverable.kind!==x[0]))return;
  if(!recoverable&&!available.has(x[0]))return;
  faceAgeApproved.current=false;faceConsultationStage.current="";setP(x);
  if(soundOn)lobbyAudio.cue("choose");
  lobbyAudio.music(0);
  if(!["premium","annual"].includes(x[0])&&bgmOn&&settings.storyMusic!==false&&!audioEngine.current)startBgm();
  stopVoice();
  menuTransition.current=setTimeout(()=>{
    menuTransition.current=null;
    setScreen(x[0]==="tarot"?(effects&&tarotEffects&&!recoverable?"tarotBook":"tarotTopics"):x[0]==="face"?"faceAge":isPhotoProduct(x[0])?"pay":"input");
  },effects?(x[0]==="tarot"?220:lobbyTransitionMs):0);
}
function toggleSound(){const n=!soundOn;setSessionVoice(n);if(!n){stopAnalysisSound();tarotAudio.stopEffects();lobbyAudio.stopEffects();}}
function toggleBgm(){
  if(settings.storyMusic===false)return;
  const n=!musicEnabled;
  if(ambientActive){
    setLobbyUnlocked(true);
    lobbyAudio.music(n?lobbyVolume:0);
  }else if(tarotActive){
    if(n)tarotAudio.cue("music");else tarotAudio.stop("music");
  }else if(!["premium","annual"].includes(p?.[0])&&!(p?.[0]==="couple"&&screen==="loading")){
    if(n&&!startBgm())return;
    if(!n)stopBgm();
  }
  setBgmOn(n);localStorage.setItem("kioskBgm",n?"on":"off");
}
function testVoice(){directSpeak("안녕하세요. 오늘의 운세에 오신 것을 환영합니다. 화면에서 원하는 상품을 선택해 주세요.",.88,.94,true)}
function resultNarration(){if(!result)return;if(result.report){speak(result.report.overview?.hook||result.report.sections[0].body,.86,.86);return;}let t="";if(result.type==="tarot")t=`당신이 선택한 카드는 ${result.title}, ${result.reversed?"역방향":"정방향"}입니다. ${result.sections?.answer||result.text||""}`;else if(result.type==="couple")t=`두 분의 인연을 살펴보겠습니다. ${result.sections?.summary||result.text||""}`;else if(result.tier==="saju")t=`${result.title}. ${result.sections?.summary||""} 오늘의 종합운은 ${result.sections?.overallScore||""}점입니다. ${result.sections?.closing||""}`;else t=`${result.title}. ${result.sections?.summary||result.text||""}`;speak(t,.86,.86)}
useEffect(()=>{
  const hide=()=>{
    sessionEpoch.current++;finishIntent.current=null;
    paymentLock.current=null;readingLock.current=null;
    photoRequest.current?.abort();annualWait.current?.abort();
    clearTimeout(menuTransition.current);clearTimeout(shuffleTimer.current);
    stopVoice();stopBgm();tarotAudio.stopAll();lobbyAudio.stopEffects();lobbyAudio.music(0);
  };
  const restore=event=>{
    if(!event.persisted)return;
    if(mobileView){location.reload();return;}
    setAdmin(false);setPin("");setStats(null);setLoginBusy(false);setLoginError("");
    reset();
  };
  window.addEventListener("pagehide",hide);window.addEventListener("pageshow",restore);
  return()=>{window.removeEventListener("pagehide",hide);window.removeEventListener("pageshow",restore);};
},[]);
const reset=()=>{setPin("");setLoginError("");setLoginBusy(false);setIdleQrReady(null);setIdleFallback(null);sessionEpoch.current++;setUnvoiced(null);setAnnualTrialReceipt(null);if(openingMuted.current){openingMuted.current=false;setSoundOn(true);}setOpeningIssue(null);setOpeningRetry(null);setVoicePreparedFor(null);voicePreparation.current=null;finishIntent.current=null;paymentLock.current=null;annualQrReadyOrder.current=null;clearLanguageDevice();setLocale("ko");setLanguageReady("idle");faceAgeApproved.current=false;faceConsultationStage.current="";annualWait.current?.abort();clearAnalysisMedia();faceRetryFrame.current=null;setFacePortraitSession(null);photoRequest.current?.abort();if(livePremium){location.assign("/");return;}if(preview){preview.home();return;}if(!PAYMENT_TEST_MODE)setRecoverable(readKioskOrder());setIntro(false);introducedOrder.current=null;readingLock.current=null;welcomed.current=false;reportTiming.current=null;setRelationship("partners");setRecoveryUnlocked(false);clearTimeout(menuTransition.current);menuTransition.current=null;setPaidOrder(null);stopVoice();stopBgm();setScreen("attract");setPaymentError("");setP(null);setResult(null);setDetails(false);setBusy(false);setForm({...blank});setPartner({...blank,gender:"female"});setTarotOrder([]);setSelectedCards([]);setTarotTopic("general");setTarotQuestionId(null);setTarotQrChoice(null);setStoryIndex(null);narratedOrder.current=null;setFailures(0)};
async function finishSession(keepOrder=false){
  if(finishIntent.current)return;const intent=Symbol("finish");finishIntent.current=intent;
  setFaceAdvisor("");
  if(!preview&&!PAYMENT_TEST_MODE&&keepOrder!==true)await clearKioskOrderIfOwned(paidOrder);
  if(finishIntent.current!==intent)return;
  finishing.current=!foreign;
  reset();
}
function bioDisplayScore(value){const n=Number(value);return Math.max(40,Math.min(100,Math.round(70+(Number.isFinite(n)?n:0)*0.3)))}
function bioLabel(v){return v>=55?"활동 리듬":v>=15?"상승 리듬":v>-15?"전환 리듬":v>-55?"조절 리듬":"회복 리듬"}
async function approvePayment(){
  if(foreign&&(!intlProducts.includes(p?.[0])||!(languageDevice.current?.fixed||(languageDevice.current?.localize&&selectLocalVoice(globalThis.speechSynthesis?.getVoices(),locale))))){setLanguageReady("unavailable");setScreen("home");return;}
  if(p?.[0]==="face"&&!faceAgeApproved.current&&!preview){setScreen("faceAge");return;}
  if(consultationVoice||(!foreign&&p?.[0]==="annual"&&bgmOn!==false&&settings.storyMusic!==false&&musicVolume>0))void narration.unlock();
  if(paymentLock.current)return;
  const approval=Symbol("payment");
  paymentLock.current=approval;
  setBusy(true);
  setPaymentError("");
  try{
    if(!recoverable&&!preview&&!KIOSK_REVIEW){
      let current;
      try{current=await readKioskSettings(API);}
      catch{
        if(paymentLock.current===approval){
          setApiStatus("unavailable");
          setSettings(previous=>({...previous,offers:null}));
          throw Error("판매 상태를 확인할 수 없습니다. 연결을 확인한 뒤 다시 시도해 주세요.");
        }
        return;
      }
      if(paymentLock.current!==approval)return;
      setApiStatus("available");
      setSettings(current);
      if(kioskBuildStale(packageInfo.version,current.kioskBuildVersion))throw Error("새 버전이 준비됐습니다. 결제하지 않았어요. 최신 버전으로 이동해 주세요.");
      const offer=kioskCatalog(current,REHEARSAL).saleOffers.find(item=>item.key===p[0]);
      if(!offer)throw Error("현재 선택하신 상담의 판매가 중지되었습니다.");
      if(!PAYMENT_TEST_MODE&&!current.mockPayments&&current.saleVoiceReady?.[p[0]]!==true)throw Error("상담 음성 준비 중입니다. 결제되지 않았습니다.");
      if(offer.price!==Number(p[2]))throw Error("판매 가격이 변경되었습니다. 상품 선택 화면에서 다시 확인해 주세요.");
      if(!PAYMENT_TEST_MODE&&current.paymentStatus==="unavailable")throw Error("결제 단말기가 연결되지 않았습니다. 직원에게 문의해 주세요.");
    }
    if(REHEARSAL&&(!rehearsalLive.enabled||!rehearsalLive.ready))
      throw Error("운영 검증은 관리자 인증 후에 시작할 수 있어요. 결제되지 않았습니다.");
    if(REHEARSAL&&!isPhotoProduct(p[0])&&!rehearsalLive.bomisoriReady&&!(foreign&&languageDevice.current?.fixed&&rehearsalLive.foreignQaReady))
      throw Error("보미 음성을 연결한 뒤 운영 검증을 시작해 주세요. 결제되지 않았습니다.");
    if(REHEARSAL&&p[0]==="face"&&rehearsalLive.staffFaceScoped){
      const status=await fetch("/api/rehearsal/session",{cache:"no-store"}).then(r=>r.ok?r.json():null);
      if(paymentLock.current!==approval)return;
      if(status)setRehearsalLive(status);
      if(status?.faceReady!==true)throw Error("관상 분석이 준비되지 않았습니다. 운영 담당자에게 알려 주세요. 결제되지 않았습니다.");
    }
    if(PAYMENT_TEST_MODE){setPaidOrder({id:"TEST-K"+Date.now()+String(crypto.getRandomValues(new Uint32Array(1))[0]).padStart(10,"0"),rehearsalLive:REHEARSAL&&rehearsalLive.enabled});setScreen(isPhotoProduct(p[0])?"photoIntro":"approved");return;}
    const order=recoverable||createKioskOrder(p[0],Number(p[2]));
    if(order.kind!==p[0])throw new Error("먼저 이전 접수의 상담을 이어가 주세요.");
    try{const claimed=await claimKioskOrder(order,recoverable);if(paymentLock.current!==approval)return;if(!claimed){if(readKioskOrder()){reset();return;}throw Error("receipt_state_unverified");}}catch{throw new Error("접수 정보를 보관할 수 없습니다. 직원에게 문의해 주세요.");}
    setRecoverable(order);
    setRecoveryUnlocked(true);
    const data=await checkKioskPayment(API,order,{recovering:Boolean(recoverable)});
    if(paymentLock.current!==approval)return;
    if(data.status!=="PAID"){
      if(data.status==="REFUSED"||data.status==="CLOSED"){
        const pending=await clearKioskOrderIfOwned(order);if(paymentLock.current!==approval)return;setRecoverable(pending);
        // A different or still-retained receipt must return to the staff-locked entrance.
        if(pending){reset();return;}
      }
      throw new Error(data.message||(data.status==="CLOSED"?"이미 취소 또는 환불된 접수입니다.":
        "결제 승인을 확인하지 못했습니다. 결제 단말기 승인 내역과 접수 번호를 직원에게 확인해 주세요."));
    }
    setPaidOrder(order);
    if(data.reused){
      try{
        const saved=await requestReport(API+"/api/report",{orderId:order.id,reportProof:order.proof,kind:order.kind},
          {timeout:5000});
        if(paymentLock.current!==approval)return;
        stopBgm();
        setResult(saved);
        setScreen("result");
        return;
      }catch(error){
        if(paymentLock.current!==approval)return;
        if(isReportRecoveryRequired(error.message)){setPaymentError(reportErrorMessage(error.message));setScreen("reportError");return;}
        if(error.message!=="report_not_ready")throw Error(reportErrorMessage(error.message));
      }
    }
    if(paymentLock.current!==approval)return;
    if(["premium","annual"].includes(p[0])){await sendReport("live",selectedCards,order);return;}
    setScreen(isPhotoProduct(p[0])?"photoIntro":"approved");
  }catch(error){
    if(paymentLock.current!==approval)return;
    setPaymentError(error.name==="TimeoutError"||error instanceof TypeError
      ?"승인 응답이 지연되고 있습니다. 연결을 확인한 뒤 같은 접수로 다시 확인해 주세요."
      :error.message);
  }finally{if(paymentLock.current===approval){paymentLock.current=null;setBusy(false);}}
}
useEffect(()=>()=>{releaseFaceVoiceOutput(faceVoiceOutput.current);faceVoiceOutput.current=null;},[paidOrder?.id]);
async function sendPhoto(input,localPortrait=null,captured=null,transformation=null){
  if((REHEARSAL||KIOSK_REVIEW)&&paidOrder&&!paidOrder.rehearsalLive&&isPhotoProduct(p?.[0])){
    const epoch=sessionEpoch.current;
    try{
      const module=await import("./rehearsal-result.js");
      if(epoch!==sessionEpoch.current)return;
      setAnalysisPhoto(null);setFacePortraitSession(null);setResult(module.rehearsalPhoto(p[0],paidOrder.id));setScreen("result");
    }catch{if(epoch===sessionEpoch.current)setPaymentError("샘플을 불러오지 못했습니다. 다시 시도해 주세요.");}
    return;
  }
  const localPhoto=preview?.livePhoto===true;
  if(preview&&!localPhoto&&isPhotoProduct(p[0])){
    directSpeak(p[0]==="palm"?"손바닥의 주름이 옛 손금 그림에서 어떤 이름으로 불렸는지 살펴봅니다.":"얼굴의 윤곽과 각 부분이 옛 관상 그림에서 어떻게 표현됐는지 살펴봅니다.",.95,.88);
    setResult(preview.result);
    setScreen("result");
    return;
  }
  if(readingLock.current||PAYMENT_TEST_MODE&&!localPhoto&&!paidOrder?.rehearsalLive)return;
  if(paidOrder?.rehearsalLive&&!(p?.[0]==="face"?rehearsalLive.faceReady:rehearsalLive.photoReady)){setPaymentError("이 서버의 실제 사진 분석 연결이 준비되지 않았습니다. 예시로 바꾸지 않았습니다.");return;}
   const analysisIssue=localPhoto?photoReadinessIssue(preview.readiness):"";
  if(analysisIssue){setPaymentError(photoReadinessText[analysisIssue]);return;}
  if(input?.consent!==true||!input?.image)return;
  if(p?.[0]==="face"&&staffFaceRecordingAdvisorOnly(paidOrder,rehearsalLive,Boolean(preview))){
    if(!facePhotoGatePassed(input)){setPaymentError("직원 녹화는 성인 촬영 동의가 필요합니다. 촬영 화면을 다시 확인해 주세요. 분석은 시작하지 않았습니다.");return;}
    if(faceAdvisorId(faceAdvisor)!==customerFaceAdvisor){setFaceAdvisor("");setPaymentError("직원 녹화는 연화 선생(보미 음성)만 준비되어 있습니다. 상담가를 다시 선택해 주세요.");setScreen("photoIntro");return;}
  }
  if(p?.[0]==="face"&&consultationVoice)faceVoiceOutput.current=primeFaceVoiceOutput(faceVoiceOutput.current);
  if(localPhoto&&!photoTestOrder.current){
    const resumed=preview?.fieldCheck?null:new URLSearchParams(location.search).get("resume");
    photoTestOrder.current={id:/^TEST-K[0-9]{8,24}$/.test(resumed??"")?resumed:
      "TEST-K"+Date.now()+String(crypto.getRandomValues(new Uint32Array(1))[0]).padStart(10,"0")};
  }
  const order=localPhoto?photoTestOrder.current:paidOrder;
  if(!order)return;
  const running=Symbol(order.id);
  const controller=new AbortController();
  photoRequest.current=controller;
  const isFace=p[0]==="face";
  const staffTerminalPhoto=Boolean(isFace&&order.rehearsalLive&&rehearsalLive.staffFaceScoped&&!rehearsalLive.customerFacePreview);
  const advisorId=isFace?faceAdvisorId(preview?.advisorName||faceAdvisor):undefined;
  if(advisorId)input={...input,faceAdvisorId:advisorId};
  faceRetryFrame.current=null;
  setResult(null);
  setFacePortraitSession(null);
  const mediaEpoch=++analysisMediaEpoch.current;
  const mayOfferInline=INLINE_FACE_ENDINGS&&isFace&&input.faceAudience==="adult"&&!localPhoto&&!preview;
  const earlyEdit=staffOneEdit&&offerFaceTransform&&transformation?.adult===true&&transformation?.consent===true?{adult:true,consent:true,style:transformation.concept,share:transformation.share===true,retention:"openai-api-abuse-monitoring-30d-v1"}:null;
  if(earlyEdit)input={...input,faceEditChoice:earlyEdit};
  const samePhoto=isFace?prepareFaceAnalysisPhoto(captured,input.image):{
    kind:"palm",image:input.image,...(captured?.image===input.image?{aspect:captured.aspect,region:captured.region}:{})
  };
  setAnalysisPhoto(samePhoto);
  stopAnalysisSound();
  if(isFace&&samePhoto&&soundOn&&voiceVolume>0&&!document.hidden)
    analysisSound.current=startFaceAnalysisSound(voiceVolume);
  function faceFailure(code,hint){
    setAnalysisPhoto(null);
    const feedback=faceAnalysisIssue(code,Boolean(preview?.fieldCheck),hint);
    if(!feedback.retake&&!document.hidden&&captured?.expiresAt>Date.now())faceRetryFrame.current=captured;
    setPaymentError(feedback.text);
  }
  readingLock.current=running;
  setBusy(true);setPaymentError("");
  startPrelude(p[0],!localPhoto&&!preview);
  stopBgm();
  setScreen("photoReveal");
  if(!isFace&&consultationVoice)directSpeak(
    "손바닥 가운데와 손가락 아래의 주름을 살펴볼게요. 사진에서 선명하게 보이는 부분부터 이야기를 시작하겠습니다.",.95,.88,false);
  try{
    if(!isFace){
      const analysisImage=await palmAnalysisImage(samePhoto);
      if(controller.signal.aborted||readingLock.current!==running)return;
      input={...input,image:analysisImage};
    }
    const request=fetch(preview?.cloudField?"/api/render-field/report":localPhoto&&!preview?.fieldCheck?"/api/photo-live/report":API+"/api/report",{method:"POST",
      headers:{"Content-Type":"application/json",...(localPhoto||order.rehearsalLive?{"X-Fortune-Photo-Consent":"manual"}:{}),...(p[0]==="face"&&input?.portraitConsent===true?{"X-Fortune-Face-Portrait":"1"}:{})},
      signal:AbortSignal.any([controller.signal,AbortSignal.timeout(isFace?120000:80000)]),
      body:JSON.stringify({kind:p[0],orderId:order.id,reportProof:order.proof,input})});
    input=undefined;
    const response=await request;
    const parsed=await response.json();
    if(readingLock.current!==running)return;
    if(!response.ok){
      if(staffTerminalPhoto){
        setAnalysisPhoto(null);faceRetryFrame.current=null;faceTransform.clear();
        setPaymentError(parsed.code==="photo_retake"?(parsed.retakeHint==="look_forward"?"사진 각도와 확인 가능한 부위만으로는 풀이 근거가 부족했습니다. 새 검증이 승인되면 턱을 수평으로 두고 렌즈를 정면으로 봐 주세요.":"이 촬영 사진에서 필요한 얼굴 특징을 충분히 확인하지 못했습니다. 새 검증이 승인되면 정면에서 다시 촬영해 주세요."):parsed.code==="ai_attempt_limit"?"이 접수의 분석 한도가 이미 사용되었습니다.":"분석을 완료하지 못했습니다. 관리자에게 검증 상태를 확인해 주세요.");setScreen("photoStaffHold");return;
      }
      if(parsed.code==="order_closed"){finishSession();return;}
       if(isReportRecoveryRequired(parsed.code)){setAnalysisPhoto(null);setPaymentError(reportErrorMessage(parsed.code));setScreen("reportError");return;}
       if(order.rehearsalLive&&["rehearsal_login_required","rehearsal_product_disabled"].includes(parsed.code)){
         setAnalysisPhoto(null);setPaymentError(reportErrorMessage(parsed.code));setScreen("photo");return;
       }
      const retake=["photo_retake","palm_more_detail","invalid_input"].includes(parsed.code);
      const noExtra=preview?.fieldCheck?"":"추가 결제 없이 ";
      if(parsed.code==="face_age_gate_required"){setAnalysisPhoto(null);setPaymentError("생년월일과 촬영 동의를 다시 확인해 주세요.");setScreen("photo");return;}
      const photoBlocked=["ai_price_unverified","ai_budget_exceeded","ai_budget_unconfigured","ai_attempt_limit","ai_input_limit","ai_output_limit","camera_analysis_unavailable","provider_auth","provider_model_access","provider_billing"];
      if(isFace)faceFailure(preview?.fieldCheck&&parsed.checkDetail?parsed.checkDetail:parsed.code,parsed.retakeHint);
      else if(preview?.fieldCheck&&["provider_auth","provider_model_access","provider_billing"].includes(parsed.checkDetail??parsed.code)){
        setPaymentError(faceAnalysisIssue(parsed.checkDetail??parsed.code,true).text.replace("관상 분석 모델","손금 분석 모델"));
      }else setPaymentError(parsed.code==="palm_more_detail"?
        "사진에서 주요 손금 두 개를 구분하지 못했습니다. 손바닥을 펴고 카메라에 조금 더 가까이 댄 뒤, 옆에서 빛이 들어오게 하고 다시 촬영해 주세요. 같은 접수를 사용합니다.":
        retake?"사진에서 특징을 확인하기 어렵습니다. 같은 접수에서 다시 촬영해 주세요.":
        parsed.code==="reading_in_progress"?"같은 접수의 사진을 확인하고 있습니다. 잠시 뒤 다시 시도해 주세요.":
        photoBlocked.includes(parsed.code)?
          "현재 사진 분석을 시작할 수 없습니다. "+noExtra+"같은 접수를 유지합니다. 직원에게 알려 주세요.":
        parsed.code==="provider_timeout"?"사진 분석 응답이 지연됐습니다. "+noExtra+"같은 접수에서 다시 촬영해 주세요.":
        "사진 해설을 준비하지 못했습니다. "+noExtra+"같은 접수에서 다시 촬영해 주세요.");
      if(!localPhoto&&!retake&&parsed.code!=="reading_in_progress")void kioskSignal("report_failed");
      setScreen("photo");
      return;
    }
    if(parsed.id!==order.id||parsed.type!==p[0]||parsed.report?.mode!=="ai"||
      !Array.isArray(parsed.report.sections)||!parsed.report.sections.length)
      throw Error("invalid_response");
    if(readingLock.current!==running)return;
    const generated=p[0]==="face"?sessionPortrait(parsed.sessionFacePortrait):null;
    const missed=p[0]==="face"&&parsed.sessionFacePortraitStatus==="unavailable";
    const palmVisuals=!isFace&&mediaEpoch===analysisMediaEpoch.current&&!document.hidden
      ?await preparePalmReading(samePhoto,palmLineEvidence(parsed.sessionPalmTraces,parsed.report.sections),
        parsed.report.sections.filter(section=>section.visibility==="visible")):null;
    if(readingLock.current!==running)return;
    if(!isFace)setPalmStoryDisplay({keys:Object.keys(palmVisuals?.lines??{}),hasFine:Boolean(palmVisuals?.fine?.length)});
    delete parsed.sessionPalmTraces;
    delete parsed.sessionFacePortrait;
    delete parsed.sessionFacePortraitStatus;
    if(mediaEpoch===analysisMediaEpoch.current&&!document.hidden){
      if(!isFace)setAnalysisPhoto({...samePhoto,...palmVisuals});
      if(generated)setFacePortraitSession(generated);
      else if(missed)setFacePortraitSession({aiPortraitUnavailable:true});
    }
    const staffEdit=order.rehearsalLive===true&&parsed.sessionStaffFaceTransform===true;
    delete parsed.sessionStaffFaceTransform;
    if(staffOneEdit&&earlyEdit&&staffEdit&&samePhoto?.image&&mediaEpoch===analysisMediaEpoch.current&&!document.hidden){
      faceTransform.start({orderId:parsed.id,reportProof:order.proof,style:earlyEdit.style,share:earlyEdit.share,adult:true,consent:true,photo:samePhoto.image,staff:true});
    }else if(!staffOneEdit&&mayOfferInline&&(staffEdit||!order.rehearsalLive&&Boolean(order.proof))&&samePhoto?.image&&mediaEpoch===analysisMediaEpoch.current&&!document.hidden){
      faceChoiceClaim.current=parsed.id;setFaceChoiceMeta({id:parsed.id,staff:staffEdit,until:Date.now()+120000});
    }
    stopVoice();
    setResult(parsed);
  }catch(error){
    if(readingLock.current===running){
      if(staffTerminalPhoto){setAnalysisPhoto(null);faceRetryFrame.current=null;faceTransform.clear();setPaymentError("분석 응답을 확인하지 못했습니다. 이 접수는 다시 호출하지 않습니다.");setScreen("photoStaffHold");return;}
      if(isFace)faceFailure(error.message==="invalid_response"?"invalid_response":error.name==="TimeoutError"?"request_timeout":"network_error");
      else setPaymentError(error.message==="invalid_response"?
        "분석 결과를 불러오지 못했습니다. 같은 접수에서 다시 시도해 주세요.":
        "연결을 확인하고 같은 접수에서 다시 시도해 주세요.");
      if(!localPhoto)void kioskSignal("report_failed");
      setScreen("photo");
    }
  }finally{
    if(photoRequest.current===controller)photoRequest.current=null;
    if(readingLock.current===running){stopAnalysisSound();stopVoice();readingLock.current=null;setBusy(false);}
  }
}
const annualWait=useRef(null);
function cancelAnnualWait(){annualWait.current?.abort();}
async function sendReport(mode="live",selected=selectedCards,order=paidOrder){
  mode=order?.rehearsalLive?"live":reviewReportMode(KIOSK_REVIEW||REHEARSAL,mode);
  if(livePremium&&(p?.[0]!=="premium"||mode!=="live"))return;
  if(preview&&p[0]!=="tarot"){setResult(preview.result);setIntro(true);setScreen("result");return;}
  if(!order||readingLock.current)return;
  const running=Symbol(order.id);
  readingLock.current=running;
  setBusy(true);stopVoice();
  let partialResult=result?.partial&&result.id===order.id&&mode==="live"?{...result,failed:false}:null;
  const alreadyPlaying=bufferedPremium.current===order.id;
  if(!alreadyPlaying){voicePreparation.current=null;setVoicePreparedFor(null);bufferedPremium.current=null;setBufferedPremiumId(null);}
  setResult(partialResult);
  if(introducedOrder.current!==order.id){introducedOrder.current=order.id;setIntro(!foreign&&!["annual","premium"].includes(p[0]));}
  stopBgm(); // Wait screens own their music.
  const useStory=!["premium","couple","annual"].includes(p[0])&&settings.storyEnabled!==false&&narratedOrder.current!==order.id;
  if(useStory)narratedOrder.current=order.id;
  let storage;try{storage=window.localStorage;}catch{}
  setStoryIndex(useStory?nextStoryIndex(p[0],storage):null);
  const kind=p[0];
  startPrelude(kind,mode==="live"&&(livePremium||!KIOSK_REVIEW&&!REHEARSAL||order.rehearsalLive));
  setScreen("loading");
  const waitController=["annual","premium"].includes(kind)?new AbortController():null;
  const checkFirst=(screen==="reportError"||result?.failed)&&mode==="live";
  annualWait.current=waitController;
  reportTiming.current={kind,mode,requestedAt:performance.now()};
  const birthPayload=entry=>entry.timeUnknown===true?{...entry,time:""}:{...entry,timeUnknown:false};
  const input=kind==="tarot"?{topic:tarotTopic,...(selectedTarotQuestion?{questionId:selectedTarotQuestion.id}:{}),cards:selected.map(({id,reversed})=>({id,reversed}))}:
    {person:birthPayload(form),partner:birthPayload(partner),relationship,...(kind==="annual"&&(KIOSK_REVIEW||REHEARSAL)?{annualYear:kioskAnnualYear(p[3],true)}:{})};
  const endpoint=livePremium?premiumLiveApi+"/report":API+"/api/report";
  let stage="readiness";
  try{
    if(livePremium){
      await checkPremiumLive();
      if(readingLock.current!==running)return;
    }
    const fixedQa=Boolean(foreign&&languageDevice.current?.fixed&&order.rehearsalLive);
    const onFirstChapter=!fixedQa&&["premium","annual"].includes(kind)&&mode==="live"?chapter=>{
      if(kind==="annual"&&(chapter?.id!==order.id||chapter?.type!=="annual"||chapter?.report?.mode!=="ai"||
        !Array.isArray(chapter.report.sections)||!["summary","month1","month2"].every(key=>chapter.report.sections.some(s=>s?.key===key&&typeof s.body==="string"&&s.body.trim()))))return;
      if(readingLock.current!==running||!chapter.report.sections.some(section=>section.key==="summary"))return;
      const now=performance.now();
      reportTiming.current.firstReadyAt??=now;
      console.info("[REPORT UI]",{kind,mode,stage:"prepared-chapter",
        sections:chapter.report.sections.length,requestMs:Math.round(now-reportTiming.current.requestedAt)});
      stopBgm();
      partialResult=chapter;
      setResult(partialResult);

    }:undefined;
    stage="report";
    let data=(REHEARSAL||KIOSK_REVIEW)&&!order.rehearsalLive?(await import("./rehearsal-result.js")).rehearsalResult(kind,input,order.id):await resumeReport(endpoint,{orderId:order.id,reportProof:order.proof,kind,input:fixedQa&&kind!=="tarot"?{}:input,mode,...(fixedQa?{foreignQaLocale:locale}:{})},{checkFirst,onFirstChapter,annualTrialReceipt,waitSignal:waitController?.signal});
    if(readingLock.current!==running)return;
    if(kind==="annual"&&mode==="live"&&data?.id!==order.id)throw Error("invalid_response");
    if((kind==="premium"&&!premiumJourneyReady(data))||(kind==="annual"&&!annualJourneyReady(data)))throw Error("missing_sections");
    if(fixedQa){
      const device=languageDevice.current;
      const pack=await fetchFixedVoicePack(API+"/api/rehearsal/foreign-narration",{orderId:order.id,locale,signal:device.controller.signal});
      if(readingLock.current!==running||languageDevice.current!==device)return;
      foreignVoicePack.current={orderId:order.id,load:pack.load};
      data={...data,reportLocale:locale,localized:pack.localized};
    }
    reportTiming.current.readyAt=performance.now();
    if(livePremium){
      const metrics=premiumTestMetrics(data,Math.round(reportTiming.current.readyAt-reportTiming.current.requestedAt));
      if(metrics)try{localStorage.setItem(premiumMetricsKey,JSON.stringify(metrics));}catch{}
    }
    stopBgm();
    setResult(data);
    // The shared readiness effect enforces the live prelude for every locale.
  }catch(error){
    if(readingLock.current!==running)return;
    console.info("[REPORT UI]",{kind,mode,code:error.message,requestMs:Math.round(performance.now()-reportTiming.current.requestedAt),
      ...(livePremium?{orderId:order.id,stage,endpoint}:{})});
    const hasStarted=bufferedPremium.current===order.id&&Boolean(partialResult);
    if(!hasStarted){stopVoice();stopBgm();}
    setIntro(false);
    const voluntary=error.message==="client_cancelled";
    setPaymentError(isReportRecoveryRequired(error.message)||["annual","premium","tarot"].includes(kind)||order.rehearsalLive||livePremium||/^ai_(budget|attempt|input|output|price)/u.test(error.message)?reportErrorMessage(error.message):"");
    if(!voluntary)setFailures(value=>value+1);
    if(partialResult){setResult({...partialResult,failed:true,failureRecoveryRequired:isReportRecoveryRequired(error.message),failureMessage:isReportRecoveryRequired(error.message)||/^ai_(budget|attempt|input|output|price)/u.test(error.message)?
      reportErrorMessage(error.message):"아직 완성하지 못한 이야기가 있습니다. 같은 접수에서 이어서 받으실 수 있습니다."});if(!hasStarted)setScreen("reportError");}
    else setScreen("reportError");
  }finally{
    if(waitController&&annualWait.current===waitController)annualWait.current=null;
    if(readingLock.current===running){readingLock.current=null;setBusy(false);}
  }
}
function startLocalPremium(){
  if(!livePremium||p?.[0]!=="premium"||!validPerson(form)||futureBirth(form)||readingLock.current)return;
  const order={id:"TEST-K"+Date.now()};
  try{localStorage.removeItem(premiumMetricsKey);}catch{}
  setPaidOrder(order);
  void sendReport("live",selectedCards,order);
}
function showReport(){setScreen(current=>current==="loading"?"result":current);}
useEffect(()=>{
  const timing=reportTiming.current;
  const readyAt=result?.partial?timing?.firstReadyAt:timing?.readyAt;
  if(screen!=="result"||!readyAt)return;
  const frame=requestAnimationFrame(()=>{
    console.info("[REPORT UI]",{kind:timing.kind,mode:timing.mode,stage:result?.partial?"chapter":"complete",
      requestMs:Math.round(readyAt-timing.requestedAt),transitionMs:Math.round(performance.now()-readyAt)});
    if(!result?.partial)reportTiming.current=null;
  });
  return ()=>cancelAnimationFrame(frame);
},[screen,result?.partial]);
function begin(){
  if(!paidOrder||busy)return;
  if(consultationVoice||(!foreign&&p?.[0]==="annual"&&bgmOn!==false&&settings.storyMusic!==false&&musicVolume>0))void narration.unlock();
  if(p[0]!=="tarot"){void sendReport();return;}
  beginTarotDraw();
}
function beginTarotDraw(){
  if(!paidOrder||p?.[0]!=="tarot")return;
  stopBgm();
  shuffleStarted.current=null;
  shuffleRendererReady.current=false;
  setShuffleFallback(false);
  if(!tarotEffects)startTarotShuffle();
  if(bgmOn!==false&&settings.storyMusic!==false){
    tarotAudio.musicVolume(musicVolume/.025,voiceActive);
    tarotAudio.cue("music");
  }
  setTarotOrder(shuffleDeck(deck));setSelectedCards([]);setScreen("tarotShuffle");

}
function previewTarot(card){
  if(selectedCards.length>=3||selectedCards.some(value=>value.id===card.id))return;
  const next=[...selectedCards,{...card,reversed:Math.random()<.5}];
  const face=new Image();
  face.src=tarotRevealArt(card);
  setSelectedCards(next);
}
function openAdminLogin(){setPin("");setLoginError("");setLoginBusy(false);setScreen("admin");}
async function adminLogin(){
 if(loginBusy)return;
 const epoch=sessionEpoch.current;
 setLoginError("");setLoginBusy(true);
 try{
  if(REHEARSAL){
   // Authenticate here; start the timed test only from the administrator panel.
   const auth=await fetch(API+"/api/admin/rehearsal-menu",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({pin})});
   if(epoch!==sessionEpoch.current)return;
   if(!auth.ok)throw Error(auth.status===401?"PIN이 일치하지 않습니다.":auth.status===429?"잠시 후 다시 로그인해 주세요.":"운영 상담 서버를 확인할 수 없습니다.");
  }else{
   const auth=await fetch(API+"/api/admin/login",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({pin})});
   if(epoch!==sessionEpoch.current)return;
   if(!auth.ok)throw Error("인증 서버 응답 오류 ("+auth.status+")");
   const checked=await auth.json();
   if(epoch!==sessionEpoch.current)return;
   if(!checked.ok){setLoginError("PIN이 일치하지 않습니다. Render의 ADMIN_PIN을 확인하세요.");return;}
  }
  const r=await fetch(API+"/api/admin/stats",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({pin})});
  if(epoch!==sessionEpoch.current)return;
  if(!r.ok){setLoginError("인증은 성공했지만 매출 통계를 불러오지 못했습니다. 서버 응답: "+r.status);return;}
  const data=await r.json();
  if(epoch!==sessionEpoch.current)return;
  if(!data.ok){setLoginError("통계 응답이 정상적이지 않습니다.");return;}
  setStats(data);setRecoveryUnlocked(true);setAdmin(true);
 }catch(e){if(epoch===sessionEpoch.current)setLoginError("서버 연결 오류: "+(e?.message||"알 수 없는 오류"));}
 finally{if(epoch===sessionEpoch.current)setLoginBusy(false);}
}

useEffect(()=>{if(settings.storyMusic===false)stopBgm();},[settings.storyMusic]);
useEffect(()=>{
  if(mobileView)return;
  lobbyAudio.prepare();
 return()=>lobbyAudio.dispose();
},[lobbyAudio,mobileView]);
useEffect(()=>{
  const sync=()=>{
  const active=ambientActive&&lobbyUnlocked&&lobbyMusicAllowed&&!document.hidden;
    lobbyAudio.music(active?lobbyVolume*duck:0);
  };
  sync();
  document.addEventListener("visibilitychange",sync);
  return()=>document.removeEventListener("visibilitychange",sync);
},[lobbyAudio,ambientActive,lobbyUnlocked,lobbyMusicAllowed,lobbyVolume,duck]);
useEffect(()=>{storySpeechChanged(voiceActive);if(tarotActive)tarotAudio.musicVolume(musicVolume/.025,voiceActive);},[voiceActive,musicVolume,tarotActive]);
useEffect(()=>{if(screen!=="home")setEntering(false);},[screen]);
const guidanceScreen=guidanceVoiceScreen({screen,intro,premiumPlaying:premiumAlreadyPlaying});
useEffect(()=>{
  if(mobileView||foreign||screen==="language"||entering)return;
  const generation=++welcomeRun.current;
  if(screen==="home"&&guidanceScreen==="home"&&voiceAllowed&&voiceVolume>0&&!welcomed.current){
    const cancel=welcomeAfterPaint({
      audio:welcomeAudio.current?.player,
      current:()=>generation===welcomeRun.current&&!welcomed.current,
      play:()=>{welcomed.current=true;playGuidance("welcome");}
    });
    return ()=>{welcomeRun.current++;cancel();stopFixedVoice()};
  }
  return runGuidanceVoiceEffect({screen,guidanceScreen,consultationVoice,voiceAllowed,voiceVolume,finishing,welcomed,
    cue:guidanceForScreen(screen,p?.[0]),playGuidance,stopFixedVoice});
},[entering,guidanceScreen,p?.[0],voiceAllowed,consultationVoice,settings.consultantVoice,voiceRate,voiceVolume,mobileView,foreign]);
useEffect(()=>{
  if(screen==="home")return()=>{
    clearTimeout(menuTransition.current);
    menuTransition.current=null;
  };
},[screen]);
useEffect(()=>()=>{stopBgm();try{window.speechSynthesis.cancel()}catch{}},[]);
useEffect(()=>{const on=()=>setOnline(true),off=()=>setOnline(false);addEventListener("online",on);addEventListener("offline",off);return()=>{removeEventListener("online",on);removeEventListener("offline",off)}},[]);
useEffect(()=>{
  if(mobileView||preview||!online)return;
  let active=true;
  let inFlight=false;
  let retry;
  const refresh=async()=>{
    if(document.hidden||inFlight)return;
    clearTimeout(retry);
    inFlight=true;
    try{
      const current=await readKioskSettings(API);
      if(active){setSettings(current);setApiStatus("available");}
    }catch{
      if(active){
        setSettings(previous=>({...previous,offers:null}));
        setApiStatus("unavailable");
        retry=setTimeout(refresh,5000);
      }
    }finally{inFlight=false;}
  };
  const timer=setInterval(refresh,60000);
  document.addEventListener("visibilitychange",refresh);
  void refresh();
  return()=>{active=false;clearTimeout(retry);clearInterval(timer);document.removeEventListener("visibilitychange",refresh);};
},[mobileView,preview,online,rehearsalLive.enabled,rehearsalLive.customerFacePreview]);
useEffect(()=>{
  if(mobileView||preview)return;
  const beat=()=>{if(!document.hidden)void kioskSignal();};
  const restored=()=>void kioskSignal("network_recovered");
  beat();
  const timer=setInterval(beat,60000);
  addEventListener("online",restored);
  return()=>{clearInterval(timer);removeEventListener("online",restored);};
},[mobileView]);

const [idleQrReady,setIdleQrReady]=useState(null);
const [idleFallback,setIdleFallback]=useState(null);
// Only a receipted consultation can wait ten minutes on an input step.
const paidWait=Boolean(paidOrder?.id)&&["approved","photoIntro","photo","tarotPick","tarotReveal","reportError","input","pay"].includes(screen);
const timedReading=screen==="result"||paidWait;
React.useLayoutEffect(()=>{
  if(keepsakeOfferActive||mobileView||admin||preview||livePremium||busy||(!paidWait&&!idleScreens.has(screen)))return;
  const configuredSeconds=Math.max(1,Math.round(Number(settings.idleSeconds)||120));
  const seconds=timedReading?600:configuredSeconds;
  let deadline,timer,closed=false,covered=false;
  const guest=sessionEpoch.current;
  const host=document.getElementById("root");
  const current=()=>guest===sessionEpoch.current&&!closed;

  const terminal=()=>screen==="result"&&!result?.partial&&host?.querySelector(
    ".foreign-qr,.photo-report,[data-reading-end=true],[data-annual-result-qr=true],.box.result,[data-idle-report]"
  );
  const inSession=()=>screen==="result"&&result?.report&&!result.failed&&!terminal();
  // Compare presentation clocks locally. Never log or persist caption contents.
  const progress=()=>[
    host?.querySelector("[data-reading-scene]")?.getAttribute("data-reading-scene"),
    host?.querySelector(".film-progress")?.getAttribute("aria-valuenow"),
    host?.querySelector("[data-annual-cue]")?.getAttribute("data-annual-cue"),
    host?.querySelector("[data-caption-page]")?.getAttribute("data-caption-page"),
    host?.querySelector(".foreign-caption")?.getAttribute("data-cue"),
    host?.querySelector(".face-caption-panel,.film-caption-band,.foreign-caption")?.textContent,
    host?.querySelector("[data-face-first]")?.getAttribute("data-face-first")
  ].join("|");
  let stamp=progress(),changedAt=Date.now(),previouslyActive=Boolean(inSession()),offered=false;
  // Replaying the same rendered pages must not renew the lease forever.
  const seen=new Set([stamp]);
  const page=()=>Number(host?.querySelector("[data-reader-page]")?.getAttribute("data-reader-page")??0);
  let furthest=page();
  const observe=()=>{
    if(!current()||screen!=="result"||Date.now()>=deadline)return;
    const active=Boolean(inSession()),next=progress();
    const readingPage=active?page():0;
    const advanced=readingPage>furthest;
    if(advanced)furthest=readingPage;
    if((active&&(advanced||!seen.has(next)))||(previouslyActive&&!active&&Date.now()<deadline)){
      changedAt=Date.now();deadline=changedAt+seconds*1000;
      if(offered&&!host?.querySelector("[data-idle-report]")){offered=false;setIdleFallback(null);}
    }
    if(active)seen.add(next);
    stamp=next;previouslyActive=active;
    if(!covered&&!document.hidden&&active&&!offered&&!foreign&&!result.partial&&paidOrder&&result.id===paidOrder.id&&result.type===paidOrder.kind&&
      /^[a-f0-9]{48}$/.test(result.viewToken||"")&&Date.now()-changedAt>=120000&&Date.now()<deadline&&
      !host?.querySelector(".adventure-crossroads,.tarot-door-stage,.face-examples")){
      offered=true;setIdleFallback({result,guest});
    }
  };
  // Conceal before a background tab can paint the old result or await receipt cleanup.
  const cover=()=>{
    if(!covered&&host){host.style.setProperty("display","none","important");covered=true;}
  };
  const uncover=()=>{if(covered){host.style.removeProperty("display");covered=false;}};
  const expire=(preserve=false)=>{
    if(!current())return;
    closed=true;
    clearInterval(timer);
    const unfinished=inSession();
    if(timedReading){
      cover();
      // A synthesized click can follow pointerdown after the new home has mounted.
      const swallow=e=>{if(e.cancelable)e.preventDefault();e.stopImmediatePropagation();};
      const tail=["pointerdown","touchstart","keydown","click"];
      tail.forEach(type=>addEventListener(type,swallow,{capture:true,passive:false}));
      window.setTimeout(()=>tail.forEach(type=>removeEventListener(type,swallow,true)),450);
      sessionEpoch.current++;
      readingLock.current=null;
      paymentLock.current=null;
      stopVoice();
    }
    if(preserve||paidWait||unfinished||host?.querySelector("[data-idle-report]")){finishSession(true);return;}
    if(screen==="result"&&result?.report?.mode==="ai"&&!result.partial){
      if(result.type==="annual"){
        const pending=readKioskOrder();
        if(pending){
          // Do not clear a different receipt written by another view of this browser.
          const samePaid=pending.kind==="annual"&&pending.id===paidOrder?.id&&pending.proof===paidOrder?.proof&&pending.amount===paidOrder?.amount;
          if(!samePaid)setRecoverable(pending);
          finishSession(!samePaid||pending.id!==result.id||annualQrReadyOrder.current!==result.id);
          return;
        }
      }
      finishSession();
    }
    else reset();
  };
  const check=event=>{
    if(!timedReading)return true;
    const returnAt=Number(host?.querySelector("[data-kiosk-return-at]")?.getAttribute("data-kiosk-return-at"));
    const overdue=returnAt>0&&Date.now()>=returnAt;
    if(current()&&!overdue&&!document.hidden&&Date.now()<deadline){uncover();return true;}
    if(event?.cancelable)event.preventDefault();
    event?.stopImmediatePropagation();
    if(current()&&(overdue||Date.now()>=deadline))expire(overdue);
    return false;
  };
  const activity=event=>{
    if(!check(event)||!current()||(timedReading&&(document.hidden||event.type==="scroll")))return;
    seen.clear();seen.add(stamp);
    changedAt=Date.now();
    deadline=Date.now()+seconds*1000;setIdle(seconds);
  };
  const resume=event=>{
    if(event?.type==="pagehide"||document.hidden){cover();return;}
    // Check expiry before accepting a new gesture or a deferred render.
    if(check())observe();
  };
  deadline=Date.now()+seconds*1000;setIdle(seconds);
  const events=["pointerdown","keydown","touchstart","scroll",...(timedReading?["wheel","touchmove"]:[])];
  events.forEach(event=>addEventListener(event,activity,{capture:true,passive:false}));
  if(timedReading){
    document.addEventListener("visibilitychange",resume,true);
    addEventListener("focus",resume,true);
    addEventListener("pagehide",resume,true);
    addEventListener("pageshow",resume,true);
    addEventListener("click",check,true);
    resume();
  }
  timer=setInterval(()=>{
    if(!current())return;
    observe();
    const remaining=Math.max(0,Math.ceil((deadline-Date.now())/1000));
    setIdle(remaining);
    if(!remaining)expire();
  },1000);
  return()=>{
    closed=true;clearInterval(timer);
    seen.clear();
    events.forEach(event=>removeEventListener(event,activity,true));
    document.removeEventListener("visibilitychange",resume,true);
    removeEventListener("focus",resume,true);
    removeEventListener("pagehide",resume,true);
    removeEventListener("pageshow",resume,true);
    removeEventListener("click",check,true);
    uncover();
  };
},[screen,paidOrder?.id,timedReading?null:settings.idleSeconds,busy,mobileView,admin,preview,livePremium,result?.id,result?.partial,result?.report?.mode,keepsakeOfferActive]);
useEffect(()=>{
  const prevent=event=>event.preventDefault();
  addEventListener("contextmenu",prevent);
  return()=>removeEventListener("contextmenu",prevent);
},[]);
useEffect(()=>{
  if(p?.[0]!=="tarot")return;
  prepareTarotDeck();
  tarotAudio.prepare();
},[p,tarotAudio]);
useEffect(()=>{
  if(p?.[0]==="couple"&&screen==="approved")void loadCoupleCinema().catch(()=>{});
},[p,screen]);
useEffect(()=>{
  if(tarotActive)return ()=>tarotAudio.stopAll();
},[tarotActive,tarotAudio]);
useEffect(()=>{
  if(settings.storyMusic===false)tarotAudio.stop("music");
},[tarotAudio,settings.storyMusic]);
useEffect(()=>{
  if(screen!=="tarotShuffle"||!tarotEffects)return;
  const recovery=setTimeout(()=>{
    if(shuffleStarted.current===null&&!shuffleRendererReady.current)setShuffleFallback(true);
  },4500);
  return()=>clearTimeout(recovery);
},[screen,tarotEffects]);
useEffect(()=>{
  if(tarotShuffling)return()=>clearTimeout(shuffleTimer.current);
},[tarotShuffling]);
useEffect(()=>{
  if(screen!=="tarotPick"||selectedCards.length!==3)return;
  const timer=setTimeout(()=>{
    cueTarot("reveal");
    setScreen("tarotReveal");
  },tarotEffects?420:120);
  return()=>clearTimeout(timer);
},[screen,selectedCards.length,cueTarot,tarotEffects]);
const annualNotice=React.useMemo(()=>screen==="input"&&p?.[0]==="annual"&&!paidOrder&&!recoverable&&validPerson(form)&&!futureBirth(form)
  ?annualEvidenceNotice(form,locale):"",[screen,p,paidOrder,recoverable,form,locale]);
if(!mobileView&&!admin&&!preview&&!KIOSK_REVIEW&&mayRefreshKioskBuild({client:packageInfo.version,server:settings.kioskBuildVersion,screen,pending:Boolean(recoverable),paid:Boolean(paidOrder),busy:Boolean(busy||paymentLock.current)}))return <main className="box center"><h2>새 버전이 준비됐습니다</h2><p role="status">아직 결제하거나 분석하지 않았습니다. 최신 버전으로 이동하면 현재 입력한 정보는 초기화되므로 다시 입력해 주세요.</p><button type="button" className="primary" onClick={()=>{if(readKioskOrder()||paymentLock.current||paidOrder){setPaymentError("기존 접수를 먼저 확인해 주세요.");return;}location.reload();}}>최신 버전으로 새로고침</button>{paymentError&&<p role="alert">{paymentError}</p>}</main>;
if(REHEARSAL&&!mobileView&&!admin&&screen==="result"&&paidOrder?.rehearsalLive&&result?.staffVoicePlan?.ready===false)return <main className="box"><h2>전체 음성 검증 보류</h2><p role="alert">풀이 생성은 완료했지만 전체 음성 계획을 현재 기준으로 승인할 수 없습니다. 추가 음성 합성은 시작하지 않았습니다.</p><p>{result.staffVoicePlan.characters??"미확인"}자 / {result.staffVoicePlan.maxCharacters}자 · {result.staffVoicePlan.calls??"미확인"}회 / {result.staffVoicePlan.maxCalls}회</p><button onClick={()=>finishSession(true)}>관리자 확인 후 종료</button></main>;
// Only continue a previously approved reading. No payment, new consent or retry.
const canDraw=screen==="tarotPick"&&p?.[0]==="tarot"&&selectedCards.length<3&&tarotOrder.length>=3&&
  new Set(tarotOrder.map(c=>c.id)).size===tarotOrder.length&&selectedCards.every(c=>tarotOrder.some(t=>t.id===c.id));
const autoBegin=screen==="approved"&&["premium","couple","annual","tarot","saju"].includes(p?.[0]);
const autoRead=screen==="tarotReveal"&&p?.[0]==="tarot"&&selectedCards.length===3&&new Set(selectedCards.map(c=>c.id)).size===3;
const paidGuest=sessionEpoch.current;
function abandonWait(){
  if(paidGuest===sessionEpoch.current&&!busy&&!finishIntent.current)finishSession(true);
}
function continuePaid(){
  if(paidGuest!==sessionEpoch.current)return;
  if(document.hidden){abandonWait();return;}
  if(!paidOrder?.id||busy||readingLock.current||finishIntent.current)return;
  if(autoBegin){begin();return;}
  if(canDraw){
    const next=selectedCards.slice();
    for(const card of tarotOrder){
      if(next.length===3)break;
      if(!next.some(c=>c.id===card.id))next.push({...card,reversed:Math.random()<.5});
    }
    if(next.length===3){setSelectedCards(next);return;}
  }
  if(autoRead){void sendReport(PAYMENT_TEST_MODE&&!paidOrder.rehearsalLive?"demo":"live");return;}
  finishSession(true);
}
const waitClock=paidWait&&!busy&&!admin&&!mobileView&&!preview&&!livePremium&&
  ["approved","tarotPick","tarotReveal","reportError","photoIntro"].includes(screen)&&
  !(screen==="tarotPick"&&selectedCards.length===3)&&
  <StageClock key={paidOrder.id+":"+screen} locale={locale} kind={canDraw?7:autoBegin||autoRead?2:5}
    seconds={screen==="tarotPick"||screen==="photoIntro"?30:15}
    blocked={()=>Boolean(readingLock.current)} onAbandoned={abandonWait} onElapsed={continuePaid}/>;
const idleOffer=screen==="result"&&!admin&&!mobileView&&!foreign&&result&&idleFallback?.result===result&&idleFallback.guest===sessionEpoch.current;
if(idleOffer&&idleFallback.open)return <main className="box center" data-idle-report="">
  <StageClock seconds={idleQrReady===result?60:75} quiet={idleQrReady!==result} kind={4} onElapsed={()=>finishSession(true)}/>
  <p>음성 상담을 끝까지 듣지 못했습니다. 발급된 풀이를 휴대전화에서 확인해 주세요.</p>
  <IdleReportQr onImageReady={()=>setIdleQrReady(result)} requireHttps result={{viewToken:result.viewToken,tarotSelectedShare:tarotQrChoice?.orderId===result.id?result.tarotShareKeys?.[tarotQrChoice.id]:undefined}}/>
  <button type="button" onClick={()=>finishSession(true)}>처음으로</button>
</main>;
if(showLanguages&&screen==="language"&&!admin)return <LanguagePicker available={languageMenu} onChoose={selectLanguage} onBack={reset} audio={{soundOn,musicAvailable:settings.storyMusic!==false,musicOn:bgmOn!==false&&settings.storyMusic!==false,toggleSound,toggleBgm:()=>{if(settings.storyMusic!==false){const n=bgmOn===false;setBgmOn(n);localStorage.setItem("kioskBgm",n?"on":"off");}}}}/>;
if(foreign&&!admin&&screen!=="admin"){
  const t=entryCopy[locale],kind=p?.[0];
  if(screen==="result"&&result)return <Suspense fallback={languageLoading}><ForeignReport key={result.id} result={result} locale={locale} localize={languageDevice.current?.localize} voiceEnabled={soundOn&&consultationVoiceAvailable} voicePack={foreignVoicePack.current?.orderId===result.id?foreignVoicePack.current.load:undefined} onFinish={finishSession}/></Suspense>;
  if(screen==="home"||!p)return <Suspense fallback={languageLoading}><ForeignLobby locale={locale} ready={languageReady} products={shownOffers} available={available} known={Array.isArray(settings.offers)||KIOSK_REVIEW} recoverable={recoverable} recoveryUnlocked={recoveryUnlocked} unlockRecovery={openAdminLogin} voice={soundOn&&consultationVoiceAvailable} toggleVoice={consultationVoiceAvailable?toggleSound:undefined} onChoose={x=>chooseProduct(x,false)} onBack={openLanguages}/></Suspense>;
  const returnOne=()=>{if(screen==="reportError"){finishSession(true);return;}
    setPaymentError("");
    if(screen==="tarotQuestions"){setTarotQuestionId(null);setScreen("tarotTopics");return;}
    if(!paidOrder){setForm({...languageDevice.current?.fixed?syntheticPeople[0]:blank});setPartner({...languageDevice.current?.fixed?syntheticPeople[1]:{...blank,gender:"female"}});setRelationship("partners");setTarotQuestionId(null);setTarotTopic("general");setP(null);setScreen("home");}
  };
  return <Suspense fallback={languageLoading}>{waitClock}<ForeignJourney annualNotice={annualNotice} locale={locale} screen={screen} kind={kind} title={t.names[kind]}
    price={Number(p[2]).toLocaleString(locale)} noCharge={PAYMENT_TEST_MODE||settings.mockPayments&&settings.paymentProvider==="mock"} fixedQa={languageDevice.current?.fixed===true}
    recovering={Boolean(recoverable)} terminalUnavailable={terminalPending(PAYMENT_TEST_MODE,recoverable,settings.paymentStatus)}
    busy={busy} voiceEnabled={!languageDevice.current?.fixed&&soundOn&&consultationVoiceAvailable} error={paymentError} form={form} setForm={setForm} partner={partner} setPartner={setPartner}
    relationship={relationship} setRelationship={setRelationship} back={returnOne}
    edit={()=>setScreen(kind==="tarot"?"tarotQuestions":"input")} next={()=>setScreen("pay")} approve={approvePayment} begin={begin}
    retry={()=>sendReport(PAYMENT_TEST_MODE&&kind==="tarot"?"demo":"live")} orderId={paidOrder?.id}
    tarotTopic={tarotTopic} setTarotTopic={key=>{if(!Object.hasOwn(tarotTopics,key))return;setTarotTopic(key);setTarotQuestionId(null);setScreen("tarotQuestions");}}
    tarotQuestionId={tarotQuestionId} selectQuestion={id=>{if(!tarotQuestion(tarotTopic,id))return;setTarotQuestionId(id);setPaymentError("");setScreen("pay");}}
    tarotOrder={tarotOrder} selectedCards={selectedCards} selectCard={previewTarot} startShuffle={startTarotShuffle}
    readTarot={()=>sendReport(PAYMENT_TEST_MODE&&!paidOrder?.rehearsalLive?"demo":"live")}/></Suspense>;
}
if(mobileView&&(!result||result.report||result.certificate))return <Suspense fallback={productLoading}><MobileReader key={mobileRead.identity} result={result} error={viewError} readStatus={mobileRead.status} retryRead={mobileRead.retry} clearResult={setResult}/></Suspense>;
 if(admin&&!mobileView)return <Admin cardChargingBlocked={REHEARSAL} onRehearsalSession={value=>{setRehearsalLive(value);readKioskSettings(API).then(setSettings).catch(()=>{});}} stats={stats} pin={pin} settings={settings} setSettings={setSettings} close={()=>{setAdmin(false);setPin("");setScreen(recoverable?"home":"attract");}}/>;
const inlineReturnScreen=["tarotTopics","tarotQuestions","pay"].includes(screen);
const kioskReturnControl=!mobileView&&!intro&&p&&["tarotTopics","tarotQuestions","input","pay","faceAge","photoIntro","photo","tarotPick","tarotReveal"].includes(screen)&&!busy&&!(screen==="input"&&!paidOrder)&&(paidOrder?<details key={screen} className="kiosk-return-control"><summary>⌂ 처음으로</summary><div role="group" aria-label="상담 종료 확인"><p>상담을 중단하고 처음 화면으로 돌아갈까요? 결제된 접수는 유지됩니다.</p><button type="button" onClick={()=>finishSession(true)}>처음으로 이동</button><button type="button" onClick={event=>{event.currentTarget.closest("details").open=false;}}>계속 상담하기</button></div></details>:<button type="button" className="kiosk-return-control" onClick={reset}>⌂ 처음으로</button>);
return <div className={mobileView?"app mobileResultView":"app fortune-kiosk"}>
{waitClock}
{!inlineReturnScreen&&kioskReturnControl}
{idleOffer&&<button type="button" className="secondary" style={{position:"fixed",top:12,right:12,zIndex:100}} onClick={()=>{
  if(idleFallback.guest!==sessionEpoch.current)return;
  stopVoice();stopBgm();setIdleFallback({...idleFallback,open:true});
}}>낭독을 중단하고 발급된 풀이 QR 보기</button>}{!mobileView&&!intro&&screen!=="result"&&screen!=="loading"&&<div className="fortune-utilities"><div className="audioDock" aria-label="음향 설정"><button onClick={toggleSound}>{soundOn?"🔊 음성 ON":"🔇 음성 OFF"}</button><button disabled={settings.storyMusic===false} onClick={toggleBgm}>{musicEnabled&&settings.storyMusic!==false?"♫ 분위기 ON":"♪ 분위기 OFF"}</button>{!online&&<div className="net bad" role="status">오프라인 · 일부 기능 제한</div>}{idleScreens.has(screen)&&idle<=15&&<span className="net" role="status">대기 화면까지 {idle}초</span>}</div><header> <b>FORTUNE</b>{!preview&&(REHEARSAL||!KIOSK_REVIEW)&&!busy&&["attract","home"].includes(screen)&&<button className="kiosk-owner-hotspot" type="button" aria-label="설정" onDoubleClick={openAdminLogin} onKeyDown={event=>{if(event.key==="Enter"&&event.ctrlKey&&event.shiftKey){event.preventDefault();openAdminLogin();}}}/>} </header></div>}{mobileView&&<div className="mobileResultHeader"><b>🔮 나의 운세 결과</b><small>개인 결과 열람 전용</small></div>}{mobileView&&viewError&&<main className="box center"><h2 role="status">{viewError}</h2></main>}
{screen==="admin"&&<main className="box center"><h2>🔐 관리자 로그인</h2><input className="pin" type="password" inputMode="numeric" placeholder="PIN" value={pin} onChange={e=>setPin(e.target.value)}/><button className="primary" disabled={loginBusy} onClick={adminLogin}>{loginBusy?"확인 중...":"로그인"}</button>{loginError&&<p role="alert" style={{color:"#ffd28a",fontWeight:700,overflowWrap:"anywhere"}}>{loginError}</p>}<button className="secondary" onClick={reset}>취소</button></main>}
{!mobileView&&(screen==="attract"||screen==="home"&&entering)&&<AttractScreen greetingRef={welcomeAudio} key={"attract-"+sessionEpoch.current} source={voiceAllowed&&voiceVolume>0&&!welcomed.current?guidanceClip(settings.consultantVoice,"welcome"):null} touchBank={soundOn?lobbyAudio:null} warming={!languageMenu&&!foreign} holding={entering&&screen==="home"} start={showLanguages?openLanguages:openLobby} languageMenu={languageMenu} posterOnly={posterOnly}/>}
{!mobileView&&(screen==="home"||screen==="attract"&&!languageMenu&&!foreign)&&<HomeScreen priming={screen==="attract"} key={"home-"+sessionEpoch.current} entering={entering} greeting={voiceAllowed&&voiceVolume>0&&!welcomed.current?welcomeAudio.current?.player:null} onReady={ok=>{if(!ok)welcomed.current=true;setEntering(false);}} products={shownOffers} price={price} choose={chooseProduct} effects={lobbyEffects} available={available} saleStatusKnown={Array.isArray(settings.offers)} recoverable={recoverable} recoveryUnlocked={recoveryUnlocked} unlockRecovery={openAdminLogin} returnSlot={!preview&&!livePremium} onHome={!preview&&!livePremium&&!paidOrder&&!busy&&!recoverable&&!paymentLock.current&&!readingLock.current&&!finishIntent.current&&screen==="home"?()=>{if(paymentLock.current||readingLock.current||finishIntent.current||busy||paidOrder||recoverable||screen!=="home"||(!PAYMENT_TEST_MODE&&readKioskOrder()))return;reset();}:undefined} onLanguage={!preview&&!livePremium&&!paidOrder&&!busy&&!recoverable&&!paymentLock.current&&!readingLock.current&&!finishIntent.current&&screen==="home"&&showLanguages?()=>{if(paymentLock.current||readingLock.current||finishIntent.current||busy||paidOrder||recoverable||screen!=="home"||(!PAYMENT_TEST_MODE&&readKioskOrder()))return;reset();openLanguages();}:undefined}/>}

{screen==="tarotBook"&&<FortuneOrbitInterlude onDone={()=>setScreen(current=>current==="tarotBook"?"tarotTopics":current)}/>}
{screen==="tarotTopics"&&<TarotTopics homeControl={kioskReturnControl} back={reset} cue={cueTarot} effects={tarotEffects} choose={key=>{
  setTarotTopic(key);setTarotQuestionId(null);setScreen("tarotQuestions");
}} />}
{screen==="tarotQuestions"&&<TarotQuestionPick homeControl={kioskReturnControl} topicKey={tarotTopic} topic={tarotTopics[tarotTopic]} questions={tarotQuestions(tarotTopic)} picked={tarotQuestionId}
  onBack={()=>{setTarotQuestionId(null);setPaymentError("");setScreen("tarotTopics");}}
  onPick={id=>{
    if(!tarotQuestion(tarotTopic,id))return;
    setTarotQuestionId(id);setPaymentError("");setScreen("pay");
  }} />}
{screen==="input"&&p?.[0]==="couple"&&<Suspense fallback={productLoading}><CoupleInput relationship={relationship} setRelationship={setRelationship} people={[form,partner]} setPeople={[setForm,setPartner]} price={price(p)} back={reset} confirm={()=>setScreen("pay")}/></Suspense>}
{screen==="pay"&&p?.[0]==="couple"&&<Suspense fallback={productLoading}><CouplePayment homeControl={kioskReturnControl} relationship={relationship} people={[form,partner]} price={price(p)} test={PAYMENT_TEST_MODE} title={p[1]} art={p[3]?.image||"/fortune-art/lobby/couple.webp"} description={p[3]?.description} terminalUnavailable={terminalPending(PAYMENT_TEST_MODE,recoverable,settings.paymentStatus)} error={paymentError} busy={busy} recovering={Boolean(recoverable)} mock={settings.mockPayments&&settings.paymentProvider==="mock"} edit={()=>setScreen("input")} approve={approvePayment}/></Suspense>}
{screen==="faceAge"&&p?.[0]==="face"&&<Stage className="face-age-stage" label="관상풀이" title="연령 및 촬영 준비 확인">
  <FaceBeforeCheckout onAdult={stage=>{faceAgeApproved.current=true;faceConsultationStage.current=stage;setScreen("pay");}}
    onBack={()=>{reset();setLobbyUnlocked(true);setScreen("home");}}/>
</Stage>}
{screen==="photoIntro"&&p&&(p[0]==="face"&&!preview&&!faceAdvisor?
  <Suspense fallback={productLoading}><FaceAdvisorIntro ownerPreview={rehearsalLive.customerFacePreview===true} staffRecording={staffFaceRecordingAdvisorOnly(paidOrder,rehearsalLive,Boolean(preview))} onBack={()=>finishSession(true)} onComplete={name=>{setFaceAdvisor(name);setScreen("photo");}}/></Suspense>:
  <PhotoInterlude key="intro" kind={p[0]} phase="intro" ready onComplete={()=>setScreen("photo")}/>)}
{screen==="photo"&&paidOrder?.rehearsalLive&&p&&<div className="box center" role={(p?.[0]==="face"?rehearsalLive.faceReady:rehearsalLive.photoReady)?"note":"alert"}>{(p?.[0]==="face"?rehearsalLive.faceReady:rehearsalLive.photoReady)?"동의 후 촬영한 사진은 풀이를 위해 AI 제공사로 전송됩니다. 키오스크 리포트나 QR에는 원본 사진을 남기지 않습니다.":"이 서버의 사진 분석 설정이 확인되지 않아 테스트를 시작할 수 없습니다."}{!(p?.[0]==="face"?rehearsalLive.faceReady:rehearsalLive.photoReady)&&<div><button type="button" onClick={()=>{finishSession(true);setScreen("home");}}>콘텐츠 선택으로 돌아가기</button></div>}</div>}
{screen==="photo"&&p&&(!paidOrder?.rehearsalLive||(p?.[0]==="face"?rehearsalLive.faceReady:rehearsalLive.photoReady))&&<PhotoCapture key={paidOrder?.id} kind={p[0]} offerKioskPortrait={offerKioskPortrait} offerFaceTransform={staffOneEdit&&offerFaceTransform} transformPanel={staffOneEdit?transformPanel:null} transformReason={transformAvailability?.reason} onTransformRetry={()=>setTransformRetry(n=>n+1)} captureVoiceVolume={consultationVoice?voiceVolume:0} diagnostic={Boolean(preview&&!preview.livePhoto)} equipmentPreview={Boolean(preview)}
  faceAgeApproved={faceAgeApproved.current} initialFaceStage={faceConsultationStage.current} liveTest={preview?.livePhoto} readiness={preview?.readiness} busy={busy} error={paymentError} fieldCheck={Boolean(preview?.fieldCheck)}
  onExample={(REHEARSAL||KIOSK_REVIEW)&&!paidOrder?.rehearsalLive&&!preview?()=>sendPhoto():undefined}
  initialFaceCapture={faceRetryFrame.current} onClearFaceCapture={()=>{faceRetryFrame.current=null;setPaymentError("");}}
  onBack={()=>{if(paidOrder)finishSession(true);else reset();if(isPhotoProduct(p[0])&&!preview){setLobbyUnlocked(true);setScreen("home");}}} onSubmit={preview&&!preview.livePhoto?undefined:sendPhoto} onSample={preview&&!preview.livePhoto?()=>sendPhoto():undefined} onFault={preview?undefined:()=>void kioskSignal("camera_unavailable")}/>}
{screen==="photoStaffHold"&&<Stage className="fortune-report-error" label="관상 직원 검증" title="이번 접수는 여기서 중단했습니다" subtitle="같은 사진 분석을 반복 호출하지 않습니다. 실제 사용량과 새 검증 여부는 관리자 확인이 필요합니다."><p role="alert">{paymentError}</p><button className="primary" onClick={()=>finishSession(true)}>검증 종료</button></Stage>}
{screen==="photoReveal"&&p&&<PhotoInterlude key="reveal" kind={p[0]} phase="reveal" photo={analysisPhoto} ready={Boolean(result)&&preludeDone}
  onComplete={()=>{stopVoice();setScreen("result");}} onCancel={()=>paidOrder?finishSession(true):reset()}/>}
{screen==="input"&&p&&p[0]!=="couple"&&<Stage className={`fortune-input fortune-input-${p[0]}`} label={serviceDesign[p[0]].label} title={p[0]==="annual"?kioskAnnualYear(p[3],KIOSK_REVIEW)+"년 운세를 만나보세요":serviceDesign[p[0]].input} subtitle={p[0]==="premium"?"태어난 순간부터 이어진 삶의 흐름을 한 권에 담습니다.":p[0]==="annual"?(annualNotice?<strong role="alert">{annualNotice}</strong>:"태어난 날짜로 열두 달의 흐름을 살펴봅니다. 절기가 바뀌는 날에는 출생시간이 필요할 수 있어요."):"태어난 날짜와 시간을 선택하면 오늘의 운세를 살펴봅니다."}>
  <div className="fortune-input-body">
    {p[0]==="saju"&&<SajuCosmos/>}
    {p[0]!=="saju"&&<img className="fortune-service-art" src={p[3]?.image||artwork(p[0])} alt="" />}
    <BirthInput title="출생 정보" value={form} setValue={setForm} />
  </div>
  {futureBirth(form)&&<p role="alert">오늘 이후의 날짜는 출생 정보로 선택할 수 없습니다.</p>}
  <div className="fortune-bottom"><NavButtons onHome={reset} /><b>{livePremium?"결제 없음 · AI 사용료 발생":price(p)+"원"}</b><button className="primary" disabled={!validPerson(form)||futureBirth(form)||Boolean(annualNotice)} onClick={livePremium?startLocalPremium:()=>setScreen("pay")}>{livePremium?"실제 상담 시작 →":"입력 확인 및 다음 →"}</button></div>
</Stage>}
{screen==="pay"&&p&&p[0]!=="couple"&&<Checkout homeControl={kioskReturnControl} kind={p[0]} title={p[1]}
  art={isPhotoProduct(p[0])?(photoPoster(p[0])||artwork(p[0])):(p[3]?.image||artwork(p[0]))}
  description={p[3]?.description??serviceDesign[p[0]]?.description} price={price(p)}
  heading={p[0]==="tarot"?selectedTarotQuestion?"선택한 타로 질문":"선택한 타로 주제":isPhotoProduct(p[0])?"촬영 안내":"출생 정보 확인"}
  edit={isPhotoProduct(p[0])?undefined:()=>setScreen(p[0]==="tarot"?"tarotQuestions":"input")}
  editLabel={p[0]==="tarot"?"질문 변경":"출생 정보 수정"}
  back={()=>isPhotoProduct(p[0])?reset():setScreen(p[0]==="tarot"?"tarotQuestions":"input")}
  approve={approvePayment} busy={busy} error={paymentError} recovering={Boolean(recoverable)}
  noCharge={PAYMENT_TEST_MODE||settings.mockPayments&&settings.paymentProvider==="mock"}
  terminalUnavailable={terminalPending(PAYMENT_TEST_MODE,recoverable,settings.paymentStatus)}>
  {p[0]==="tarot"?<div className="checkout-topic tarot-checkout-selection"><span>{tarotTopics[tarotTopic]}</span>{selectedTarotQuestion&&<small>{selectedTarotQuestion.title}</small>}</div>:isPhotoProduct(p[0])?
    ((p[0]==="face"&&REHEARSAL&&rehearsalLive.staffFaceScoped&&!rehearsalLive.customerFacePreview)?<p className="checkout-instruction">직원 녹화는 성인만, 연화 선생(보미 음성)으로 진행합니다. 실제 카드결제 없이 촬영 동의 후 Opus 분석을 시작합니다.</p>:(KIOSK_REVIEW||REHEARSAL&&!rehearsalLive.enabled)?
      <p className="checkout-instruction">안내에 따라 촬영을 진행해 주세요. 촬영한 사진을 외부로 보내지 않고 예시 풀이를 보여드립니다.</p>
      :<PhotoPrivacy/>):<CheckoutBirth person={form}/>}
</Checkout>}
{screen==="approved"&&<Stage className="fortune-approved" label="상담 안내">
  <div className="fortune-approval">
  {REHEARSAL&&paidOrder?.rehearsalLive&&rehearsalLive.staffFaceScoped&&!rehearsalLive.customerFacePreview&&p[0]==="annual"&&
   form.birth==="1985-04-17"&&form.time==="15:25"&&form.gender==="female"&&form.calendar==="solar"&&!form.name&&!form.timeUnknown&&!form.leap&&
   <label><input type="checkbox" checked={annualTrialReceipt===paidOrder.id} onChange={e=>setAnnualTrialReceipt(e.target.checked?paidOrder.id:null)}/>
   승인된 가상 신년 1건만 실패 규칙·허용 문구를 직원 메모리에 최대 15분 보관합니다. 실제 고객 사용 금지</label>}<span aria-hidden="true">✓</span><h1>{PAYMENT_TEST_MODE||settings.mockPayments&&settings.paymentProvider==="mock"?(p[0]==="annual"?"신년운세 · 시간의 극장":"오늘의 운명 메시지를 준비합니다"):"결제가 완료되었습니다"}</h1><p>{p[1]}{p[0]==="tarot"&&` · ${tarotTopics[tarotTopic]}`} · {PAYMENT_TEST_MODE||settings.mockPayments&&settings.paymentProvider==="mock"?"결제 없음":price(p)+"원"}</p><button className="primary" onClick={begin}>{p[0]==="annual"?"신년운세 상담 시작 →":"운명의 메시지 만나보기 →"}</button></div>
</Stage>}
{(tarotShuffling||screen==="tarotPick")&&<TarotSpread cards={tarotOrder} topic={tarotReadingTitle} selected={selectedCards} shuffling={tarotShuffling} effects={tarotEffects} cue={cueTarot} shuffleStarted={shuffleStarted} startShuffle={startTarotShuffle} shuffleRendererReady={shuffleRendererReady} shuffleFallback={shuffleFallback} select={previewTarot} />}
{screen==="tarotReveal"&&<TarotReveal cards={selectedCards} topic={tarotReadingTitle} effects={tarotEffects} demo={PAYMENT_TEST_MODE&&!paidOrder?.rehearsalLive} read={()=>{if(consultationVoice)void narration.unlock();void sendReport(PAYMENT_TEST_MODE&&!paidOrder?.rehearsalLive?"demo":"live");}} />}
{intro&&p&&<Suspense fallback={productLoading}><ConsultationOpening firstIssue={openingIssue?.owner===result?openingIssue?.status:protectedVoice&&sceneVoice&&voicePreparedFor!==result?"waiting":null} onAbort={finishSession} onReadOnly={readWithoutAudio} kind={p[0]} tarotLive={p[0]==="tarot"&&Boolean(paidOrder?.rehearsalLive||liveTarotVoice)} review={KIOSK_REVIEW||REHEARSAL&&!paidOrder?.rehearsalLive} narration={narration} voice={consultationVoice} onVoiceChange={consultationVoiceAvailable?setSessionVoice:undefined} finish={()=>setIntro(false)}/></Suspense>}
{!mobileView&&!intro&&!premiumAlreadyPlaying&&!(protectedVoice&&(blockedOpening||unvoiced===result.id))&&["loading","photoIntro","photo"].includes(screen)&&consultationVoiceAvailable&&<button type="button" className="consultation-wait-mute" aria-label={consultationVoice?"음성 끄기":"음성 켜기 (현재 꺼짐)"} onClick={()=>setSessionVoice(!consultationVoice)}>{consultationVoice?"음성 끄기":"음성 켜기"}</button>}
{!intro&&!mobileView&&bgmOn!==false&&settings.storyMusic!==false&&((screen==="loading"&&["saju","tarot"].includes(p?.[0]))||(screen==="photoReveal"&&["face","palm"].includes(p?.[0])))&&<CommonWaitMusic active volume={musicVolume/.025*.18} duck={duck}/>}
{blockedOpening&&protectedVoice&&<Suspense fallback={productLoading}><main className="box center"><h2>음성 준비</h2>
  {openingIssue.status==="waiting"?<><p role="status">첫 음성을 준비하고 있어요.</p><button type="button" onClick={()=>finishSession(true)}>접수 보존하고 상담 종료</button></>:
    <ContinueReading key={result.id} cue={"first:"+result.type} narration={narration} exit={finishSession} proceed={readWithoutAudio}/>}
</main></Suspense>}
{blockedOpening&&!protectedVoice&&<Stage className="fortune-report-error" label="PERSONAL READING" title={openingIssue.status==="waiting"?"음성 준비가 길어지고 있어요":"첫 음성을 준비하지 못했어요"} subtitle="풀이가 준비됐습니다. 음성 없이 직접 읽을 수도 있습니다.">
  <section className="fortune-error-panel" role="alert">
    {openingIssue.status==="busy"&&<button type="button" className="primary" onClick={()=>{setOpeningIssue(null);setOpeningRetry({owner:result});}}>음성 준비 다시 시도</button>}
    <button type="button" className="secondary" onClick={()=>{openingMuted.current=true;stopVoice();setSoundOn(false);}}>음성 없이 직접 읽기</button>
    <button type="button" className="secondary" onClick={reset}>상담 종료</button>
  </section>
</Stage>}
{!blockedOpening&&!intro&&screen==="loading"&&busy&&!premiumAlreadyPlaying&&p?.[0]!=="annual"&&(p?.[0]==="tarot"?<TarotWaitNote question={tarotReadingTitle} key={paidOrder?.id}/>:<p className="analysis-request-status" role="status">지금 상담을 작성하고 있습니다.</p>)}
{!blockedOpening&&!intro&&screen==="loading"&&p&&!premiumAlreadyPlaying&&(p[0]==="couple"?<Suspense fallback={productLoading}><CoupleCinema result={reportReadyToPresent?result:null} person={form} partner={partner} enabled={settings.storyEnabled!==false} sound={consultationVoice} music={bgmOn!==false&&settings.storyMusic!==false} volume={musicVolume/.025*.18} duck={duck} onReady={showReport}/></Suspense>:p[0]==="annual"?<Suspense fallback={productLoading}><AnnualWaiting ready={reportReadyToPresent} allowEarlyPreview={!foreign&&Boolean(paidOrder?.id)&&result?.id===paidOrder.id} result={result} onCancel={cancelAnnualWait} onReady={showReport} music={!foreign&&bgmOn!==false&&settings.storyMusic!==false&&musicVolume>0} volume={Math.min(1,musicVolume/.025*.78)} audioContext={narration.audioContext()} narrationState={narration.state}/></Suspense>:p[0]==="premium"?<Suspense fallback={productLoading}><PremiumCinema ready={reportReadyToPresent} preparedCount={result?.partial?result.report?.sections?.length:undefined} onCancel={cancelAnnualWait} chart={result?.charts?.[0]} person={form} enabled={settings.storyEnabled!==false} music={bgmOn!==false&&settings.storyMusic!==false} volume={musicVolume/.025*.18} duck={duck} onReady={()=>{if(soundOn&&!voiceAllowed)void loadPremium().then(m=>m.playPremiumCue("reveal"));showReport();}}/></Suspense>:<FortuneStory kind={p[0]} topic={p[0]==="tarot"?tarotTopics[tarotTopic]:undefined} storyIndex={storyIndex} resultReady={reportReadyToPresent} narration={false} volume={voiceVolume} onReady={()=>{stopVoice();stopBgm();showReport();}} />)}
{screen==="reportError"&&<Stage className="fortune-report-error" label="PERSONAL READING" title="상담 보고서를 준비하지 못했습니다" subtitle={PAYMENT_TEST_MODE?"테스트 입력 정보는 이 상담에 유지됩니다.":"결제 승인과 입력 정보는 이 상담에 유지됩니다."}>
  <section className="fortune-error-panel" role="alert">
    {paymentError&&<p>{paymentError}</p>}
    <p>{paymentError===reportErrorMessage("report_recovery_required")?"이 접수는 보존됩니다. 직원 확인 전에는 다시 결제하거나 상담을 반복하지 마세요.":PAYMENT_TEST_MODE?"상담 테스트가 잠시 중단됐습니다. 실제 결제는 되지 않았어요. 같은 접수에서 다시 시도할 수 있습니다.":"상담이 잠시 중단됐습니다. 같은 접수에서 추가 결제 없이 다시 시도하실 수 있습니다."}</p>
    <p>접수 번호 <strong>{paidOrder?.id}</strong></p>
    {failures>=2&&<p>{PAYMENT_TEST_MODE?"반복 실패 시 이 접수 번호를 관리자에게 알려주세요.":"반복 실패 시 접수 번호를 직원에게 알려주세요. 결제 내역 확인 및 매장의 환불 정책에 따른 안내를 받을 수 있습니다."}</p>}
    {paymentError!==reportErrorMessage("report_recovery_required")&&<button className="primary" onClick={()=>sendReport(PAYMENT_TEST_MODE&&p?.[0]==="tarot"?"demo":"live")}>{PAYMENT_TEST_MODE?"상담 테스트 다시 시도":"추가 결제 없이 재시도"}</button>}

    <button className="secondary" onClick={reset}>상담 종료</button>
  </section>
</Stage>}
{!intro&&screen==="result"&&result?.report&&isPhotoProduct(result.type)&&<PhotoResult key={result.id} earlyTransformFinale={staffOneEdit&&Boolean(faceTransform.state?.orderId===result.id)} faceTransformInlineMode={!staffOneEdit&&INLINE_FACE_ENDINGS&&result.type==="face"} allowInlineFaceTransform={!staffOneEdit&&INLINE_FACE_ENDINGS&&offerFaceTransform&&faceChoiceMeta?.id===result.id&&Boolean(analysisPhoto?.image)&&!consultationPhotoHidden} staffInlineDuringVoice={Boolean(!staffOneEdit&&(faceChoiceMeta?.staff||faceTransform.state?.orderId===result.id&&paidOrder?.rehearsalLive))} onInlineFaceTransform={beginInlineFace} onInlineFaceSkip={clearFaceChoice} faceTransformation={result.type==="face"&&!consultationPhotoHidden&&faceTransform.state?.orderId===result.id?faceTransform.state:null} onFaceTransformShare={faceTransform.shareFor} onFaceTransformDismiss={faceTransform.dismissImage} onFaceTransformSkip={faceTransform.clear} portrait={consultationPhotoHidden?null:facePortraitSession} capturedPhoto={consultationPhotoHidden?null:analysisPhoto} palmStoryDisplay={palmStoryDisplay} result={result} previewUrl={preview?.result?.previewUrl} mobile={mobileView} faceFinaleMode={settings.faceFinaleMode} photoStoryTest={Boolean(preview?.photoStoryTest)} advisor={faceAdvisorId(result.report.faceAdvisorId)?faceAdvisors[result.report.faceAdvisorId].name:preview?.advisorName||(result.type==="face"?faceAdvisor:undefined)||undefined} faceVoiceRequest={faceVoiceRequest(result)} faceVoiceVolume={voiceVolume} faceVoiceOutput={faceVoiceOutput.current} localValidation={Boolean(preview?.livePhoto)} shareLocalValidation={preview?.fieldCheck&&preview.readiness?.lanShareAvailable===true} allowLan={!preview?.cloudField&&(PAYMENT_TEST_MODE||Boolean(preview?.fieldCheck))} finish={mobileView?undefined:finishSession}
  speak={(text,rate,done,options)=>speakPhotoNarration(text,rate,done,voiceVolume,options)} stop={stopVoice} sound={consultationVoice} onVoiceChange={consultationVoiceAvailable?setSessionVoice:undefined}/>}
{!intro&&screen==="result"&&!mobileView&&result?.report&&result.type==="annual"&&<Suspense fallback={productLoading}><AnnualTheater key={result.id} result={result} onKeepsakeActive={setKeepsakeOfferActive} onQrReady={orderId=>{annualQrReadyOrder.current=orderId;}} allowLan={PAYMENT_TEST_MODE} finish={finishSession} soundOn={consultationVoice} onVoiceChange={consultationVoiceAvailable?setSessionVoice:undefined} music={bgmOn!==false&&settings.storyMusic!==false} volume={Math.min(1,musicVolume/.025*.78)} narration={narration} legacy={<ConsultationFilm result={result} settings={settings} allowLan={PAYMENT_TEST_MODE} finish={finishSession} retry={()=>sendReport("live")} music={false} volume={0} soundOn={consultationVoice} onVoiceChange={consultationVoiceAvailable?setSessionVoice:undefined} narration={narration}/>}/></Suspense>}
{!intro&&!mobileView&&result?.report&&result.type!=="annual"&&!isPhotoProduct(result.type)&&((screen==="result"&&!result.partial&&(result.type!=="premium"||premiumJourneyReady(result)))||(screen==="loading"&&premiumAlreadyPlaying))&&<Suspense fallback={productLoading}><ConsultationFilm foreign={foreign} incomplete={Boolean(result.id&&unvoiced===result.id)} key={result.id} settings={settings} onKeepsakeActive={setKeepsakeOfferActive} result={result.type==="tarot"&&result.report?.editorialVersion==="card-answers-v3-live"&&tarotQrChoice?.orderId===result.id?{...result,tarotSelectedShare:result.tarotShareKeys?.[tarotQrChoice.id]}:result} onTarotDoorChoice={id=>setTarotQrChoice(id?{orderId:result.id,id}:null)} allowLan={PAYMENT_TEST_MODE} finish={finishSession} retry={()=>sendReport("live")} music={bgmOn!==false&&settings.storyMusic!==false} volume={musicVolume/.025*.18} soundOn={consultationVoice} onVoiceChange={consultationVoiceAvailable?setSessionVoice:undefined} narration={narration}/></Suspense>}
{screen==="result"&&result&&!result.report&&!result.certificate&&<main className="box result"><small>결과번호 {result.id}</small><h1>{result.title}</h1>{result.type==="saju"&&result.tier==="premium"&&result.saju?.pillars&&<><div className="sajuGrid">{result.saju.pillars.map((x,i)=><div key={i}><small>{["년주","월주","일주","시주"][i]}</small><b>{x[0]}{x[1]}</b></div>)}</div>{result.saju?.counts&&<div className="elements">{Object.entries(result.saju.counts).map(([k,v])=><span key={k} title={elementHelp[k]||""}>{k} {v}<small className="elementMeaning">{elementHelp[k]||""}</small></span>)}</div>}<button className="detailToggle" onClick={()=>setDetails(v=>!v)}>{details?"▲ 상세 명리정보 닫기":"▼ 상세 명리정보 보기"}</button>{details&&<div className="tenGods"><h3>상세 명리정보</h3>{result.saju?.tenGods?.map((x,i)=><div className="godRow" key={i}><b>{x.pillar}</b><span>천간 <strong>{x.stem}</strong><small className="godHelp">{godHelp[x.stem]||""}</small></span><span>지지 {x.branch.map(h=>`${h.stem}(${h.god})`).join(" · ")}<small className="godHelp">{[...new Set(x.branch.map(h=>godHelp[h.god]).filter(Boolean))].join(" / ")}</small></span></div>)}<div className="easyGlossary"><h4>어려운 명리 용어, 쉽게 보기</h4><p className="glossIntro">전문용어는 뜻을 외우지 않아도 됩니다. 이 결과에서 실제로 등장한 용어만 쉬운 말로 설명합니다.</p>{[...new Set((result.saju?.tenGods||[]).flatMap(x=>[x.stem,...(x.branch||[]).map(h=>h.god)]).filter(Boolean))].map(g=><div className="glossItem" key={g}><b>{g}</b><span>{godHelp[g]||""}</span><p>{godLong[g]||""}</p></div>)}</div>{result.saju?.luck&&<p className="luckBasis">대운 기산 {result.saju.luck.startOffset?.years??"-"}년 {result.saju.luck.startOffset?.months??0}개월 {result.saju.luck.startOffset?.days??0}일 후 · 첫 대운 {result.saju.luck.startAge??"-"}세 · {String(result.saju.luck.startDate||"").slice(0,10).replaceAll("-",".")}경</p>}</div>}{result.saju?.luck?.periods?.length>0&&<div className="luck"><div className="luckTitle"><h3>대운 흐름</h3><span>10년 단위의 큰 흐름</span></div><div className="luckGrid">{result.saju.luck.periods.map((x,i)=>{const now=new Date().getFullYear(),active=now>=x.startYear&&now<=(x.endYear||x.startYear+9);return <div className={active?"activeLuck":""} key={i}>{active&&<em>현재 대운</em>}<b>{x.ganZhi}</b><small>{x.startYear}~{x.endYear||x.startYear+9}</small></div>})}</div></div>}</>}{result.type==="tarot"&&result.sections&&<section className="tarotTopSummary"><div className="tarotMiniMeta"><span>선택 카드</span><b>{result.title}</b><em>{result.reversed?"역방향":"정방향"}</em></div><h2>카드의 한마디</h2><p>{result.sections.answer}</p></section>}{result.image?<img className={result.reversed?"card reversed":"card"} src={deck.find(card=>card.name===result.title)?.image||result.image} alt={result.title}/>:result.type==="tarot"&&<div className="minorCard">✦<b>{result.title}</b><small>78 CARD DECK</small></div>}{result.reversed&&<h3>역방향</h3>}{result.type==="tarot"&&result.aiMode==="fallback"&&<div className="aiFallbackNotice">AI 상세 해석을 불러오지 못했습니다. 결제와 선택한 카드는 보존됩니다. 아래 버튼으로 추가 결제 없이 다시 시도할 수 있습니다.</div>}{result.type==="tarot"&&result.sections?<><section className="resultHero tarotHero compactHero"><small>내가 물어본 질문</small>{result.question&&<div className="questionBubble">“{result.question}”</div>}</section><div className="readingCards"><section className="readingCard"><h3>🎯 질문의 핵심</h3><p>{result.sections.questionFocus}</p></section><section className="readingCard uncannyCard"><h3>👀 혹시 이런 적 있지 않았나요?</h3><p>{result.sections.patternMirror}</p>{result.sections.sharpLine&&<blockquote>{result.sections.sharpLine}</blockquote>}</section><section className="readingCard featured"><h3>🔮 이 카드가 질문에 주는 메시지</h3><p>{result.sections.connection}</p></section><section className="readingCard"><h3>🌿 지금의 흐름</h3><p>{result.sections.flow}</p></section><section className="readingCard"><h3>⚠️ 조심해서 볼 부분</h3><p>{result.sections.caution}</p></section><section className="readingCard adviceCard"><h3>👉 지금 해볼 3가지</h3><ol>{(result.sections.advice||[]).map((v,i)=><li key={i}>{v}</li>)}</ol></section><section className="readingCard tarotBasis"><h3>🃏 왜 이렇게 해석했나요?</h3><p>{result.sections.basis}</p><small>선택 카드: {result.title} · {result.reversed?"역방향":"정방향"} · 기본 상징: {result.meaning}</small></section></div><p className="resultDisclaimer">타로는 질문을 다른 관점에서 살펴보기 위한 참고·오락용 콘텐츠입니다. 상대의 실제 마음이나 미래를 확정하는 수단이 아니며, 중요한 결정은 현실의 정보와 대화를 함께 확인하세요.</p></>:null}{result.type==="couple"&&result.sections?<><section className="resultHero coupleHero"><small>두 사람의 궁합 핵심</small><h2 className="coreSummary">{result.sections.summary}</h2>{result.sections.sharpLine&&<blockquote>{result.sections.sharpLine}</blockquote>}<div className="keywordRow">{(result.sections.keywords||[]).map((v,i)=><b key={i}>{v}</b>)}</div><ol>{(result.sections.strengths||[]).map((v,i)=><li key={i}>{v}</li>)}</ol></section><div className="readingCards coupleCards">{Object.entries(coupleLabels).map(([k,label])=>result.sections[k]?<section className="readingCard" key={k}><h3>{label}</h3><p>{result.sections[k]}</p></section>:null)}<section className="readingCard annualCard"><h3>{new Date().getFullYear()}년 커플 흐름</h3><div className="annualGrid"><div><b>기회</b><p>{result.sections.annual?.opportunity}</p></div><div><b>대화</b><p>{result.sections.annual?.communication}</p></div><div><b>생활</b><p>{result.sections.annual?.lifestyle}</p></div><div><b>주의</b><p>{result.sections.annual?.caution}</p></div></div></section><section className="readingCard adviceCard"><h3>우리 커플에게 필요한 3가지</h3><ol>{(result.sections.advice||[]).map((v,i)=><li key={i}>{v}</li>)}</ol></section></div></>:null}{result.sections&&result.type==="saju"&&result.tier==="saju"?<><section className="dailyHero"><div><small>TODAY · 오늘 하루</small><h2>{result.sections.summary}</h2></div><div className="overallRing" style={{"--score":result.sections.overallScore}}><div><b>{result.sections.overallScore}</b><span>오늘의 참고 지수</span></div></div></section>{result.sections.todayMirror&&<section className="dailyBlock uncannyCard"><h3>👀 오늘 유독 드러나기 쉬운 나의 패턴</h3><p>{result.sections.todayMirror}</p></section>}<div className="dailyScores">{[["에너지","energy"],["집중력","focus"],["감정","emotion"],["대인관계","social"]].map(([label,k])=><section key={k}><div><b>{label}</b><strong>{result.sections.scores?.[k]?.value??"-"}</strong></div><div className="scoreTrack"><i style={{width:`${result.sections.scores?.[k]?.value??0}%`}}/></div><p>{result.sections.scores?.[k]?.text}</p></section>)}</div><section className="dailyBlock"><h3>〽 오늘의 바이오리듬 <small>생년월일 기반 오락용 참고 지수 · 사주와 별도 · 40~100점 표시</small></h3><div className="bioGrid">{[["신체","physical"],["감성","emotional"],["지성","intellectual"]].map(([label,k])=><div key={k}><b>{label}</b><strong>{bioDisplayScore(result.sections.biorhythm?.[k]?.value??0)}점</strong><em>{bioLabel(result.sections.biorhythm?.[k]?.value??0)}</em><div className="bioMeter"><i style={{left:`${bioDisplayScore(result.sections.biorhythm?.[k]?.value??0)}%`}}/></div><span>{result.sections.biorhythm?.[k]?.text}</span></div>)}</div></section><section className="dailyBlock"><h3>⏰ 시간대별 흐름</h3><div className="timeGrid"><div><b>오전</b><p>{result.sections.timeFlow?.morning}</p></div><div><b>오후</b><p>{result.sections.timeFlow?.afternoon}</p></div><div><b>저녁</b><p>{result.sections.timeFlow?.evening}</p></div></div></section><section className="dailyBlock"><h3>오늘의 분야별 운세</h3><div className="fortuneGrid">{dailyFortuneLabelsFor(result.ageBand||ageBandFromBirth(result.birth)).map(([label,k])=><div key={k}><b>{label}</b><p>{result.sections.todayFortune?.[k]}</p></div>)}</div></section><div className="doAvoid"><section><h3>✓ 오늘 하면 좋은 것</h3><ol>{(result.sections.doToday||[]).map((v,i)=><li key={i}>{v}</li>)}</ol></section><section><h3>△ 오늘 피하면 좋은 것</h3><ol>{(result.sections.avoidToday||[]).map((v,i)=><li key={i}>{v}</li>)}</ol></section></div><section className="luckyBlock"><h3>오늘의 행운 포인트</h3><div><span>컬러 <b>{result.sections.lucky?.color}</b></span><span>숫자 <b>{result.sections.lucky?.number}</b></span><span>방향 <b>{result.sections.lucky?.direction}</b></span><span>키워드 <b>{result.sections.lucky?.keyword}</b></span></div></section><section className="closingCard"><small>오늘의 한마디</small><h2>{result.sections.closing}</h2></section></>:null}{result.sections&&result.type==="saju"&&result.tier!=="saju"?<><section className="resultHero"><small>{result.tier==="premium"?"나의 사주 핵심":"오늘의 핵심"}</small>{result.sections.summary&&<h2 className="coreSummary">{result.sections.summary}</h2>}<div className="keywordRow">{(result.sections.keywords||[]).map((v,i)=><b key={i}>{v}</b>)}</div><ol>{(result.sections.highlights||[]).map((v,i)=><li key={i}>{v}</li>)}</ol></section><div className="readingCards">{result.tier==="premium"&&Object.entries(premiumLabelsFor(result.ageBand||ageBandFromBirth(result.birth))).map(([k,label])=>result.sections?.[k]?<section className="readingCard" key={k}><h3>{label}</h3><p>{result.sections[k]}</p></section>:null)}{result.tier==="premium"&&result.sections.luckFlow&&<section className="readingCard featured"><h3>현재 대운</h3>{(()=>{const y=new Date().getFullYear(),a=result.saju?.luck?.periods?.find(x=>y>=x.startYear&&y<=(x.endYear||x.startYear+9));return a?<><div className="currentLuckBadge"><b>{a.ganZhi}대운</b><span>{a.startYear}~{a.endYear||a.startYear+9}</span></div><div className="luckKeywords">{(result.sections.luckKeywords||[]).map((v,i)=><span key={i}>{v}</span>)}</div></>:null})()}<p>{result.sections.luckFlow}</p></section>}{result.sections.annual&&<section className="readingCard annualCard"><h3>{new Date().getFullYear()}년 운세</h3><div className="annualGrid"><div><b>{dailyFortuneLabelsFor(result.ageBand||ageBandFromBirth(result.birth))[0][0]}</b><p>{result.sections.annual.money}</p></div><div><b>{dailyFortuneLabelsFor(result.ageBand||ageBandFromBirth(result.birth))[1][0]}</b><p>{result.sections.annual.work}</p></div><div><b>관계</b><p>{result.sections.annual.relationship}</p></div><div><b>주의</b><p>{result.sections.annual.caution}</p></div></div></section>}{result.tier==="premium"&&result.sections.quarters&&<section className="readingCard annualCard"><h3>{new Date().getFullYear()}년 시기별 흐름</h3><div className="annualGrid"><div><b>1~3월</b><p>{result.sections.quarters.q1}</p></div><div><b>4~6월</b><p>{result.sections.quarters.q2}</p></div><div><b>7~9월</b><p>{result.sections.quarters.q3}</p></div><div><b>10~12월</b><p>{result.sections.quarters.q4}</p></div></div></section>}{result.sections.advice&&<section className="readingCard adviceCard"><h3>지금 해볼 3가지</h3><ol>{result.sections.advice.map((v,i)=><li key={i}>{v}</li>)}</ol></section>}{result.tier==="saju"&&<section className="upgradeCard"><b>더 자세한 평생 흐름이 궁금하다면</b><span>프리미엄 종합운세에서 사주 원국 · 재물 · 사업 · 관계 · 대운까지 확인할 수 있습니다.</span></section>}</div></>:null}{(!result.sections&&result.text)?<div className="reading">{String(result.text||"").replace(/#{1,6}\s*/g,"").replace(/\*\*/g,"").replace(/^[-*]\s+/gm,"• ")}</div>:null}{(result.saju?.warning||result.type==="couple")&&<p className="resultDisclaimer">본 결과는 전통 명리 계산을 바탕으로 한 참고·오락용 콘텐츠입니다. 중요한 재정·법률·의료 결정은 관련 전문가의 조언과 실제 자료를 기준으로 판단하세요.</p>}{!mobileView&&<div className="voiceResult"><button onClick={resultNarration}>🔮 점술가 해설 듣기</button><button onClick={stopVoice}>■ 음성 멈춤</button></div>}{mobileView?<><div className="mobileSaveActions"><button className="primary" onClick={()=>window.print()}>📄 결과 PDF 저장 / 인쇄</button><button className="secondary" onClick={()=>navigator.share?navigator.share({title:result.title,url:location.href}).catch(()=>{}):navigator.clipboard.writeText(location.href).then(()=>alert("결과 링크를 복사했습니다.")).catch(()=>alert("주소창의 링크를 복사해 주세요."))}>🔗 결과 공유</button></div><p className="resultDisclaimer">PDF 저장은 인쇄 화면에서 ‘PDF로 저장’을 선택하세요. 이 페이지에서는 키오스크 주문·결제·관리자 기능을 이용할 수 없습니다.</p></>:<><button className="primary" onClick={()=>window.print()}>🖨 결과 인쇄</button><button className="secondary" onClick={reset}>처음으로</button></>}</main>}</div>}

function NavButtons({onBack,onHome}){return <div className="navButtons">{onBack&&<button type="button" onClick={onBack}>← 뒤로가기</button>}{onHome&&<button type="button" onClick={onHome}>⌂ 처음으로</button>}</div>}


function Admin({cardChargingBlocked=false,onRehearsalSession,stats,pin,settings,setSettings,close}){const[draft,setDraft]=useState(JSON.parse(JSON.stringify(settings)));const [original,setOriginal]=useState(JSON.parse(JSON.stringify(settings)));const [faceStatus,setFaceStatus]=useState(null);const [modelStatus,setModelStatus]=useState(null);const [testSlot,setTestSlot]=useState(null);useEffect(()=>{fetch(API+"/api/admin/report-model",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({pin})}).then(r=>r.ok?r.json():null).then(setModelStatus).catch(()=>{});},[pin]);async function saveSettings(){let r=await fetch(API+"/api/admin/settings",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({pin,settings:changedAdminSettings(original,draft),expectedSettings:Object.fromEntries(Object.keys(changedAdminSettings(original,draft)).map(key=>[key,original[key]??null]))})});let j=await r.json();if(j.ok){setOriginal(JSON.parse(JSON.stringify(draft)));readKioskSettings(API).then(setSettings).catch(()=>{});alert("설정을 저장했습니다.")}else alert(j.error??"설정 저장 실패")}async function clear(kind){if(!confirm(kind==="sales"?"매출 데이터를 삭제할까요?":"저장된 결과를 삭제할까요?"))return;await fetch(API+`/api/admin/clear-${kind}`,{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({pin})});alert("처리했습니다.")}async function backup(){let r=await fetch(API+"/api/admin/export",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({pin})});let j=await r.json();let a=document.createElement("a");a.href=URL.createObjectURL(new Blob([JSON.stringify(j,null,2)],{type:"application/json"}));a.download=`kiosk-backup-${new Date().toISOString().slice(0,10)}.json`;a.click()}async function restoreFile(e){const f=e.target.files?.[0];if(!f)return;try{const backup=JSON.parse(await f.text());if(!confirm("백업 데이터를 복원할까요? 현재 데이터가 변경됩니다."))return;let r=await fetch(API+"/api/admin/restore",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({pin,backup})});if(r.ok)alert("복원했습니다. 키오스크를 다시 열어주세요.");else alert("복원 실패")}catch{alert("올바른 JSON 백업 파일이 아닙니다.")}}async function changePin(){const np=prompt("새 PIN을 숫자 4~8자리로 입력하세요.");if(!np)return;let r=await fetch(API+"/api/admin/change-pin",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({pin,newPin:np})});let j=await r.json();alert(j.ok?"PIN을 변경했습니다. 다음 로그인부터 새 PIN을 사용하세요.":j.error||"변경 실패")}async function cleanup(){let r=await fetch(API+"/api/admin/cleanup",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({pin})});let j=await r.json();alert(`${j.deleted||0}개의 오래된 결과를 삭제했습니다.`)}
return <div className="app admin-shell">
<header className="admin-top"><div><b>관리자센터</b><small>{VERSION}</small></div><button type="button" onClick={close}>관리 종료 · 키오스크</button></header>
<main className="box admin admin-dashboard">
  <section className="admin-card admin-overview" aria-label="운영 현황">
    <h2>오늘의 운영 현황</h2>
    <p className="admin-payment-state" role="status">{cardChargingBlocked?"카드 결제 차단 · 현재 실결제 불가":modelStatus?.paymentStatus==="mock"?"모의 승인 전용 · 실결제 미연결":modelStatus?.paymentStatus==="preview"?"무료 미리보기 · 실결제 미연결":modelStatus?"실단말 미연결":"결제 연결 상태 확인 중"}</p>
    <div className="stats"><div><small>오늘 이용</small><b>{stats.dayCount}건</b></div><div><small>오늘 매출</small><b>{stats.dayRevenue.toLocaleString()}원</b></div><div><small>이번 달 이용</small><b>{stats.monthCount}건</b></div><div><small>이번 달 매출</small><b>{stats.monthRevenue.toLocaleString()}원</b></div></div>
    <details className="admin-fold"><summary>상품별 매출 내역</summary>{Object.entries(stats.totals??{}).map(([key,total])=><p key={key}>{key} · {total.count}건 · {total.amount.toLocaleString("ko-KR")}원</p>)}</details>
    <details className="admin-fold"><summary>최근 결제 ({stats.recent.length}건)</summary>{stats.recent.map(x=><div className="sale" key={x.orderId}><span>{new Date(x.createdAt).toLocaleString("ko-KR")}</span><b>{serviceDesign[x.productKey]?.name||x.product} · {x.reportReady?"결과 완료":x.lastReportFailure?"분석 오류":"결과 대기"}</b><small>{x.orderId}</small><strong>{x.amount.toLocaleString()}원</strong></div>)}</details>
  </section>
  {cardChargingBlocked&&<AdminLiveAnalysis onFaceStatus={setFaceStatus} pin={pin} onSession={onRehearsalSession} idleTarget={testSlot}/>}
  <section className="admin-card" aria-label="상품 판매 관리"><CatalogAdmin compact api={API} pin={pin} onSaved={setSettings}/></section>
  <section className="admin-card" aria-label="매장 및 재생 설정">
    <h2>매장 및 재생 설정</h2><label>매장명<input value={draft.storeName} onChange={e=>setDraft({...draft,storeName:e.target.value})}/></label><label>결제 전 대기 화면 복귀(초)<input type="number" min="1" value={draft.idleSeconds} onChange={e=>setDraft({...draft,idleSeconds:Number(e.target.value)})}/></label><label>결과 보관기간(일)<input type="number" min="1" value={draft.resultRetentionDays||30} onChange={e=>setDraft({...draft,resultRetentionDays:Number(e.target.value)})}/></label><p>상품 가격·판매 상태는 위 상품 판매와 매장 설정에서만 변경하세요.</p>
    <fieldset className="fortune-admin-story"><legend>AI 분석 대기 연출</legend>{[["storyEnabled","스토리 애니메이션 사용"],["storyMusic","배경음악 허용"]].map(([key,label])=><label className="check" key={key}><input type="checkbox" checked={draft[key]!==false} onChange={e=>setDraft({...draft,[key]:e.target.checked})}/> {label}</label>)}{[["storyMusicVolume","배경음악 음량",48]].map(([key,label,initial])=><label key={key}>{label}<input type="range" min="0" max="100" value={draft[key]??initial} onChange={e=>setDraft({...draft,[key]:Number(e.target.value)})}/></label>)}</fieldset><fieldset><legend>상담 영화 재생</legend><label>읽기 속도<select value={draft.filmSpeed??1} onChange={e=>setDraft({...draft,filmSpeed:Number(e.target.value)})}><option value={.75}>여유롭게</option><option value={1}>기본</option><option value={1.25}>빠르게</option></select></label><p>상담 음성은 기본으로 켜집니다. 고객이 직접 끄면 다시 켤 때까지 꺼짐 상태를 유지합니다.</p></fieldset>
    <button className="primary" onClick={saveSettings}>설정 저장</button>
  </section>
  <section className="admin-card" aria-label="장비 점검 및 데이터 관리">
    <h2>장비 · 데이터 관리</h2>
    <EquipmentCheck api={API} pin={pin} paymentStatus={settings.paymentStatus}/>
    <details className="admin-fold"><summary>백업 · 보관 · 관리자 PIN</summary><button className="secondary" onClick={backup}>⬇ 설정·매출 백업 JSON 다운로드</button><label className="restore">⬆ 백업 JSON 복원<input type="file" accept=".json,application/json" onChange={restoreFile}/></label><button className="secondary" onClick={cleanup}>🧹 보관기간 지난 결과 지금 정리</button><button className="secondary" onClick={changePin}>🔐 관리자 PIN 변경</button></details>
    <details className="admin-fold admin-danger"><summary>데이터 삭제 (주의)</summary><p>삭제 시 데이터가 변경됩니다. 필요한 경우에만 진행하세요.</p><div className="dangerRow"><button onClick={()=>clear("results")}>결과 데이터 삭제</button><button onClick={()=>clear("sales")}>매출 데이터 삭제</button></div></details>
  </section>
  <details className="admin-card admin-fold admin-development"><summary>고급 설정 · 개발/검수 전용</summary><p>일반 운영에 필요할 때만 열어주세요. 기존 승인 정책과 서버 적용 값이 우선합니다.</p><div className="admin-idle-test-slot" ref={setTestSlot}/>
    {cardChargingBlocked?<p>카드 결제 차단 · 무료결제 검증 모드. 상품별 실제 모델과 녹화 준비 상태를 아래에서 확인하세요.</p>:<><label>결제 공급자<select value={draft.paymentProvider} onChange={e=>setDraft({...draft,paymentProvider:e.target.value})}><option value="mock">테스트(Mock)</option><option value="toss">토스페이먼츠 연결 예정</option><option value="nice">NICE 연결 예정</option><option value="kcp">KCP 연결 예정</option></select></label><p>결제 연결 상태 · {modelStatus?.paymentStatus==="mock"?"모의 승인 전용":modelStatus?.paymentStatus==="preview"?"무료 미리보기":modelStatus?"실단말 미연결":"확인 중"}</p></>}<ConsultantSettings settings={draft} setSettings={setDraft}/><ReportModelSettings settings={draft} setSettings={setDraft} status={modelStatus} faceStatus={faceStatus} products={products}/><FaceFinaleSettings api={API} pin={pin} value={settings.faceFinaleMode} onSaved={async()=>setSettings(await readKioskSettings(API))}/><fieldset><legend>소망의 인장 · 판매 준비 중</legend><label>예정가 (원)<input type="number" min="0" max="1000000" step="1" value={draft.wishSealPrice??0} onChange={e=>setDraft({...draft,wishSealPrice:Number(e.target.value)})}/></label>{import.meta.env.DEV&&<a href="/preview/wish-seal">소망의 인장 시안 보기</a>}</fieldset>{CUSTOMER_VALIDATION&&<OperatorBenchmark/>}
    <button className="primary" onClick={saveSettings}>고급 설정 저장</button>
  </details>
</main></div>}
function AdminLiveAnalysis({pin,onSession,onFaceStatus,idleTarget}){
 const reading=useRef(null);
 const [check,setCheck]=useState("idle");
 const [session,setSession]=useState(null); const [sessionLoad,setSessionLoad]=useState("loading");
 const [busy,setBusy]=useState(false);
 const [message,setMessage]=useState("");
 const [seconds,setSeconds]=useState(0);
 const request=useRef(null);
 const caseNonce=useRef(null);
 const requested=useRef(false);
 const expiry=useRef(0);
 const apply=data=>{
   const remaining=data.enabled&&!data.customerFacePreview?Math.max(0,Number(data.remainingMs)||0):0;
   expiry.current=Date.now()+remaining;
   setSeconds(Math.ceil(remaining/1000));
   setSession(data);
   onSession(data);
 };
 useEffect(()=>{
   const controller=new AbortController();
   let active=true;
   fetch(API+"/api/rehearsal/session",{cache:"no-store",signal:controller.signal})
     .then(r=>r.ok?r.json():null).then(data=>{if(active&&!requested.current){if(data){apply(data);setSessionLoad("ready");}else setSessionLoad("unknown");}}).catch(()=>{if(active&&!requested.current)setSessionLoad("unknown");});
   const tick=setInterval(()=>setSeconds(Math.max(0,Math.ceil((expiry.current-Date.now())/1000))),1000);
   return()=>{active=false;clearInterval(tick);controller.abort();cancelRead();request.current?.abort();request.current=null;};
 },[]);
 async function armRecheck(){
   if(busy||!session?.nightActive)return;
   setBusy(true);
   try{
     const response=await fetch(API+"/api/admin/rehearsal-menu",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({pin,nightRecheck:true}),cache:"no-store"});
     setMessage(response.status===204?"2분 안에 같은 상품·언어 재검수 1건 가능":"재검수 권한 확인 필요");
   }catch{setMessage("재검수 권한 확인 필요");}finally{setBusy(false);}
 }
 async function change(live,nightOnce=false){
   if(reading.current){cancelRead();setCheck("unknown");}
   setTrialView(null);
   if(request.current)return;
   const controller=new AbortController();
   request.current=controller;
   requested.current=true;
   setBusy(true);setMessage("");
   try{
     let deviceLabel;
     try{if(live&&localStorage.getItem("fortuneRehearsalDeviceLabel")==="pc1")deviceLabel="pc1";}catch{}
     const response=await fetch(API+"/api/admin/rehearsal-menu",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({pin,live,...(nightOnce?{nightOnce:true}:{}),...(deviceLabel?{deviceLabel}:{})}),cache:"no-store",signal:controller.signal});
     if(!response.ok)throw Error(response.status===401?"관리자 화면에 다시 로그인해 주세요.":response.status===429?"잠시 후 다시 시도해 주세요.":response.status===503?"실제 AI 분석을 시작할 수 없습니다. 서버 준비 상태를 확인해 주세요.":"분석 세션을 변경하지 못했습니다.");
     const data=await response.json();
     if(controller.signal.aborted)return;
     if(data.enabled!==live||(live&&(!data.ready||!(data.remainingMs>0))))throw Error("분석 세션을 확인하지 못했습니다.");
     apply(data);setCheck("idle");
     setMessage(live?"시작했습니다. 위의 ‘키오스크’를 눌러 같은 브라우저에서 진행하세요.":"실제 AI 분석 테스트를 종료했습니다.");
   }catch(e){if(!controller.signal.aborted)setMessage(e?.message||"서버 연결을 확인해 주세요.");}
   finally{if(request.current===controller)request.current=null;if(!controller.signal.aborted)setBusy(false);}
 }
 const [trialView,setTrialView]=useState(null);
 useEffect(()=>{
   if(!trialView)return;
   const clear=()=>setTrialView(null);
   const timer=setTimeout(clear,Math.max(0,trialView.until-Date.now()));
   window.addEventListener("pagehide",clear);
   document.addEventListener("visibilitychange",clear);
   return ()=>{clearTimeout(timer);window.removeEventListener("pagehide",clear);document.removeEventListener("visibilitychange",clear);};
 },[trialView]);
 async function readTrial(){
   if(request.current||!active)return;
   const controller=new AbortController(),start=Date.now();
   request.current=controller;setBusy(true);setMessage("");
   try{
    const r=await fetch(API+"/api/admin/rehearsal-menu",{method:"POST",cache:"no-store",signal:controller.signal,
     headers:{"Content-Type":"application/json"},body:JSON.stringify({pin,annualTrialRead:true})});
    if(r.status!==200)throw Error();
    const detail=await r.json(),until=Math.min(expiry.current,start+detail.remainingMs,start+60000);
    if(!controller.signal.aborted&&!document.hidden&&until>Date.now())setTrialView({detail,until});
   }catch{if(!controller.signal.aborted)setMessage("확인할 신년 진단이 없습니다.");}
   finally{if(request.current===controller)request.current=null;if(!controller.signal.aborted)setBusy(false);}
 }
 const active=seconds>0;
 const recording=session?.operatorRecording;
 const expired=recording&&(!Number.isFinite(recording.until)||recording.until<=Date.now());
 const faceStatus=!session?.operatorRecordingEnabled?null:!active?"직원 시험 종료":expired?"녹화 만료 · 상태 확인 필요":
   check==="reading"?"상태 확인 중":check==="unknown"?"상태 확인 필요":!recording?"녹화 허용 없음":
   recording.status==="claimed"?"이미 사용 시작됨":
   recording.status!=="authorized"||typeof session.faceReady!=="boolean"?"상태 확인 필요":
   session.faceReady?"녹화 허용됨 · 관상 접수 준비 완료":"녹화 허용됨 · 관상 접수 준비 보류";
 useEffect(()=>{onFaceStatus(faceStatus);return ()=>onFaceStatus(null);},[faceStatus,onFaceStatus]);
 function cancelRead(){
   reading.current?.abort();
   reading.current=null;
 }
 async function refreshRecording(){
   if(request.current||reading.current||Date.now()>=expiry.current)return;
   const controller=new AbortController(),start=Date.now();
   reading.current=controller;
   setCheck("reading");
   const timer=setTimeout(()=>controller.abort(),6000);
   try{
     const response=await fetch(API+"/api/rehearsal/session",{cache:"no-store",signal:controller.signal});
     const data=response.ok?await response.json():null;
     if(reading.current!==controller)return;
     if(controller.signal.aborted||!data?.operatorRecordingEnabled||data.customerFacePreview||
        typeof data.enabled!=="boolean"||!Number.isFinite(data.remainingMs)||typeof data.faceReady!=="boolean"||
        (data.operatorRecording!==null&&(!data.operatorRecording?.id||!Number.isFinite(data.operatorRecording.until)||
        !["claimed","authorized"].includes(data.operatorRecording.status))))throw Error();
     // A status read cannot extend this staff session or replace another product's state.
     expiry.current=Math.min(expiry.current,data.enabled?start+data.remainingMs:0);
     setSeconds(Math.max(0,Math.ceil((expiry.current-Date.now())/1000)));
     setSession(data);
     setCheck("idle");
   }catch{if(reading.current===controller)setCheck("unknown");}
   finally{clearTimeout(timer);if(reading.current===controller)reading.current=null;}
 }
 useEffect(()=>{
   if(!active||!session?.operatorRecordingEnabled||!recording?.id)return;
   const refresh=()=>{if(!document.hidden)void refreshRecording();};
   const interval=setInterval(refresh,30000);
   window.addEventListener("focus",refresh);
   document.addEventListener("visibilitychange",refresh);
   if(expired)refresh();
   return ()=>{clearInterval(interval);window.removeEventListener("focus",refresh);document.removeEventListener("visibilitychange",refresh);};
 },[active,session?.operatorRecordingEnabled,recording?.id,expired]);
 async function changeRecording(action){
   if(request.current||!session?.operatorRecordingEnabled||Date.now()>=expiry.current)return;
   if(action==="prepare"&&(recording||reading.current||check!=="idle"))return;
   if(action==="close"&&!recording?.id)return;
   cancelRead();
   const controller=new AbortController();
   request.current=controller;requested.current=true;setBusy(true);setMessage("");setCheck("reading");
   const timer=setTimeout(()=>controller.abort(),10000);
   try{
     const body=action==="prepare"?{pin,caseAction:action,nonce:caseNonce.current??=crypto.randomUUID()}:{pin,caseAction:action,caseId:recording.id};
     const r=await fetch(API+"/api/admin/rehearsal-menu",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify(body),cache:"no-store",signal:controller.signal});
     if(!r.ok)throw Error(String(r.status));
     const data=await r.json();
     if(request.current!==controller||controller.signal.aborted)throw Error();
     if(!data?.operatorRecordingEnabled||!Number.isFinite(data.remainingMs)||!data.enabled||
        (action==="prepare"&&!data.operatorRecording?.id))throw Error();
     caseNonce.current=null;
     apply({...data,remainingMs:Math.max(0,Math.min(data.remainingMs,expiry.current-Date.now()))});
     setMessage(action==="prepare"?"녹화 허용 요청이 처리됐습니다.":"녹화 종료 요청이 처리됐습니다. 기존 비용 기록은 유지됩니다.");
   }catch(e){
     if(request.current===controller){setCheck("unknown");setMessage(e.message==="401"?"관리자 화면에 다시 로그인해 주세요.":"요청 결과를 확인해 주세요.");}
     return;
   }finally{
     clearTimeout(timer);
     if(request.current===controller){request.current=null;setBusy(false);}
   }
   await refreshRecording();
 }
 const display=[Math.floor(seconds/60),seconds%60].map(value=>String(value).padStart(2,"0")).join(":");
 const quiet=Boolean(session&&!active&&(!session.enabled||session.customerFacePreview)); const panel=<section className={quiet?"admin-test-idle":"admin-card admin-test-status"} aria-label="직원 시험 상태">
   {!quiet&&<h2>직원 시험 상태</h2>}

   {!quiet&&<p><span role="status">{active?"시험 진행 중":!session?(sessionLoad==="unknown"?"시험 상태 확인 필요":"시험 상태 확인 중"):"시험 시간이 종료됨 · 상태 확인 필요"}</span>{active&&<span> · 남은 시간 {display}</span>}</p>}
   {active&&!session?.operatorRecordingEnabled&&session?.staffFaceScoped&&session?.faceReady===false&&<p>현재 관상 분석은 준비되지 않았습니다.</p>}
   {active&&<button type="button" disabled={busy} onClick={()=>change(false)}>테스트 종료</button>}<details className="admin-fold admin-development"><summary>{quiet?(session.customerFacePreview?"직원 시험 · 고객 미리보기":"직원 시험 · 테스트 꺼짐"):"개발/검수 전용 시험 설정"}</summary><p>관리자 테스트 전용 · 카드 결제 없음 · 시작 후 30분</p><button type="button" disabled={busy||active} onClick={()=>change(true)}>실제 AI 분석 시작</button>
   {!active&&session?.staffFaceScoped&&!session.customerFacePreview&&Date.now()>=Date.parse("2026-12-29T21:45:54+09:00")&&Date.now()<Date.parse("2026-12-30T00:00:00+09:00")&&<button type="button" disabled={busy} onClick={()=>change(true,true)}>이번 기기 야간 시험 1회 시작 · 최대 12시간 · 사진 제외 · 16종 조합 · 총 3만원 이내</button>}
   {active&&session?.nightActive&&<button type="button" disabled={busy} onClick={armRecheck}>필요한 재검수 1회 허용 · 같은 조합당 1회</button>}

   {active&&session?.staffFaceScoped&&!session?.customerFacePreview&&(trialView?
    <div><pre style={{whiteSpace:"pre-wrap"}}>{JSON.stringify(trialView.detail,null,2)}</pre><button type="button" onClick={()=>setTrialView(null)}>닫고 삭제</button></div>:
    <button type="button" disabled={busy} onClick={readTrial}>가상 신년 실패 진단 한 번 보기 · 60초 후 닫힘</button>)}
   {active&&session?.operatorRecordingEnabled&&<fieldset><legend>관상 녹화 1건 허용</legend><p>추정 최대 3,200원 (분석·음성 2,200원, 선택 사진 변환 1,000원). 카드 결제는 없으며 준비 버튼만으로 외부 API를 호출하지 않습니다.</p><p role="status">{faceStatus}</p><button type="button" disabled={busy} onClick={refreshRecording}>관상 상태 다시 확인</button>{recording?<><p>추가 녹화는 종료 후 새로 준비해야 합니다. 키오스크에서 별도 사진 동의가 필요합니다.</p><button type="button" disabled={busy} onClick={()=>changeRecording("close")}>이번 관상 녹화 종료</button></>:check!=="idle"?null:<button type="button" disabled={busy} onClick={()=>changeRecording("prepare")}>관상 녹화 1건 준비</button>}</fieldset>}
   </details>{message&&(!quiet||!idleTarget)&&<p role="status">{message}</p>}
 </section>; return quiet&&idleTarget?<>{createPortal(panel,idleTarget)}{message&&<p className="admin-test-notice" role="status">{message}</p>}</>:panel;
}

function PremiumLiveUsage(){
  const read=()=>{try{return JSON.parse(localStorage.getItem(premiumMetricsKey));}catch{return null;}};
  const [usage,setUsage]=useState(read);
  useEffect(()=>{
    const update=event=>{if(event.key===premiumMetricsKey||event.key===null)setUsage(read());};
    window.addEventListener("storage",update);
    return()=>window.removeEventListener("storage",update);
  },[]);
  const tokens=value=>value==null?"확인 불가":value.toLocaleString("ko-KR");
  const seconds=value=>value==null?"확인 불가":(value/1000).toFixed(2)+"초";
  return <div className="app"><main className="box">
    <h2>프리미엄 로컬 실상담 측정값</h2>
    {!usage?<p role="status">이 브라우저에서 완료된 실상담이 없습니다.</p>:<dl>
      <dt>실제 응답 모델</dt><dd>{usage.model??"확인 불가"}</dd>
      <dt>서버 생성 시간</dt><dd>{seconds(usage.elapsedMs)}</dd>
      <dt>브라우저 요청부터 완료</dt><dd>{seconds(usage.requestMs)}</dd>
      <dt>입력 토큰 · 캐시 토큰</dt><dd>{tokens(usage.input)} · {tokens(usage.cached)}</dd>
      <dt>출력 토큰</dt><dd>{tokens(usage.output)}</dd>
      <dt>사용량 기반 추정 원가</dt><dd>{usage.estimatedUsd==null?"확인 불가":"USD "+usage.estimatedUsd.toFixed(6)}</dd>
      {usage.unknownBilledAttempts>0&&<><dt>과금 미확인 요청</dt><dd>{usage.unknownBilledAttempts}건 · 추정 원가에 미포함</dd></>}
    </dl>}
    <a href={premiumLivePath}>프리미엄 실상담 테스트로</a>
  </main></div>;
}
const root=createRoot(document.getElementById("root"));
if(location.pathname==="/kiosk-demo"||(import.meta.env.DEV&&location.pathname==="/preview/annual-theater")){
  void import("./annual-theater-preview.jsx").then(({default:Preview})=>root.render(<Preview/>));
}else if(location.pathname==="/keepsake-preview"){
  void import("./keepsake-offer.jsx").then(({default:Example})=>root.render(<Example/>));
}else if(/^\/field-check(?:\/(?:face|palm|saju|tarot|couple|premium|annual))?$/u.test(location.pathname)){
  void import("./field-check.jsx").then(({default:FieldCheck})=>root.render(<FieldCheck renderText={props=><App {...props}/>}/>));
}else if(location.pathname==="/operations"){
  void import("./operations").then(({Operations})=>root.render(<Operations/>));
}else if(!REHEARSAL&&PAYMENT_TEST_MODE&&location.pathname===premiumLivePath){
  root.render(<App initialScreen="input" livePremium/>);
}else if(!REHEARSAL&&PAYMENT_TEST_MODE&&location.pathname===premiumLivePath+"/usage"){
  root.render(<PremiumLiveUsage/>);
}else if(!REHEARSAL&&PAYMENT_TEST_MODE&&/^\/preview\/(?:products|(?:saju|tarot|couple|premium|annual)(?:\/(?:input|result|detail))?|(?:face|palm)(?:\/(?:pay|capture|result|detail|live))?)$/u.test(location.pathname)){
  void import("./photo-preview.jsx").then(({default:PhotoPreview})=>root.render(<PhotoPreview renderText={props=><App key={props.preview.product[0]+props.initialScreen+props.preview.mobile} {...props}/>}/>));
}else if(import.meta.env.DEV&&location.pathname==="/preview/wish-seal"){
  void import("./wish-seal").then(({WishSealPreview})=>root.render(<WishSealPreview/>));
}else if(!REHEARSAL&&PAYMENT_TEST_MODE&&new URLSearchParams(location.search).get("tarot-card-review")==="1"){
  void import("./tarot-card-review").then(({default:Review})=>root.render(<Review/>));
}else if(!REHEARSAL&&PAYMENT_TEST_MODE&&location.pathname==="/preview/lobby")root.render(<App initialScreen="home"/>);
else if(!REHEARSAL&&PAYMENT_TEST_MODE&&location.pathname==="/preview/attract")root.render(<App posterOnly={new URLSearchParams(location.search).get("poster")==="1"}/>);
else root.render(<KioskScreenBoundary><App/></KioskScreenBoundary>);
