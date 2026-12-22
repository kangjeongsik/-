import {compactGroups,compactRequest,compactReport,premiumFocus} from "./premium-compact.js";
import {premiumSpokenFlowVersion,premiumSpokenTargets} from "./premium-spoken-flow.js";
import {validateReviewYear} from "./reading-quality-review.js";

const sol="gpt-6.2-sol",astra="gpt-6.3-astra";
const rates={[sol]:[2,.1,10],[astra]:[8,.4,40]};
const timed=["decade","annual","monthly"];
const lengths={decade:900,annual:970,monthly:1040};
const size=s=>Array.from(s).length;
const issue=(code,sectionKeys)=>Object.assign(Error(code),{sectionKeys});
const yearTokens=text=>[...String(text??"").matchAll(/\b(20\d{2})\s*(?:년|(?=[./-]\d{1,2}))/gu)].map(m=>Number(m[1]));

export function computedPremiumYear(note,year,review){
  if(!Number.isInteger(year)||year<2000||year>2099||typeof note?.headline!=="string"||typeof note.body!=="string")
    throw issue("missing_sections",["annual"]);
  const first=note.body.split(/\r?\n\s*\r?\n/u)[0];
  if([...yearTokens(note.headline),...yearTokens(first)].some(value=>value!==year))
    throw issue("report_title_or_period_mismatch",["annual"]);
  const lead=note.headline.trim().replace(new RegExp("^"+year+"\\s*년\\s*(?:[·:–—-]\\s*)?","u"),"");
  if(!lead||yearTokens(lead).length)throw issue("report_title_or_period_mismatch",["annual"]);
  const next={...note,headline:year+"년 · "+lead};
  validateReviewYear(review,next,year);
  return next;
}

function build(prepared,group,focus,accepted,repair){
  const request=compactRequest({...prepared,filmEdition:"highlights-5m-v1"},group,focus);
  const {rules,profiles,...evidence}=request.input;
  // Preserve chart signals, life-stage evidence, selected windows and prior conclusions.
  // Profiles repeat natal interpretation signals needed on the identity group; remove from other calls.
  const input={...evidence,...(group.id==="identity"?{rules,profiles}:{}),
    ...(Object.keys(accepted).length?{priorConclusions:Object.fromEntries(Object.entries(accepted).map(([key,s])=>[key,s.headline]))}:{}),
    ...(repair?.draft?{targetDraft:repair.draft}:{})};
  const boundary="기준 연도는 고객 결과에서 프로그램이 표시한다. annual.headline은 날짜 없이 올해의 결론 한 문장만 쓰고 annual.body의 첫 문단은 currentYearForOpening 자체를 설명하되 연도를 글자로 적지 않는다. 다른 해는 해당 highlight 안에서만 다룬다. 날짜가 들어간 가상 예는 피한다.";
  // Replace the earlier conflicting date formatting instruction, while keeping its substance.
  let instructions=request.instructions.replace(/올해 항목 제목에는 \d{4}년만 한 번 쓴다\./u,boundary);
  if(group.keys.includes("annual"))instructions+="\n[최종 날짜 표시 규칙] "+boundary;
  if(group.id==="timing"&&prepared.premiumSpokenFlow!==premiumSpokenFlowVersion)instructions+="\n[시기 편 길이] 화면 라벨을 포함한 목표는 대운 약 900자, 연도 약 970자, 월 약 1040자다. 큰 흐름과 세부 상담의 근거·다른 상황·행동을 남기고 같은 결론을 덜어라. 월 표시는 프로그램이 붙인다.";
  if(repair)instructions+="\n[한 편만 수정] "+repair.key+"만 새로 작성한다. 기존의 계산 근거와 세부 키, 핵심 조언을 모두 보존한다. 수정 사유: "+repair.code+
    (repair.target?" · 이 편의 화면 표시 분량을 "+repair.target+"자 전후로 맞춘다. 본문 및 모든 highlights가 포함되어야 한다.":"")+".";
  return {instructions,input,schema:request.schema};
}

