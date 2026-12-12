// Isolated Tarot A/B candidate. No production route imports this module.
export const models={astra:"gpt-6.3-astra",sol:"gpt-6.2-sol"};
export const roles=["summary","past","present","direction","connection","caution","advice"];
const st={type:"string"};
const obj=(x)=>({type:"object",properties:x,required:Object.keys(x),additionalProperties:false});
const trio=x=>({type:"array",items:x,minItems:3,maxItems:3});
const fields=obj(Object.fromEntries(roles.map(k=>[k,st])));
export const schema=obj({evidence:trio(obj({id:st,reversed:{type:"boolean"}})),spoken:fields,qr:fields,
 doors:trio(obj({id:st,when:st,tradeoff:st,spoken:st,qr:st}))});
export const directions=`한국어 유료 타로 상담 작가. 제공된 질문과 임의로 뽑힌 세 장으로만 상담한다. evidence에 카드 id와 정역을 과거-현재-미래 순으로 정확히 되쓴다. 아래 의미는 출발점이지 따라 붙일 문구가 아니다. 사용자의 사정, 과거 사건, 상대 마음, 미래를 지어내지 않는다. 확정 수익이나 투자·의료 판단 금지. 기본은 자연스럽고 바로 알아듣는 존댓말. 문장을 불필요하게 반복하거나 맨 끝에 결론을 손님에게 되묻지 않는다.
spoken: summary는 질문에 바로 답하는 조건부 결론 45~75자. past/present/direction은 각각 카드 이름과 올바른 방향을 문장 안에 넣되 과거 판단을 되짚는 기준/현재 할 수 있는 행동/앞으로 관찰할 조건을 구별하여 각각 110~140자. connection은 세 장의 관계로만 나오는 한 가지 결론 125~165자. caution/advice는 각각 65~100자로 혼동하기 쉬운 신호와 세 문을 선택하는 기준을 구별한다. 실제 고른 문 한 편 포함 750~950자(공백 포함)를 목표로 한다. 마크다운/목록 금지, 온점 사용.
qr: summary는 spoken.summary와 같은 결론, 나머지는 낭독을 복사하지 말고 카드별 근거와 행동을 더 자세히, 각 필드에 2개 안팎의 모바일용 짧은 문단을 빈 줄로 구분한다. 선택 문을 포함해 총 1800~2400자 목표. 선택 문은 상담과 같은 결론을 유지하고 실제로 판단하고 실행하는 방법을 추가한다.
doors: 입력 배열 그대로 id와 그 선택 의도를 유지. when(지금 선택할 조건), tradeoff(얻는 것과 미루는 것 모두), spoken(그 길을 고른 고객에게 말하는 145~190자), qr(420~560자, 3단계 정도의 현실적으로 점검할 행동과 진행/보류 기준; 2~4문단). 세 문은 서로 다른 조건과 대가여야 한다. 숫자, 시기를 꼭 쓸 필요는 없고 근거 없이 만들어내지 않는다. 제목이나 문 순서를 임의로 바꾸지 않는다.`;
const chars=s=>[...s.trim()].length;
const normalize=s=>s.normalize("NFKC").replace(/\s+/gu," ").trim();
export function check(input,d){
 if(!d||!Array.isArray(d.evidence)||d.evidence.length!==3||!Array.isArray(d.doors)||d.doors.length!==3)throw Error("shape");
 for(let i=0;i<3;i++){
   const c=input.cards[i], e=d.evidence[i], s=d.spoken?.[roles[i+1]];
   if(e?.id!==c.id||e?.reversed!==c.reversed||!s?.includes(c.name)||!s.includes(c.reversed?"역방향":"정방향"))throw Error("card_"+i);
   const id=input.doors[i].id,b=d.doors[i];
   if(b?.id!==id)throw Error("door_"+i);
   for(const [key,min,max] of [["when",10,125],["tradeoff",15,135],["spoken",95,240],["qr",300,720]])checkString(b[key],min,max,key+"_"+id);
   if(normalize(b.spoken)===normalize(b.qr))throw Error("door_duplicate");
 }
 for(const [group,min,max] of [["spoken",30,260],["qr",30,650]]){
    for(const k of roles)checkString(d[group]?.[k],min,max,group+"_"+k);
    if(new Set(roles.map(k=>normalize(d[group][k]))).size!==roles.length)throw Error("duplicate_"+group);
 }
 for(const k of roles.slice(1))if(normalize(d.spoken[k])===normalize(d.qr[k]))throw Error("qr_copy_"+k);
 for(const k of ["when","tradeoff","spoken","qr"])if(new Set(d.doors.map(x=>normalize(x[k]))).size!==3)throw Error("door_duplicate_"+k);
 for(const b of d.doors){const n=lengths(d,b);if(n.spoken<695||n.spoken>1150||n.qr<1575||n.qr>2750)throw Error("total_length_"+b.id+":"+JSON.stringify(n));}
 return d;
}
function checkString(s,min,max,key){if(typeof s!=="string"||chars(s)<min||chars(s)>max||!/\p{Script=Hangul}/u.test(s)||/[<>]/u.test(s))throw Error("invalid_"+key+(typeof s==="string"?":"+chars(s):""));}
export function lengths(d,door){ return {spoken:roles.reduce((n,k)=>n+chars(d.spoken[k]),0)+chars(door.spoken),qr:roles.reduce((n,k)=>n+chars(d.qr[k]),0)+chars(door.qr)+chars(door.when)+chars(door.tradeoff)}; }
export async function generate(client,input,model){
 const t=Date.now();
 const r=await client.responses.create({model,input:[{role:"developer",content:directions},{role:"user",content:JSON.stringify(input)}],
   store:false,service_tier:"default",reasoning:{effort:"low"},max_output_tokens:5600,text:{format:{type:"json_schema",name:"tarot_preview_v1",strict:true,schema}}});
 const base={requested:model,model:r.model,ms:Date.now()-t,status:r.status,usage:r.usage};
 if(r.status!=="completed"||!r.output_text)return {...base,issue:"incomplete"};
 try{const data=JSON.parse(r.output_text);try{check(input,data);return {...base,data};}catch(e){return {...base,data,issue:e.message};}}
 catch{return {...base,issue:"invalid_json"};}
}
