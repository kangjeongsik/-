import {readingBinding} from "../src/reading-continuity.js";
import {AsyncLocalStorage} from "node:async_hooks";
import {snapshot,accountNight,armNight} from "./night-cap.js";
const nightScope=new AsyncLocalStorage();
import {nightWindow} from "./night-window.js";
import {installMediaImporter,postgresMediaImporter} from "./keepsake-media-import.js";
import {installKeepsakeDelivery,postgresDeliveryStore} from "./keepsake-delivery.js";
import {inspectKeepsakeDeliveryReadiness,keepsakeDeliveryPolicy} from "./keepsake-delivery-readiness.js";
import {createEcbFxStore,checkDailyEcb,nextEcbCheck,newEcbReferenceEstimate,source as ecbAbout} from "./ecb-reference.mjs";
import {createFxStore,fxSelection,fxSource,refreshDailyFx,recordProviderVoice,slotFor} from "./hq-cost-fx.mjs";
import {benchmarkKey,benchmarkEnds,benchmarkPolicy} from "../src/operator-benchmark-policy.js";
import {customerFaceAdvisor,faceAdvisors} from "../src/face-advisors.js";
import {createVoiceMetadataCheck,paidVoiceConfigured} from "./paid-voice-readiness.js";
import {facePhotoGatePassed} from "../src/face-age-gate.js";
import {faceRetakeDetails} from "../src/face-analysis-status.js";
import {createLiveTarot} from "./tarot-live.js";
import {tarotOpusRequested,tarotOpusPaymentReady,tarotOpusAtPayment,tarotOpusForOrder,tarotOpusModel,tarotOpusPolicy,tarotOpusMaxInput,tarotStaffMaxOutput,tarotStaffOrderReserve,tarotStaffConfigured,createOpusTarotReport,markTarotOpusDelivered} from "./tarot-opus-production.js";
import {newTarotReceipt,projectTarotPublic,tarotLiveEdition,tarotLivePolicy,tarotReceiptLimits,tarotShareKeys,tarotStarter} from "./tarot-release.js";
import express from "express";
import {makeFaceTransform} from "./face-transform.js";
import {staffFaceContinuingConfig} from "./staff-face-continuing.js";
import {staffFaceTransformConfig} from "./staff-face-transform-config.js";
import {singleFaceEditConfig,singleFaceEditChoice,singleFaceEditReady} from "./staff-face-one-edit.js";
import {authorizeRecording,claimRecording,closeRecording,withRecordingLedger,currentRecording,recordingRollup,recordingView} from "./staff-face-operator-recording.mjs";
import {acceptsCustomerFaceKey,customerFaceOnly,ownerFaceBudget} from "./customer-face-preview.js";
import fs from "fs";import path from "path";import OpenAI from "openai";
import pg from "pg";
import {createHash, randomBytes} from "node:crypto";
import {isIP} from "node:net";
import {networkInterfaces} from "node:os";
import {fileURLToPath} from "node:url";
import {calculateSaju} from "./saju.js";
import {validWishSealPrice} from "../src/wish-seal-data.js";
import {createCertificate} from "./couple.js";
import {ownerOverview,updateLead,recordSettlement,recordRefund,scheduleSettlement,projectSettlementAdjustments,commissionPayment,productCostOverview,validationCostSamples,modelComparisonSample} from "./operations.js";
import {operationsAuth} from "./operations-auth.js";
import {ownerKioskQuery} from "./owner-kiosk-query.js";
import {installRemoteOwnerWeb,remoteOwnerService} from "./owner-web-live.js";
import {installRemoteOwnerReadOnly} from "./owner-web-view.js";
import {appendOwnerCostPolicy} from "./owner-cost-preview.js";
import {enforceOwnerPayout} from "./owner-payout-interlock.js";
import {operationsTransport,renderIngressVerifier} from "./operations-ingress.js";
import {editDirectory,editOperationsCatalog} from "./operations-settings.js";
import {publicMirrorFields} from "./face-mirror-reading.js";
import {photoOutputLimit,photoImageBounds,photoReportVersion} from "../src/photo-culture.js";
import {composePhotoConsultation} from "../src/photo-consultation.js";
import {createPhotoReport,photoInput,photoImageMetrics} from "./photo-report.js";
import {faceOpusModel,faceOpusPolicy,faceOpusRequested,faceOpusConfigured,faceOpusAtPayment,faceOpusForOrder,faceOpusVisionConfig,faceOpusStaffActive,faceOpusVoiceBudgetReady,createOpusFaceReport} from "./face-opus-production.js";
import {staffFaceBomiConfig,staffFaceRecordingVoiceCap} from "./staff-face-bomi.js";
import {singleOpusFaceRecordingRequested,singleOpusFaceRecordingReady,singleOpusFaceCampaign,singleOpusBomiCampaign,mergeRecordingLedger,recordingLedgerStatus} from "./staff-face-opus-recording.js";
import {createFaceVoiceService,sendFaceVoiceError} from "./face-voice.js";
import {createBomisoriVoice,staffBomisoriPlan} from "./bomisori-voice.js";
import {staffRecordingPolicy,staffRecordingPolicyReady,staffTextReservation} from "./staff-recording-policy.js";
import {allFiveOpusRequired,requiresOpusNewReceipt,newOpusSnapshotReady} from "./all-opus-required.js";
import {paidBillingEnabled,paidBillingPolicy,verifiedPaidBilling,prospectivePaidBilling} from "./paid-billing-policy.js";
import {faceAdvisorId} from "../src/face-advisors.js";
import {admitStaffFace,staffFaceActive,staffFaceConfig,staffFaceHasCapacity,staffFacePolicy} from "./staff-face-qa.js";
import {rehearsalSessions,rehearsalOrder,rehearsalTrialMs,rehearsalBudget} from "./rehearsal-live.js";
import {beginTestTransaction,finishTestTransaction,testTransactions,noteTestVoice,noteTestProviderVoice,pinStaffModelRoute} from "./rehearsal-transactions.js";
import {attachRenderField} from "./render-field.js";
import {palmWriterModel,writePalmConsultation} from "./palm-writer.js";
import {portraitConfig,portraitSaleReservation,makeLocalPortraitReservations,startKioskPortrait,portraitWithoutHoldingReport,PORTRAIT_ATTEMPT,portraitOutputEstimateUsd} from "./face-portrait-live.js";
import {aiPrices,visionPrices,budgetError,guardedProvider,usec,reconcilePhotoAlias} from "./ai-budget.js";
import {confirmPayment,paymentReadiness} from "./payment.js";
import {validEquipmentSnapshot} from "../src/equipment-status.js";
import {localProductModels,orderReportModel,premiumReportModel,premiumStarterModel,premiumHybridPolicy,usePremiumHybrid,resolveReportModel} from "./model-policy.js";
import {prepareReport, createReport, demoReport, reportModels, reportModelRates, reportProductKeys, reportFailure, withProviderSlot} from "./report.js";
import {premiumOpusModel,premiumOpusOrderReserve,premiumOpusMaxInput,premiumOpusMaxOutput,premiumOpusPolicy,premiumOpusRequested,premiumOpusConfigured,premiumOpusAtPayment,premiumOpusPaymentReady,premiumOpusForOrder,createOpusPremiumReport,reserveStaffPremiumOpus} from "./premium-opus-production.js";
import {coupleOpusModel,coupleOpusOrderReserve,coupleOpusPolicy,coupleOpusRequested,coupleOpusConfigured,coupleOpusAtPayment,coupleOpusPaymentReady,coupleOpusForOrder,createOpusCoupleReport,reserveStaffCoupleOpus} from "./couple-opus-production.js";
import {annualOpusModel,annualOpusPolicy,annualOpusOrderReserve,annualOpusMaxInput,annualOpusMaxOutput,annualOpusRequested,annualOpusConfigured,annualOpusStatus,annualOpusPaymentReady,annualOpusAtPayment,annualOpusForOrder,createOpusAnnualReport} from "./annual-opus-production.js";
import {annualSonnetModel,annualSonnetOrderReserve,annualSonnetMaxInput,annualSonnetMaxOutput,annualSonnetRequested,annualSonnetConfigured,annualSonnetAtPayment,annualSonnetPaymentReady,annualSonnetForOrder,createSonnetAnnualReport,annualSonnetPolicy} from "./annual-sonnet-production.js";
import {premiumSpokenFlowVersion} from "./premium-spoken-flow.js";
import {optimizedPremiumPreview} from "./premium-cost-preview.js";
import {narrationScript,resultVoice,synthesizeNarration} from "./result-narration.js";
import {paidSajuReview,sajuWordingVersion} from "./reading-quality-review.js";
import {shareOrigin, reportRetentionDays, resultExpiry, stampResult, cleanResults, withoutPhotoOriginal, createLocalResultCache} from "./report-sharing.js";
import {admitForeignQa,assertForeignQaBaseline,foreignQaConfig,foreignQaPolicy,foreignQaReadingPolicy,foreignQaLocalizer,qaLocale,qaRequest,reserveForeignQaAudio,syntheticForeignInput} from "./foreign-qa-narration.js";
import {createFixedVoicePackService,elevenFixedBatchProvider,elevenFixedProvider} from "./fixed-narration-service.js";
const {version}=JSON.parse(fs.readFileSync(new URL("../package.json",import.meta.url),"utf8"));
const app=express();
// Non-public routes must not appear in search results; this is not access control.
app.use((q,s,next)=>{
 const isPublicPath=q.path==="/"||q.path==="/robots.txt"||q.path==="/sitemap.xml"||
    q.path.startsWith("/assets/")||q.path.startsWith("/fortune-art/");
 const resultQuery=q.path==="/"&&new URLSearchParams(q.originalUrl.slice(q.originalUrl.indexOf("?")+1)).has("result");
 if(!isPublicPath||resultQuery)
   s.set("X-Robots-Tag","noindex, nofollow");
 next();
});
// Private QR posters must never inherit wildcard CORS or public report caching.
app.use("/api/face-transform",(q,s,next)=>faceTransform.router(q,s,next));
const standardJson=express.json(),facePortraitJson=express.json({limit:"640kb"});
app.use((q,s,next)=>((q.method==="POST"&&q.path==="/api/report"&&(q.get("x-fortune-face-portrait")==="1"||q.get("x-fortune-photo-consent")==="manual"&&publicPrelaunch&&faceTrialSession(q)&&rehearsalOrigin(q)))?facePortraitJson:standardJson)(q,s,next));
app.use((req,res,next)=>{res.setHeader("Access-Control-Allow-Origin","*");res.setHeader("Access-Control-Allow-Headers","Content-Type, X-Fortune-Face-Portrait");res.setHeader("Access-Control-Allow-Methods","GET,POST,OPTIONS");if(req.method==="OPTIONS")return res.sendStatus(204);next()});
const ai=process.env.OPENAI_API_KEY?new OpenAI({apiKey:process.env.OPENAI_API_KEY}):null;
const localReports=process.argv.includes("--local-reports");
const customerValidation=!localReports&&isCustomerValidation(process.env.VITE_FORTUNE_SITE_MODE);
const publicPrelaunch=!localReports&&isPublicPrelaunch(process.env.RENDER_EXTERNAL_HOSTNAME,process.env.VITE_FORTUNE_SITE_MODE);
let configuredShareOrigin=localReports?null:shareOrigin(process.env.FORTUNE_SHARE_ORIGIN);
let shareStatus;
const localResultCache=createLocalResultCache(),renderFieldCache=createLocalResultCache();
const reportModel=(settings,kind)=>resolveReportModel(settings,kind,{local:localReports,environment:process.env.OPENAI_MODEL});
const getPin=()=>process.env.ADMIN_PIN||null;
const validPin=p=>Boolean(getPin())&&String(p)===String(getPin());


// V25.9.21 Interpretation Engine V2: deterministic evidence packs are supplied to AI
// so each reading starts from card/saju-specific signals instead of generic prose.
const MAJOR_V2={
"바보":"경험보다 가능성을 먼저 보는 카드. 생활장면: 계획을 완성하기 전에 먼저 움직임, 새 관계·새 일의 첫 신호에 마음이 빨리 열림. 역방향은 시작 충동과 현실 점검의 엇박자.",
"마법사":"이미 가진 수단을 조합해 먼저 시도하는 카드. 생활장면: 연락 문구·도구·정보를 직접 정리해 판을 만듦. 역방향은 말과 실행의 간격, 보여주기와 실제 준비의 차이.",
"여사제":"말보다 미묘한 신호와 침묵을 읽는 카드. 생활장면: 답장 속도·말투·눈치·분위기를 반복 해석하고 확신 전까지 속마음을 보류함. 역방향은 직관과 불안의 혼동, 너무 많은 의미 부여.",
"여제":"돌봄·편안함·성장을 키우는 카드. 생활장면: 상대를 챙기고 분위기를 좋게 만드는 행동, 시간·돈·정성을 쓰며 관계를 키움. 역방향은 과잉 돌봄·인정 욕구·자기 몫 소진.",
"황제":"경계·질서·책임을 세우는 카드. 생활장면: 일정·기준·역할을 명확히 하고 애매함을 오래 두지 않음. 역방향은 통제 과잉 또는 기준은 강한데 실행 구조가 흔들림.",
"교황":"검증된 방식·약속·가치관을 중시하는 카드. 생활장면: 주변 조언이나 관계의 공식성, 절차와 예의를 확인함. 역방향은 남의 기준과 내 기준의 충돌.",
"연인":"끌림만이 아니라 가치가 걸린 선택의 카드. 생활장면: 관계를 택하면 다른 가능성을 내려놓아야 하는 순간, 말과 행동의 일치 확인. 역방향은 끌림과 선택의 불일치.",
"전차":"방향을 정한 뒤 속도를 붙이는 카드. 생활장면: 목표를 정하면 연락·실행을 연달아 밀어붙임. 역방향은 속도는 있는데 방향 합의가 부족하거나 제동이 걸림.",
"힘":"세게 밀기보다 감정을 다루는 힘의 카드. 생활장면: 화나도 바로 터뜨리지 않고 말의 수위를 조절함. 역방향은 참는 힘이 소진되어 사소한 신호에도 흔들림.",
"은둔자":"외부 답보다 혼자 검토해 자기 답을 찾는 카드. 생활장면: 연락을 줄이고 혼자 정리, 자료·기억을 다시 살핌. 역방향은 성찰이 고립이나 과도한 생각으로 길어짐.",
"운명의 수레바퀴":"내 통제 밖의 타이밍과 변화가 개입하는 카드. 생활장면: 예상 밖 연락·일정변경·우연한 기회에 계획을 조정. 역방향은 같은 패턴 반복과 타이밍 지연.",
"정의":"감정보다 사실·균형·책임을 대조하는 카드. 생활장면: 누가 무엇을 했는지, 조건이 공평한지 따져봄. 역방향은 판단 기준이 흔들리거나 한쪽 정보에 치우침.",
"매달린 사람":"당장 결론보다 멈춰 다른 각도를 보는 카드. 생활장면: 행동을 보류하고 상대·상황을 관찰. 역방향은 기다림이 의미 있는 보류가 아니라 정체로 변함.",
"죽음":"낡은 방식의 종료와 전환 카드. 생활장면: 계속 끌던 관계·습관·계획을 같은 방식으로 유지하지 않기로 함. 역방향은 끝낼 것을 붙잡아 전환이 늦어짐.",
"절제":"속도·감정·생활 리듬을 섞어 맞추는 카드. 생활장면: 한 번에 결론내기보다 연락·거리·일정을 조금씩 조율. 역방향은 리듬 차이가 커져 과하거나 부족해짐.",
"악마":"알면서도 반복하는 끌림·집착·보상의 카드. 생활장면: 확인하지 않으려 해도 메시지·가격·반응을 다시 확인, 끊겠다고 해도 같은 패턴 복귀. 역방향은 그 고리를 알아차리고 거리두기 시작.",
"탑":"유지하던 전제가 깨져 재정비하는 카드. 생활장면: 예상 밖 말·사실·변경으로 기존 계획을 다시 짬. 역방향은 이미 균열을 느끼지만 큰 충돌을 피하려 버팀.",
"별":"상처 뒤 다시 기대를 세우는 카드. 생활장면: 당장 결과보다 가능성을 믿고 천천히 공개·회복. 역방향은 희망은 있지만 비교·실망 때문에 자신감이 흔들림.",
"달":"정보가 부족한데 감정과 상상이 빈칸을 채우는 카드. 생활장면: 답장·표정 하나에 여러 해석을 붙임. 역방향은 안개가 걷히며 사실과 추측을 분리하기 시작.",
"태양":"숨기기보다 드러내고 확인하는 카드. 생활장면: 말이 직접적이고 함께 있을 때 반응이 분명해짐. 역방향은 좋은 흐름은 있으나 기대만큼 선명하지 않거나 과한 낙관.",
"심판":"미뤄둔 답을 다시 불러 최종 판단하는 카드. 생활장면: 과거 대화·결정을 재검토하고 이제는 답을 내리려 함. 역방향은 결론을 알면서도 자기 판단을 믿지 못해 미룸.",
"세계":"한 사이클을 완성하고 다음 단계로 넘어가는 카드. 생활장면: 마무리·공식화·완결 후 새 단계 준비. 역방향은 거의 끝났지만 마지막 확인이나 마감이 남음."
};
const SUIT_V2={
"완드":"행동·속도·욕구·경쟁. 생활에서는 먼저 연락하기, 시작하기, 밀어붙이기, 일정과 추진력으로 드러남.",
"컵":"감정·관계·교감·기대. 생활에서는 말투와 반응, 서운함, 친밀감, 감정 확인으로 드러남.",
"소드":"생각·말·판단·갈등. 생활에서는 메시지 문구, 반복 검토, 사실 확인, 결론과 대화 방식으로 드러남.",
"펜타클":"돈·시간·몸·현실 조건. 생활에서는 가격·일정·지속가능성·실제 행동과 약속 이행으로 드러남."
};
const RANK_V2={"에이스":"씨앗·첫 행동","2":"두 선택·균형","3":"확장·협업·초기 결과","4":"유지·고정·보호","5":"마찰·부족·경쟁","6":"조정·회복·주고받음","7":"점검·버팀·전략","8":"반복·속도·숙련","9":"누적·마지막 부담·자립","10":"완결·과부하·결과","페이지":"호기심·메시지·초기 학습","기사":"행동 방식·추진","퀸":"내면화된 성숙한 방식","킹":"통제·책임·결정"};
function tarotEvidence(card,reversed){
 const c=String(card||""); if(MAJOR_V2[c]) return `${MAJOR_V2[c]} ${reversed?"이번에는 역방향의 지연·과잉·내적 충돌을 우선한다.":"이번에는 정방향의 건설적 표현을 우선한다."}`;
 const suit=Object.keys(SUIT_V2).find(x=>c.includes(x)); const rank=Object.keys(RANK_V2).find(x=>c.includes(x));
 return `${suit?SUIT_V2[suit]:"카드의 고유 상징을 우선한다."} ${rank?`숫자/인물 단계: ${RANK_V2[rank]}.`:""} ${reversed?"역방향이므로 막힘·과잉·내면화·지연 중 질문에 맞는 축을 선택한다.":"정방향이므로 자연스러운 발현과 진행을 우선한다."}`;
}
const ELEMENT_BEHAVIOR={목:"시작·확장·관계망을 넓히려는 힘",화:"표현·속도·가시성과 즉각 반응",토:"유지·책임·현실 점검과 버티는 힘",금:"기준·정리·선택과 경계 설정",수:"관찰·정보·유연성·속생각"};
const GOD_BEHAVIOR={비견:"내 기준과 독립성, 직접 책임지려는 성향",겁재:"경쟁·속도·주도권과 사람 사이 자원 배분",식신:"꾸준한 생산·생활 감각·내 방식의 표현",상관:"직설·개선 욕구·틀을 바꾸려는 표현",편재:"기회 포착·외부 활동·돈과 사람의 빠른 회전",정재:"계획적 관리·예측 가능한 수입지출·책임",편관:"압박 속 실행·책임·긴장과 자기통제",정관:"규칙·신뢰·역할·공식적인 책임",편인:"직관·독특한 관점·혼자 깊게 파고듦",정인:"확인·학습·보호·충분히 이해한 뒤 움직임"};
function sajuEvidence(saju){
 const counts=saju?.counts||{}; const sorted=Object.entries(counts).sort((a,b)=>b[1]-a[1]);
 const top=sorted.slice(0,2).map(([e,n])=>`${e} ${n}: ${ELEMENT_BEHAVIOR[e]||""}`).join(" / ");
 const low=sorted.filter(([,n])=>n===0).map(([e])=>`${e}: ${ELEMENT_BEHAVIOR[e]||""}`).join(" / ");
 const gods=[]; for(const t of saju?.tenGods||[]){if(t?.stem&&t.stem!=="일간")gods.push(t.stem); for(const b of t?.branch||[]) if(b?.god)gods.push(b.god)}
 const freq={}; gods.forEach(g=>freq[g]=(freq[g]||0)+1); const topGods=Object.entries(freq).sort((a,b)=>b[1]-a[1]).slice(0,4).map(([g,n])=>`${g}(${n}): ${GOD_BEHAVIOR[g]||"전통적 역할 신호"}`).join(" / ");
 const luck=saju?.luck?.periods||[]; const now=new Date().getFullYear(); const current=luck.find(x=>x.startYear<=now&&x.endYear>=now); const next=luck.find(x=>x.startYear>now);
 return `일간 ${saju?.dayMaster||"미상"}(${saju?.dayElement||""}). 오행에서 상대적으로 두드러진 축: ${top||"자료 부족"}. 비어 있거나 낮은 축은 결핍 단정이 아니라 의식적으로 보완하는 영역으로만 해석: ${low||"없음"}. 반복 십성 신호: ${topGods||"자료 부족"}. 현재 대운: ${current?`${current.ganZhi} ${current.startYear}-${current.endYear}`:"자료 없음"}; 다음 대운: ${next?`${next.ganZhi} ${next.startYear}-${next.endYear}`:"자료 없음"}. 이 팩은 전통 명리의 해석 보조 신호이며 성격·미래의 과학적 측정값이 아니다.`;
}