export async function optimizedPremiumPreview(provider,prepared,{mode,progress,checkpoint={},journal={},persist,stressAnnual=false,parallelBackChapters=false}={}){
  if(prepared.kind!=="premium"||!prepared.compactPremium||!["sol","astra","hybrid"].includes(mode))throw Error("preview_only");
  const starter=mode==="astra"?astra:sol;
  const focus=premiumFocus(prepared),year=prepared.evidence.timing.years[0]?.year;
  const book={...checkpoint},calls={...journal},attempts=[],sectionModels={},repairs={};
  let storage=Promise.resolve(),timingJob;
  // Journal each shared checkpoint in order before dispatching provider calls.
  const ordered=fn=>{
    const write=storage.then(fn);
    storage=write.catch(()=>{});
    return write;
  };
  const save=()=>ordered(()=>persist?.({...book},{...calls}));
  const emitProgress=(partial,group)=>ordered(()=>progress?.({...book},partial,group));
  const spoken=prepared.premiumSpokenFlow===premiumSpokenFlowVersion;
  const targets=spoken?premiumSpokenTargets:lengths;
  const rule={premiumSpokenFlow:prepared.premiumSpokenFlow,complete:false,customerVoice:true,plainLanguage:true,lifeStage:prepared.adaptation?.people?.[0]?.stage};
  const start=performance.now();let firstMs=null;
  const validate=(key,s)=>{
    const next=key==="annual"?computedPremiumYear(s,year,prepared.readingReview):s;
    const part=compactReport({[key]:next},focus,rule);
    if(!part.sections.length)throw issue("missing_sections",[key]);
    const spokenTarget=spoken&&premiumSpokenTargets[key];
    const n=size(part.sections[0].body);
    if(!timed.includes(key)&&(spokenTarget?(n<Math.max(200,spokenTarget-85)||n>spokenTarget+80):n<380||n>540))
      throw issue("length_outside_target",[key]);
    return next;
  };
  const full=()=>compactReport(book,focus,{...rule,complete:true});
  async function generate(group,model,phase,repair){
    const callKey=repair?group.id+":"+repair.key+":"+repairs[repair.key]:group.id+":initial";
    const saved=calls[callKey];
    if(saved?.state==="ready")return saved.sections;
    if(saved)throw Error(saved.state==="pending"?"premium_attempt_unconfirmed":saved.code);
    if(attempts.length>=8||performance.now()-start>270000)throw Error("preview_budget_or_deadline");
    const {instructions,input,schema}=build(prepared,group,focus,book,repair);
    const body={model,store:false,reasoning:{effort:"low"},max_output_tokens:group.tokens,
      instructions,input:JSON.stringify(input),prompt_cache_key:"fortune-premium-12-v1",
      text:{format:{type:"json_schema",strict:true,name:"fortune_premium_12_v1",schema}}};
    if(Buffer.byteLength(JSON.stringify(body))>64000||group.tokens>5300)throw Error("preview_request_cap");
    calls[callKey]={state:"pending"};
    await save();
    const t=performance.now(),attempt={model,keys:group.keys,phase};attempts.push(attempt);
    try{
      const r=await provider.responses.create(body,{maxRetries:0,timeout:Math.min(90000,Math.max(2000,275000-(performance.now()-start)))});
      if(r.model!==model)throw Error("model_mismatch");
      const usage=r.usage??{};
      attempt.tokens={input:usage.input_tokens??0,output:usage.output_tokens??0,cached:usage.input_tokens_details?.cached_tokens??0};
      const [normal,cache,output]=rates[model],n=attempt.tokens;
      attempt.usd=((n.input-n.cached)*normal+n.cached*cache+n.output*output)/1e6;
      const text=r.output_text||r.output?.flatMap(m=>m.content?.filter(c=>c.type==="output_text").map(c=>c.text)??[]).join("");
      if(r.status!=="completed"||!text)throw Error(r.incomplete_details?.reason??"response_missing_text");
      const sections=JSON.parse(text).sections??{};
      calls[callKey]={state:"ready",sections};
      await save();
      return sections;
    }catch(e){
      attempt.error=e.status??e.code??e.message;
      if(calls[callKey]?.state==="pending"){
        // No automatic replay after a timeout/unknown billable outcome.
        const code=e.code??(typeof e.status==="number"?e.status===429?"provider_rate_limit":"provider_unavailable":
          e.name==="APIConnectionTimeoutError"?"provider_timeout":e.message);
        calls[callKey]={state:"failed",code};
        await save();
      }
      throw e;
    }
    finally{attempt.ms=Math.round(performance.now()-t);}
  }
  async function patch(key,group,problem,initial){
    const prior=repairs[key]??0;
    if(prior>=2)throw problem;
    const target=problem.target??targets[key];
    const single={...group,keys:[key],tokens:timed.includes(key)?2200:1100};
    const model=mode==="hybrid"&&prior>=1?astra:starter;
    repairs[key]=prior+1;
    const reply=await generate(single,model,model===starter?"repair":"astra_rescue",{key,code:problem.message,target,draft:initial});
    // Test-only controlled stress: simulate persisting validation failure after
    // one real Sol repair, to exercise the actual paid Astra rescue once.
    const candidate=stressAnnual&&key==="annual"&&mode==="hybrid"&&model===sol
      ?{...reply[key],headline:(year+1)+"년 · 연도 충돌 테스트"}:reply[key];
    try{
      const ready=validate(key,candidate);
      book[key]=ready;sectionModels[key]=model;
      return;
    }catch(error){
      if(repairs[key]>=2)throw error;
      return patch(key,group,error,reply[key]);
    }
  }
  try{
    for(const group of compactGroups){
      // Publish the validated opening first. The remaining narrative and calendar
      // use the same accepted opening and can start together. Corrections and the
      // final cross-chapter checks still run in deterministic chapter order.
      if(group.id==="relationships"&&parallelBackChapters&&!timingJob){
        const timing=compactGroups.find(candidate=>candidate.id==="timing");
        const missing=timing.keys.filter(key=>!book[key]);
        if(missing.length)timingJob=generate({...timing,keys:missing},starter,"initial")
          .then(sections=>({sections}),error=>({error}));
      }
      const keys=group.keys.filter(key=>!book[key]);
      if(!keys.length){
        if(group.id==="identity")firstMs=Math.round(performance.now()-start);
        if(group.id!=="timing")await emitProgress({...compactReport(book,focus,rule),filmEdition:"highlights-5m-v1"},group.id);
        continue;
      }
      let output;
      if(group.id==="timing"&&timingJob){
        const drafted=await timingJob;
        if(drafted.error)throw drafted.error;
        output=drafted.sections;
      }else output=await generate({...group,keys},starter,"initial");
      for(const key of keys){
        const candidate=stressAnnual&&mode==="hybrid"&&key==="annual"?
          {...output[key],headline:(year+1)+"년 · 연도 충돌 테스트"}:output[key];
        try{book[key]=validate(key,candidate);sectionModels[key]=starter;}
        catch(e){await patch(key,group,e,output[key]);}
      }
      if(group.id!=="timing"){
        for(let check=0;check<3;check++){
          try{compactReport(book,focus,rule);break;}
          catch(e){const k=e.sectionKeys?.findLast(key=>keys.includes(key));if(!k||check===2)throw e;await patch(k,group,e,book[k]);}
        }
      }
      // Ready chapters are the actual player contract, not just an HTTP success.
      if(group.id==="identity")firstMs=Math.round(performance.now()-start);
      if(group.id!=="timing")await emitProgress({...compactReport(book,focus,rule),filmEdition:"highlights-5m-v1"},group.id);
    }
    let report;
    for(let checks=0;checks<=3;checks++){
      try{report=full();break;}
      catch(e){
        if(checks===3)throw e;
        let key=e.sectionKeys?.findLast(key=>timed.includes(key)),target;
        if(!key&&e.reviewLength){
          const lens=e.reviewLength, other=lens.bodySize-lens.focusSize;
          const share=spoken?.36:.426;
          const targetTiming=other*share/(1-share);
          // Keep the existing validator and recover either total length or its timing share.
          const lower=spoken?Math.max(3450-other,other*.28/.72):0;
          const upper=spoken?Math.min(4900-other,other*.46/.54):Infinity;
          const lo=spoken?Math.ceil(lower):lower,hi=spoken?Math.floor(upper):upper;
          if(spoken&&lo>hi)throw e; // No timing-only repair can satisfy both bounds.
          const inset=spoken&&lo<=hi?Math.floor(Math.min(60,(hi-lo)/2)):0;
          const goal=lo<=hi?Math.max(lo+inset,Math.min(hi-inset,targetTiming)):targetTiming;
          const delta=Math.round(goal-lens.focusSize);
          key=[...timed].filter(k=>(repairs[k]??0)<2).sort((a,b)=>
            Math.sign(delta)*((lens.bySection[a]-targets[a])-(lens.bySection[b]-targets[b])))[0];
          if(key)target=Math.max(spoken?260:600,Math.min(spoken?720:1500,lens.bySection[key]+delta));
        }
        if(!key)throw e;
        if(target)e.target=target;
        const group=compactGroups.find(g=>g.keys.includes(key));
        await patch(key,group,e,book[key]);
      }
    }
    return {mode,report:{...report,filmEdition:"highlights-5m-v1"},firstMs,totalMs:Math.round(performance.now()-start),attempts,sectionModels};
  }catch(e){
    return {mode,error:e.code??e.message,report:null,firstMs,totalMs:Math.round(performance.now()-start),attempts,sectionModels,
      readyKeys:Object.keys(book),sample:book};
  }
}