import {isAvailableFaceFinaleMode,publicFaceFinaleMode} from "../src/face-finale-mode.js";
const defaultSettings={faceFinaleMode:"off",storeName:"오늘의 운세",idleSeconds:120,prices:Object.fromEntries(products.map(item=>[item.key,item.price])),paymentProvider:"mock",resultRetentionDays:30,autoCleanup:true};
const configuredStore=kioskId(process.env.FORTUNE_STORE_ID)??"default";
const configuredDevice=kioskId(process.env.FORTUNE_DEVICE_ID)??"default";
let lastDeviceContact=null;
const saleDay=()=>new Intl.DateTimeFormat("en-CA",{timeZone:"Asia/Seoul",dateStyle:"short"}).format(new Date());
const usePg=Boolean(process.env.DATABASE_URL);
const pool=usePg?new pg.Pool({connectionString:process.env.DATABASE_URL,max:5,connectionTimeoutMillis:10000}):null;
let keepsakeDeliveryReadiness={ready:false,count:0};
const keepsakePolicy=()=>keepsakeDeliveryPolicy({hasStorage:Boolean(pool),localReports,publicPrelaunch,deliveryEnabled:process.env.FORTUNE_KEEPSAKE_DELIVERY_ENABLED==="1",importEnabled:process.env.FORTUNE_KEEPSAKE_MEDIA_IMPORT_ENABLED==="1"});
const isolatedDir=localReports&&!usePg&&process.env.FORTUNE_LOCAL_DATA_DIR?path.resolve(process.env.FORTUNE_LOCAL_DATA_DIR):null;
const operationsFixture=Boolean(isolatedDir&&process.env.FORTUNE_OPERATIONS_FIXTURE==="1");
const fieldCheck=operationsFixture&&process.env.FORTUNE_ENABLE_FIELD_CHECK==="1"&&!process.env.RENDER;
if(isolatedDir)fs.mkdirSync(isolatedDir,{recursive:true});
const filePath=name=>path.resolve(isolatedDir??"server",name+".json");
const defaults={settings:defaultSettings,rehearsalMenu:null,sales:[],results:{},leads:{},deviceStatus:{},aiBudget:{},rehearsalAiBudget:{},staffFaceAiBudget:{},staffFaceBomiBudget:{},staffFaceContinuingAiBudget:{},staffFaceContinuingBomiBudget:{},staffFaceOpusRecordingAiBudget:{},staffFaceOpusRecordingBomiBudget:{},staffFaceOpusRecordingEditBudget:{},staffFaceOperatorCases:{},staffFaceTransformBudget:{},staffFaceContinuingTransformBudget:{},tarotRehearsalVoiceBudget:{},operationsAuth:{},remoteOwnerWeb:{},ownerCostPolicyV2:{},photoAudits:{},costFxEcos:{},costFxEcbReference:{}};
let operators={};
try{operators=JSON.parse(process.env.FORTUNE_OPERATORS_JSON??"{}")??{};}
catch{console.error("[OPERATIONS] invalid role configuration");}
const clone=x=>JSON.parse(JSON.stringify(x));
async function getData(name){
 if(pool){const r=await pool.query("SELECT value FROM kiosk_data WHERE name=$1",[name]);return r.rows.length?r.rows[0].value:clone(defaults[name]);}
 const f=filePath(name);return fs.existsSync(f)?JSON.parse(fs.readFileSync(f,"utf8")):clone(defaults[name]);
}
async function putData(name,value){
 if(pool){await pool.query("INSERT INTO kiosk_data(name,value) VALUES($1,$2::jsonb) ON CONFLICT(name) DO UPDATE SET value=EXCLUDED.value",[name,JSON.stringify(value)]);return;}
 const destination=filePath(name), temporary=destination+"."+randomBytes(8).toString("hex")+".tmp";
 fs.writeFileSync(temporary,JSON.stringify(value,null,2),{mode:0o600});
 // Local Windows readers and file scanners can briefly lock the replacement target.
 for(const delay of [20,60,140,300,0]){
  try{fs.renameSync(temporary,destination);return;}
  catch(error){
   if(!delay||!["EPERM","EACCES","EBUSY"].includes(error.code)){
    try{fs.unlinkSync(temporary);}catch{}
    throw error;
   }
   await new Promise(resolve=>setTimeout(resolve,delay));
  }
 }
}
const read=()=>getData("results"),save=d=>putData("results",d);
const readSettings=()=>fieldCheck?getData("settings").then(settings=>({...settings,resultRetentionDays:1})):getData("settings"),writeSettings=d=>putData("settings",d);
const readSales=()=>getData("sales"),writeSales=d=>putData("sales",d);
function asyncRoute(fn){return (req,res,next)=>Promise.resolve().then(()=>fn(req,res,next)).catch(next)}
let budgetWrites=Promise.resolve();
function budgetTransaction(work,field=false){
 if(field&&!pool)throw budgetError("ai_budget_unconfigured");
 if(pool)return (async()=>{
   const client=await pool.connect();
   try{
     await client.query("BEGIN");
     await client.query("SELECT pg_advisory_xact_lock($1)",[field==="tarotVoice"?270052:field==="tarotRehearsalVoice"?270053:field==="rehearsal"?270034:field==="staffFace"?270055:field==="staffFaceBomi"?270056:field==="staffFaceContinuing"?270058:field==="staffFaceContinuingBomi"?270059:field==="staffFaceOpusRecording"?270063:field==="staffFaceOpusRecordingBomi"?270064:field==="staffFaceOpusRecordingEdit"?270065:field==="staffFaceOperatorCases"?270066:field==="staffFaceTransform"?270057:field==="staffFaceContinuingTransform"?270060:field?270027:270014]);
     const name=field==="tarotVoice"?"tarotVoiceBudget":field==="tarotRehearsalVoice"?"tarotRehearsalVoiceBudget":field==="rehearsal"?"rehearsalAiBudget":field==="staffFace"?"staffFaceAiBudget":field==="staffFaceBomi"?"staffFaceBomiBudget":field==="staffFaceContinuing"?"staffFaceContinuingAiBudget":field==="staffFaceContinuingBomi"?"staffFaceContinuingBomiBudget":field==="staffFaceOpusRecording"?"staffFaceOpusRecordingAiBudget":field==="staffFaceOpusRecordingBomi"?"staffFaceOpusRecordingBomiBudget":field==="staffFaceOpusRecordingEdit"?"staffFaceOpusRecordingEditBudget":field==="staffFaceOperatorCases"?"staffFaceOperatorCases":field==="staffFaceTransform"?"staffFaceTransformBudget":field==="staffFaceContinuingTransform"?"staffFaceContinuingTransformBudget":field?"renderFieldAiBudget":"aiBudget";
     const {rows}=await client.query("SELECT value FROM kiosk_data WHERE name=$1",[name]);
     const ledger=rows[0]?.value??{};
     const ctx=nightScope.getStore(),before=ctx&&snapshot(ledger);
     const result=work(ledger);
     if(ctx)await accountNight(client,ctx,before,ledger,foreignQa);
     await client.query("INSERT INTO kiosk_data(name,value) VALUES($1,$2::jsonb) ON CONFLICT(name) DO UPDATE SET value=EXCLUDED.value",[name,JSON.stringify(ledger)]);
     await client.query("COMMIT");return result;
   }catch(error){await client.query("ROLLBACK");throw error;}
   finally{client.release();}
 })();
 const queued=budgetWrites.then(async()=>{
   const name=filePath("aiBudget")+".reserve-lock";
   let descriptor;
   for(let i=0;i<100;i++){
     try{descriptor=fs.openSync(name,"wx");break;}
     catch(error){if(error.code!=="EEXIST")throw error;}
     await new Promise(resolve=>setTimeout(resolve,25));
   }
   if(descriptor===undefined)throw budgetError("ai_budget_reservation_conflict");
   try{
     const ledger=await getData("aiBudget");
     const result=work(ledger);
     await putData("aiBudget",ledger);
     return result;
   }finally{fs.closeSync(descriptor);fs.unlinkSync(name);}
 });
 budgetWrites=queued.catch(()=>{});
 return queued;
}
function reportPolicy(settings,kind,orderId,dev){
 const config=settings.aiBudgetByProduct?.[kind]??{};
 const phase=process.env.FORTUNE_VALIDATION_PHASE??"initial";
 if(dev&&(!isolatedDir||!["initial","recheck"].includes(phase)))throw budgetError("ai_budget_unconfigured");
 const configuredLimit=usec(config.orderUsd??(dev?(kind==="premium"?"5":"1.5"):undefined));
 return {orderId,scope:dev?"validation:"+phase:null,
   scopeLimit:dev?(phase==="recheck"?5000000:15000000):null,
   orderLimit:dev&&kind==="annual"&&configuredLimit!==null?Math.min(1500000,configuredLimit):configuredLimit,
   maxInput:config.maxInput??64000,maxOutput:config.maxOutput??10500,
   attemptLimit:config.maxAttempts??(kind==="premium"?40:4)};
}
function verifiedNarrationCeiling(){
 // Runway's estimate currently lacks a verified maximum. Fail closed pending a billable ceiling.
 return null;
}
function validationComparison(){
 const kind=process.env.FORTUNE_VALIDATION_PRODUCT??"premium";
 return localReports&&isolatedDir&&process.env.FORTUNE_VALIDATION_PHASE==="recheck"&&
   process.env.FORTUNE_VALIDATION_PREMIUM_MODEL==="gpt-6.2-sol"&&kind!=="premium"&&reportProductKeys.includes(kind)&&!isPhotoProduct(kind)
   ?{kind,model:"gpt-6.2-sol"}:null;
}
// Diagnostics only. Keep historic health policy labels for monitoring compatibility;
// this separate status distinguishes requested model configuration from sale/credit readiness.
function healthOpusRoutes(){
 const paidPolicyStatus=kind=>paidBillingPolicy({},paidBillingEnabled(process.env,kind));
 const route=(kind,requested,configured,policy)=>({required:requiresOpusNewReceipt(kind),requested:!!requested,model:requested?"claude-opus-5-6":null,configuredPolicy:requested&&configured?policy:null,configurationReady:!!(requested&&configured)});
 return {
  premium:route("premium",premiumOpusRequested(),premiumOpusAtPayment("premium",process.env,paidPolicyStatus("premium")),premiumOpusPolicy),
  couple:route("couple",coupleOpusRequested(),coupleOpusAtPayment("couple",process.env,paidPolicyStatus("couple")),coupleOpusPolicy),
  annual:route("annual",annualOpusRequested(),annualOpusStatus().paidModelConfigured,annualOpusPolicy),
  tarot:route("tarot",tarotOpusRequested(),tarotLiveEnabled&&tarotOpusAtPayment("tarot",process.env,paidPolicyStatus("tarot")),tarotOpusPolicy),
  face:route("face",faceOpusRequested(),faceOpusConfigured(),faceOpusPolicy)
 };
}
app.get("/api/health",(q,s)=>s.json({ok:true,version,ai:!!ai,storage:usePg?"postgres":"local",opusModelConfiguration:healthOpusRoutes(),premiumPolicy:premiumOpusConfigured()?premiumOpusPolicy:premiumHybridPolicy,tarotPolicy:tarotLiveEnabled?tarotLivePolicy:null,annualPolicy:annualOpusRequested()?(annualOpusStatus().paidModelConfigured?annualOpusPolicy:null):annualSonnetConfigured()?annualSonnetPolicy:null,annualOpusStaffFiniteConfigured:annualOpusStatus().staffFiniteConfigured,couplePolicy:coupleOpusConfigured()?coupleOpusPolicy:null,keepsakeDeliveryReady:keepsakePolicy().probe&&keepsakeDeliveryReadiness.ready,keepsakeDeliveryAvailable:keepsakePolicy().available&&keepsakeDeliveryReadiness.ready,keepsakeMediaCount:keepsakeDeliveryReadiness.count,
 ...(localReports?{isolated:Boolean(isolatedDir),validation:"local",...(fieldCheck?{fieldCheck:true}:{}),vision:Boolean(ai&&process.env.FORTUNE_VISION_MODEL),premiumSchema:"premium-12-v1",premiumModel:premiumStarterModel}:{})}));
const recentAi={lastLiveSuccess:null,lastLiveError:null,lastDemo:null};
function noteAi(kind,mode,error,usage){
 const event={kind,at:new Date().toISOString(),...(error?{code:error}:{}),...(usage?.model?{model:usage.model}:{})};
 recentAi[mode==="demo"?"lastDemo":error?"lastLiveError":"lastLiveSuccess"]=event;
}
function aiStatus(settings){
 return {serverVersion:version,isolated:Boolean(isolatedDir),keyConfigured:Boolean(ai),
   configured:Object.fromEntries(reportProductKeys.map(kind=>[kind,reportModel(settings,kind)])),
   vision:ai?process.env.FORTUNE_VISION_MODEL||null:null,
   voiceAvailable:Boolean(!localReports&&settings.consultantVoiceEnabled!==false&&resultVoice(settings)),...recentAi};
}
app.post("/api/dev/models",asyncRoute(async(q,s)=>{
 if(!localReports||!isolatedDir||!["::1","127.0.0.1","::ffff:127.0.0.1"].includes(q.socket.remoteAddress))return s.sendStatus(404);
 const settings=await readSettings();
 const configured=Object.fromEntries(reportProductKeys.map(kind=>[kind,reportModel(settings,kind)]));
 const comparison=validationComparison();
 if(comparison)configured[comparison.kind]=comparison.model;
 const vision=process.env.FORTUNE_VISION_MODEL??null;
 let accessible=null,lookupError=null;
 if(ai)try{
   const models=await ai.models.list({}, {timeout:5000,maxRetries:0});
   const ids=new Set(models.data.map(item=>item.id));
   accessible=[...new Set([...Object.values(configured),...reportModels,vision].filter(Boolean))].filter(model=>ids.has(model));
 }catch(error){lookupError=reportFailure(error);}
 const ledger=await getData("aiBudget");
 s.set("Cache-Control","no-store").json({...aiStatus(settings),version,configured,vision,accessible,lookupError,
   budgetGuard:"v1",comparisonModel:comparison?.model,comparisonProduct:comparison?.kind,phase:process.env.FORTUNE_VALIDATION_PHASE??"initial",
   scopeMicros:(process.env.FORTUNE_VALIDATION_PHASE??"initial")==="recheck"?5000000:15000000,
   usedMicros:ledger.scopes?.["validation:"+(process.env.FORTUNE_VALIDATION_PHASE??"initial")]?.used??0,
   totalValidationMicros:(ledger.scopes?.["validation:initial"]?.used??0)+(ledger.scopes?.["validation:recheck"]?.used??0)});
}));
let heartbeatWrites=Promise.resolve();
app.post("/api/kiosk/heartbeat",asyncRoute(async(q,s)=>{
 if(!["::1","127.0.0.1","::ffff:127.0.0.1"].includes(q.socket.remoteAddress))return s.sendStatus(403);
 const clientVersion=q.body?.version;
 if(typeof clientVersion!=="string"||!/^27\.0\.0-dev\.\d+(?:\.\d+)?$/u.test(clientVersion))return s.sendStatus(400);
 const at=new Date().toISOString();
 const key=configuredStore+"/"+configuredDevice;
 const fault=["camera_unavailable","report_failed","network_recovered"].includes(q.body?.fault)?q.body.fault:null;
 const row={storeId:configuredStore,deviceId:configuredDevice,clientVersion,serverVersion:version,lastSeen:at,
   ...(fault?{fault,faultAt:at}:{})};
 await writeDeviceStatus(key,row);
 lastDeviceContact=at;
 s.set("Cache-Control","no-store").json({version});
}));
function writeDeviceStatus(key,row){
 const queued=heartbeatWrites.then(async()=>{
   if(pool){
     await pool.query(`INSERT INTO kiosk_data(name,value) VALUES('deviceStatus',$1::jsonb)
       ON CONFLICT(name) DO UPDATE SET value=kiosk_data.value || jsonb_build_object($2::text,COALESCE(kiosk_data.value->$2::text,'{}'::jsonb) || $3::jsonb)`,
       [JSON.stringify({[key]:row}),key,JSON.stringify(row)]);
   }else{
     const all=await getData("deviceStatus");
     await putData("deviceStatus",{...all,[key]:{...all[key],...row}});
   }
 });
 heartbeatWrites=queued.catch(()=>{});
 return queued;
}
app.post("/api/admin/equipment",asyncRoute(async(q,s)=>{
 if(!validPin(q.body?.pin))return s.sendStatus(401);
 if(!validEquipmentSnapshot(q.body?.checks))return s.sendStatus(400);
 const cfg=await readSettings();
 const checks={...q.body.checks,payment:paymentReadiness(cfg.paymentProvider??"mock",mockPayments)};
 const checkedAt=new Date().toISOString();
 await writeDeviceStatus(configuredStore+"/"+configuredDevice,{
   storeId:configuredStore,deviceId:configuredDevice,equipment:checks,equipmentCheckedAt:checkedAt
 });
 s.set("Cache-Control","no-store").json({ok:true,checkedAt});
}));
function auditRehearsalBomi(key,voice){return budgetTransaction(ledger=>noteTestProviderVoice(ledger,key,voice),"rehearsal");}
function auditPaidBomi(key,voice){return withSalesLock(async(sales,write)=>{
 const row=sales.find(row=>"paid:"+row.orderId===key);
 if(recordProviderVoice(row,voice))await write(sales);
});}
// A branded session never replaces a failed voice with another speaker.
const rehearsalBomisori=createBomisoriVoice({scope:"rehearsal",transaction:pool?work=>budgetTransaction(work,"rehearsal"):null,onProviderAudio:auditRehearsalBomi});
const paidBomisori=createBomisoriVoice({scope:"production",transaction:pool?work=>budgetTransaction(work):null,onProviderAudio:auditPaidBomi});
const tarotRehearsalBomisori=createBomisoriVoice({scope:"rehearsal",transaction:pool?work=>budgetTransaction(work,"tarotRehearsalVoice"):null,onProviderAudio:auditRehearsalBomi});
const tarotPaidBomisori=createBomisoriVoice({scope:"production",env:{...process.env,FORTUNE_BOMISORI_PAID_VOICE:process.env.FORTUNE_TAROT_LIVE_VOICE==="0"?"0":"1"},transaction:pool?work=>budgetTransaction(work,"tarotVoice"):null,onProviderAudio:auditPaidBomi});
const tarotLiveEnabled=process.env.FORTUNE_TAROT_LIVE_V3!=="0";
const commercialVoiceApproved=process.env.VITE_FORTUNE_SITE_MODE==="production"&&process.env.FORTUNE_PAID_RELEASE_APPROVED==="1";
const requestedOpusSnapshot=(product,policy)=>product==="premium"?premiumOpusAtPayment(product,process.env,policy):product==="couple"?coupleOpusAtPayment(product,process.env,policy):product==="annual"?annualOpusAtPayment(product,process.env,policy):product==="tarot"&&tarotLiveEnabled?tarotOpusAtPayment(product,process.env,policy):null;
const saleVoiceConfigured=(product,settings)=>paidVoiceConfigured(product,{
  commercialApproved:commercialVoiceApproved,brandedEnabled:paidBomisori.enabled,
  tarotEnabled:tarotLiveEnabled&&tarotPaidBomisori.enabled,handbookEnabled:settings.consultantVoiceEnabled
});
const confirmVoiceProvider=createVoiceMetadataCheck({apiKey:process.env.ELEVENLABS_VOICE_READ_KEY||process.env.ELEVENLABS_API_KEY,voiceId:faceAdvisors.female.voiceId});
function requestedCatalogModel(settings,key){
 const vision=photoVisionConfig();
 if(key==="premium")return premiumOpusRequested()?premiumOpusModel:"gpt-6.2-sol → 필요한 경우 Astra";
 if(key==="couple")return coupleOpusRequested()?coupleOpusModel:reportModel(settings,key);
 if(key==="annual")return annualOpusRequested()?annualOpusModel:annualSonnetRequested()?annualSonnetModel:reportModel(settings,key);
 if(key==="tarot")return tarotOpusRequested()?tarotOpusModel:tarotLiveEnabled?tarotStarter:reportModel(settings,key);
 if(key==="face")return faceOpusRequested()?faceOpusModel:vision?.model??null;
 if(key==="palm")return vision?.model??null;
 return reportModel(settings,key);
}
function runtimeCatalog(settings){
 const provider=settings.paymentProvider??"mock",ready=paymentReadiness(provider,mockPayments)!=="unavailable";
 const rows=catalogFor(settings,configuredStore,saleDay(),true,configuredDevice);
 return effectiveCatalog(rows,{prelaunch:publicPrelaunch||localReports,paymentReady:ready,voiceReady:key=>mockPayments||!localReports&&saleVoiceConfigured(key,settings),
 modelReady:key=>!requiresOpusNewReceipt(key)||newOpusSnapshotReady(key,requestedOpusSnapshot(key,paidBillingPolicy(reportPolicy(settings,key,"offer-model-read-only",false),prospectivePaidBilling({kind:key,provider,ready}))))})
 .map(item=>({...item,requestedModel:requestedCatalogModel(settings,item.key),staffModel:customerValidation&&item.staffTestEligible?(requestedCatalogModel(settings,item.key)==="claude-opus-5-6"?"claude-opus-5-6":"claude-opus-5-6 (준비 보류)"):null}));
}
const catalogFields=["catalog","stores","exchangeRate","aiBudgetByProduct"];
function stableCatalog(value){if(Array.isArray(value))return value.map(stableCatalog);if(value&&typeof value==="object")return Object.fromEntries(Object.keys(value).sort().map(key=>[key,stableCatalog(value[key])]));return value;}
const catalogRevision=settings=>createHash("sha256").update(JSON.stringify(stableCatalog(Object.fromEntries(catalogFields.map(key=>[key,settings[key]??null]))))).digest("hex");
function catalogAdminPayload(settings){
 const {catalog={},stores={},prices,salesEnabled,exchangeRate=null,aiBudgetByProduct={}}=settings;
 return {catalog,stores,prices,salesEnabled,exchangeRate,aiBudgetByProduct,storeId:configuredStore,deviceId:configuredDevice,lastDeviceContact,catalogRevision:catalogRevision(settings),runtimeOffers:runtimeCatalog(settings),catalogPolicy:1};
}
app.get("/api/settings",asyncRoute(async(q,s)=>{
 const settings=await readSettings();
 const allOffers=runtimeCatalog(settings);
 const ownerFace=Boolean(customerFaceSession(q));
 const authorizedStaff=publicPrelaunch&&Boolean(ownerFace||trialId(q));
 // Old persisted selections are preserved but cannot enable excluded products.
 const selection=staffNight(q)?rehearsalKeys.filter(k=>["annual","premium","couple","tarot"].includes(k)):ownerFace?["face"]:customerValidation?rehearsalKeys:((await getData("rehearsalMenu"))??rehearsalKeys);
 const menuOffers=catalogMenu(allOffers,{prelaunch:publicPrelaunch,staff:authorizedStaff,selection,ownerFace,annualYear:annualSaleYear(saleDay(),"seasonal")});
 const offers=menuOffers.filter(item=>item.sellable);
 s.set("Cache-Control","no-store");
 if(q.headers["x-fortune-kiosk"]==="1")lastDeviceContact=new Date().toISOString();
 const {stores,catalog,exchangeRate,technicalCosts,aiBudgetByProduct,...publicSettings}=settings;
 s.json({...publicSettings,faceFinaleMode:publicFaceFinaleMode(settings.faceFinaleMode),storeName:stores?.[configuredStore]?.name??settings.storeName,offers,menuOffers,
   kioskBuildVersion:version,shareOrigin:configuredShareOrigin,shareStatus,mockPayments,catalogPolicy:1,staffTestMode:authorizedStaff,
   saleVoiceReady:Object.fromEntries(allOffers.map(item=>[item.key,!localReports&&!publicPrelaunch&&saleVoiceConfigured(item.key,settings)])),
   paymentStatus:customerValidation?"unavailable":paymentReadiness(settings.paymentProvider??"mock",mockPayments),
   resultVoiceAvailable:Boolean(!localReports&&resultVoice(settings)),
   bomisoriVoiceAvailable:!localReports&&!publicPrelaunch&&!mockPayments&&paidBomisori.enabled,
   tarotBomisoriVoiceAvailable:!localReports&&!publicPrelaunch&&!mockPayments&&tarotLiveEnabled&&tarotPaidBomisori.enabled});
}));
const rehearsalPinAttempts=new Map();
const operatorSessionMs=rehearsalTrialMs;
const rehearsalSessionsActive=rehearsalSessions(Date.now,{ttlMs:operatorSessionMs}), rehearsalResults=new Map(), annualVoiceDrafts=new Map();
const customerFaceDigest=process.env.FORTUNE_CUSTOMER_FACE_PREVIEW_KEY_SHA256;
const customerFaceSessions=rehearsalSessions(Date.now,{ttlMs:customerValidation?8*60*60*1000:rehearsalTrialMs,customerFace:true});
const customerFaceSession=q=>customerValidation&&staffFaceQa?.continuing===true&&customerFaceSessions.get(q);
const overnight=nightWindow(async value=>{
 if(!pool)return false;
 const insert=await pool.query("INSERT INTO kiosk_data(name,value) SELECT $1,$2::jsonb WHERE clock_timestamp() >= TIMESTAMPTZ '2026-12-29 21:45:54+09' AND clock_timestamp() < TIMESTAMPTZ '2026-12-30 00:00:00+09' ON CONFLICT(name) DO NOTHING",["staffNightOnce_20261229",JSON.stringify({...value,reserves:{}})]);
 return insert.rowCount===1;
});
const staffNight=q=>publicPrelaunch&&customerValidation&&!customerFaceSession(q)&&!rehearsalSessionsActive.get(q)&&overnight.get(q);
const trialId=q=>rehearsalSessionsActive.get(q)||staffNight(q);
const finishNight=(q,id,locale)=>publicPrelaunch&&customerValidation&&!customerFaceSession(q)&&!rehearsalSessionsActive.get(q)&&overnight.finish(q,id,locale);
const completeNight=(q,id,stage,action)=>nightScope.run({...overnight.context(q,id),stage},action);
const faceTrialSession=q=>customerFaceSession(q)||rehearsalSessionsActive.get(q);
const sweepRehearsalResults=()=>{for(const [key,value] of rehearsalResults)if(Date.parse(value.expiresAt)<=Date.now())rehearsalResults.delete(key);};
if(publicPrelaunch)setInterval(()=>{sweepRehearsalResults();renderFieldCache.sweep();},60000).unref();
const rehearsalOrigin=q=>q.get("origin")==="https://"+process.env.RENDER_EXTERNAL_HOSTNAME&&
 ["same-origin",undefined].includes(q.get("sec-fetch-site"));
const rehearsalLiveReady=()=>Boolean(ai&&pool);
const foreignQa=foreignQaConfig(process.env);
const staffFaceQa=staffFaceConfig(process.env);
const staffFaceBomiQa=staffFaceBomiConfig(process.env);
const staffFaceVisionField=staffFaceQa?.continuing?"staffFaceContinuing":"staffFace";
const staffFaceVisionLedger=staffFaceQa?.continuing?"staffFaceContinuingAiBudget":"staffFaceAiBudget";
const singleStaffFace=singleOpusFaceRecordingRequested();
const singleStaffFaceVision=singleOpusFaceCampaign(staffFaceQa),singleStaffFaceBomi=singleOpusBomiCampaign(staffFaceBomiQa);
const faceBomiService=(owner,single=false)=>owner?ownerCustomerFaceBomi:single?singleOpusRecordingBomi:rehearsalScopedFaceBomi;
const operatorRecordingRequested=()=>Boolean(customerValidation&&process.env.FORTUNE_STAFF_FACE_OPERATOR_CASES==="1");
const operatorRecordingEnabled=()=>Boolean(operatorRecordingRequested()&&singleStaffFace&&pool);

// At most one diagnostic per process. Never retain request, session secret or report.
function annualTrialOnce(now=Date.now){
 let used=false,slot=null;
 function drop(){if(slot)clearTimeout(slot.timer);slot=null;}
 function current(who){
  if(slot&&now()>=slot.until)drop();
  return !!(slot&&who?.sessionHash&&slot.owner===who.sessionHash&&slot.device===who.deviceHash);
 }
 return {
  start(who,ttl,staff,receipt,optIn,input,year){
   if(used||!staff||!who?.sessionHash||!who.deviceHash||!Number.isFinite(ttl)||ttl<=0||
     !/^TEST-K[0-9]{8,24}$/u.test(receipt)||optIn!==receipt||year!==2027)return;
   const blank={name:"",birth:"",time:"",calendar:"solar",leap:false,gender:"female",ziSect:2,timeUnknown:false};
   const exact=(x,y)=>x&&Object.keys(x).length===Object.keys(y).length&&Object.keys(y).every(k=>Object.hasOwn(x,k)&&x[k]===y[k]);
   if(!input||Object.keys(input).length!==4||input.annualYear!==year||input.relationship!=="partners"||
     !exact(input.partner,blank)||!exact(input.person,{...blank,birth:"1985-04-17",time:"15:25"}))return;
   const ms=Math.min(ttl,15*60*1000);
   used=true;
   slot={owner:who.sessionHash,device:who.deviceHash,until:now()+ms,timer:setTimeout(drop,ms)};
   slot.timer.unref();
   return detail=>{if(current(who)&&!slot.value)slot.value={receipt,...detail};};
  },
  take(who){if(!current(who)||!slot.value)return null;
   const result={...slot.value,remainingMs:slot.until-now()};drop();return result;},
  close(who){if(current(who))drop();}
 };
}
const annualTrial=annualTrialOnce();

const operatorIdentity=q=>{const token=rehearsalSessionsActive.get(q),device=token?rehearsalSessionsActive.device(q):null;return token&&device&&!customerFaceSession(q)?{sessionHash:proofHash(token),deviceHash:proofHash(device.key)}:null;};
async function operatorCurrent(q){const who=q&&operatorIdentity(q);return operatorRecordingEnabled()&&who?currentRecording(await getData("staffFaceOperatorCases")??{},who):null;}
async function operatorStatus(q){const row=await operatorCurrent(q);return {operatorRecordingEnabled:operatorRecordingEnabled(),operatorRecording:row?{id:row.id,status:row.status,until:row.until,bounds:row.bounds}:null};}
const operatorBudget=(bound,scope,work,phase="reserve")=>budgetTransaction(state=>withRecordingLedger(state,{...bound,scope,phase},work),"staffFaceOperatorCases");
async function staffOpusFaceReady(q){
 const fx=await orderCostFx(await readSettings()),cap=staffFaceRecordingVoiceCap(fx.rate);
 if(operatorRecordingRequested()&&!operatorRecordingEnabled())return false;
 if(operatorRecordingEnabled()){const row=await operatorCurrent(q);return Boolean(row?.status==="authorized"&&faceBomiService(false,true)?.enabled&&cap&&singleFaceEdit&&singleOpusFaceRecordingReady(row.ledgers.vision,row.ledgers.voice,singleStaffFaceVision,singleStaffFaceBomi,Math.min(cap,row.bounds.voice))&&singleFaceEditReady(singleFaceEdit,fx.rate,row.ledgers.edit));}
 if(singleStaffFace)return Boolean(faceBomiService(false,true)?.enabled&&singleOpusFaceRecordingReady(await getData("staffFaceOpusRecordingAiBudget")??{},await getData("staffFaceOpusRecordingBomiBudget")??{},singleStaffFaceVision,singleStaffFaceBomi,cap));
 return Boolean(faceOpusStaffActive(staffFaceQa)&&cap&&faceOpusVoiceBudgetReady(await getData("staffFaceContinuingBomiBudget")??{},staffFaceBomiQa,cap));
}
const staffFaceReady=async (enabled,owner=false,q=null)=>Boolean(enabled&&(!customerValidation||(rehearsalLiveReady()&&
 (!owner?faceOpusRequested()&&await staffOpusFaceReady(q):staffFaceActive(staffFaceQa,photoVisionConfig()))&&(!(staffFaceQa.pilot||staffFaceQa.continuing)||faceBomiService(owner,!owner&&singleStaffFace)?.enabled)&&(!owner&&singleStaffFace||staffFaceHasCapacity(await getData(staffFaceVisionLedger)??{},ownerFaceBudget(staffFaceQa,owner))))));
const foreignQaBatched=process.env.FORTUNE_FOREIGN_QA_BATCH_NARRATION==="1";
const foreignQaKey=(process.env.FORTUNE_FOREIGN_QA_ELEVEN_API_KEY||process.env.ELEVENLABS_API_KEY)?.trim();
const foreignQaModel=process.env.FORTUNE_FOREIGN_QA_TRANSLATION_MODEL||"gpt-6.3-astra";
const foreignQaReady=()=>Boolean(customerValidation&&publicPrelaunch&&foreignQa&&Date.now()<foreignQa.endsAt&&foreignQaKey&&rehearsalLiveReady()&&Object.hasOwn(aiPrices,foreignQaModel));
const foreignQaLocalize=foreignQaLocalizer({model:foreignQaModel,provider:key=>guardedProvider(ai,
 work=>budgetTransaction(ledger=>{assertForeignQaBaseline(ledger,foreignQa);return work(ledger);},"rehearsal"),foreignQaPolicy({orderId:"foreign-translation:"+proofHash(key),
 maxInput:104000,maxOutput:7000,orderLimit:2800000,attemptLimit:1},foreignQa))});
const foreignQaPack=createFixedVoicePackService({
 async authorizeResult({request,locale,orderId}){
  const session=foreignQaReady()&&rehearsalOrigin(request)&&(rehearsalSessionsActive.get(request)||finishNight(request,orderId,locale));
  if(!session)return null;
  const key="rehearsal:"+proofHash(session)+":"+orderId;
  const result=rehearsalResults.get(key), expiresAt=Date.parse(result?.expiresAt??"");
  if(!result||!Number.isFinite(expiresAt)||expiresAt<=Date.now()||result.foreignQaLocale!==locale)return null;
  const localized=await foreignQaLocalize({result,locale,key,expiresAt});
  request.foreignQaLocalized=localized.localized;
  return {result:localized,ownerLocale:locale,expiresAt,privateTerms:[]};
 },
 reservePack:({hash,calls,characters})=>{
   const ctx=nightScope.getStore();
   if(ctx)ctx.audioFloor=characters*200+calls*foreignQa.requestMicro;
   return budgetTransaction(ledger=>reserveForeignQaAudio(ledger,{key:hash,calls,characters,day:seoulDay(),config:foreignQa}),"rehearsal");
 },
 provider:elevenFixedProvider(foreignQaKey),
 batchProvider:foreignQaBatched?elevenFixedBatchProvider(foreignQaKey,usage=>console.info("[FOREIGN QA TTS METER]",{version,...usage})):undefined
});
app.post("/api/rehearsal/foreign-narration",asyncRoute(async(q,s)=>{
 s.set({"Cache-Control":"private, no-store","Referrer-Policy":"no-referrer"});
 s.removeHeader("Access-Control-Allow-Origin");
 if(!foreignQaReady())return s.sendStatus(404);
 if(!rehearsalOrigin(q))return s.sendStatus(403);
 const receipt=qaRequest(q.body);
 if(!receipt)return s.sendStatus(400);
 try{
  const night=finishNight(q,receipt.orderId,receipt.locale);
  if(!night&&!rehearsalSessionsActive.get(q))return s.sendStatus(403);
  const getPack=()=>foreignQaPack.get({request:q,...receipt});
  const voice=await (night?completeNight(q,receipt.orderId,"pack",getPack):getPack());
  const prepared=voice.map(({audio,...cue})=>({...cue,base64:audio.toString("base64")}));
  if(!s.destroyed)s.json({locale:receipt.locale,localized:q.foreignQaLocalized,
   ...(foreignQaBatched?{batches:prepared}:{clips:prepared})});
 }catch(e){
  if(!s.destroyed)s.status(e.message==="voice_pack_not_authorized"?404:503).json({code:"foreign_qa_audio_unavailable"});
 }
}));
const testDevice=q=>{const d=rehearsalSessionsActive.device(q)||(staffNight(q)&&overnight.device(q));return d?{key:proofHash(d.key),label:d.label}:null;};
async function rehearsalTransactionView(filter={}){
 const [ledger,voice,faceVoice,faceVision]=await Promise.all([getData("rehearsalAiBudget"),getData("tarotRehearsalVoiceBudget"),getData(staffFaceBomiQa?.continuing?"staffFaceContinuingBomiBudget":"staffFaceBomiBudget"),getData(staffFaceVisionLedger)]);
 const [oneVision,oneVoice,oneEdit,operatorState]=await Promise.all([getData("staffFaceOpusRecordingAiBudget"),getData("staffFaceOpusRecordingBomiBudget"),getData("staffFaceOpusRecordingEditBudget"),getData("staffFaceOperatorCases")]);
 const roll=recordingRollup(operatorState??{});
 return testTransactions(ledger,{...filter,auxVoiceLedger:voice,scopedFaceVoiceLedger:mergeRecordingLedger(mergeRecordingLedger(faceVoice,oneVoice,"reservations"),roll.voice,"reservations"),scopedFaceVisionLedger:mergeRecordingLedger(mergeRecordingLedger(mergeRecordingLedger(mergeRecordingLedger(faceVision,oneVision,"entries"),oneEdit,"entries"),roll.vision,"entries"),roll.edit,"entries")});
}
app.get("/api/rehearsal/transactions",asyncRoute(async(q,s)=>{
 s.set({"Cache-Control":"private, no-store","Referrer-Policy":"no-referrer"});
 if(!publicPrelaunch||![undefined,"same-origin","none"].includes(q.get("sec-fetch-site")))return s.sendStatus(403);
 const device=rehearsalSessionsActive.get(q)?testDevice(q):null;if(!device)return s.sendStatus(401);
 s.json({transactions:await rehearsalTransactionView({browserKey:device.key})});
}));
app.post("/api/customer-preview/face",asyncRoute(async(q,s)=>{
 s.set({"Cache-Control":"private, no-store","Referrer-Policy":"no-referrer","X-Robots-Tag":"noindex, nofollow"});
 if(!customerValidation||staffFaceQa?.continuing!==true||!rehearsalOrigin(q)||!q.is("application/json")||
    Object.keys(q.body??{}).length!==1||!acceptsCustomerFaceKey(q.body?.key,customerFaceDigest))return s.sendStatus(404);
 if(!rehearsalLiveReady())return s.sendStatus(503);
 if(!customerFaceSession(q))customerFaceSessions.start(q,s);
 return s.sendStatus(204);
}));
app.get("/api/rehearsal/session",asyncRoute(async(q,s)=>{
 if(!publicPrelaunch)return s.sendStatus(404);
 s.set({"Cache-Control":"no-store","Referrer-Policy":"no-referrer"});
 const customerFacePreview=Boolean(customerFaceSession(q));
 const remainingMs=(customerFacePreview?customerFaceSessions:staffNight(q)?overnight:rehearsalSessionsActive).remainingMs(q);
 const enabled=remainingMs>0;
 s.json({enabled,remainingMs,nightActive:Boolean(staffNight(q)),ready:rehearsalLiveReady(),photoReady:enabled&&!staffNight(q)&&Boolean(photoVisionConfig()),faceReady:staffNight(q)?false:customerValidation?await staffFaceReady(enabled,customerFacePreview,q):enabled&&Boolean(photoVisionConfig()),staffFaceScoped:customerValidation,customerFacePreview,bomisoriReady:enabled&&(customerFacePreview?Boolean(faceBomiService(true)?.enabled):rehearsalBomisori.enabled),foreignQaReady:!customerFacePreview&&enabled&&foreignQaReady(),...(await operatorStatus(q))});
}));

app.post("/api/admin/rehearsal-menu",asyncRoute(async(q,s)=>{
 if(!publicPrelaunch)return s.sendStatus(404);
 s.set("Cache-Control","no-store");
 const allowedOrigin="https://"+process.env.RENDER_EXTERNAL_HOSTNAME;
 if(q.get("origin")&&q.get("origin")!==allowedOrigin)return s.sendStatus(403);
 const now=Date.now();
 const client=(q.ip||q.socket.remoteAddress||"").slice(0,80);
 for(const [key,attempt] of rehearsalPinAttempts)if(attempt.until<=now)rehearsalPinAttempts.delete(key);
 const prior=rehearsalPinAttempts.get(client);
 if(prior?.count>=8)return s.sendStatus(429);
 if(typeof q.body?.pin!=="string"||q.body.pin.length>128||!validPin(q.body.pin)){
   if(rehearsalPinAttempts.size>=2048&&!prior)return s.sendStatus(429);
   rehearsalPinAttempts.set(client,{count:(prior?.count??0)+1,until:prior?.until??now+15*60*1000});
   return s.sendStatus(401);
 }
 rehearsalPinAttempts.delete(client);
 if(Object.hasOwn(q.body,"annualTrialRead")){
   if(!customerValidation||!rehearsalOrigin(q)||!q.is("application/json")||q.body.annualTrialRead!==true||
     Object.keys(q.body).length!==2)return s.sendStatus(403);
   const who=operatorIdentity(q);
   if(!who)return s.sendStatus(403);
   const detail=annualTrial.take(who);
   return detail?s.json(detail):s.sendStatus(204);
 }
 if(Object.hasOwn(q.body,"caseAction")){
   if(!operatorRecordingEnabled()||!rehearsalOrigin(q)||!q.is("application/json")||Object.keys(q.body).some(k=>!["pin","caseAction","nonce","caseId"].includes(k)))return s.sendStatus(403);
   const who=operatorIdentity(q),remainingMs=rehearsalSessionsActive.remainingMs(q);if(!who||remainingMs<60000)return s.sendStatus(403);
   try{
     if(q.body.caseAction==="prepare"&&q.body.caseId===undefined){const fx=await orderCostFx(await readSettings()),voice=staffFaceRecordingVoiceCap(fx.rate);
       if(!voice||!faceOpusStaffActive(singleStaffFaceVision)||!faceBomiService(false,true)?.enabled||!singleFaceEditReady(singleFaceEdit,fx.rate,{}))return s.status(503).json({code:"ai_budget_unconfigured"});
       await budgetTransaction(state=>authorizeRecording(state,{...who,nonce:q.body.nonce,bounds:{rate:fx.rate,vision:420000,voice,edit:singleFaceEdit.ceiling},ttlMs:Math.min(remainingMs,1800000)}),"staffFaceOperatorCases");
     }else if(q.body.caseAction==="close"&&q.body.nonce===undefined)await budgetTransaction(state=>closeRecording(state,{...who,caseId:q.body.caseId}),"staffFaceOperatorCases");
     else return s.sendStatus(400);
   }catch(err){return s.status(409).json({code:err?.code??"recording_hold"});}
   return s.json({enabled:true,remainingMs,ready:rehearsalLiveReady(),photoReady:Boolean(photoVisionConfig()),faceReady:await staffFaceReady(true,false,q),staffFaceScoped:customerValidation,bomisoriReady:rehearsalBomisori.enabled,foreignQaReady:foreignQaReady(),...(await operatorStatus(q))});
 }
 if(Object.hasOwn(q.body,"nightRecheck")){
   if(!rehearsalOrigin(q)||!q.is("application/json")||!staffNight(q)||q.body.nightRecheck!==true||Object.keys(q.body).length!==2||!(await overnight.arm(q,(key,active)=>armNight(pool,key,active))))return s.sendStatus(403);
   return s.sendStatus(204);
 }
 if(Object.hasOwn(q.body,"live")){
   if(typeof q.body.live!=="boolean"||!rehearsalOrigin(q)||Object.hasOwn(q.body,"selection"))return s.sendStatus(403);
   if(q.body.live&&!rehearsalLiveReady())return s.status(503).json({code:"ai_budget_unconfigured"});
   if(Object.hasOwn(q.body,"deviceLabel")&&(!q.body.live||q.body.deviceLabel!=="pc1"))return s.sendStatus(400);
   let remainingMs=0;
   if(q.body.live){
     remainingMs=rehearsalSessionsActive.remainingMs(q)||overnight.remainingMs(q);
     if(Object.hasOwn(q.body,"nightOnce")){
       if(q.body.nightOnce!==true||!customerValidation||remainingMs||customerFaceSession(q)||!pool||!q.is("application/json"))return s.sendStatus(403);
       remainingMs=await overnight.issue(q,s,true);
       if(!remainingMs)return s.sendStatus(409);
       return s.json({enabled:true,nightActive:true,remainingMs,ready:true,photoReady:false,faceReady:false,staffFaceScoped:true,customerFacePreview:false,bomisoriReady:rehearsalBomisori.enabled,foreignQaReady:foreignQaReady(),operatorRecordingEnabled:false,operatorRecording:null});
     }
     if(remainingMs===0){
       rehearsalSessionsActive.start(q,s,{deviceLabel:q.body.deviceLabel});
       remainingMs=operatorSessionMs;
     }
   }else{
     // Explicitly ending the authenticated staff test closes its own permit without erasing or releasing recorded cost.
     const who=operatorIdentity(q),row=who?await operatorCurrent(q):null;
     if(row)await budgetTransaction(state=>closeRecording(state,{...who,caseId:row.id}),"staffFaceOperatorCases");
     annualTrial.close(who);
     overnight.stop(q,s);rehearsalSessionsActive.stop(q,s);
   }
   return s.json({enabled:q.body.live,remainingMs,ready:rehearsalLiveReady(),photoReady:q.body.live&&Boolean(photoVisionConfig()),faceReady:customerValidation?await staffFaceReady(q.body.live,false,q):q.body.live&&Boolean(photoVisionConfig()),staffFaceScoped:customerValidation,bomisoriReady:q.body.live&&rehearsalBomisori.enabled,foreignQaReady:q.body.live&&foreignQaReady(),operatorRecordingEnabled:operatorRecordingEnabled(),operatorRecording:null});
 }
 if(Object.hasOwn(q.body,"selection")){
   if(!isRehearsalSelection(q.body.selection))return s.sendStatus(400);
   await putData("rehearsalMenu",rehearsalKeys.filter(key=>q.body.selection.includes(key)));
 }
 return s.json({selection:((await getData("rehearsalMenu"))??rehearsalKeys).filter(key=>rehearsalKeys.includes(key))});
}));
app.post("/api/admin/catalog",asyncRoute(async(q,s)=>{
 if(!validPin(q.body.pin))return s.sendStatus(401);
 s.json(catalogAdminPayload(await readSettings()));
}));
async function cleanupResults(){
 localResultCache.sweep();
 const days=reportRetentionDays(await readSettings());
 return resultStore.change(results=>cleanResults(results,days),true);
}
const validRetention=days=>Number.isInteger(days)&&days>=1&&days<=365;
async function applyRetentionChange(settings,days){
 const previous=reportRetentionDays(settings);
 await resultStore.change(results=>{
   for(const [id,result] of Object.entries(results))results[id]=stampResult(result,previous);
 },true);
 settings.resultRetentionDays=days;settings.autoCleanup=true;
}
async function updateRetention(days){return opsSettings.change(settings=>applyRetentionChange(settings,days));}
async function applyAdminSettingsChange(settings,changes,{replacesCatalog,revision,expectedSettings}){
 if(replacesCatalog&&revision!==catalogRevision(settings))throw Error("stale_catalog");
 if(expectedSettings&&Object.entries(expectedSettings).some(([key,value])=>Object.hasOwn(changes,key)&&JSON.stringify(stableCatalog(settings[key]??null))!==JSON.stringify(stableCatalog(value))))throw Error("stale_catalog");
 if(changes.resultRetentionDays!==undefined&&changes.resultRetentionDays!==reportRetentionDays(settings))await applyRetentionChange(settings,changes.resultRetentionDays);
 Object.assign(settings,changes,{autoCleanup:true});return clone(settings);
}
app.post("/api/admin/change-pin",(q,s)=>{if(!validPin(q.body.pin))return s.status(401).json({ok:false});const np=String(q.body.newPin||"");if(!/^\d{4,8}$/.test(np))return s.status(400).json({ok:false,error:"PIN은 숫자 4~8자리"});return s.status(400).json({ok:false,error:"Render Environment의 ADMIN_PIN에서 변경하세요."})});
const ownerPayoutGuardEnabled=process.env.FORTUNE_OWNER_PAYOUT_GUARD_ENABLED==="1";
app.post("/api/admin/restore",asyncRoute(async(q,s)=>{
 if(!validPin(q.body.pin))return s.status(401).json({ok:false});
 const b=q.body.backup;
 if(!b||typeof b!=="object")return s.status(400).json({ok:false});
 if(ownerPayoutGuardEnabled&&Array.isArray(b.sales))return s.status(409).json({code:"owner_payout_bulk_write_held"});
 if(b.settings)await opsSettings.change(settings=>{
   const days=reportRetentionDays(settings);
   Object.assign(settings,b.settings,{resultRetentionDays:days,autoCleanup:true});
 });
 if(Array.isArray(b.sales))await writeSales(b.sales);
 if(b.results&&typeof b.results==="object"&&!Array.isArray(b.results)){
   const restored=withoutPhotoOriginal(b.results);
   cleanResults(restored,reportRetentionDays(b.settings??{}));
   await resultStore.change(results=>{
     for(const [id,result] of Object.entries(restored))if(!Object.hasOwn(results,id))results[id]=result;
   },true);
 }
 s.json({ok:true});
}));
app.post("/api/admin/cleanup",asyncRoute(async(q,s)=>{if(!validPin(q.body.pin))return s.status(401).json({ok:false});s.json({ok:true,deleted:await cleanupResults()})}));
function catalogSettingsError(changes){
 const policies=changes.aiBudgetByProduct;
 if(policies!==undefined&&(!policies||typeof policies!=="object"||Array.isArray(policies)||
   Object.entries(policies).some(([kind,policy])=>!products.some(product=>product.key===kind)||!policy||
     typeof policy!=="object"||Array.isArray(policy)||Object.entries(policy).some(([key,value])=>
       key==="orderUsd"?!usec(value):!Object.hasOwn({maxInput:272000,maxOutput:128000,maxAttempts:100},key)||
         !Number.isSafeInteger(value)||value<1||value>{maxInput:272000,maxOutput:128000,maxAttempts:100}[key]))))
   return "상품별 AI 예산 설정을 확인해 주세요.";
 if(changes.catalog!==undefined&&!validCatalog(changes.catalog)||
    changes.stores!==undefined&&(!changes.stores||Array.isArray(changes.stores)||typeof changes.stores!=="object"||
      Object.entries(changes.stores).some(([id,store])=>!kioskId(id)||!store||typeof store.name!=="string"||store.name.length>80||
        typeof (store.location??"")!=="string"||!validCatalog(store.catalog??{})||store.contract!=null&&!validContract(store.contract)||
        store.devices!=null&&(typeof store.devices!=="object"||Array.isArray(store.devices)||
          Object.entries(store.devices).some(([id,device])=>!kioskId(id)||!device||!validCatalog(device.catalog??{})))))||
    changes.exchangeRate!=null&&(!Number.isFinite(changes.exchangeRate)||changes.exchangeRate<=0))
   return "상품·매장·계약 설정을 확인해 주세요.";
}
app.post("/api/admin/settings",asyncRoute(async(q,s)=>{
 if(!validPin(q.body.pin))return s.status(401).json({ok:false});
 const changes=q.body.settings??{};
 if(!changes||typeof changes!=="object"||Array.isArray(changes)||Object.keys(changes).some(key=>!catalogFields.includes(key)&&!allowedGeneralSetting(key)))
   return s.status(409).json({ok:false,error:"이전 설정 화면입니다. 새로고침 후 상품 설정 메뉴에서 수정해 주세요."});
 const replacesCatalog=Object.keys(changes).some(key=>catalogFields.includes(key));
 if(changes.faceFinaleMode!==undefined&&!isAvailableFaceFinaleMode(changes.faceFinaleMode))return s.status(400).json({ok:false,error:"지원하지 않거나 아직 열 수 없는 관상 엔딩입니다."});
 const catalogError=catalogSettingsError(changes);
 if(catalogError)return s.status(400).json({ok:false,error:catalogError});
 if(changes.filmSpeed!==undefined&&![.75,1,1.25].includes(changes.filmSpeed))return s.status(400).json({ok:false,error:"상담 재생 속도를 확인해 주세요."});
 if(changes.filmVoiceDefault!==undefined&&typeof changes.filmVoiceDefault!=="boolean")return s.status(400).json({ok:false,error:"상담 음성 설정을 확인해 주세요."});
 if(changes.wishSealPrice!==undefined&&!validWishSealPrice(changes.wishSealPrice))
   return s.status(400).json({ok:false,error:"인장 예정가는 0원부터 1,000,000원까지 입력할 수 있습니다."});
 const {reportModel:selected,reportModelsByProduct:byProduct}=changes;
 if((selected&&!reportModels.includes(selected))||
    (byProduct!==undefined&&(!byProduct||typeof byProduct!=="object"||Array.isArray(byProduct)||
      Object.entries(byProduct).some(([kind,model])=>!reportProductKeys.includes(kind)||(model!==""&&!reportModels.includes(model)))))){
   return s.status(400).json({ok:false,error:"지원하지 않는 상담 모델입니다."});
 }
 if(changes.resultRetentionDays!==undefined&&!validRetention(changes.resultRetentionDays))return s.sendStatus(400);
 let next;
 try{next=await opsSettings.change(settings=>applyAdminSettingsChange(settings,changes,{replacesCatalog,revision:q.body.catalogRevision,expectedSettings:q.body.expectedSettings}));}catch(error){if(error.message==="stale_catalog")return s.status(409).json({ok:false,error:"다른 관리자에서 상품 설정을 변경했습니다. 다시 불러와 수정해 주세요."});throw error;}
 s.json({ok:true,settings:next,resultVoiceAvailable:Boolean(!localReports&&resultVoice(next))});
}));
app.post("/api/admin/clear-results",asyncRoute(async(q,s)=>{if(!validPin(q.body.pin))return s.status(401).json({ok:false});await resultStore.change(results=>{for(const id of Object.keys(results))delete results[id];});s.json({ok:true})}));
app.post("/api/admin/clear-sales",asyncRoute(async(q,s)=>{if(!validPin(q.body.pin))return s.status(401).json({ok:false});if(ownerPayoutGuardEnabled)return s.status(409).json({code:"owner_payout_bulk_write_held"});await writeSales([]);s.json({ok:true})}));
app.post("/api/admin/export",asyncRoute(async(q,s)=>{if(!validPin(q.body.pin))return s.status(401).json({ok:false});s.set("Cache-Control","no-store").json({ok:true,exportedAt:new Date().toISOString(),settings:await readSettings(),sales:await readSales()})}));
app.post("/api/admin/login",(q,s)=>s.json({ok:validPin(q.body.pin)}));
function operationsStore(name,lock){
 let queued=Promise.resolve();
 return {read:()=>getData(name),change(work,skipUnchanged=false){
   if(pool)return (async()=>{
     const client=await pool.connect();
     try{
       await client.query("BEGIN");
       await client.query("SELECT pg_advisory_xact_lock($1::bigint)",[lock]);
       const {rows}=await client.query("SELECT value FROM kiosk_data WHERE name=$1",[name]);
       const data=rows[0]?.value??clone(defaults[name]);
       const before=skipUnchanged?JSON.stringify(data):null;
       const result=await work(data);
       if(!skipUnchanged||before!==JSON.stringify(data))await client.query("INSERT INTO kiosk_data(name,value) VALUES($1,$2::jsonb) ON CONFLICT(name) DO UPDATE SET value=EXCLUDED.value",[name,JSON.stringify(data)]);
       await client.query("COMMIT");
       return result;
     }catch(error){await client.query("ROLLBACK");throw error;}
     finally{client.release();}
   })();
   const next=queued.then(async()=>{
     const data=await getData(name),before=skipUnchanged?JSON.stringify(data):null;
     const result=await work(data);
     if(!skipUnchanged||before!==JSON.stringify(data))await putData(name,data);
     return result;
   });
   queued=next.catch(()=>{});return next;
 }};
}
const ownerDevicePin=!operationsFixture&&process.env.FORTUNE_OWNER_DEVICE_PIN==="1";
const opsAuth=operationsAuth(operators,{fixture:operationsFixture,secure:!operationsFixture,ownerDevicePin,store:operationsStore("operationsAuth",270017)});
const opsSettings=operationsStore("settings",270018);
const fxEnabled=Boolean(pool&&!localReports&&process.env.FORTUNE_ECOS_FX==="1"&&process.env.FORTUNE_ECOS_API_KEY?.trim());
const fxStorage=operationsStore("costFxEcos",270061);
const fxStore=createFxStore({read:()=>getData("costFxEcos"),change:work=>fxStorage.change(work,true)});
async function orderCostFx(settings){
 const cache=fxEnabled?await fxStore.read().catch(()=>null):null;
 return fxSelection(cache,settings,{enabled:fxEnabled});
}
const ecbEnabled=Boolean(pool&&!localReports&&process.env.FORTUNE_ECB_REFERENCE_FX==="1");
const ecbEnv=ecbEnabled?{FORTUNE_ECB_REFERENCE_FX:"1"}:{};
const ecbState=operationsStore("costFxEcbReference",270062);
const ecbStore=createEcbFxStore({read:ecbState.read,change:work=>ecbState.change(work,true)});
async function prospectiveEcbQuote(policy){
 if(!ecbEnabled||policy?.rate>0)return null;
 const cache=await ecbStore.read().catch(()=>null);
 return newEcbReferenceEstimate({env:ecbEnv,lastGood:cache?.lastGood});
}
async function hqEcbReference(settings){
 if(!ecbEnabled)return {enabled:false};
 const [cache,official]=await Promise.all([ecbStore.read().catch(()=>null),orderCostFx(settings)]);
 return {enabled:true,schedule:ecbAbout.scheduleKst,nextCheckAt:nextEcbCheck(),
   publicationDate:cache?.lastGood?.publicationDate??null,previousCheckAt:cache?.attempt?.checkedAt??null,
   state:cache?.attempt?.status??"pending",activeForNewEstimates:!official.rate&&Boolean(newEcbReferenceEstimate({env:ecbEnv,lastGood:cache?.lastGood})),
   sourceLink:ecbAbout.about};
}
const resultStore=operationsStore("results",270023);
app.post("/api/operations/retention",asyncRoute(async(q,s)=>{
 const actor=await operationsRole(q,s);
 if(!actor)return;
 if(actor.role!=="hq")return s.sendStatus(403);
 const days=q.body?.days;
 s.set("Cache-Control","no-store");
 if(days===undefined)return s.json({days:reportRetentionDays(await readSettings())});
 if(!validRetention(days))return s.status(400).json({code:"invalid_retention"});
 await updateRetention(days);
 s.json({ok:true,days});
}));
const photoAudits=operationsStore("photoAudits",270019);
const opsTlsProxies=new Set((process.env.FORTUNE_OPERATIONS_TLS_PROXY_IPS??"").split(",").map(ip=>ip.trim()).filter(ip=>isIP(ip)));
function photoVisionConfig(){
 const model=process.env.FORTUNE_VISION_MODEL;
 const maxImageTokens=Number(process.env.FORTUNE_VERIFIED_VISION_IMAGE_TOKENS);
 const rates=process.env.FORTUNE_VISION_RATE_USD?.split(",").map(value=>value.trim()?Number(value):NaN);
 const budget=Object.hasOwn(visionPrices,model)?visionPrices[model]:null;
 if(!ai||!budget||!Number.isSafeInteger(maxImageTokens)||maxImageTokens<1||maxImageTokens>260000||
   rates?.length!==3||!rates.every(Number.isFinite)||rates[0]<=0||rates[0]>budget.maxInputRate||
   rates[1]<=0||rates[1]>budget.output||rates[2]<0||rates[2]>rates[0])return null;
 return {model,maxImageTokens,rates};
}
app.get("/api/face-portrait/status",asyncRoute(async(q,s)=>{
  s.set("Cache-Control","no-store");
  return s.json({portraitAvailable:Boolean(portraitConfig()&&photoVisionConfig())});
}));
const photoLiveEnabled=()=>operationsFixture&&process.env.FORTUNE_ENABLE_LOCAL_PHOTO_LIVE==="1";
app.get("/api/dev/photo-readiness",asyncRoute(async(q,s)=>{
 s.set("Cache-Control","no-store");
 if(!operationsFixture)return s.sendStatus(404);
 const config=photoLiveEnabled()&&photoVisionConfig();
 const budgetFrozen=config?Boolean((await getData("aiBudget")).frozen):false;
 const settings=config?await readSettings():null;
 const outputAllowed=config&&["face","palm"].every(kind=>(settings.aiBudgetByProduct?.[kind]?.maxOutput??10500)>=photoOutputLimit);
 s.json({ready:Boolean(config&&outputAllowed)&&!budgetFrozen,model:config?.model??null,maxImageTokens:config?.maxImageTokens??null,version,
   keyConfigured:Boolean(ai),manualEnabled:photoLiveEnabled(),budgetFrozen,maxOutputTokens:photoOutputLimit,photoSchema:photoReportVersion,portraitAvailable:Boolean(config&&portraitConfig()&&!budgetFrozen),
   ...(fieldCheck?{fieldCheck:true,lanShareAvailable:shareStatus==="ready"}:{})});
}));
async function auditPhoto(orderId,kind,usage,code){
 if(!usage?.imageAnalysis||!usage.attempts?.some(attempt=>attempt.requestId||attempt.http||Number.isSafeInteger(attempt.input)))return;
 await photoAudits.change(data=>{
   const entry={orderId,kind,at:new Date().toISOString(),code,usage};
   data.samples=[...(data.samples??[]).slice(-499),entry];
 }).catch(()=>console.error("[PHOTO AUDIT] failed to write measurements"));
}
const verifyOperationsIngress=renderIngressVerifier();
app.use("/api/operations",asyncRoute(async(q,s,next)=>{
 s.set("Cache-Control","no-store");
 if(!operationsFixture&&!await operationsTransport({secure:q.secure,peer:q.socket.remoteAddress,scheme:q.get("x-forwarded-proto"),host:q.get("host"),pinned:opsTlsProxies,verify:verifyOperationsIngress}))
   return s.status(426).json({error:"운영관리에는 HTTPS 연결이 필요합니다."});
 const origin=q.get("origin"),site=q.get("sec-fetch-site");
 if(site&&site!=="same-origin"&&site!=="none"||origin&&
   !["http://"+q.get("host"),"https://"+q.get("host")].includes(origin))return s.sendStatus(403);
 next();
}));
app.post("/api/operations/login",asyncRoute(opsAuth.login));
app.post("/api/operations/logout",asyncRoute(opsAuth.logout));
app.post("/api/operations/password",asyncRoute(opsAuth.changePassword));
app.post("/api/operations/owner-enrollment",asyncRoute(opsAuth.enrollOwner));
app.post("/api/operations/owner-pin",asyncRoute(opsAuth.finishOwnerEnrollment));
app.get("/api/operations/access",(q,s)=>s.json({fixture:operationsFixture,ownerDevicePin,version}));
async function operationsRole(q,s,allowPasswordChange=false){
 const role=await opsAuth.role(q);
 if(!role)s.sendStatus(401);
 else if(role.mustChange&&!allowPasswordChange){s.status(403).json({code:"password_change_required"});return null;}
 else if(role.role==="tester"&&!allowPasswordChange){s.sendStatus(403);return null;}
 return role;
}
// Separate default-off remote store owner portal. Never accepts kiosk owner PIN/session.
const ownerWebOrigin=(()=>{try{const u=new URL(process.env.FORTUNE_OWNER_WEB_ORIGIN??"");return u.protocol==="https:"&&u.origin===process.env.FORTUNE_OWNER_WEB_ORIGIN?u.origin:null}catch{return null}})();
const ownerCostPolicyEnabled=Boolean(pool&&!localReports&&!operationsFixture&&process.env.FORTUNE_OWNER_COST_PREVIEW_ENABLED==="1");
const ownerCostPolicyStore=operationsStore("ownerCostPolicyV2",270076);
const readOwnerCostPolicy=ownerCostPolicyEnabled?async storeId=>{
 const [saved,settings]=await Promise.all([ownerCostPolicyStore.read(),readSettings()]);
 const store=Object.hasOwn(settings.stores??{},storeId)?settings.stores[storeId]:null;
 return store?{history:Object.hasOwn(saved.stores??{},storeId)?saved.stores[storeId]:[]}:null;
}:undefined;
app.post("/api/operations/owner-cost-policy",asyncRoute(async(q,s)=>{
 const actor=await operationsRole(q,s);if(!actor)return;
 if(actor.role!=="hq")return s.sendStatus(403);
 if(!ownerCostPolicyEnabled)return s.sendStatus(404);
 const {action,storeId,policy}=q.body??{},settings=await readSettings();
 if(action==="list"){
  const saved=await ownerCostPolicyStore.read();return s.json({stores:Object.keys(settings.stores??{}).map(id=>({id,name:settings.stores[id].name??id,history:Object.hasOwn(saved.stores??{},id)?saved.stores[id]:[]})),today:saleDay()});
 }
 if(action!=="save")return s.sendStatus(400);
 try{
  const result=await ownerCostPolicyStore.change(state=>appendOwnerCostPolicy(state,{actor,settings,storeId,today:saleDay(),input:policy}));
  return s.json(result);
 }catch(e){if(e.message==="invalid_policy"||e.message==="stale_policy")return s.status(409).json({code:e.message});throw e;}
}));
const ownerReadOnly=remoteOwnerService({enabled:Boolean(pool&&!localReports&&!operationsFixture&&ownerWebOrigin&&process.env.FORTUNE_OWNER_READ_ONLY_ENABLED==="1"),store:operationsStore("remoteOwnerWeb",270075),readSettings,readSales,readCostPolicy:readOwnerCostPolicy,readOnly:true});
installRemoteOwnerReadOnly(app,{service:ownerReadOnly,expectedOrigin:ownerWebOrigin,asyncRoute,
 transport:q=>operationsTransport({secure:q.secure,peer:q.socket.remoteAddress,scheme:q.get("x-forwarded-proto"),host:q.get("host"),pinned:opsTlsProxies,verify:verifyOperationsIngress}),
 authorizeHq:async(q,s)=>{const actor=await operationsRole(q,s);if(!actor)return null;if(actor.role!=="hq"){s.sendStatus(403);return null}return actor}});
const ownerWeb=remoteOwnerService({enabled:Boolean(pool&&!localReports&&!operationsFixture&&ownerPayoutGuardEnabled&&ownerWebOrigin&&process.env.FORTUNE_OWNER_WEB_ENABLED==="1"),store:operationsStore("remoteOwnerWeb",270075),readSettings,readSales,readCostPolicy:readOwnerCostPolicy,bankEncryptionKey:process.env.FORTUNE_OWNER_WEB_BANK_KEY});
installRemoteOwnerWeb(app,{service:ownerWeb,expectedOrigin:ownerWebOrigin,asyncRoute,
 transport:q=>operationsTransport({secure:q.secure,peer:q.socket.remoteAddress,scheme:q.get("x-forwarded-proto"),host:q.get("host"),pinned:opsTlsProxies,verify:verifyOperationsIngress}),
 authorizeHq:async(q,s)=>{const actor=await operationsRole(q,s);if(!actor)return null;if(actor.role!=="hq"){s.sendStatus(403);return null}return actor}});
installMediaImporter(app,{expectedOrigin:process.env.RENDER_EXTERNAL_HOSTNAME?"https://"+process.env.RENDER_EXTERNAL_HOSTNAME:null,enabled:()=>Boolean(pool&&!localReports&&process.env.FORTUNE_KEEPSAKE_MEDIA_IMPORT_ENABLED==="1"),store:pool?postgresMediaImporter(pool):null,hq:async(q,s)=>{const actor=await operationsRole(q,s);if(!actor)return false;if(actor.role!=="hq"){s.sendStatus(403);return false}return true}});
app.post("/api/operations/overview",asyncRoute(async(q,s)=>{
 const operator=await operationsRole(q,s,true);
 if(!operator)return;
 if(operator.mustChange)return s.json({mustChange:true,role:operator.role,id:operator.id,fixture:operationsFixture});
 if(operator.role==="tester")return s.json({role:operator.role,id:operator.id,today:saleDay(),version,fixture:operationsFixture,
   testTransactions:await rehearsalTransactionView({deviceId:"pc1-test"})});
 const settings=operator.role==="sales"?null:await readSettings();
 const knownDevices=settings&&new Map(Object.entries(settings.stores??{}).flatMap(([storeId,store])=>
   Object.entries(store.devices??{}).map(([deviceId,device])=>[storeId+"/"+deviceId,{storeId,deviceId,name:device.name,operating:device.operating,registered:true}])));
 if(knownDevices)for(const row of Object.values(await getData("deviceStatus"))){
   const key=row.storeId+"/"+row.deviceId;
   knownDevices.set(key,{...row,...knownDevices.get(key)});
 }
 const devices=knownDevices&&[...knownDevices.values()]
   .filter(row=>operator.role==="hq"||row.storeId===operator.storeId)
   .map(({storeId,deviceId,name,operating,registered,lastSeen,clientVersion,serverVersion,fault,faultAt,equipment,equipmentCheckedAt})=>({
     storeId,deviceId,name,operating,registered,lastSeen,clientVersion,serverVersion,fault,faultAt,equipment,equipmentCheckedAt,
     online:Date.now()-Date.parse(lastSeen)<180000
   }));
 const meta={role:operator.role,id:operator.id,today:saleDay(),version,fixture:operationsFixture};
 if(operator.role==="owner"){
   const overview=ownerOverview(await readSales(),operator.storeId);
   const sameStore=operator.storeId===configuredStore;
   const query=ownerKioskQuery({actor:operator,settings,configuredStore,configuredDevice,
     offers:sameStore?runtimeCatalog(settings):[],paymentStatus:customerValidation?"unavailable":paymentReadiness(settings.paymentProvider??"mock",mockPayments),transactions:overview.transactions});
   return s.json({...meta,storeId:operator.storeId,devices,...overview,ownerKiosk:query});
 }
 const leads=Object.values(await getData("leads")).filter(lead=>operator.role==="hq"||lead.assignee===operator.id);
 const sales=operator.role==="hq"?await readSales():null;
 const stores=sales?[...new Set([configuredStore,...Object.keys(settings.stores??{}),
   ...sales.map(row=>row.storeId??"default"),...devices.map(row=>row.storeId)].filter(kioskId))].sort():undefined;
 const storeSales=stores?.map(storeId=>{
   const {count,amount,netAmount}=ownerOverview(sales,storeId);
   const store=Object.hasOwn(settings.stores??{},storeId)?settings.stores[storeId]:null;
   return {storeId,name:store?.name??storeId,location:store?.location,contact:store?.contact,
     contractStart:store?.contractStart,contractEnd:store?.contractEnd,contract:store?.contract,count,amount,netAmount};
 });
 let validationSamples,modelComparisons;
 if(operator.role==="hq"&&localReports&&isolatedDir&&!operationsFixture){
   const root=path.resolve(".dev41-validation");
   const archive=(file)=>{
     try{return JSON.parse(fs.readFileSync(path.join(root,file),"utf8"));}
     catch(error){if(error.code==="ENOENT")return null;throw error;}
   };
   validationSamples=validationCostSamples(["initial","recheck","sol-comparison","dev47-annual",
     "dev47-sol-saju","dev47-sol-tarot","dev47-sol-couple","dev47-sol-annual"].flatMap(phase=>{
     const checkpoint=archive(phase+"/checkpoint.json");
     return checkpoint?[{phase,...checkpoint}]:[];
   }));
   const references={saju:["recheck/case-1-saju","dev47-sol-saju/case-1-saju"],
     premium:["initial/case-1-premium","sol-comparison/case-1-premium"],tarot:["initial/case-2-tarot","dev47-sol-tarot/case-1-tarot"],
     couple:["initial/case-3-couple","dev47-sol-couple/case-1-couple"],annual:["dev47-annual/case-1-annual","dev47-sol-annual/case-1-annual"]};
   modelComparisons=Object.entries(references).map(([kind,[astra,sol]])=>({kind,
     astra:modelComparisonSample(archive(astra+".json"),kind,"gpt-6.2-astra"),
     sol:modelComparisonSample(archive(sol+".json"),kind,"gpt-6.2-sol")}));
 }
 const transactions=sales?ownerOverview(sales).transactions:undefined;
 const accounts=settings?await opsAuth.list():undefined;
 const testHistory=operator.role==="hq"?await rehearsalTransactionView():undefined;
 s.json({...meta,...(operator.role==="hq"?{ownerReadOnlyEnabled:ownerReadOnly.enabled()}:{}),leads,stores,storeSales,devices,transactions,testTransactions:testHistory,accounts,exchangeRate:settings?.exchangeRate,costFx:settings?{...(await orderCostFx(settings)),autoEnabled:fxEnabled,schedule:fxSource.scheduleKst}:undefined,ecbReference:settings?await hqEcbReference(settings):undefined,validationSamples,modelComparisons,productCosts:sales?productCostOverview(sales,await getData("aiBudget")):undefined,
   photoSamples:sales&&operationsFixture?(await photoAudits.read()).samples??[]:undefined,
   ai:settings?aiStatus(settings):undefined});
}));
app.post("/api/operations/account",asyncRoute(async(q,s)=>{
 const actor=await operationsRole(q,s);
 if(!actor)return;
 if(actor.role!=="hq")return s.sendStatus(403);
 const settings=await readSettings();
 const stores=[configuredStore,...Object.keys(settings.stores??{})];
 const {status,...body}=await opsAuth.save(q,q.body?.account,stores);
 s.status(status).json(body);
}));
app.post("/api/operations/catalog",asyncRoute(async(q,s)=>{
 const operator=await operationsRole(q,s);
 if(!operator)return;
 if(operator.role!=="hq")return s.sendStatus(403);
 const current=await readSettings();
 if(q.body?.budget!==undefined){
   const {product,policy}=q.body.budget??{};
   const aiBudgetByProduct={[product]:policy};
   if(!products.some(item=>item.key===product)||catalogSettingsError({aiBudgetByProduct}))
     return s.status(400).json({error:"상품별 AI 예산 설정을 확인해 주세요."});
   await opsSettings.change(settings=>{settings.aiBudgetByProduct={...settings.aiBudgetByProduct,...aiBudgetByProduct};});
   return s.json({ok:true});
 }
 if(q.body?.changes!==undefined){
   try{await opsSettings.change(settings=>{
     const change=q.body.changes;
     const fxOnly=change&&typeof change==="object"&&Object.keys(change).every(key=>["catalog","exchangeRate"].includes(key))&&Object.keys(change.catalog??{}).length===0&&Object.hasOwn(change,"exchangeRate");
     if(!fxOnly&&q.body.catalogRevision!==catalogRevision(settings))throw Error("stale_catalog");
     editOperationsCatalog(settings,change);
   });}
   catch(error){if(error.message==="stale_catalog")return s.status(409).json({error:"상품 설정이 변경되었습니다. 다시 불러와 주세요."});if(error.message==="invalid_settings")return s.status(400).json({error:"상품 가격 또는 적용 범위를 확인해 주세요."});throw error;}
   return s.json({ok:true});
 }
 const input=q.body?.settings;
 if(input!==undefined){
   if(!input||typeof input!=="object"||Array.isArray(input)||Object.keys(input).some(key=>!["catalog","stores","exchangeRate","aiBudgetByProduct"].includes(key)))
     return s.sendStatus(400);
   const error=catalogSettingsError(input);
   if(error)return s.status(400).json({error});
   try{await opsSettings.change(settings=>{
     if(q.body.catalogRevision!==catalogRevision(settings))throw Error("stale_catalog");
     Object.assign(settings,input);
   });}catch(error){if(error.message==="stale_catalog")return s.status(409).json({error:"상품 설정이 변경되었습니다. 다시 불러와 주세요."});throw error;}
   return s.json({ok:true});
 }
 s.json(catalogAdminPayload(current));
}));
app.post("/api/operations/directory",asyncRoute(async(q,s)=>{
 const actor=await operationsRole(q,s);
 if(!actor)return;
 if(actor.role!=="hq")return s.sendStatus(403);
 try{await opsSettings.change(settings=>editDirectory(settings,q.body?.entry));}
 catch(error){if(error.message==="invalid_settings")return s.status(400).json({error:"등록 정보, 매장 배정 또는 계약 기간을 확인해 주세요."});throw error;}
 s.json({ok:true});
}));
app.post("/api/operations/settlement",asyncRoute(async(q,s)=>{
 const operator=await operationsRole(q,s);
 if(!operator)return;
 if(operator.role==="sales")return s.sendStatus(403);
 const {action,orderId,reference,storeId,amountUsd,refundAmount,period}=q.body;
 if(!action){
   const store=operator.role==="owner"?operator.storeId:kioskId(storeId);
   if(!store)return s.sendStatus(400);
   const sales=await readSales();
   const result=ownerOverview(sales,store);
   if(operator.role==="hq"){
     result.orders=sales.filter(row=>(row.storeId??"default")===store).map(row=>row.orderId);
     if(operationsFixture)result.projection=projectSettlementAdjustments(sales,store);
   }
   return s.json(result);
 }
 if(operator.role!=="hq"||action==="simulate_refund"&&!operationsFixture)return s.sendStatus(403);
 try{
   await withSalesLock(async(sales,write,client)=>{
     const index=sales.findIndex(row=>row.orderId===orderId);
     const at=new Date().toISOString(),row=sales[index];
     if(action==="invoice"){
       if(!row||row.provider==="mock"||!kioskId(reference)||!Number.isFinite(amountUsd)||amountUsd<0||amountUsd>1000)throw Error("invalid_state");
       if(row.providerInvoice?.reference===reference&&row.providerInvoice.amountUsd===amountUsd)return;
       if(row.providerInvoice)throw Error("invalid_state");
       sales[index]={...row,providerInvoice:{reference,amountUsd,at,confirmedBy:operator.id,source:"operator_reconciled"}};
     }else if(action==="schedule")sales[index]=scheduleSettlement(row,period);
     else if(action==="refund"||action==="simulate_refund")
       sales[index]=recordRefund(sales,index,{reference,amount:refundAmount??(action==="refund"?row?.amount:undefined),candidate:action==="simulate_refund"},at);
     else if(ownerPayoutGuardEnabled&&["confirm","paid"].includes(action)){
       if(!client)throw Error("owner_payout_not_ready");
       // Lock order: existing sales lock 270010, then existing remote owner lock 270075.
       // No nested pool transaction, no provider I/O, no transfer. Future trusted reader
       // must use THIS same transaction and cannot be a browser/HQ supplied payload.
       await client.query("SELECT pg_advisory_xact_lock(270075)");
       const {rows}=await client.query("SELECT value FROM kiosk_data WHERE name='remoteOwnerWeb'");
       const ownerState=rows[0]?.value??{};
       const guard=await enforceOwnerPayout({enabled:true,sales,ownerState,action,orderId,reference,actor:operator,at,
         evidenceKey:process.env.FORTUNE_OWNER_WEB_INVOICE_EVIDENCE_KEY,
         readTrustedSnapshot:undefined}); // deliberately HOLD until authoritative adapters are installed
       if(guard.duplicate)return;
       sales[index]=guard.next;guard.commit();
       await client.query("INSERT INTO kiosk_data(name,value) VALUES('remoteOwnerWeb',$1::jsonb) ON CONFLICT(name) DO UPDATE SET value=EXCLUDED.value",[JSON.stringify(ownerState)]);
     }else sales[index]=recordSettlement(row,action,reference,at);
     await write(sales);
   });
   s.json({ok:true});
 }catch(error){if(error.message==="invalid_state"||/^owner_payout_[a-z_]+$/.test(error.message))return s.status(409).json({code:error.message});throw error;}
}));
let leadWrites=Promise.resolve();
function withLeadLock(work){
 if(pool)return (async()=>{
   const client=await pool.connect();
   try{
     await client.query("BEGIN");
     await client.query("SELECT pg_advisory_xact_lock(270011)");
     const {rows}=await client.query("SELECT value FROM kiosk_data WHERE name='leads'");
     const result=await work(rows[0]?.value??{},leads=>client.query(
       "INSERT INTO kiosk_data(name,value) VALUES('leads',$1::jsonb) ON CONFLICT(name) DO UPDATE SET value=EXCLUDED.value",[JSON.stringify(leads)]));
     await client.query("COMMIT");
     return result;
   }catch(error){await client.query("ROLLBACK");throw error;}
   finally{client.release();}
 })();
 const queued=leadWrites.then(async()=>work(await getData("leads"),leads=>putData("leads",leads)));
 leadWrites=queued.catch(()=>{});
 return queued;
}
app.post("/api/operations/lead",asyncRoute(async(q,s)=>{
 const operator=await operationsRole(q,s);
 if(!operator)return;
 if(operator.role==="owner")return s.sendStatus(403);
 const input=q.body?.lead;
 if(!input||!kioskId(input.id))return s.status(400).json({code:"invalid_lead"});
 const work=withLeadLock(async(all,write)=>{
   const previous=Object.hasOwn(all,input.id)?all[input.id]:undefined;
   if(input.paymentReference&&operator.role!=="hq")throw Error("forbidden");
   if(input.paymentReference&&Object.values(all).some(lead=>lead.id!==input.id&&lead.commissionPayment?.reference===input.paymentReference))
     throw Error("invalid_state");
   const now=new Date().toISOString();
   const lead=input.paymentReference?commissionPayment(previous,input.paymentReference,now):updateLead(previous,input,operator,now);
   await write({...all,[lead.id]:lead});
   return lead;
 });
 try{s.json(await work);}
 catch(error){
   if(error.message==="forbidden")return s.sendStatus(403);
   if(error.message==="invalid_lead")return s.status(400).json({code:"invalid_lead"});
   if(error.message==="invalid_state")return s.status(409).json({code:"invalid_state"});
   throw error;
 }
}));
function paymentFields(body){
 const {productKey,orderId,amount,reportProof}=body??{};
 if(typeof productKey!=="string"||!Object.hasOwn(defaultSettings.prices,productKey)||typeof orderId!=="string"||!/^K[0-9]{8,24}$/.test(orderId)||
    typeof reportProof!=="string"||!/^[a-f0-9]{64}$/.test(reportProof)||!Number.isSafeInteger(amount)||amount<=0)return null;
 return {productKey,orderId,amount,reportProof};
}
app.post("/api/payment/status",asyncRoute(async(q,s)=>{
 s.set("Cache-Control","no-store");
 const fields=paymentFields(q.body);
 if(!fields)return s.sendStatus(400);
 const row=(await readSales()).find(row=>row.orderId===fields.orderId&&row.productKey===fields.productKey&&
   row.amount===fields.amount&&row.reportProofHash===proofHash(fields.reportProof));
 // Absence from the local journal does not establish that a terminal declined the transaction.
 const status=!row?"UNCONFIRMED":row.refund||row.cancellation?"CLOSED":"PAID";
 s.json({status});
}));
app.post("/api/payment/confirm",asyncRoute(async(q,s)=>{
 if(localReports)return s.status(403).json({ok:false,message:"점검판에서는 결제를 승인하지 않습니다."});
 s.set("Cache-Control","no-store");
 const fields=paymentFields(q.body);
 if(!fields){
   return s.status(400).json({ok:false,message:"선택 서비스 또는 주문 정보를 확인해 주세요."});
 }
 const {productKey,orderId,amount,reportProof}=fields;
 const cfg=await readSettings();
 const response=await withSalesLock(async(sales,write)=>{
   const hash=proofHash(reportProof);
   const existing=sales.find(row=>row.orderId===orderId);
   if(existing){
     if(existing.reportProofHash!==hash||existing.productKey!==productKey||existing.amount!==amount)
       return {status:409,body:{ok:false,message:"기존 주문 정보와 일치하지 않습니다. 접수 번호를 직원에게 알려 주세요."}};
     if(existing.refund||existing.cancellation)return {status:409,body:{ok:false,status:"CLOSED",message:"이미 취소 또는 환불된 접수입니다."}};
     return {status:200,body:{ok:true,status:"PAID",orderId,amount,provider:existing.provider,reused:true}};
   }
   if(publicPrelaunch)return {status:403,body:{ok:false,status:"SALE_UNAVAILABLE",message:"점검판에서는 결제를 승인하지 않습니다."}};
   const day=saleDay();
   const offer=catalogFor(cfg,configuredStore,day,false,configuredDevice).find(item=>item.key===productKey);
   // Keep new camera sales blocked until the physical workflow and image cost ceiling are verified.
   if(!offer||isPhotoProduct(productKey)||saleHeld(productKey))
     return {status:403,body:{ok:false,status:"SALE_UNAVAILABLE",message:"현재 선택하신 상담의 판매가 중지되었습니다."}};
   if(amount!==offer.price)
     return {status:400,body:{ok:false,status:"PRICE_CHANGED",message:"판매 가격이 변경되었습니다. 직원에게 문의해 주세요."}};
   const provider=cfg.paymentProvider||"mock";
   if(paymentReadiness(provider,mockPayments)==="unavailable")
     return {status:503,body:{ok:false,status:"NOT_CONFIGURED",message:"결제 단말기가 연결되어 있지 않습니다."}};
   if(provider==="mock"&&!["127.0.0.1","::1","::ffff:127.0.0.1"].includes(q.socket.remoteAddress))
     return {status:403,body:{ok:false,status:"TEST_NOT_ALLOWED",message:"모의 결제는 이 키오스크에서만 사용할 수 있습니다."}};
   if(!mockPayments&&(!saleVoiceConfigured(productKey,cfg)||!await confirmVoiceProvider()))
     return {status:503,body:{ok:false,status:"VOICE_NOT_READY",message:"상담 음성 준비 중입니다. 결제되지 않았습니다."}};
   const futurePaidPolicy=kind=>paidBillingPolicy(reportPolicy(cfg,kind,orderId,false),prospectivePaidBilling({kind,provider,ready:paymentReadiness(provider,mockPayments)!=="unavailable"}));
   if(productKey==="annual"&&annualOpusRequested()&&(!pool||!annualOpusPaymentReady({ledger:await getData("aiBudget")??{},sales,policy:futurePaidPolicy("annual")})))
      return {status:503,body:{ok:false,status:"AI_NOT_READY",message:"신년운세 Opus 분석 준비가 완료되지 않았습니다. 결제되지 않았습니다."}};
    if(productKey==="annual"&&!annualOpusRequested()&&annualSonnetRequested()&&(!pool||!annualSonnetPaymentReady({ledger:await getData("aiBudget")??{},sales,policy:futurePaidPolicy("annual")})))
     return {status:503,body:{ok:false,status:"AI_NOT_READY",message:"신년운세 분석 준비가 아직 완료되지 않았습니다. 결제되지 않았습니다."}};
   if(productKey==="premium"&&premiumOpusRequested()&&(!pool||!premiumOpusPaymentReady({ledger:await getData("aiBudget")??{},sales,policy:futurePaidPolicy("premium")})))
     return {status:503,body:{ok:false,status:"AI_NOT_READY",message:"프리미엄 상담 준비가 아직 완료되지 않았습니다. 결제되지 않았습니다."}};
   if(productKey==="tarot"&&tarotOpusRequested()&&(!tarotLiveEnabled||!pool||!tarotOpusPaymentReady({ledger:await getData("aiBudget")??{},sales,policy:futurePaidPolicy("tarot")})))
     return {status:503,body:{ok:false,status:"AI_NOT_READY",message:"타로 분석 준비가 완료되지 않았습니다."}};
   if(productKey==="couple"&&coupleOpusRequested()&&(!pool||!coupleOpusPaymentReady({ledger:await getData("aiBudget")??{},sales,policy:futurePaidPolicy("couple")})))
      return {status:503,body:{ok:false,status:"AI_NOT_READY",message:"궁합 상담 준비가 완료되지 않았습니다. 결제되지 않았습니다."}};
    const fxSnapshot=await orderCostFx(cfg);
   const ecbEstimateFx=await prospectiveEcbQuote(fxSnapshot);
    const annualModelAtPayment=productKey==="annual"?(annualOpusRequested()?annualOpusAtPayment(productKey,process.env,futurePaidPolicy("annual")):annualSonnetAtPayment(productKey,process.env,futurePaidPolicy("annual"))):null;
    const requiredSnapshot=requiresOpusNewReceipt(productKey)?requestedOpusSnapshot(productKey,futurePaidPolicy(productKey)):null;
    if(!newOpusSnapshotReady(productKey,requiredSnapshot))return {status:503,body:{ok:false,status:"AI_NOT_READY",message:"현재 신규 상담은 Opus 모델 준비가 완료되어야 결제할 수 있습니다. 결제되지 않았습니다."}};
    if(productKey==="annual"&&annualOpusRequested()&&!annualModelAtPayment)return {status:503,body:{ok:false,status:"AI_NOT_READY",message:"신년운세 Opus 모델 준비가 완료되지 않았습니다. 결제되지 않았습니다."}};
   const result=await confirmPayment({amount,orderId,provider});
   if(!result.ok)return {status:503,body:result};
   sales.push({orderId,amount,provider,product:productKey,productKey,reportProofHash:hash,createdAt:new Date().toISOString(),
     storeId:configuredStore,deviceId:configuredDevice,offerName:offer.name,businessDate:day,
     reportModelAtPayment:productKey==="tarot"&&tarotLiveEnabled?tarotStarter:reportModel(cfg,productKey),
     ...(annualModelAtPayment??{}),
      ...(faceOpusAtPayment(productKey)??{}),
     ...(coupleOpusAtPayment(productKey,process.env,futurePaidPolicy("couple"))??{}),
     ...(productKey==="tarot"&&tarotLiveEnabled?(tarotOpusAtPayment(productKey,process.env,futurePaidPolicy("tarot"))??{tarotPolicyAtPayment:tarotLivePolicy}):{}),
     ...(productKey==="premium"?(premiumOpusAtPayment(productKey,process.env,futurePaidPolicy("premium"))??{premiumPolicyAtPayment:premiumHybridPolicy}):{}),
      ...(requiredSnapshot??{}),
     annualYear:productKey==="annual"?annualSaleYear(day,offer.annualMode):undefined,
     settlement:{...settlementSnapshot(amount,cfg.stores?.[configuredStore]?.contract,fxSnapshot.rate),...(fxSnapshot.rate?{fxSnapshot}:{})},
     ...(ecbEstimateFx?{ecbEstimateFx}:{}),refund:null,cancellation:null});
   await write(sales);
   return {status:200,body:result};
 });
 s.status(response.status).json(response.body);
}));
const mockPayments=!publicPrelaunch&&process.env.FORTUNE_ENABLE_MOCK_PAYMENTS==="1";
const continuingImage=customerValidation&&staffFaceQa?.continuing===true;
const singleFaceEdit=customerValidation&&singleStaffFace?singleFaceEditConfig():null;
const faceTransform=makeFaceTransform({
 single:singleFaceEdit?{config:singleFaceEdit,rate:async()=> (await orderCostFx(await readSettings())).rate,ledger:async q=>operatorRecordingRequested()?(await operatorCurrent(q))?.ledgers.edit??null:await getData("staffFaceOpusRecordingEditBudget")??{},transaction:(work,item,phase)=>item?.operatorCase?budgetTransaction(state=>{const row=state.cases?.[item.operatorCase];if(!row||row.key!==item.id||row.bounds.edit!==singleFaceEdit.ceiling)throw Error("recording_scope_invalid");return withRecordingLedger(state,{caseId:row.id,sessionHash:row.sessionHash,deviceHash:row.deviceHash,key:row.key,scope:"edit",phase},work);},"staffFaceOperatorCases"):budgetTransaction(work,"staffFaceOpusRecordingEdit")}:null,
 trial:publicPrelaunch,
 staffScoped:customerValidation,
 staffPilot:customerValidation&&(continuingImage||staffFaceQa?.pilot===true)?staffFaceTransformConfig(process.env,continuingImage?staffFaceContinuingConfig(process.env):null):null,
 active:single=>Boolean(!localReports&&!mockPayments&&pool&&(single?faceOpusConfigured():ai&&photoVisionConfig())&&process.env.RENDER_EXTERNAL_HOSTNAME&&(!customerValidation||continuingImage||staffFaceQa?.pilot===true&&Date.now()<staffFaceQa.endsAt)),
 origin:rehearsalOrigin,
 session:faceTrialSession,
 unlimitedOwner:q=>Boolean(customerFaceSession(q)),
 menu:async()=>((await getData("rehearsalMenu"))??rehearsalKeys).includes("face"),
 settings:readSettings,sales:readSales,policy:reportPolicy,
 ledger:async()=>await getData(continuingImage?"staffFaceContinuingTransformBudget":customerValidation?"staffFaceTransformBudget":publicPrelaunch?"rehearsalAiBudget":"aiBudget")??{},
 transaction:work=>budgetTransaction(work,continuingImage?"staffFaceContinuingTransform":customerValidation?"staffFaceTransform":publicPrelaunch?"rehearsal":false)
});
let saleWrites=Promise.resolve();
function withSalesLock(work){
 if(pool)return (async()=>{
   const client=await pool.connect();
   try{
     await client.query("BEGIN");
     await client.query("SELECT pg_advisory_xact_lock(270010)");
     const {rows}=await client.query("SELECT value FROM kiosk_data WHERE name='sales'");
     const response=await work(rows[0]?.value??[],sales=>client.query(
       "INSERT INTO kiosk_data(name,value) VALUES('sales',$1::jsonb) ON CONFLICT(name) DO UPDATE SET value=EXCLUDED.value",
       [JSON.stringify(sales)]),client);
     await client.query("COMMIT");
     return response;
   }catch(error){await client.query("ROLLBACK");throw error;}
   finally{client.release();}
 })();
 const next=saleWrites.then(async()=>work(await readSales(),writeSales));
 saleWrites=next.catch(()=>{});
 return next;
}
async function recordReportAudit(orderId,code,usage,modelSelection){
 try{
   await withSalesLock(async(sales,write)=>{
     const order=sales.find(row=>row.orderId===orderId);
     if(!order)return;
     if(code)order.lastReportFailure={code,at:new Date().toISOString()};
     order.reportAttempts??=[];
     const exchangeRate=order.settlement?.exchangeRate;
     order.reportAttempts.push({code:code??null,at:new Date().toISOString(),usage:usage??null,
       ...(modelSelection?{modelSelection}:{}),
       aiKrw:Number.isFinite(exchangeRate)&&Number.isFinite(usage?.estimatedUsd)?Math.round(exchangeRate*usage.estimatedUsd):null,
       costBasis:Number.isFinite(usage?.estimatedUsd)?"usage_times_rate":"unavailable",providerBilledUsd:null,
       voiceCost:null,otherServiceCost:null});
     await write(sales);
   });
 }catch{console.error("[REPORT] order audit write failed");}
}
const proofHash = proof => createHash("sha256").update(proof).digest("hex");
const inFlightReports=new Set();

async function claimPremiumReceipt(orderId){
  if(!pool)return ()=>{};
  const holder=randomBytes(16).toString("hex");
  const sql="INSERT INTO premium_read_leases(order_id, holder, until_at) VALUES($1,$2,now()+interval '6 minutes') "+
    "ON CONFLICT(order_id) DO UPDATE SET holder=EXCLUDED.holder, until_at=EXCLUDED.until_at "+
    "WHERE premium_read_leases.until_at<=now() RETURNING holder";
  const result=await pool.query(sql,[proofHash(orderId),holder]);
  if(!result.rowCount)return null;
  return ()=>pool.query("DELETE FROM premium_read_leases WHERE order_id=$1 AND holder=$2",[proofHash(orderId),holder]);
}
async function persistReport(id,data){
 const days=reportRetentionDays(await readSettings());
 return resultStore.change(stored=>{
  const previous=stored[id];
  const anchor=previous&&!previous.draftVersion?stampResult(previous,days):data;
  const finished=withoutPhotoOriginal(stampResult({...data,expiresAt:anchor.expiresAt},days));
  stored[id]=finished;
  data.expiresAt=finished.expiresAt;
 });
}
app.post("/api/admin/report-model",asyncRoute(async(q,s)=>{
 if(!validPin(q.body.pin))return s.sendStatus(401);
 let available=null, connection=ai?"unavailable":"missing";
 if(ai){
  try{
   const accessible=new Set();
   for await(const {id} of ai.models.list({timeout:5000,maxRetries:0}))accessible.add(id);
   available=[...reportModels,premiumReportModel].filter(id=>accessible.has(id));connection="connected";
  }
  catch(e){console.error("[REPORT MODELS]",e.status||e.name);}
 }
 const settings=await readSettings();
 const vision=photoVisionConfig();
 const staffVoiceEnabled=customerValidation&&rehearsalBomisori.enabled;
 const modelPolicyBounds={premium:[premiumOpusOrderReserve,premiumOpusMaxInput,premiumOpusMaxOutput],couple:[coupleOpusOrderReserve,25000,8500],annual:annualOpusRequested()?[annualOpusOrderReserve,annualOpusMaxInput,annualOpusMaxOutput]:[annualSonnetOrderReserve,annualSonnetMaxInput,annualSonnetMaxOutput],tarot:[tarotStaffOrderReserve,tarotOpusMaxInput,tarotStaffMaxOutput]};
 const tariffPolicy=staffRecordingPolicy(reportPolicy(settings,"tarot","model-status-read-only",false),settings.aiBudgetByProduct?.tarot,"tarot",tarotOpusModel);
 const tariffRequested=tarotOpusRequested();
 const paidPolicyStatus=kind=>paidBillingPolicy({},paidBillingEnabled(process.env,kind)); // Configuration status only, never used for report/charge.
 const annualStatus=annualOpusStatus();
 const modelRoutes={
  premium:{paid:premiumOpusRequested()?premiumOpusModel:"gpt-6.2-sol → 필요한 경우 Astra",configured:premiumOpusRequested()?Boolean(premiumOpusAtPayment("premium",process.env,paidPolicyStatus("premium"))):Boolean(ai),staffConfigured:premiumOpusRequested()?premiumOpusConfigured():Boolean(ai)},
  couple:{paid:coupleOpusRequested()?coupleOpusModel:reportModel(settings,"couple"),configured:coupleOpusRequested()?Boolean(coupleOpusAtPayment("couple",process.env,paidPolicyStatus("couple"))):Boolean(ai),staffConfigured:coupleOpusRequested()?coupleOpusConfigured():Boolean(ai)},
  annual:{paid:annualOpusRequested()?annualOpusModel:annualSonnetRequested()?annualSonnetModel:reportModel(settings,"annual"),configured:annualOpusRequested()?annualStatus.paidModelConfigured:annualSonnetRequested()?Boolean(annualSonnetAtPayment("annual",process.env,paidPolicyStatus("annual"))):Boolean(ai),staffConfigured:annualOpusRequested()?annualStatus.staffFiniteConfigured:annualSonnetRequested()?annualSonnetConfigured():Boolean(ai)},
  tarot:{paid:tariffRequested?tarotOpusModel:tarotLiveEnabled?tarotStarter:reportModel(settings,"tarot"),configured:tariffRequested?Boolean(tarotLiveEnabled&&tarotOpusAtPayment("tarot",process.env,paidPolicyStatus("tarot"))):Boolean(ai),staffConfigured:tariffRequested?Boolean(tarotLiveEnabled&&tarotStaffConfigured()&&tariffPolicy.maxOutput>=tarotStaffMaxOutput&&tariffPolicy.orderLimit>=tarotStaffOrderReserve):Boolean(ai)},
  face:{paid:faceOpusRequested()?faceOpusModel:vision?.model??null,configured:faceOpusRequested()?faceOpusConfigured():Boolean(vision&&staffFaceActive(staffFaceQa,vision)),voice:"보미 · 최대 3개 예약 단위"},
  saju:{paid:reportModel(settings,"saju"),configured:Boolean(ai)},palm:{paid:vision?.model??null,configured:Boolean(vision)}
 };
 for(const kind of ["premium","couple","annual","tarot"]){
  const policy=staffRecordingPolicy(reportPolicy(settings,kind,"model-status-read-only",false),settings.aiBudgetByProduct?.[kind],kind,modelRoutes[kind].paid),[reserve,minInput,minOutput]=modelPolicyBounds[kind];
  const target=modelRoutes[kind].paid;
  const claude=target.startsWith("claude-");
  const capOk=claude&&staffRecordingPolicyReady(policy,kind,target);
  const opusRequired=target!==annualSonnetModel&&target==="claude-opus-5-6";
  Object.assign(modelRoutes[kind],{staff:customerValidation?(opusRequired?target:"claude-opus-5-6 (준비 보류)"):null,staffTestReady:Boolean(customerValidation&&opusRequired&&modelRoutes[kind].staffConfigured&&staffVoiceEnabled&&capOk&&(kind!=="tarot"||tarotRehearsalBomisori.enabled)),
   analysisReserveMicroUsd:claude?reserve:null,staffVoiceMaxCharacters:4800,staffVoiceMaxCalls:kind==="couple"?30:18,
   staffOrderLimitMicroUsd:policy.orderLimit,staffMaxOutput:policy.maxOutput,requiredMaxOutput:claude?minOutput:null,
   voice:staffVoiceEnabled&&(kind!=="tarot"||tarotRehearsalBomisori.enabled)?"보미 · 전체 계획 사전 확인":"보미 연결 미확인"});
 }
 modelRoutes.face.staff=customerValidation?(faceOpusRequested()?faceOpusModel:"claude-opus-5-6 (준비 보류)"):null;
 const staffFaceCap=staffFaceRecordingVoiceCap((await orderCostFx(settings)).rate);
 modelRoutes.face.staffCostReady=Boolean(customerValidation&&faceOpusRequested()&&staffFaceQa?.continuing&&staffFaceCap&&(singleStaffFace?await staffOpusFaceReady(q):faceBomiService(false)?.enabled&&faceOpusStaffActive(staffFaceQa)&&staffFaceHasCapacity(await getData(staffFaceVisionLedger)??{},staffFaceQa)&&faceOpusVoiceBudgetReady(await getData("staffFaceContinuingBomiBudget")??{},staffFaceBomiQa,staffFaceCap)));
 if(customerValidation&&singleStaffFace){const [oldVision,oldVoice,newVision,newVoice]=await Promise.all([getData(staffFaceVisionLedger),getData("staffFaceContinuingBomiBudget"),getData("staffFaceOpusRecordingAiBudget"),getData("staffFaceOpusRecordingBomiBudget")]);modelRoutes.face.singleRecording={campaign:"face-opus-recording-20261226-1",ready:modelRoutes.face.staffCostReady,visionCapMicroUsd:420000,voiceCapMicroUsd:staffFaceCap,...recordingLedgerStatus(oldVision,oldVoice,newVision,newVoice)};}
 for(const kind of ["face","premium","couple","annual","tarot"]){if(modelRoutes[kind])modelRoutes[kind].newOpusRequired=requiresOpusNewReceipt(kind);}
 s.json({configured:!!ai,connection,selected:reportModel(settings),choices:reportModels,available,rates:reportModelRates,modelRoutes,allFiveOpusRequired:allFiveOpusRequired(),customerValidation,staffVoiceEnabled,paidChargingBlocked:publicPrelaunch,
   localDefaults:localReports?localProductModels:undefined,
   byProduct:Object.fromEntries(reportProductKeys.map(kind=>[kind,reportModel(settings,kind)])),
   resultVoiceAvailable:Boolean(!localReports&&resultVoice(settings)),
   paymentStatus:localReports?"preview":mockPayments&&(settings.paymentProvider??"mock")==="mock"?"mock":"unavailable"});
}));
const reserveLocalFacePortrait=makeLocalPortraitReservations();
async function reserveFacePortraitForOrder({dev,orderId,config,expectedProofHash}){
  if((await getData("aiBudget")).frozen)return false;
  if(dev)return reserveLocalFacePortrait(orderId,config.cap);
  return withSalesLock(async(sales,write)=>{
    if(!portraitSaleReservation(sales,orderId,config.cap,Date.now(),{expectedProofHash}))return false;
    await write(sales);
    return true;
  });
}
async function noteFacePortraitForOrder(orderId,data){
  try{
    await withSalesLock(async(sales,write)=>{
      const row=sales.find(item=>item.orderId===orderId);
      if(!row?.[PORTRAIT_ATTEMPT])return;
      row[PORTRAIT_ATTEMPT]={...row[PORTRAIT_ATTEMPT],...data,state:data.status,
        estimatedImageOutputUsd:data.status==="ready"?portraitOutputEstimateUsd:null};
      await write(sales);
    });
  }catch{console.warn("[FACE PORTRAIT] audit unavailable");}
}
app.post("/api/report",(q,s,next)=>{
 if(!staffNight(q))return next();
 const ctx={stage:"report",active:()=>false};
 return nightScope.run(ctx,next);
},asyncRoute(async(q,s)=>{
 s.setHeader("Cache-Control","no-store");
 const {orderId,reportProof,kind,mode="live",reportDate,reportReferenceTime,progressive}=q.body||{};
 let input=q.body?.input;
 const requestedQa=q.body?.foreignQaLocale;
 const scopedLocale=qaLocale(requestedQa);
 if(requestedQa!==undefined&&(!scopedLocale||!foreignQaReady()||!rehearsalOrder.test(orderId??"")||isPhotoProduct(kind)||!trialId(q)||!rehearsalOrigin(q)))return s.sendStatus(403);
 if(scopedLocale&&input!==undefined)input=syntheticForeignInput(kind,input);
 if(isPhotoProduct(kind)&&q.body)delete q.body.input;
 const dev=localReports&&["::1","127.0.0.1","::ffff:127.0.0.1"].includes(q.socket.remoteAddress)&&/^TEST-K[0-9]{8,24}$/.test(orderId||"");
 const rejectPhoto=(status,code,reason=code)=>{
  console.warn("[PHOTO REQUEST]",{version,kind,code,reason,status});
  return s.status(status).json({code,...(fieldCheck&&dev&&reason!==code?{checkDetail:reason}:{})});
 };
  const rehearsal=publicPrelaunch&&typeof orderId==="string"&&rehearsalOrder.test(orderId);
  const benchmark=q.get("x-fortune-operator-benchmark")!==undefined;
  if(benchmark&&(!customerValidation||!rehearsal||q.get("x-fortune-operator-benchmark")!==benchmarkKey||Date.now()>=benchmarkEnds))
    return s.status(403).json({code:"benchmark_closed"});
  const staffFace=rehearsal&&customerValidation&&kind==="face";
  const ownerFaceSession=rehearsal?customerFaceSession(q):null;
  const ownerFace=Boolean(ownerFaceSession&&staffFace);
  // Not a paid receipt. Only authenticated staff validation can select the real provider route.
  const staffModelValidation=rehearsal&&customerValidation&&!ownerFaceSession&&!benchmark&&!scopedLocale&&["face","premium","couple","annual","tarot"].includes(kind);
  if(staffFace&&benchmark)return s.status(403).json({code:"benchmark_closed"});
  let id=orderId, trialSale, budget=budgetTransaction, testRow, testDone=false, staffFaceVoiceCap=null, opusFace=false,operatorBound=null;
 async function finishTest(report){
   if(!testRow||testDone)return;
   await budget(work=>finishTestTransaction(work,testRow,{complete:Boolean(report),estimatedUsd:report?.usage?.estimatedUsd}));
   testDone=true;
 }
  if(rehearsal){
    const customerSession=ownerFaceSession;
    if(!customerFaceOnly(customerSession,kind)||customerSession&&(benchmark||requestedQa!==undefined))return s.status(403).json({code:"approval_required"});
    const session=customerSession||trialId(q);
    if(!session||!rehearsalOrigin(q))return s.status(403).json({code:"rehearsal_login_required"});
    if(!rehearsalLiveReady())return s.status(503).json({code:"ai_budget_unconfigured"});
    if(mode!=="live")return s.status(400).json({code:"invalid_mode"});
    if(!rehearsalKeys.includes(kind))return s.status(400).json({code:"invalid_input"});
    if(!customerValidation&&!(await getData("rehearsalMenu")??rehearsalKeys).includes(kind))
      return s.status(403).json({code:"rehearsal_product_disabled"});
    if(isPhotoProduct(kind)&&q.get("x-fortune-photo-consent")!=="manual")
      return s.status(403).json({code:"camera_analysis_unavailable"});
    if(session!==customerSession&&!rehearsalSessionsActive.get(q)){
      const ctx=nightScope.getStore();
      if(!ctx||!staffNight(q)||benchmark||!overnight.admit(q,kind,orderId,scopedLocale))return s.sendStatus(403);
      Object.assign(ctx,overnight.context(q,orderId));
    }
    id="rehearsal:"+proofHash(session)+":"+orderId;
    const day=saleDay();
    const annualOffer=customerValidation&&kind==="annual"
      ?catalogFor(await readSettings(),configuredStore,day,true,configuredDevice).find(item=>item.key==="annual")
      :null;
    trialSale={businessDate:day,annualYear:annualSaleYear(day,annualOffer?.annualMode??"seasonal")};
    budget=work=>budgetTransaction(work,"rehearsal");
  }
  // A staff-authorized validation uses actual commercial generation policy but stays on a separate usage/receipt ledger.
  const policyFor=(settings)=>benchmark?benchmarkPolicy(reportPolicy(settings,kind,id,false),kind,id):rehearsal&&!customerValidation
    ?rehearsalBudget(reportPolicy(settings,kind,id,false),kind,id,seoulDay())
    :paidBillingPolicy(reportPolicy(settings,kind,id,rehearsal?false:dev),verifiedPaidBilling(sale,{kind,mode,dev,rehearsal}));
  const saveReport=async(data)=>{
    if(!rehearsal)return persistReport(orderId,data);
    const expiresAt=new Date(Date.now()+rehearsalTrialMs).toISOString();
    data.expiresAt=expiresAt;
    sweepRehearsalResults();
    if(!rehearsalResults.has(id)&&rehearsalResults.size>=80)rehearsalResults.delete(rehearsalResults.keys().next().value);
    const safe=withoutPhotoOriginal(data);
    rehearsalResults.set(id,safe);
    if(!safe.draftVersion&&safe.viewToken)renderFieldCache.store(safe,1);
    if(!safe.draftVersion&&safe.detailToken)renderFieldCache.store({...safe,viewToken:safe.detailToken},1);
  };
  let sale;
 if(dev){
  if(!["demo","live"].includes(mode))return s.status(400).json({code:"invalid_mode"});
  if(operationsFixture&&mode==="live"&&!isPhotoProduct(kind))return s.status(403).json({code:"fixture_live_unavailable"});
  if(isPhotoProduct(kind)&&mode==="live"){
    if(!photoLiveEnabled())return rejectPhoto(403,"camera_analysis_unavailable","manual_analysis_disabled");
    if(q.get("x-fortune-photo-consent")!=="manual")return rejectPhoto(403,"camera_analysis_unavailable","manual_consent_missing");
    if(!["same-origin","none"].includes(q.get("sec-fetch-site")))return rejectPhoto(403,"camera_analysis_unavailable","request_origin_rejected");
  }
 } else if(!rehearsal) {
  if(mode!=="live")return s.status(400).json({code:"invalid_mode"});
  sale=/^K[0-9]{8,24}$/.test(orderId||"")&&typeof reportProof==="string"&&/^[a-f0-9]{64}$/.test(reportProof)&&
   (await readSales()).find(row=>row.orderId===orderId&&row.productKey===kind&&row.reportProofHash===proofHash(reportProof));
   if(!sale)return s.status(403).json({code:"approval_required"});
   if(sale.refund||sale.cancellation)return s.status(409).json({code:"order_closed"});
 }
 const paidAdvisory=verifiedPaidBilling(sale,{kind,mode,dev,rehearsal});
 if(paidAdvisory&&!pool)return s.status(503).json({code:"ai_budget_unconfigured"});
 if(inFlightReports.has(id))return isPhotoProduct(kind)?rejectPhoto(409,"reading_in_progress"):s.status(409).json({code:"reading_in_progress"});
 inFlightReports.add(id);
 let modelSelection, streamHeartbeat, releaseReceipt;
 try{
  if(kind==="premium"&&[premiumHybridPolicy,premiumOpusPolicy].includes(sale?.premiumPolicyAtPayment)){
    releaseReceipt=await claimPremiumReceipt(orderId);
    if(!releaseReceipt)return s.status(409).json({code:"reading_in_progress"});
  }
   if(kind==="couple"&&sale?.couplePolicyAtPayment===coupleOpusPolicy){
     releaseReceipt=await claimPremiumReceipt("couple:"+orderId);
     if(!releaseReceipt)return s.status(409).json({code:"reading_in_progress"});
   }
   if(kind==="annual"&&sale?.annualPolicyAtPayment===annualOpusPolicy){
     releaseReceipt=await claimPremiumReceipt("annual:"+orderId);
     if(!releaseReceipt)return s.status(409).json({code:"reading_in_progress"});
   }
   if(kind==="tarot"&&[tarotLivePolicy,tarotOpusPolicy].includes(sale?.tarotPolicyAtPayment)){
    releaseReceipt=await claimPremiumReceipt("tarot:"+orderId);
    if(!releaseReceipt)return s.status(409).json({code:"reading_in_progress"});
  }
  if(paidAdvisory&&!releaseReceipt){releaseReceipt=await claimPremiumReceipt("paid:"+kind+":"+orderId);if(!releaseReceipt)return s.status(409).json({code:"reading_in_progress"});}
  let saved;
  if(mode==="live"){
    saved=rehearsal?rehearsalResults.get(id):(await read())[orderId];
    if(rehearsal&&saved?.draftVersion&&Date.parse(saved.expiresAt)<=Date.now())saved=undefined;
    if(saved&&resultExpiry(saved,reportRetentionDays(await readSettings()))<=Date.now())return s.status(410).json({code:"result_expired"});
    if(rehearsal&&saved&&((saved.type??saved.draftKind)!==kind||(saved.foreignQaLocale??null)!==scopedLocale))return s.status(409).json({code:"report_input_changed"});
    if(saved?.report?.mode==="ai"&&saved.type===kind){
      if(kind==="couple"&&!saved.detailToken){
        saved={...saved,detailToken:randomBytes(24).toString("hex")};
        await saveReport(saved);
      }
      if(kind==="tarot"&&sale?.tarotPolicyAtPayment===tarotOpusPolicy)await budgetTransaction(ledger=>markTarotOpusDelivered(ledger,orderId)).catch(()=>console.error("[TAROT] delivery ledger pending"));
      const paidVoicePaging=verifiedPaidBilling(sale,{kind,mode,dev,rehearsal});
      if(staffModelValidation&&saved.staffVoicePaging===true&&!saved.partial)return s.json({...saved,staffVoicePlan:staffBomisoriPlan(saved)});
      return s.json(paidVoicePaging||Object.hasOwn(saved,"paidVoicePaging")?{...saved,paidVoicePaging}:saved);
    }
    if(paidAdvisory){
      const ledger=await getData("aiBudget");
      if(!ledger||typeof ledger!=="object"||Array.isArray(ledger)||ledger.entries!==undefined&&(!ledger.entries||typeof ledger.entries!=="object"||Array.isArray(ledger.entries)))return s.status(503).json({code:"ai_budget_unconfigured"});
      const incomplete=Object.values(ledger.entries??{}).some(e=>e?.orderId===orderId&&["reserved","uncertain"].includes(e.status));
      const billedFailure=!saved?.draftVersion&&sale.reportAttempts?.some(a=>a.code&&a.usage);
      if(incomplete||billedFailure)return s.status(409).json({code:"report_recovery_required"});
    }
    if(input===undefined)return s.status(404).json({code:"report_not_ready"});
    if(!saved&&sale?.reportAttempts?.some(attempt=>attempt.code===null&&attempt.usage))
      return s.status(410).json({code:"result_expired"});
  }
  opusFace=faceOpusForOrder({kind,mode,sale,rehearsal,staffValidation:staffModelValidation});
  if(rehearsal){
    const candidateDevice=ownerFace?customerFaceSessions.device(q):null;
    const device=candidateDevice?{key:proofHash(candidateDevice.key),label:candidateDevice.label}:testDevice(q);
    if(!device)return s.status(403).json({code:"rehearsal_login_required"});
    const cfg=await readSettings();
    const price=catalogFor(cfg,configuredStore,trialSale.businessDate,true,configuredDevice).find(item=>item.key===kind)?.price;
    const fxSnapshot=await orderCostFx(cfg);
     if(staffModelValidation&&kind!=="face"&&!({premium:premiumOpusRequested(),couple:coupleOpusRequested(),annual:annualOpusRequested(),tarot:tarotOpusRequested()})[kind])return s.status(503).json({code:"ai_budget_unconfigured"});
     if(staffModelValidation&&kind!=="face"&&!(kind==="tarot"?tarotRehearsalBomisori.enabled:rehearsalBomisori.enabled))return s.status(503).json({code:"ai_budget_unconfigured"});
     if(staffModelValidation&&kind==="face"){
       if(!opusFace)return s.status(503).json({code:"ai_budget_unconfigured"});
       // Validate the staff photo/advisor before the one-attempt TEST receipt is claimed. No provider or ledger write happens on rejection.
       if(!facePhotoGatePassed(input))return rejectPhoto(403,"face_age_gate_required");
       if(faceAdvisorId(input?.faceAdvisorId)!==customerFaceAdvisor)return rejectPhoto(400,"invalid_input","pilot_requires_adult_bomi");
      staffFaceVoiceCap=staffFaceRecordingVoiceCap(fxSnapshot.rate);
      if(operatorRecordingRequested()&&!operatorRecordingEnabled())return s.status(503).json({code:"ai_budget_unconfigured"});
      if(operatorRecordingEnabled()){
        const who=operatorIdentity(q),row=await operatorCurrent(q);
        if(!who||!row||row.status!=="authorized"||!staffFaceVoiceCap||!singleFaceEditReady(singleFaceEdit,fxSnapshot.rate,row.ledgers.edit)||row.bounds.edit!==singleFaceEdit.ceiling)return s.status(503).json({code:"ai_budget_unconfigured"});
        staffFaceVoiceCap=Math.min(staffFaceVoiceCap,row.bounds.voice);
        if(!singleOpusFaceRecordingReady(row.ledgers.vision,row.ledgers.voice,singleStaffFaceVision,singleStaffFaceBomi,staffFaceVoiceCap)||!faceBomiService(false,true)?.enabled)return s.status(503).json({code:"ai_budget_unconfigured"});
        // Validate image dimensions before consuming the permit; no photo is stored in the journal.
        const dimensions=photoImageMetrics(photoInput(input,"face"));if(!dimensions.width||!dimensions.height||Math.max(dimensions.width,dimensions.height)>photoImageBounds.face)return rejectPhoto(400,"invalid_input");
        operatorBound={...who,caseId:row.id,key:id};
        await budgetTransaction(state=>{const claimed=claimRecording(state,operatorBound);if(claimed.alreadyClaimed)throw budgetError("ai_attempt_limit");},"staffFaceOperatorCases");
      }else if(!staffFaceBomiQa?.continuing||!staffFaceVoiceCap||!faceBomiService(false,singleStaffFace)?.enabled||(singleStaffFace?!singleOpusFaceRecordingReady(await getData("staffFaceOpusRecordingAiBudget")??{},await getData("staffFaceOpusRecordingBomiBudget")??{},singleStaffFaceVision,singleStaffFaceBomi,staffFaceVoiceCap):opusFace&&(!faceOpusStaffActive(staffFaceQa)||!faceOpusVoiceBudgetReady(await getData("staffFaceContinuingBomiBudget")??{},staffFaceBomiQa,staffFaceVoiceCap))))return s.status(503).json({code:"ai_budget_unconfigured"});
     }
     const ecbEstimateFx=await prospectiveEcbQuote(fxSnapshot);
    testRow=await budget(ledger=>{
     if(scopedLocale)admitForeignQa(ledger,{id,kind,locale:scopedLocale,config:foreignQa});
     return beginTestTransaction(ledger,{key:id,receipt:orderId,productKey:kind,device,price,exchangeRate:fxSnapshot.rate,fxSnapshot,ecbEstimateFx,staffModelValidation});
    });
  }
  if(isPhotoProduct(kind)){
    if(dev&&mode==="demo"){
      const result={type:kind,id:orderId,title:products.find(item=>item.key===kind).name,charts:[],
        viewToken:randomBytes(24).toString("hex"),createdAt:new Date().toISOString(),
        report:{mode:"demo",sections:[{key:"summary",title:"보고서 화면 검증",body:"화면·QR·PDF 확인용입니다. 사진을 분석하지 않았습니다."}]}};
      localResultCache.store(result,reportRetentionDays(await readSettings()));
      noteAi(kind,"demo");
      return s.json(result);
    }
    if(kind==="face"&&!facePhotoGatePassed(input))
      return rejectPhoto(403,"face_age_gate_required");
    const config=opusFace?faceOpusVisionConfig():photoVisionConfig();
    const oneRecording=Boolean(staffModelValidation&&opusFace&&singleStaffFace);
    const faceCampaign=oneRecording?singleStaffFaceVision:ownerFaceBudget(staffFaceQa,ownerFace);
    const faceVoice=faceBomiService(ownerFace,oneRecording);
    if(staffFace&&(!(opusFace?faceOpusStaffActive(faceCampaign):staffFaceActive(faceCampaign,config))||(faceCampaign.pilot||faceCampaign.continuing)&&!faceVoice?.enabled))return rejectPhoto(503,"ai_budget_unconfigured");
    if(staffFace&&(staffFaceQa.pilot||staffFaceQa.continuing)&&(input?.faceAudience!=="adult"||faceAdvisorId(input?.faceAdvisorId)!==customerFaceAdvisor))
      return rejectPhoto(400,"invalid_input","pilot_requires_adult_bomi");
    if(mode!=="live"||!config){
      noteAi(kind,mode,"camera_analysis_unavailable");
      return rejectPhoto(503,"camera_analysis_unavailable","vision_configuration_invalid");
    }
    const {model:vision,maxImageTokens,rates}=config;
    const {width,height}=photoImageMetrics(photoInput(input,kind));
    const maxDimension=photoImageBounds[kind];
    if(!width||!height||Math.max(width,height)>maxDimension)throw Error("invalid_input");
    modelSelection={atPayment:opusFace?sale?.reportModelAtPayment??null:null,atReading:vision,requested:vision};
    if(staffModelValidation)await budget(ledger=>pinStaffModelRoute(ledger,testRow,{key:id,kind,model:vision,policy:opusFace?faceOpusPolicy:"photo-report-current",...(oneRecording?{campaign:"face-opus-recording-20261226-1",...(operatorBound?{operatorCase:operatorBound.caseId}:{})}:{})}));
    const policy=staffFace?staffFacePolicy(id,faceCampaign,config):{...policyFor(await readSettings()),verifiedImage:{model:vision,maxImageTokens}};
    const provider=opusFace?null:guardedProvider(ai,staffFace?work=>budgetTransaction(work,staffFaceVisionField):budget,policy,
      staffFace?ledger=>admitStaffFace(ledger,{orderId:id,config:faceCampaign,vision:config}):undefined);
    const photoAbort=new AbortController();
    const preselected=oneRecording&&singleFaceEdit?singleFaceEditChoice(input?.faceEditChoice):null;
    const captureTag=kind==="face"&&(!staffModelValidation&&(!staffFace||staffFaceQa?.pilot===true||continuingImage)||Boolean(preselected))?faceTransform.stamp(id,input.image,input.faceAudience,Boolean(staffFace),Boolean(preselected)):null;
    if(input&&typeof input==="object")delete input.faceEditChoice;
    const premiumPalmWriter=kind==="palm"&&(dev?fieldCheck&&process.env.FORTUNE_PALM_WRITER!=="0":process.env.FORTUNE_PALM_WRITER==="1");
    const photoWriterDeadline=Date.now()+74000;
    s.once("close",()=>{if(!s.writableFinished)photoAbort.abort();});
    const portraitAccess=!rehearsal&&kind==="face"&&q.get("x-fortune-face-portrait")==="1"&&
      ["same-origin","none"].includes(q.get("sec-fetch-site"))&&input?.portraitConsent===true?portraitConfig(process.env,{commercialPaid:verifiedPaidBilling(sale,{kind,mode,dev,rehearsal})}):null;
    const portraitJob=portraitAccess?startKioskPortrait(input,portraitAccess,{
      signal:photoAbort.signal,reserve:()=>reserveFacePortraitForOrder({dev,orderId,config:portraitAccess,expectedProofHash:dev?undefined:proofHash(reportProof)}),
      done:data=>{if(!dev)void noteFacePortraitForOrder(orderId,data);}
    }):null;
    if(input&&typeof input==="object"){delete input.portraitImage;delete input.portraitConsent;}
    const voiceAdvisor=rehearsal&&kind==="face"?input?.faceAdvisorId:null;
    let report,sessionPalmTraces;
    try{({report,sessionPalmTraces}=opusFace?await createOpusFaceReport({input,orderId:id,transaction:operatorBound?(work,phase)=>operatorBudget(operatorBound,"vision",work,phase):staffFace?work=>budgetTransaction(work,oneRecording?"staffFaceOpusRecording":staffFaceVisionField):budget,staffCampaign:staffFace?faceCampaign:null,signal:photoAbort.signal}):await createPhotoReport(provider,vision,kind,input,rates,photoAbort.signal,
      {premium:true,locatablePalm:kind==="palm",faceConsultation:kind==="face",recoveredFace:kind==="face"}));}
    catch(error){portraitJob?.cancel();throw error;}
    finally{input=undefined;}
    if(premiumPalmWriter){
      const remaining=photoWriterDeadline-Date.now();
      const writer=remaining>=12000&&!photoAbort.signal.aborted
        ?await writePalmConsultation(guardedProvider(ai,budget,policy),report.sections,
          AbortSignal.any([photoAbort.signal,AbortSignal.timeout(remaining)]))
        :{status:"unavailable"};
      if(writer.reading)report.palmReading=writer.reading;
      report.palmWriter={model:palmWriterModel,status:writer.status,...(writer.keys?{keys:writer.keys}:{})};
      if(writer.usage)report.usage.palmWriter={model:palmWriterModel,...writer.usage};
    }
    if(kind!=="face")report.consultation??=composePhotoConsultation(kind,report.sections,orderId);
    const result={type:kind,id:orderId,title:products.find(item=>item.key===kind).name,
      ...(staffModelValidation&&staffFaceVoiceCap?{staffFaceRecordingVoiceCap:staffFaceVoiceCap,...(oneRecording?{staffFaceOpusSingleRecording:true,...(operatorBound?{staffFaceOperatorCaseId:operatorBound.caseId}:{})}:{})}:{}),
      ...(staffFace?{staffFaceAnalysisOnly:true,...(staffFaceQa.pilot?{staffFaceSinglePilot:true}:{}),...(staffFaceQa.continuing?{staffFaceContinuing:true}:{}),staffFaceBomiVoice:Boolean(staffFaceBomiQa&&
        Date.now()<staffFaceBomiQa.expires&&faceVoice?.enabled&&faceAdvisorId(report.faceAdvisorId??voiceAdvisor)==="female")}:{}),viewToken:randomBytes(24).toString("hex"),createdAt:new Date().toISOString(),charts:[],report};
    if(rehearsal&&kind==="face"&&report.faceConsultationStatus==="shortened"){
      const advisor=faceAdvisorId(voiceAdvisor);
      if(advisor)report.faceAdvisorId=advisor;
    }
    await saveReport(result);
    if(captureTag&&(!continuingImage||result.staffFaceContinuing===true))faceTransform.remember(id,captureTag,result,{ownerFace,choice:preselected});
    await finishTest(report);
    noteAi(kind,mode,null,report.usage);
    if(dev)await auditPhoto(orderId,kind,report.usage,null);
    if(!dev&&!rehearsal)await recordReportAudit(orderId,null,report.usage,modelSelection);
    const generatedPortrait=await portraitWithoutHoldingReport(portraitJob);
    // This response-only field is not part of stored, shared, or printable-PDF report data.
    return s.json(staffFace&&captureTag&&(!continuingImage||result.staffFaceContinuing===true)?{...result,sessionStaffFaceTransform:true}:sessionPalmTraces?{...result,sessionPalmTraces}:generatedPortrait?{...result,sessionFacePortrait:generatedPortrait}:portraitAccess?{...result,sessionFacePortraitStatus:"unavailable"}:result);
  }
  let prepared;
  const policy=dev?validationComparison():null;
  const comparison=policy?.kind===kind?policy.model:null;
  const resume=saved?.draftVersion===18&&saved.draftKind===kind||
    kind==="premium"&&(saved?.draftVersion===15||[19,20,21].includes(saved?.draftVersion)&&saved.draftKind===kind);
  const opusPremium=premiumOpusForOrder({kind,mode,sale,rehearsal,resume,staffValidation:staffModelValidation});
  const review=paidSajuReview({kind,enabled:process.env.FORTUNE_SAJU_PLAIN_LANGUAGE!=="0",saved,paid:Boolean(sale||trialSale)&&!dev});
  const timingSale=sale||trialSale;
  try{prepared=prepareReport(kind,kind==="annual"&&timingSale?{...input,annualYear:timingSale.annualYear}:input,
    resume?saved.readingDate:kind==="annual"&&timingSale?timingSale.businessDate??timingSale.createdAt.slice(0,10):dev?reportDate:undefined,
    resume?saved.referenceTime:comparison&&typeof reportReferenceTime==="string"&&/^\d{2}:\d{2}:\d{2}$/u.test(reportReferenceTime)?reportReferenceTime:undefined);
    if(review)prepared.readingReview=review;
    if(verifiedPaidBilling(sale,{kind,mode,dev,rehearsal}))prepared.paidLengthAdvisory=true;
    if(staffModelValidation)prepared.staffLengthAdvisory=true;
    if(kind==="tarot"&&(prepared.evidence.questionId||process.env.FORTUNE_TAROT_CARD_ANSWERS!=="0"))prepared.curatedTarot=true;
    if(comparison&&kind==="premium")prepared.validationBaseline=true;
    if(kind==="annual"&&progressive===true&&mode==="live")prepared.progressiveAnnual=true;
    if(kind==="premium"&&mode==="live")prepared.compactPremium=!saved?.draftVersion||[19,20].includes(saved.draftVersion);
  }catch{return s.status(400).json({code:"invalid_input"});}
  if(staffModelValidation&&kind==="tarot"&&tarotOpusRequested()&&!tarotLiveEnabled)throw budgetError("ai_budget_unconfigured");
  const opusTarot=tarotOpusForOrder({kind,mode,sale,rehearsal,staffValidation:staffModelValidation,policy:paidBillingPolicy({},verifiedPaidBilling(sale,{kind,mode,dev,rehearsal}))});
  const liveTarot=opusTarot||newTarotReceipt({kind,mode,prepared,sale,rehearsal,isolated:dev&&Boolean(isolatedDir)&&process.env.FORTUNE_TAROT_TEST_LIVE==="1",enabled:tarotLiveEnabled});
  const hybrid=!opusPremium&&usePremiumHybrid({kind,mode,compact:prepared.compactPremium,saved,sale,rehearsal,isolated:dev&&Boolean(isolatedDir)});
  if(hybrid&&!dev&&!benchmark&&prepared.adaptation?.minor===false&&(!resume||saved.premiumSpokenFlow===premiumSpokenFlowVersion))
    prepared.premiumSpokenFlow=premiumSpokenFlowVersion;
  if(opusPremium){prepared.compactPremium=true;prepared.premiumSpokenFlow=premiumSpokenFlowVersion;prepared.readingReview={mode:"candidate-year",focus:"",plainLanguage:true};}
  if(hybrid&&!review)prepared.readingReview={mode:"candidate-year",focus:"",plainLanguage:true};
  const reportSettings=await readSettings();
   const opusAnnual=annualOpusForOrder({kind,mode,sale,rehearsal,resume,staffValidation:staffModelValidation});
   const sonnetAnnual=!opusAnnual&&annualSonnetForOrder({kind,mode,sale,rehearsal,resume,staffValidation:false});
   const opusCouple=coupleOpusForOrder({kind,mode,sale,rehearsal,resume,staffValidation:staffModelValidation});
  const configured=opusTarot?tarotOpusModel:opusCouple?coupleOpusModel:opusPremium?premiumOpusModel:opusAnnual?annualOpusModel:sonnetAnnual?annualSonnetModel:rehearsal&&!customerValidation?resolveReportModel(reportSettings,kind,{local:true,environment:process.env.OPENAI_MODEL}):reportModel(reportSettings,kind);
  const selected=opusTarot?tarotOpusModel:opusCouple?coupleOpusModel:opusPremium?premiumOpusModel:opusAnnual?annualOpusModel:sonnetAnnual?annualSonnetModel:liveTarot?tarotStarter:hybrid?premiumStarterModel:orderReportModel(kind==="premium"?premiumReportModel:configured,{paidModel:sale?.reportModelAtPayment,comparison});
  modelSelection={atPayment:sale?.reportModelAtPayment??null,atReading:configured,requested:selected};
   if(staffModelValidation)await budget(ledger=>pinStaffModelRoute(ledger,testRow,{key:id,kind,model:selected,policy:opusTarot?tarotOpusPolicy:opusCouple?coupleOpusPolicy:opusPremium?premiumOpusPolicy:opusAnnual?annualOpusPolicy:sonnetAnnual?annualSonnetPolicy:liveTarot?tarotLivePolicy:hybrid?premiumHybridPolicy:"configured-report"}));
  if(!(dev&&mode==="demo")&&!opusAnnual&&!sonnetAnnual&&!opusPremium&&!opusCouple&&!opusTarot&&!ai){
    noteAi(kind,mode,"ai_key_missing");
    console.warn("[REPORT]",{version,port:PORT,orderId,kind,code:"ai_key_missing"});
    if(!dev&&!rehearsal)await recordReportAudit(orderId,"ai_key_missing",null,modelSelection);
    return s.status(503).json({code:"ai_key_missing"});
  }
  const viewToken=saved?.viewToken??randomBytes(24).toString("hex");
  const context={id:orderId,type:kind,title:prepared.config.title,cards:prepared.cards,charts:prepared.charts,topic:prepared.topic,
   ...(verifiedPaidBilling(sale,{kind,mode,dev,rehearsal})?{paidVoicePaging:true}:{}),
   ...(staffModelValidation?{staffVoicePaging:true}:{}),
   ...(prepared.displayName?{displayName:prepared.displayName}:{}),
   ...(["saju","premium","annual"].includes(kind)?{readingDate:prepared.today,lifeStage:prepared.adaptation?.people[0]?.stage}:{}),
   ...(kind==="annual"?{annualYear:prepared.evidence.annualYear,annualBasis:prepared.evidence.timing.basis}:{}),
   ...(kind==="premium"?{timing:prepared.evidence.timing,focusYears:prepared.adaptation?.people[0]?.horizon,
     talentFocus:prepared.adaptation?.minor?prepared.adaptation.people[0].talent.domains
       .filter(domain=>prepared.adaptation.people[0].talent.highlights.includes(domain.id)).map(({title,subjects})=>[title,subjects]):undefined}:{}),createdAt:new Date().toISOString()};
  const stream=progressive===true&&["premium","annual"].includes(kind)&&mode==="live";
  const draftKey=mode==="live"?proofHash(JSON.stringify(kind==="premium"?(review?{evidence:prepared.evidence,review}:prepared.evidence):{kind,evidence:prepared.evidence,displayName:prepared.displayName,...(review?{review}:{})},
    (key,value)=>key==="unknownLuck"?undefined:value)):null;
  if(draftKey&&saved?.draftVersion&&(!resume||saved.draftKey!==draftKey))return s.status(400).json({code:"report_input_changed"});
  const onCheckpoint=draftKey?async(draft,sections,readyAreas,partialReport)=>{
    await saveReport({draftVersion:opusPremium?21:hybrid?20:prepared.compactPremium?19:18,draftKind:kind,draftKey,...(scopedLocale?{foreignQaLocale:scopedLocale}:{}),readingDate:prepared.today,referenceTime:prepared.evidence.timing?.referenceTime,
      ...(opusPremium?{premiumPolicy:premiumOpusPolicy,premiumSpokenFlow:premiumSpokenFlowVersion}:hybrid?{premiumPolicy:premiumHybridPolicy,...(prepared.premiumSpokenFlow?{premiumSpokenFlow:prepared.premiumSpokenFlow}:{})}:{}),
      createdAt:context.createdAt,draft,...(review?{sajuWording:sajuWordingVersion}:{}),...(stream||hybrid||opusPremium?{viewToken}: {})});
    // Staff recording must preflight the complete voice plan before any TTS; paid streaming unchanged.
     if(staffModelValidation||!stream||s.destroyed||!sections.length)return;
    if(!s.headersSent)s.set({"Content-Type":"application/x-ndjson","X-Accel-Buffering":"no"});
    const chapter={...context,...(scopedLocale?{foreignQaLocale:scopedLocale}:{}),...(!rehearsal&&kind==="premium"?{viewToken}:{}),partial:true,readyAreas,report:partialReport??{mode:"ai",sections}};
    if(["annual","premium"].includes(kind)&&(rehearsal||!dev)){
      for(const [key,entry] of annualVoiceDrafts)if(entry.expiresAt<=Date.now())annualVoiceDrafts.delete(key);
      if(!annualVoiceDrafts.has(id)&&annualVoiceDrafts.size>=40)annualVoiceDrafts.delete(annualVoiceDrafts.keys().next().value);
      annualVoiceDrafts.set(id,{result:chapter,expiresAt:Date.now()+180000});
    }
    s.write(JSON.stringify({chapter})+"\n");
  }:undefined;
  if(stream){
    const keepAlive=()=>{
      if(s.destroyed||s.writableEnded)return;
      if(!s.headersSent)s.set({"Content-Type":"application/x-ndjson","X-Accel-Buffering":"no"});
      // Empty lines keep the connection active without claiming progress.
      s.write("\n");
    };
    streamHeartbeat=setInterval(keepAlive,12000);
    streamHeartbeat.unref();
    s.once("close",()=>clearInterval(streamHeartbeat));
  }
  let trialCapture;
  if(opusAnnual&&staffModelValidation&&!dev&&mode==="live"&&q.get("x-annual-trial-once")===orderId){
   try{
    trialCapture=annualTrial.start(operatorIdentity(q),rehearsalSessionsActive.remainingMs(q),
     staffModelValidation,orderId,q.get("x-annual-trial-once"),input,trialSale.annualYear);
   }catch{} // Optional diagnostics cannot prevent a reading.
  }
  const standardPolicy=()=>{const base=policyFor(reportSettings);
    if(staffModelValidation&&(opusTarot||opusCouple||opusPremium||opusAnnual||sonnetAnnual)){
     const bounded=staffRecordingPolicy(base,reportSettings.aiBudgetByProduct?.[kind],kind,selected);
     if(!staffRecordingPolicyReady(bounded,kind,selected))throw budgetError("ai_budget_unconfigured");
     return staffTextReservation(bounded,kind,selected,testRow);
    }
    return liveTarot&&!opusTarot?tarotReceiptLimits(base,{paid:Boolean(sale)}):base;};
  const provider=mode==="live"&&!opusAnnual&&!sonnetAnnual&&!opusPremium&&!opusCouple&&!opusTarot?guardedProvider(ai,budget,scopedLocale?foreignQaReadingPolicy(standardPolicy(),foreignQa,kind):standardPolicy()):null;
  async function hybridReport(){
    const checkpoint=resume?saved.draft:null;
    let journal=checkpoint?.journal??{};
    const outcome=await optimizedPremiumPreview(provider,prepared,{mode:"hybrid",parallelBackChapters:true,
      checkpoint:checkpoint?.chapters??{},journal,
      persist:(chapters,calls)=>{
        journal=calls;
        return onCheckpoint({chapters,journal},[],[]);
      },
      progress:(chapters,partial,group)=>onCheckpoint({chapters,journal},partial.sections,
        group==="identity"?["identity"]:["identity","relationships"],partial)});
    const attempts=outcome.attempts.map(({tokens,keys,error,...a})=>({...a,sections:keys,input:tokens?.input??null,
      output:tokens?.output??null,cached:tokens?.cached??null,code:error??null}));
    const sum=key=>attempts.reduce((total,a)=>total+(a[key]??0),0);
    const costs=attempts.filter(a=>Number.isFinite(a.usd));
    const usage={model:premiumStarterModel,modelPolicy:premiumHybridPolicy,elapsedMs:outcome.totalMs,
      firstChapterMs:outcome.firstMs,input:sum("input"),output:sum("output"),cached:sum("cached"),attempts,
      retries:attempts.filter(a=>a.phase!=="initial").length,
      astraRescues:attempts.filter(a=>a.phase==="astra_rescue").length,
      unknownBilledAttempts:attempts.filter(a=>a.input===null&&!String(a.code).startsWith("ai_")).length,
      estimatedUsd:costs.length?Math.round(sum("usd")*1e6)/1e6:attempts.length?null:0};
    if(!outcome.report)throw Object.assign(Error(outcome.error),{code:outcome.error,reportUsage:usage});
    return {...outcome.report,usage};
  }
  const report=dev&&mode==="demo"?demoReport(prepared):opusTarot?await createOpusTarotReport({prepared,transaction:staffModelValidation?budget:budgetTransaction,policy:standardPolicy(),signal:AbortSignal.timeout(110000)}):opusCouple?await createOpusCoupleReport({prepared,transaction:staffModelValidation?budget:budgetTransaction,reserveTransaction:staffModelValidation?budget:rehearsal?work=>withSalesLock(sales=>budgetTransaction(ledger=>reserveStaffCoupleOpus(ledger,sales,work))):budgetTransaction,policy:standardPolicy(),signal:AbortSignal.timeout(110000)}):opusPremium?await createOpusPremiumReport({prepared,transaction:staffModelValidation?budget:budgetTransaction,reserveTransaction:staffModelValidation?budget:rehearsal?work=>withSalesLock(sales=>budgetTransaction(ledger=>reserveStaffPremiumOpus(ledger,sales,work))):budgetTransaction,policy:standardPolicy(),signal:AbortSignal.timeout(110000),onOpening:async partial=>onCheckpoint({providerStarted:true},partial.sections,["identity"],partial)}):opusAnnual?await createOpusAnnualReport({prepared,trialCapture,transaction:budget,policy:standardPolicy(),signal:AbortSignal.timeout(110000)}):sonnetAnnual?await createSonnetAnnualReport({prepared,transaction:budget,policy:standardPolicy(),signal:AbortSignal.timeout(110000)}):hybrid?await hybridReport():liveTarot?
    await createLiveTarot(provider,prepared,{withProviderSlot,reportFailure}):await createReport(
    provider,selected,prepared,
    {onCheckpoint,checkpoint:resume?saved.draft:undefined,premiumTimingSplit:kind==="premium"&&(rehearsal||process.env.FORTUNE_PREMIUM_TIMING_SPLIT==="1")});
  const result={...context,report,...(scopedLocale?{foreignQaLocale:scopedLocale}:{}),createdAt:new Date().toISOString()};
  result.viewToken=viewToken;
  if(liveTarot)result.tarotShareKeys=tarotShareKeys(report);
  if(kind==="couple"){
   result.certificate=createCertificate(prepared,input);
   if(mode==="live")result.detailToken=randomBytes(24).toString("hex");
   result.comparison=prepared.evidence.comparison;
    result.relationshipType=prepared.evidence.relationshipType;
   result.charts=prepared.charts.map(({counts,pillars,dayElement,timeUnknown})=>({counts,pillars,dayElement,timeUnknown:Boolean(timeUnknown)}));
  }
  if(staffModelValidation)result.staffVoicePlan=staffBomisoriPlan(result);
  if(mode==="live")await saveReport(result);
  else localResultCache.store(result,reportRetentionDays(await readSettings()));
  if(opusTarot)await (staffModelValidation?budget:budgetTransaction)(ledger=>markTarotOpusDelivered(ledger,staffModelValidation?id:orderId));
  await finishTest(report);
  noteAi(kind,mode,null,report.usage);
  if(report.usage)console.info("[REPORT USAGE]",{version,port:PORT,orderId,kind,...report.usage});
  if(!dev&&!rehearsal)await recordReportAudit(orderId,null,report.usage,modelSelection);
  if(s.headersSent)return s.end(JSON.stringify({result})+"\n");
  if(!s.destroyed)return s.json(result);
 }catch(e){
  const isOpusTarotReceipt=kind==="tarot"&&sale?.tarotPolicyAtPayment===tarotOpusPolicy;
  const reason=isOpusTarotReceipt&&e.code==="ai_key_missing"?"ai_key_missing":["photo_retake","palm_more_detail","invalid_input"].includes(e.message)?e.message:reportFailure(e);
  const retake=faceRetakeDetails(kind,reason,e.retakeHint);
  noteAi(kind,mode,reason,e.reportUsage);
  if(dev&&isPhotoProduct(kind))await auditPhoto(orderId,kind,e.reportUsage,reason);
  console.error("[REPORT]",{version,port:PORT,orderId,kind,code:reason,...retake,areas:e.areaFailures,errorType:e.name,storageCode:typeof e.code==="string"&&/^E[A-Z]+$/.test(e.code)?e.code:undefined,...e.reportUsage});
  if(!dev&&!rehearsal)await recordReportAudit(orderId,reason,e.reportUsage,modelSelection);
  const diagnostic=dev&&localReports&&e.reportUsage?{usage:e.reportUsage}:undefined;
  if(s.headersSent)return s.end(JSON.stringify({code:reason,...retake,...diagnostic})+"\n");
  if(!s.destroyed)return s.status((isOpusTarotReceipt||staffModelValidation)&&reason==="ai_attempt_limit"?409:isOpusTarotReceipt&&["ai_key_missing","ai_budget_unconfigured","ai_budget_exceeded","ai_price_unverified"].includes(reason)?503:["photo_retake","palm_more_detail","invalid_input"].includes(reason)?422:502).json({code:reason,...retake,...diagnostic});
 }finally{clearInterval(streamHeartbeat);try{await finishTest(null);}catch{console.warn("[TEST TRANSACTIONS] update unavailable");}
   try{await releaseReceipt?.();}catch{console.warn("[PREMIUM] receipt lease release failed");}
   inFlightReports.delete(id);annualVoiceDrafts.delete(id);}
}));
const rehearsalFaceVoice=createFaceVoiceService({
 env:{...process.env,FORTUNE_FACE_VOICE_ENABLED:process.env.FORTUNE_FACE_REHEARSAL_VOICE==="0"?"0":"1"},
 transaction:work=>budgetTransaction(work,"rehearsal"),allowShortened:true,uncappedRehearsal:true
});
const rehearsalScopedFaceBomi=staffFaceBomiQa?createFaceVoiceService({campaign:staffFaceBomiQa,
 env:{...process.env,FORTUNE_FACE_VOICE_ENABLED:"1"},transaction:work=>budgetTransaction(work,staffFaceBomiQa.continuing?"staffFaceContinuingBomi":"staffFaceBomi"),allowShortened:true,fullStaffValidation:true}):null;
const singleOpusRecordingBomi=singleStaffFaceBomi?createFaceVoiceService({campaign:singleStaffFaceBomi,env:{...process.env,FORTUNE_FACE_VOICE_ENABLED:"1"},transaction:work=>budgetTransaction(work,"staffFaceOpusRecordingBomi"),allowShortened:true,fullStaffValidation:true}):null;
const operatorVoiceServices=new Map();
async function operatorVoiceService(q,result,key){
 const who=operatorIdentity(q),caseId=result.staffFaceOperatorCaseId;if(!who||!operatorRecordingEnabled())return null;
 const state=await getData("staffFaceOperatorCases")??{},row=state.cases?.[caseId];if(!row||row.key!==key||row.sessionHash!==who.sessionHash||row.deviceHash!==who.deviceHash||result.staffFaceRecordingVoiceCap>row.bounds.voice)return null;
 if(!operatorVoiceServices.has(caseId)){while(operatorVoiceServices.size>=20)operatorVoiceServices.delete(operatorVoiceServices.keys().next().value);operatorVoiceServices.set(caseId,createFaceVoiceService({campaign:singleStaffFaceBomi,env:{...process.env,FORTUNE_FACE_VOICE_ENABLED:"1"},transaction:work=>operatorBudget({...who,caseId,key},"voice",work),allowShortened:false,fullStaffValidation:true}));}
 return operatorVoiceServices.get(caseId);
}
const ownerCustomerFaceBomi=staffFaceBomiQa?.continuing?createFaceVoiceService({campaign:ownerFaceBudget(staffFaceBomiQa,true),
 env:{...process.env,FORTUNE_FACE_VOICE_ENABLED:"1"},transaction:work=>budgetTransaction(work,"staffFaceContinuingBomi"),allowShortened:true,uncappedRehearsal:true}):null;
app.post("/api/rehearsal/face-voice",asyncRoute(async(q,s)=>{
 s.set({"Cache-Control":"private, no-store","Referrer-Policy":"no-referrer"});
 if(!publicPrelaunch)return s.sendStatus(404);
 const session=faceTrialSession(q);
 const {orderId}=q.body??{};
 if(!session||!rehearsalOrigin(q)||typeof orderId!=="string"||!rehearsalOrder.test(orderId))
  return s.sendStatus(403);
 const id="rehearsal:"+proofHash(session)+":"+orderId;
 const result=rehearsalResults.get(id);
 if(result?.type!=="face"||!(Date.parse(result.expiresAt)>Date.now()))return s.sendStatus(404);
 if(result.staffFaceAnalysisOnly){
  const service=result.staffFaceOperatorCaseId?await operatorVoiceService(q,result,id):faceBomiService(Boolean(customerFaceSession(q)),result.staffFaceOpusSingleRecording===true);
  if(!result.staffFaceBomiVoice||!service||Date.now()>=staffFaceBomiQa.expires||
    Object.keys(q.body??{}).some(key=>key!=="orderId"))return s.sendStatus(404);
  try{s.json(await service.get(id,result));}
  catch(err){console.warn("[FACE VOICE]",{scope:"staff-face-bomi",code:err?.code??"provider"});sendFaceVoiceError(s,err);}
  finally{await budgetTransaction(ledger=>{if(result.staffFaceRecordingVoiceCap)noteTestVoice(ledger,id);},"rehearsal").catch(()=>{});}
  return;
 }
 try{s.json(await rehearsalFaceVoice.get(id,result));}catch(err){console.warn("[FACE VOICE]",{scope:"rehearsal",code:err?.code??"provider"});sendFaceVoiceError(s,err);}
 finally{await budgetTransaction(ledger=>{if(ledger.faceVoice?.orders?.[proofHash(id)])noteTestVoice(ledger,id);},"rehearsal").catch(()=>{});}
}));
// Retire the invite event without changing or deleting previous transaction data.
app.use("/api/rehearsal/face-event",(_q,s)=>s.sendStatus(404));
const paidFaceVoice=createFaceVoiceService({transaction:work=>budgetTransaction(work)});
app.post("/api/face-voice",asyncRoute(async(q,s)=>{
 s.set({"Cache-Control":"private, no-store","Referrer-Policy":"no-referrer"});
 const {orderId,reportProof}=q.body??{};
 if(localReports||!["same-origin",undefined].includes(q.get("sec-fetch-site"))||
   typeof orderId!=="string"||!/^K[0-9]{8,24}$/u.test(orderId)||
   typeof reportProof!=="string"||!/^[0-9a-f]{64}$/u.test(reportProof))return s.sendStatus(403);
 const sale=(await readSales()).find(row=>row.orderId===orderId&&row.productKey==="face"&&
   row.reportProofHash===proofHash(reportProof)&&!row.refund&&!row.cancellation);
 if(!sale)return s.sendStatus(403);
 const result=(await read())[orderId];
 const created=Date.parse(result?.createdAt);
 if(result?.type!=="face"||!Number.isFinite(created)||created+30*60000<=Date.now()||
   resultExpiry(result,reportRetentionDays(await readSettings()))<=Date.now())return s.sendStatus(404);
 try{s.json(await paidFaceVoice.get("paid:"+orderId,result,{commercialPaid:verifiedPaidBilling(sale,{kind:"face"})}));}catch(err){console.warn("[FACE VOICE]",{scope:"paid",code:err?.code??"provider"});sendFaceVoiceError(s,err);}
}));
app.post("/api/bomisori-reading-current",asyncRoute(async(q,s)=>{
 s.set({"Cache-Control":"private, no-store","Referrer-Policy":"no-referrer"});
 s.removeHeader("Access-Control-Allow-Origin");
 const {orderId,reportProof,kind,binding}=q.body??{};
 const deny=()=>s.sendStatus(403);
 if(localReports||!["premium","tarot"].includes(kind)||typeof orderId!=="string"||
    typeof binding!=="string"||!/^[a-f0-9]{64}$/.test(binding)||
    Object.keys(q.body).some(k=>!["orderId","reportProof","kind","binding"].includes(k)))return deny();
 let result,until;
 if(publicPrelaunch){
   const session=rehearsalSessionsActive.get(q)||finishNight(q,orderId,"ko");
   if(!session||!rehearsalOrigin(q)||!rehearsalOrder.test(orderId)||reportProof!==undefined||customerFaceSession(q))return deny();
   result=rehearsalResults.get("rehearsal:"+proofHash(session)+":"+orderId);
   if(!result?.viewToken||renderFieldCache.get(result.viewToken)?.id!==orderId)return deny();
   until=Date.parse(result.expiresAt);
 }else{
   const origin=q.get("origin");
   if(!origin||![process.env.RENDER_EXTERNAL_HOSTNAME&&"https://"+process.env.RENDER_EXTERNAL_HOSTNAME,
     configuredShareOrigin&&new URL(configuredShareOrigin).origin].includes(origin)||
     !["same-origin",undefined].includes(q.get("sec-fetch-site"))||mockPayments||!/^K[0-9]{8,24}$/.test(orderId)||
     typeof reportProof!=="string"||!/^[a-f0-9]{64}$/.test(reportProof))return deny();
   const approved=row=>row.orderId===orderId&&row.productKey===kind&&row.reportProofHash===proofHash(reportProof)&&!row.refund&&!row.cancellation;
   if(!(await readSales()).some(approved))return deny();
   result=(await read())[orderId];
   if(!result)return deny();
   until=Math.min(Date.parse(result.createdAt)+30*60000,resultExpiry(result,reportRetentionDays(await readSettings())));
   if(!(await readSales()).some(approved))return deny();
 }
 const text=result?.id===orderId&&result.type===kind&&readingBinding(result);
 if(!text||proofHash(text)!==binding||!(until>Date.now()))return deny();
 s.set("X-Reading-Remaining",String(until-Date.now()));
 return s.sendStatus(204);
}));
app.post(["/api/bomisori-voice","/api/tarot/bomisori-voice"],asyncRoute(async(q,s)=>{
 const tarotOnly=q.path==="/api/tarot/bomisori-voice";
 s.set({"Cache-Control":"private, no-store","Referrer-Policy":"no-referrer","X-Content-Type-Options":"nosniff"});
 if(localReports)return s.sendStatus(404);
 const {orderId,reportProof,scriptHash}=q.body??{};
 if(typeof orderId!=="string"||typeof scriptHash!=="string"||!/^[a-f0-9]{64}$/u.test(scriptHash)||
   Object.keys(q.body??{}).some(k=>!["orderId","reportProof","scriptHash"].includes(k)))return s.sendStatus(403);
 let service,id,result,expiresAt,commercialPaid=false,nightVoice=null;
 if(publicPrelaunch){
   nightVoice=finishNight(q,orderId,"ko");
   const session=rehearsalSessionsActive.get(q)||nightVoice;
   if(!session||!rehearsalOrigin(q)||!rehearsalOrder.test(orderId)||reportProof!==undefined)return s.sendStatus(403);
   service=tarotOnly?tarotRehearsalBomisori:rehearsalBomisori;
   id="rehearsal:"+proofHash(session)+":"+orderId;
   result=rehearsalResults.get(id);
   expiresAt=Date.parse(result?.expiresAt);
   const staged=annualVoiceDrafts.get(id);
   if(!result?.report&&staged?.expiresAt>Date.now()){result=staged.result;expiresAt=staged.expiresAt;}
 }else{
   const origin=q.get("origin");
   const trustedOrigins=[process.env.RENDER_EXTERNAL_HOSTNAME&&"https://"+process.env.RENDER_EXTERNAL_HOSTNAME,configuredShareOrigin?new URL(configuredShareOrigin).origin:null];
   if(!origin||!trustedOrigins.includes(origin)||!["same-origin",undefined].includes(q.get("sec-fetch-site"))||
     mockPayments||!/^K[0-9]{8,24}$/u.test(orderId)||typeof reportProof!=="string"||!/^[a-f0-9]{64}$/u.test(reportProof))return s.sendStatus(403);
   service=tarotOnly?tarotPaidBomisori:paidBomisori;
   if(!service.enabled)return s.sendStatus(503);
   const sale=(await readSales()).find(row=>row.orderId===orderId&&(tarotOnly?row.productKey==="tarot":["tarot","annual","premium","saju","couple"].includes(row.productKey))&&
     row.reportProofHash===proofHash(reportProof)&&!row.refund&&!row.cancellation);
   if(!sale)return s.sendStatus(403);
   commercialPaid=verifiedPaidBilling(sale,{kind:sale.productKey});
   result=(await read())[orderId];
   id="paid:"+orderId;
   const staged=["annual","premium"].includes(sale.productKey)?annualVoiceDrafts.get(orderId):null;
   if(!result?.report&&staged?.expiresAt>Date.now()){
     result=staged.result;expiresAt=staged.expiresAt;
   }else{
     if(result?.type!==sale.productKey)return s.sendStatus(404);
     expiresAt=Math.min(Date.parse(result?.createdAt)+30*60000,resultExpiry(result,reportRetentionDays(await readSettings())));
   }
 }
 if(!result||tarotOnly!==Boolean(result.type==="tarot"&&result.report?.editorialVersion===tarotLiveEdition))return s.sendStatus(404);
 try{
   const withTiming=["annual","premium","couple","tarot"].includes(result.type)&&q.get("accept")==="application/json";
   const play=()=>service.get(id,result,scriptHash,expiresAt,{commercialPaid,withTiming});
   const voice=await (nightVoice?completeNight(q,orderId,"voice",play):play());
   if(!s.destroyed){if(withTiming)s.json({mime:"audio/mpeg",scriptHash,audioBase64:voice.bytes.toString("base64"),timing:voice.timing});else s.type("audio/mpeg").send(voice);}
 }catch(e){
   if(!s.destroyed)s.status(e.status??502).json({code:e.code?.startsWith("bomisori_")?e.code:"bomisori_unavailable"});
 }finally{
   if(publicPrelaunch){
     const separate=tarotOnly?await getData("tarotRehearsalVoiceBudget").catch(()=>null):null;
     await budgetTransaction(ledger=>{if((separate??ledger).bomisoriVoice?.orders?.[proofHash(id)]?.characters)noteTestVoice(ledger,id);},"rehearsal").catch(()=>{});
   }
 }
}));
app.post("/api/report-narration",asyncRoute(async(q,s)=>{
 s.set("Cache-Control","private, no-store");
 const {orderId,reportProof}=q.body||{};
 if(localReports||typeof orderId!=="string"||!/^K[0-9]{8,24}$/.test(orderId)||
   typeof reportProof!=="string"||!/^[0-9a-f]{64}$/.test(reportProof))return s.sendStatus(403);
 const authorized=order=>order.orderId===orderId&&order.reportProofHash===proofHash(reportProof);
 const sale=(await readSales()).find(authorized);
 if(!sale)return s.sendStatus(403);
 const result=(await read())[orderId];
 const settings=await readSettings();
 if(result?.report?.mode!=="ai"||resultExpiry(result,reportRetentionDays(settings))<=Date.now())return s.sendStatus(404);
 const voice=resultVoice(settings);
 const script=narrationScript(result);
 if(settings.consultantVoiceEnabled===false||!voice||!script)return s.sendStatus(503);
 // No verified Runway billing ceiling is configured. The client retains local TTS.
 if(!verifiedNarrationCeiling())return s.status(503).json({code:"ai_price_unverified"});
 const accepted=await withSalesLock(async(sales,write)=>{
   const order=sales.find(authorized);
   if(!order||order.narrationRequestedAt)return false;
   order.narrationRequestedAt=new Date().toISOString();
   await write(sales);
   return true;
 });
 if(!accepted)return s.sendStatus(409);
 const aborted=new AbortController();
 const cancel=()=>aborted.abort();
 s.once("close",cancel);
 let usage=null;
 try{
   const signal=AbortSignal.any([aborted.signal,AbortSignal.timeout(45000)]);
   const generated=await synthesizeNarration({voice,text:script,signal});
   const {bytes}=generated;
   usage=generated.usage;
   console.info("[NARRATION USAGE]",result.type,usage);
   s.type("audio/mpeg").send(bytes);
 }catch{
   if(!aborted.signal.aborted)s.sendStatus(502);
 }finally{
   s.off("close",cancel);
   await withSalesLock(async(sales,write)=>{
     const order=sales.find(authorized);
     if(!order)return;
     const creditRate=process.env.FORTUNE_VOICE_CREDIT_KRW?.trim();
     const estimatedKrw=usage&&creditRate&&Number.isFinite(Number(creditRate))&&Number(creditRate)>0?
       Math.round(usage.estimatedCredits*Number(creditRate)):null;
     order.voiceAudit={at:new Date().toISOString(),status:usage?"completed":"failed",estimated:usage,estimatedKrw,providerBilledUsd:null};
     await write(sales);
   }).catch(()=>console.error("[NARRATION] order audit write failed"));
 }
}));
app.post("/api/admin/stats",asyncRoute(async(q,s)=>{
 if(!validPin(q.body.pin))return s.status(401).json({ok:false});
 const [sales,results]=await Promise.all([readSales(),read()]);
 const now=new Date();
 const day=sales.filter(x=>new Date(x.createdAt).toDateString()===now.toDateString());
 const month=sales.filter(x=>{const d=new Date(x.createdAt);return d.getFullYear()===now.getFullYear()&&d.getMonth()===now.getMonth()});
 const recent=sales.slice(-20).reverse().map(({orderId,product,productKey,amount,createdAt,provider,lastReportFailure,storeId,deviceId,settlement,reportAttempts})=>(
   {orderId,product,productKey,amount,createdAt,provider,storeId,deviceId,settlement,reportAttempts,
     reportReady:Boolean(results[orderId]&&!results[orderId].draftVersion),lastReportFailure}));
 const totals={};
 for(const order of sales){
   const key=[order.storeId??"default",order.deviceId??"default",order.productKey??"legacy"].join("/");
   const group=totals[key]??={count:0,amount:0};
   group.count++;group.amount+=order.amount;
 }
 s.json({ok:true,totalCount:sales.length,totalRevenue:sales.reduce((a,x)=>a+x.amount,0),dayCount:day.length,dayRevenue:day.reduce((a,x)=>a+x.amount,0),monthCount:month.length,monthRevenue:month.reduce((a,x)=>a+x.amount,0),recent,totals});
}));
app.post("/api/saju",(q,s)=>{try{s.json({ok:true,...calculateSaju(q.body)})}catch(e){s.status(400).json({ok:false,error:"생년월일/시간을 확인하세요."})}});

function ageProfileFromBirth(birth){
 const y=Number(String(birth||"").slice(0,4)), nowY=new Date().getFullYear();
 if(!y||y<1900||y>nowY) return {band:"adult",label:"성인",age:0,focus:"직업·재물·관계·가족·중요한 결정"};
 const age=nowY-y; // 학교급에 더 자연스러운 연령대 추정을 위한 연도 차이
 if(age<=6) return {band:"child",label:"아동",age,focus:"가족·놀이·친구·생활 습관"};
 if(age<=12) return {band:"elementary",label:"초등학생",age,focus:"학교생활·선생님과의 관계·친구관계·공부 습관·칭찬과 자신감·관심사"};
 if(age<=15) return {band:"middle",label:"중학생",age,focus:"친구관계·이성친구/호감 관계·학교생활·공부 방식·감정 변화·부모와의 관계·관심 분야"};
 if(age<=18) return {band:"high",label:"고등학생",age,focus:"학업·시험·진로·친구관계·이성관계·독립심·스트레스 대처"};
 if(age<=24) return {band:"young",label:"대학생·청년",age,focus:"전공·진로·취업 준비·연애·친구관계·독립·돈 관리 시작"};
 if(age<=49) return {band:"adult",label:"성인",age,focus:"직업·사업·재물·연애/결혼·가족·인간관계·중요한 결정"};
 if(age<=64) return {band:"middleage",label:"중장년",age,focus:"재물관리·직업/사업 변화·가족·자녀관계·생활 안정·앞으로의 방향"};
 return {band:"senior",label:"시니어",age,focus:"가족관계·재정 안정·인간관계·생활 리듬·취미와 활동·삶의 방향"};
}
const AGE_SCENES = {
 child: {money:"간식이나 장난감 고르기",work:"놀이·그림·정리·새로운 활동",love:"가족과 돌봄 어른",social:"차례 기다리기·친구와 놀이",condition:"놀이와 쉬는 시간"},
 elementary: {money:"문구점·간식·용돈 모으기",work:"발표 순서·숙제·모르는 문제·모둠활동",love:"선생님 칭찬이나 지적·질문할 용기·도움 요청",social:"쉬는 시간·짝꿍·친구와 오해 풀기",condition:"방과 후 놀이와 숙제 사이 휴식"},
 middle: {money:"친구와 간식 사기·게임이나 문구 소비·용돈 남기기",work:"수업 중 발표·수행평가·학원 숙제·시험 준비",love:"좋아하는 또래에게 말 걸기·메시지 말끝이나 이모티콘 고민·답장 기다리기·상대의 경계 존중",social:"친구 무리에서 의견 말하기·단체 채팅·쉬는 시간·부모님과 약속",condition:"등교 준비·학원 후 쉬는 시간·취침 준비"},
 high: {money:"교통비·간식·용돈 배분",work:"모의고사 오답·수행평가·진로 탐색·자습",love:"호감 표현·시험 기간 연락 조율·서로의 경계",social:"친구와 성적 비교·모둠활동·부모님과 진로 대화",condition:"자습과 휴식 배분"},
 young: {money:"교통비·구독·생활비·저축",work:"전공 선택·자격증·지원서·팀 과제 또는 일",love:"약속·호감 표현·독립적인 시간",social:"새로운 모임·팀 활동·친구와 거리 조절",condition:"공부나 일과 휴식 배분"},
 adult: {money:"견적·결제·구독·예산 비교",work:"회의·문서·마감·협업 또는 개인 일정",love:"가까운 사람과 약속·감정 표현",social:"부탁의 범위·연락·의견 조율",condition:"일정 사이 휴식"},
 middleage: {money:"고정비·가계 예산·지출 점검",work:"업무 재배치·경험 공유·새 계획",love:"가까운 사람과 역할 조율·가족 대화",social:"오랜 지인·새 모임·부탁과 경계",condition:"일과 개인 시간 배분"},
 senior: {money:"생활비·정기 지출·구매 비교",work:"취미·배움·활동 계획 또는 일",love:"가족이나 가까운 사람과 연락",social:"친구·이웃·모임에서 의견 나누기",condition:"활동과 휴식의 균형"}
};
function sceneGuide(p){
 const scenes=AGE_SCENES[p.band]||AGE_SCENES.adult;
 return `연령별 생활장면 사전: ${JSON.stringify(scenes)}. 이 사전의 money/work/love/social/condition 역할이 모든 기존 성인용 예시와 충돌하면 항상 우선한다. 프리미엄 annual 및 quarters, 점수 설명, 행동 조언에도 동일하게 적용한다. 각 섹션에 서로 다른 구체 장면을 선택하고 상황-반응-선택을 자연스러운 쉬운 말로 묘사한다. 훈계나 생활지도 문체를 피한다. 예시는 실제 경험이 아니라 가능한 상황이며 학교 재학, 직업, 연애 상대, 가족 구성은 단정하지 않는다. 좋아하는 사람이 있다면이라는 조건을 사용하고 상대의 호감·답장·성공을 예측하거나 보장하지 않는다. 미성년자는 또래 관계만 다루고 상대의 거절과 경계를 존중한다. 점수와 바이오리듬은 오락용 지표이며 실제 체력, 감정 상태, 지능, 성적, 건강을 측정하거나 예측하지 않는다. 점수 설명은 해당 연령의 선택 가능한 행동으로만 연결한다.`;
}
function agePrompt(p){
 const common=`연령대: ${p.label}. 중심 주제: ${p.focus}. 사주 계산값 자체는 나이에 따라 바꾸지 말고, 해석의 사례·어휘·관심사만 이 연령대의 실제 생활에 맞춘다.`;
 if(p.band==="elementary") return common+" 특히 선생님과의 관계를 핵심 관심사 중 하나로 다룬다. 선생님의 칭찬·지적을 받아들이는 방식, 질문하거나 도움을 청하는 방식, 수업·숙제·친구 사이에서 선생님과 상호작용하는 장면을 계산값이 뒷받침하는 범위에서 구체화한다. 재물은 용돈·간식·준비물, 직업은 재능·관심 분야, 조직은 학교·학급생활로 바꿔 해석한다. 연애·배우자·결혼·투자·사업 중심 표현은 사용하지 않는다.";
 if(p.band==="middle") return common+" 특히 또래의 이성친구나 좋아하는 사람에 대한 관심을 중요한 주제로 다룬다. 호감 표현, 연락·메시지, 상대 반응을 신경 쓰는 방식, 친구들 사이에서의 관계를 연령에 맞고 건전한 수준으로 구체화한다. 성적인 내용이나 결혼·배우자 중심 표현은 사용하지 않는다. 재물은 용돈·소비 습관, 직업은 재능·진로 탐색, 조직은 학교·학급·동아리로 바꿔 해석한다.";
 if(p.band==="high") return common+" 대학·취업을 확정적으로 예언하지 말고 공부 방식, 시험 준비, 진로 탐색, 친구·호감 관계의 소통을 중심으로 쓴다. 재물은 용돈·소비·첫 돈관리 경험 수준으로 다룬다.";
 if(p.band==="child") return common+" 보호자와 가족, 놀이, 친구, 선생님/돌봄 어른과의 상호작용 중심으로 매우 쉽고 긍정적인 언어를 사용한다. 연애·재물·직업 예측은 하지 않는다.";
 return common;
}

app.post("/api/ai-reading",(_q,s)=>s.status(410).json({ok:false,code:"approval_required"}));
app.post("/api/result",asyncRoute(async(q,s)=>{
 if(localReports||!validPin(q.body?.pin))return s.sendStatus(403);
 const {pin,...body}=q.body;
 const id=String(q.body.id||"");
 if(!/^K[0-9]{8,24}$/.test(id))return s.status(400).json({ok:false,error:"invalid result id"});
 const days=reportRetentionDays(await readSettings());
 const outcome=await resultStore.change(results=>{
   const prior=results[id]||{};
   if(prior.report||body.report||isPhotoProduct(body.type))return null;
   const viewToken=prior.viewToken||randomBytes(24).toString("hex");
   results[id]=withoutPhotoOriginal(stampResult({...prior,...body,id,viewToken,
     createdAt:prior.createdAt||new Date().toISOString(),expiresAt:prior.expiresAt},days));
   return {ok:true,id,viewToken};
 },true);
 if(!outcome)return s.sendStatus(409);
 s.json(outcome);
}));
const publicResultRoute=asyncRoute(async(q,s)=>{
 s.set({"Cache-Control":"no-store","Referrer-Policy":"no-referrer"});
 const token=String(q.params.token||"");
 if(!/^[a-f0-9]{48}$/.test(token))return s.sendStatus(404);
 const cached=localReports?localResultCache.get(token):renderFieldCache.get(token);
 const [reportOrderId,saved]=cached?[]:Object.entries(await read()).find(([,value])=>value?.viewToken===token||
   (value?.type==="couple"&&value?.detailToken===token))??[];
 const x=cached??saved;
 const days=reportRetentionDays(await readSettings());
 const expiry=resultExpiry(x,days);
 if(!x||expiry<=Date.now())return s.sendStatus(404);
 const datesForView={createdAt:x.createdAt,expiresAt:new Date(expiry).toISOString()};
 if(x.type==="tarot"&&x.report?.editorialVersion===tarotLiveEdition){
   const branch=q.query.tarotPath??"";
   if(typeof branch!=="string")return s.sendStatus(404);
   const report=projectTarotPublic(x,branch);
   if(!report)return s.sendStatus(404);
   return s.json({...datesForView,type:"tarot",title:x.title,cards:x.cards,report});
 }
 if(x.type==="couple"&&x.certificate){
   const detail=x.detailToken===token&&x.report?.mode==="ai";
   return s.json({...datesForView,type:x.type,title:x.title,certificate:x.certificate,
     ...(detail?{report:{mode:"ai",sections:x.report.sections.map(({key,title,body})=>({key,title,
       body:body.replace(/\b\d{4}[-./]\d{1,2}[-./]\d{1,2}\b|(?:\d{4}년\s*)?\d{1,2}월\s*\d{1,2}일|\b\d{1,2}:\d{2}\b/gu,"출생 정보 비공개")
     }))}}:{})});
 }
 if(x.draftVersion&&!x.report)return s.status(inFlightReports.has(reportOrderId)?202:409).json({code:"reading_pending"});
 if(isPhotoProduct(x.type)){
   if(!Array.isArray(x.report?.sections))return s.sendStatus(404);
   const modern=x.report.schemaVersion===photoReportVersion;
   const sections=x.report.sections.map(({key,title,body,observation,glossary,visibility})=>({key,title,body,observation,glossary,visibility}));
   return s.json({...datesForView,type:x.type,title:x.title,charts:[],report:{mode:x.report.mode,sections,
     ...(modern&&x.type==="face"?publicMirrorFields(x.report,sections):{}),
     ...(modern&&x.report.consultation?{consultation:x.report.consultation}:{}),
     ...(modern&&x.type==="palm"&&x.report.palmReading?.style==="feature_application_v2"?{palmReading:x.report.palmReading}:{}),
     ...(modern?{schemaVersion:photoReportVersion,quality:x.report.quality,hand:x.report.hand}:{})}});
 }
 const {viewToken,detailToken,person1,person2,birth,time,id,report,...publicResult}=x;
 const charts=x.charts??[person1?.saju,person2?.saju,x.saju].filter(Boolean);
 const dates=[birth,...charts.flatMap(chart=>[chart.solarDate,chart.lunarDate])]
   .filter(date=>typeof date==="string"&&date.length>=8);
 if(report){
   const {usage,tarotEndings,...content}=report; // Alternate endings belong only to the original consultation.
   publicResult.report=JSON.parse(JSON.stringify(content,(_,value)=>
     typeof value==="string"?dates.reduce((text,date)=>text.replaceAll(date,"출생일 비공개"),value):value));
 }
 const sharedChart=({solarDate,lunarDate,gender,calendar,leap,...chart})=>chart;
 if(person1?.saju)publicResult.person1={saju:sharedChart(person1.saju)};
 if(person2?.saju)publicResult.person2={saju:sharedChart(person2.saju)};
 if(x.saju)publicResult.saju=sharedChart(x.saju);
 if(publicResult.charts)publicResult.charts=publicResult.charts.map(sharedChart);
 s.json({...withoutPhotoOriginal(publicResult),...datesForView});
});
app.get("/api/public-result/:token",publicResultRoute);
installKeepsakeDelivery(app,{enabled:()=>keepsakePolicy().available&&keepsakeDeliveryReadiness.ready,store:pool?postgresDeliveryStore(pool):null,retentionDays:async()=>reportRetentionDays(await readSettings())});

const retentionPreview=operationsFixture&&process.env.FORTUNE_RETENTION_PREVIEW==="1";
if(retentionPreview)app.get("/dev88-samples",asyncRoute(async(_q,s)=>{
 const records=await read();
 const days=reportRetentionDays(await readSettings());
 const links=products.flatMap(({key,name})=>{
   const reading=records[key];
   if(resultExpiry(reading,days)<=Date.now())return [];
   const details=key==="couple"?[[reading.viewToken,name+" 기념 증서"],[reading.detailToken,name+" 상세"]]:[[reading.viewToken,name]];
   return details.filter(([token])=>/^[a-f0-9]{48}$/.test(token??""));
 });
 s.set({"Cache-Control":"no-store","Referrer-Policy":"no-referrer"}).type("html").send(
   '<!doctype html><html lang="ko"><meta charset="utf-8"><meta name="viewport" content="width=device-width"><title>FORTUNE 리포트 샘플</title>'+
   '<main><h1>FORTUNE 모바일 리포트 샘플</h1><ul>'+
   links.map(([token,label])=>'<li><a href="/view/'+token+'">'+label+'</a></li>').join("")+
   '</ul><a href="/operations">본사 관리자</a></main></html>'
 );
}));
const compactPreview=Boolean(isolatedDir&&!ai&&process.env.FORTUNE_PREMIUM_COMPACT_PREVIEW==="1");
if(compactPreview)app.get("/dev91-premium",asyncRoute(async(_q,s)=>{
 const readings=await read();
 const paths=[["compact","신규 12항목"],["legacy","기존 46항목"]];
 const links=paths.flatMap(([key,label])=>{
   const token=readings[key]?.viewToken;
   return /^[a-f0-9]{48}$/.test(token??"")?['<li><a href="/view/'+token+'">'+label+'</a></li>']:[];
 });
 s.set({"Cache-Control":"no-store","Referrer-Policy":"no-referrer"}).type("html").send(
   '<!doctype html><html lang="ko"><meta charset="utf-8"><meta name="viewport" content="width=device-width">'+
   '<title>FORTUNE 프리미엄 샘플</title><h1>FORTUNE 프리미엄 합성 리포트</h1><ul>'+links.join("")+'</ul>'
 );
}));
const distPath=fileURLToPath(new URL(compactPreview?"../.dev41-validation/dev91-build/":
 retentionPreview?"../.dev41-validation/dev88-build/":"../dist/",import.meta.url));
const cloudField=attachRenderField(app,{version,ai,vision:photoVisionConfig,budget:work=>budgetTransaction(work,true),
 budgetReady:Boolean(pool),cache:renderFieldCache,day:saleDay,assetReady:()=>
   ["vision/face.task","vision/palm.task","vision/wasm/vision_wasm_internal.wasm","vision/wasm/vision_wasm_nosimd_internal.wasm"]
     .every(file=>fs.existsSync(path.join(distPath,file)))});
app.get(/^\/field-check(?:\/.*)?$/u,(req,res)=>{
  const valid=/^\/field-check(?:\/(?:face|palm|saju|tarot|couple|premium|annual))?$/u.test(req.path);
  const loopback=fieldCheck&&["127.0.0.1","localhost","[::1]"].includes(req.hostname)&&
    ["127.0.0.1","::1","::ffff:127.0.0.1"].includes(req.socket.remoteAddress);
  if(!valid||!(loopback||cloudField.enabled)||!fs.existsSync(path.join(distPath,"index.html")))return res.sendStatus(404);
  res.set({"Cache-Control":"no-store","Referrer-Policy":"no-referrer","X-Robots-Tag":"noindex, nofollow"});
  return res.sendFile(path.join(distPath,"index.html"));
});
app.get("/kiosk-demo",(req,res)=>{
  const local=localReports&&isolatedDir&&!ai&&["127.0.0.1","localhost","[::1]"].includes(req.hostname)&&
    ["127.0.0.1","::1","::ffff:127.0.0.1"].includes(req.socket.remoteAddress);
  if(!(local||cloudField.enabled||publicPrelaunch)||!fs.existsSync(path.join(distPath,"index.html")))return res.sendStatus(404);
  res.set({"Cache-Control":"no-store","Referrer-Policy":"no-referrer","X-Robots-Tag":"noindex, nofollow"});
  return res.sendFile(path.join(distPath,"index.html"));
});
app.get("/kiosk-review",(req,res)=>{
  if(!localReports||!isolatedDir||ai||!["127.0.0.1","localhost","[::1]"].includes(req.hostname)||
     !["127.0.0.1","::1","::ffff:127.0.0.1"].includes(req.socket.remoteAddress)||
     !fs.existsSync(path.join(distPath,"index.html")))return res.sendStatus(404);
  res.set({"Cache-Control":"no-store","X-Robots-Tag":"noindex, nofollow"});
  return res.sendFile(path.join(distPath,"index.html"));
});
if(fs.existsSync(distPath)){
  // Keep the original SPA HTML for every non-home and QR request.
  let publicHomeSeoHtml;
  app.get("/",(q,res,next)=>{
    if(localReports||q.hostname!=="saju-tarot-kiosk.onrender.com"||q.originalUrl!=="/")return next();
    try{
      publicHomeSeoHtml??=fs.readFileSync(path.join(distPath,"index.html"),"utf8").replace(/<title>[^<]*<\/title>/iu,`<title>FORTUNE 운명의 문 | 사주·타로·관상 키오스크</title>
<meta name="description" content="운명의 문(FORTUNE)은 사주, 타로, 관상 등 전통문화 기반 콘텐츠를 즐기는 키오스크입니다.">
<link rel="canonical" href="https://saju-tarot-kiosk.onrender.com/">
<meta property="og:type" content="website">
<meta property="og:locale" content="ko_KR">
<meta property="og:site_name" content="FORTUNE 운명의 문">
<meta property="og:title" content="FORTUNE 운명의 문 | 사주·타로·관상 키오스크">
<meta property="og:description" content="운명의 문(FORTUNE)은 사주, 타로, 관상 등 전통문화 기반 콘텐츠를 즐기는 키오스크입니다.">
<meta property="og:url" content="https://saju-tarot-kiosk.onrender.com/">
<meta property="og:image" content="https://saju-tarot-kiosk.onrender.com/fortune-art/attract.png">`);
      return res.set("Cache-Control","public, max-age=0").type("html").send(publicHomeSeoHtml);
    }catch{return next();}
  });
  app.use(express.static(distPath));
  if(localReports)app.use(express.static(path.resolve(process.cwd(),"public")));
  app.get("*",(req,res,next)=>{
    if(req.path.startsWith("/api/")) return next();
    res.sendFile(path.join(distPath,"index.html"));
  });
}
const PORT=process.env.PORT||3001;
function startLocalSharing(){
 if(!localReports)return;
 if(process.env.FORTUNE_SHARE_LISTEN==="0"||fieldCheck&&process.env.FORTUNE_SHARE_LISTEN!=="1"){shareStatus="share_disabled";return;}
 const privateAddress=address=>isIP(address)===4&&/^(?:10\.|192\.168\.|172\.(?:1[6-9]|2\d|3[01])\.)/.test(address);
 const addresses=[...new Set(Object.values(networkInterfaces()).flat().filter(item=>item&&!item.internal&&privateAddress(item.address)).map(item=>item.address))];
 const explicit=process.env.FORTUNE_SHARE_ORIGIN;
 if(!explicit&&addresses.length!==1){shareStatus=addresses.length?"share_lan_ambiguous":"share_no_lan";return;}
 const candidate=shareOrigin(explicit||`http://${addresses[0]}:3010`);
 if(!candidate){shareStatus="share_listener_failed";return;}
 const url=new URL(candidate), host=url.hostname, port=Number(url.port);
 if(url.protocol!=="http:"||!addresses.includes(host)||port<1024||port===Number(PORT)){shareStatus="share_listener_failed";return;}
 const viewerDist=isolatedDir&&!ai&&process.env.FORTUNE_SYNTHETIC_SHARE==="1"?
   path.resolve(".dev41-validation","dev85-build"):distPath;
 if(!fs.existsSync(path.join(viewerDist,"index.html"))){shareStatus="share_not_built";return;}
 const viewer=express();
 viewer.use((_q,s,next)=>{s.set("X-Robots-Tag","noindex, nofollow");next();});
 viewer.get("/api/public-result/:token",publicResultRoute);
 viewer.use("/assets",express.static(path.join(viewerDist,"assets")));
 viewer.use("/fortune-art",express.static(path.join(viewerDist,"fortune-art")));
 viewer.get("/view/:token",(req,res)=>{
  if(!/^[a-f0-9]{48}$/.test(req.params.token))return res.sendStatus(404);
  res.set({"Referrer-Policy":"no-referrer","Cache-Control":"no-store"});
  res.sendFile(path.join(viewerDist,"index.html"));
 });
 return new Promise(resolve=>{
  const bind=listenPort=>{
   const listener=viewer.listen(listenPort,host,()=>{
    url.port=String(listener.address().port);
    configuredShareOrigin=url.origin;
    shareStatus="ready";
    console.info("[SHARE] Local viewer port",listener.address().port);
    resolve();
   });
   listener.once("error",error=>{
    if(listenPort!==0&&error.code==="EADDRINUSE"){bind(0);return;}
    shareStatus="share_listener_failed";
    console.warn("[SHARE]",error.code||"listen_error");
    resolve();
   });
  };
  bind(port);
 });
}
app.use((err,req,res,next)=>{
 // Express decodes wildcard parameters before our SPA can handle a malformed QR URL.
 // Only an invalid public view navigation may recover the same existing SPA; no API route changes.
 if(err instanceof URIError&&!res.headersSent&&["GET","HEAD"].includes(req.method)&&req.path.startsWith("/view/")&&fs.existsSync(path.join(distPath,"index.html"))){
   res.set({"Cache-Control":"no-store","Referrer-Policy":"no-referrer","X-Robots-Tag":"noindex, nofollow"});
   return res.sendFile(path.join(distPath,"index.html"));
 }
 console.error("[STORAGE/ROUTE ERROR]",err.code||err.name||"route_error");if(!res.headersSent)res.status(503).json({ok:false,error:"서버 저장소 오류. 관리자에게 문의하세요."})});
async function start(){
 if(localReports&&pool)throw new Error("Local report server cannot use DATABASE_URL");
 const reconcileOrder=process.env.FORTUNE_RECONCILE_PHOTO_ORDER;
 if(reconcileOrder&&photoLiveEnabled()&&PORT==="3170"){
   const audits=(await getData("photoAudits")).samples??[];
   const audit=audits.find(item=>item.orderId===reconcileOrder);
   const updated=await budgetTransaction(ledger=>reconcilePhotoAlias(ledger,audit));
   console.info("[PHOTO BUDGET]",updated?"historic snapshot reservation settled":"no eligible historic reservation");
 }
 if(pool){await pool.query("CREATE TABLE IF NOT EXISTS kiosk_data (name TEXT PRIMARY KEY, value JSONB NOT NULL)");await pool.query("CREATE TABLE IF NOT EXISTS premium_read_leases (order_id TEXT PRIMARY KEY, holder TEXT NOT NULL, until_at TIMESTAMPTZ NOT NULL)");await pool.query("SELECT 1");}
 const sweep=()=>cleanupResults().catch(error=>console.error("[RESULT RETENTION]",error.code??"cleanup_failed"));
 if(!publicPrelaunch&&(!localReports||isolatedDir&&process.env.FORTUNE_ENABLE_RESULT_CLEANUP==="1")){
   void sweep();
   setInterval(sweep,15*60*1000).unref();
 }else setInterval(()=>localResultCache.sweep(),15*60*1000).unref();
 if(fxEnabled){
  let handledFxDay=null,checkingFx=false;
  const checkFx=()=>{
   const now=new Date(),day=slotFor(now);
   if(!day||day===handledFxDay||checkingFx)return;
   checkingFx=true;
   void refreshDailyFx({store:fxStore,apiKey:process.env.FORTUNE_ECOS_API_KEY.trim(),now})
    .then(()=>{handledFxDay=day;}).catch(()=>console.error("[FX] refresh unavailable"))
    .finally(()=>{checkingFx=false;});
  };
  checkFx();setInterval(checkFx,60000).unref();
 }
 if(ecbEnabled){
  let handled=null,active=false;
  const tick=()=>{
   const now=new Date(),day=slotFor(now);
   if(!day||day===handled||active)return;
   active=true;
   void checkDailyEcb({env:ecbEnv,store:ecbStore,now})
      .then(()=>{handled=day;}).catch(()=>console.error("[ECB FX] refresh unavailable"))
      .finally(()=>{active=false;});
  };
  tick();setInterval(tick,60_000).unref();
 }
 if(keepsakePolicy().probe)void inspectKeepsakeDeliveryReadiness(pool).then(result=>{keepsakeDeliveryReadiness=result;}).catch(()=>{});
 await startLocalSharing();
 app.listen(PORT,localReports||mockPayments?"127.0.0.1":"0.0.0.0",()=>console.log(`V${version} server running on port ${PORT}; storage=${usePg?"postgres":"local"}; AI=${ai?"configured":"missing"}`));
}
start().catch(e=>{console.error("[DATABASE STARTUP ERROR]",e);process.exit(1)});
import {products,catalogFor,kioskId,validCatalog,validContract,settlementSnapshot,annualSaleYear,isPhotoProduct} from "../src/product-catalog.js";
import {isCustomerValidation,isPublicPrelaunch,seoulDay} from "../src/kiosk-review.js";
import {rehearsalKeys,isRehearsalSelection} from "../src/rehearsal-menu.js";
import {effectiveCatalog,catalogMenu,saleHeld,allowedGeneralSetting} from "../src/catalog-policy.js";
