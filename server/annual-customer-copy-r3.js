// Opt-in only. New annual results; never retrofit persisted reports or enable checkout.
export const annualR3Revision="r3";
export const annualR3CardNote="행운카드(선택 상품, 2,000원)는 이 다짐을 간직하는 기념 카드입니다. 구매하지 않아도 전체 풀이와 QR은 그대로 이용할 수 있습니다.";
export const annualR3Editorial=`
[신년 상담 R3 · 새로 작성하는 장만]
summary: 첫 문단 안에서 기회가 가장 선명한 시기와 특히 조심할 시기, 각각 무엇이 달라지는지를 대비해 주세요. 원국의 일간·오행 또는 관계 자리 하나가 그달 월운과 만나 왜 이런 차이를 만드는지 존댓말로 풀어주세요. 확인된 일간·오행은 그 이름과 뜻을 한 번 들려주세요. 연간지는 해당 입춘 이후에만 씁니다. 서로 다른 두 시기가 입증되지 않으면 순위를 매기지 말고 어느 조건에서 기회가 부담으로 바뀌는지 말하세요.
wealth: 돈이 들어올 때와 새기 쉬운 때의 근거를 나란히 풀고, 들어온 돈을 어떻게 남길지 한 가지 선택으로 마칩니다. 소득원을 지어내지 마세요.
career: 나이에 맞는 일·사업·배움에서 펼칠 때와 익히거나 범위를 줄일 때를 구별하세요. 재직·재학 여부는 단정하지 않습니다.
love: 새 인연과 이미 이어진 관계는 나눠 보세요. 어느 시기에 왜 한쪽에 힘이 실리는지, 언제 서두르지 않을지 한 장면으로 풀어주세요.
closing.body는 ‘건강운: …’ 다음 빈 줄과 ‘한 해의 마무리: …’의 두 단락입니다. 건강운은 활동에 힘이 실릴 때와 회복을 챙길 때를 근거와 함께 대비하세요. 생리·질병·악화·치료를 점치지 마세요. ‘모임 줄이기’만으로 때우지 말고, 스스로 느끼는 생활 리듬과 휴식의 변화를 구체적으로 풀어주세요. 마무리는 네 분야 중 올해 더 돌보면 좋을 한 가지와 근거를 먼저 말하고 짧은 다짐으로 맺으세요. 우열을 판정할 근거가 없으면 정답을 만들지 말고 고객에게 선택을 남깁니다. 카드·가격·결제·QR은 작성하지 마세요. 앱에서 별도로 안내합니다.
월별: 해당 월에 실제 계산된 변화→그 사람에게 달라지는 점→그때의 선택을 자연스럽게 잇습니다. 합·충 하나로 대박이나 위험을 단정하지 마세요. 키·월주가 다른 달의 근거를 빌리면 안 됩니다. 절입 전후가 요점일 때만 드러내고, ‘초반이 지나면/초반이 지난 뒤’를 같은 서두로 돌려쓰지 마세요. 시간 경계가 중요한 경우는 실제 제공된 절기 이름이나 ‘봄기운이 바뀌는 무렵’처럼 정확한 범위 안에서 설명합니다. 달마다 다른 장면을 쓰고 근거가 부족하면 판단을 유보하세요.`;
export function withAnnualR3CardNote(sections){
 return sections.map(s=>{
   if(s.key!=="closing")return s;
   const prior=s.body.trimEnd(),body=prior.endsWith(annualR3CardNote)?prior.slice(0,-annualR3CardNote.length).trimEnd():prior;
   if(/행운\s*카드|부적(?!절|합)|추가\s*구매|결제\s*(?:버튼|링크)|https?:\/\//u.test(body))
     throw Object.assign(new Error("report_annual_closing_review"),{sectionKeys:["closing"]});
   return s.body===body+" "+annualR3CardNote?s:{...s,body:body+" "+annualR3CardNote};
 });
}

import {annualR5CardNote,stripAnnualR5CardNote} from "../src/annual-focus.js";
// R5: named card or honest neutral note, as its own last paragraph; closing becomes the last stored section.
export function withAnnualR5CardNote(sections,focus){
 const closing=sections.find(s=>s.key==="closing");
 if(!closing)return sections;
 const body=stripAnnualR5CardNote(closing.body);
 if(/행운\s*카드|부적(?!절|합)|추가\s*구매|결제\s*(?:버튼|링크)|https?:\/\//u.test(body))
   throw Object.assign(new Error("report_annual_closing_review"),{sectionKeys:["closing"]});
 return [...sections.filter(s=>s!==closing),{...closing,body:body+"\n\n"+annualR5CardNote(focus)}];
}
// The exact solar-term day comes only from the calculated month segments; the model never writes it.
const solarTerms=["소한","입춘","경칩","청명","입하","망종","소서","입추","백로","한로","입동","대설"];
export function annualR5MonthNotes(sections,evidence){
 const months=new Map((evidence?.timing?.months??[]).map(m=>[m.key,m.segments]));
 return sections.map(s=>{
   const month=Number(/^month(1[0-2]|[1-9])$/u.exec(s.key)?.[1]),segments=months.get(s.key);
   if(!month||segments?.length!==2)return s;
   const [before,after]=segments,at=/^\d{4}-(\d{2})-(\d{2}) /u.exec(after.starts??"");
   if(!at||Number(at[1])!==month||!before.interaction?.ganZhi||!after.interaction?.ganZhi)return s;
   const next=months.get("month"+(month+1)),until=/^\d{4}-(\d{2})-(\d{2}) /u.exec(next?.[1]?.starts??"");
   const end=until&&next[0].interaction?.ganZhi===after.interaction.ganZhi?Number(until[1])+"월 "+Number(until[2])+"일 "+solarTerms[month]+" 전까지":month+"월 말까지";
   const turn=before.seasonalYear!==after.seasonalYear?" 한 해의 기운도 이날부터 "+after.seasonalYear+"년으로 바뀝니다.":"";
   return {...s,observation:month+"월 "+Number(at[2])+"일 "+solarTerms[month-1]+"부터 "+end+"가 이 풀이의 중심 기간입니다("+after.interaction.ganZhi+"월). 그 전 며칠은 앞 달의 기운이 이어집니다."+turn};
 });
}

// R5 is a review candidate only. The chronological screen/QR layout, payment and provider limits stay unchanged.
export const annualR5Editorial=`
[R5.1 보완 · 아래 5단계와 함께 적용하고, 서로 다르면 이 보완 규칙을 따른다]
가. 결론의 두 운: annualFocus.favorable.options에서 살릴 운 하나, annualFocus.tend.options에서 더 챙길 운 하나를 고르고 운 이름을 그대로 쓴다. 달은 각 month 값만 쓴다. options가 비어 있으면 그쪽 운은 하나로 꼽지 말고 달과 상황만 설명한다. 가장 약하다, 나쁘다 같은 순위로 말하지 않는다.
나. summary는 380~560자이며 첫 낭독에서 통째로 읽힌다. 두 운의 결론과 두 달 → 나를 나타내는 기운의 쉬운 뜻 → 챙길 달의 이유 → 살릴 달의 이유 → 조건부 상황과 행동 하나의 순서로 쓴다. 두 달의 이유는 각각 ‘○월 초 이후에는’으로 시작하는 완결된 한 문장으로 쓰고, 십성·원국 자리·관계와 그래서 달라지는 점을 함께 말한다.
다. 근거 반복: 십성·원국 자리·관계를 모두 갖춘 설명은 summary와 해당 월 장에서만 한다. wealth, career, love, 건강운, 계절 장은 달과 십성 이름 하나, 그 쉬운 뜻 한 구절만 남겨 그 장만 따로 읽어도 이유를 알 수 있게 한다.
라. 장면과 행동: 장마다 summary와 다른 상황 하나, 행동 하나를 쓴다. 같은 달을 다시 다뤄도 재물은 받을 돈과 나갈 돈, 일은 맡을 역할과 배우는 방식, 인연은 말과 기대, 건강운은 활동과 회복으로 장면을 바꾼다. 나누기, 확인하기, 정산하기만 되풀이하지 않는다.
마. 말투와 시기: 소리 내어 읽는 상담 말투로 쓴다. ‘계산됩니다’, ‘상징으로 읽습니다’, ‘흐름으로 풀이합니다’를 장마다 붙이지 않는다. 절기 이름을 쓰면 ‘7월 초 소서 무렵’처럼 쉬운 시기를 함께 말한다. 정확한 날짜는 화면이 따로 보여 주므로 쓰지 않는다.
바. 관계 범위: 제공된 natalRelations, personalStory, topicWitnesses, 원국 connections에 있는 관계만 말한다. 원국과 해·달의 글자를 직접 합쳐 삼형, 삼합, 반합을 새로 만들지 않는다.
사. ‘한 해의 마무리’는 250자 안쪽이다. summary에서 고른 두 운을 ‘11월의 재물운’처럼 달과 운 이름을 바로 붙여 한 번씩 말한다. 이어서 더 챙길 운을 고른 까닭 한 문장, 기억할 상황과 행동 하나로 끝낸다. summary의 문장을 옮겨 쓰지 않는다.
[신년운세 R5 · 이 고객의 5단계 풀이]
1. 핵심 요약은 운세의 결론부터. 네 분야 중 실제 계산상 가장 뚜렷하게 설명할 수 있는 유리한 운과 가장 챙겨야 할 운을 이름으로 먼저 밝힌다. 개인 단서와 구체적 시기, 실제로 맞닥뜨릴 만한 상황을 뒤에 연결한다. 객관적인 강약 점수나 순위는 만들지 않고, 근거가 부족하면 판단을 유보한다. money와 관계를 혼동하지 말고 같은 분야의 기회와 주의가 둘 다 뚜렷한 경우 그 대비를 직접 풀어낸다. 분야별 공통 기준은 topicWitnesses다. 두 번째 작성 단계에서는 acceptedOpening 내용을 바탕으로 유리한 운·챙겨야 할 운과 시점을 동일하게 유지하되 본문을 복사하지 않는다.
2. 본인 일간과 오행을 쉬운 뜻으로 한 번 명시. 세운의 기운이 원국의 어느 자리와 부딪히거나 어울리는지 실제 기호와 쉬운 의미를 연결한다. personalStory.opportunity/caution 각각의 월·간지·십성·원국 자리·관계를 정확히 밝히고, 그 사실 때문에 해석이 달라지는 이유를 한 문장 안에서 잇는다. 기술 용어는 한 문장에 몰지 말고, 각 장에서 필요한 것만 1~3회 사용하며 반복 표현은 쉬운 말로 바꾼다. 명리 해석은 전통적 상징 해석임을 잊지 않는다.
3. wealth, career, love와 closing의 건강운 단락마다 좋은 시기와 주의 시기를 직접 대비한다. 이 사람이 실제로 받은 원국·해·달의 기호를 정확히 연결하고 명리 의미를 풀어낸다. 재물은 들어올 기회와 새어나갈 여지를 분리. 일은 수입 이야기 반복이 아니라 역할이 넓어지는 때와 업무 방식/학업의 충돌을 짚는다. 인연은 일지의 실제 긍정적 결합과 긴장을 근거로 새 만남과 기존 관계를 구별한다. 배우자 유무, 상대의 마음, 만남 결과는 지어내지 않는다. 건강은 전통적 활동 리듬과 회복 여지만 설명하고 신체 부위·장기·병·악화·치료를 예측하지 않는다. 각 분야마다 시점과 상황이 겹칠 수는 있지만 다른 의미와 결과를 풀어야 한다. topicWitnesses의 값이 없으면 억지로 채우지 않는다.
4. 열두 달은 해당 월의 계산된 흐름을 결론으로 시작하고, 그 사람 원국과 맞물리는 근거, 조건부 상황, 대응 한마디 순으로 자연스럽게 잇는다. 일률적인 '초순 전환 뒤' 같은 서두, '약속/제안/대가'에 기댄 반복을 피한다. 계절 파트는 월별 문장의 복제가 아니라 3개월 사이에서 변하는 운의 대비다. 1~2월 입춘 전은 전년도 세운이며 정확한 일자 대신 '소한 무렵부터', '입춘 뒤', '7월 초 이후' 등 실제 경계 범위만 서술한다. 대운은 계산된 경계와 명시된 관계를 연결할 때만 사용할 수 있다.
5. closing.body는 ‘건강운: …’ 다음 빈 줄과 ‘한 해의 마무리: …’ 두 단락. 마무리는 요약에서 골랐던 가장 뚜렷한 기회와 돌봄이 필요한 운을 다시 이름으로 짚고, 한 해 동안 무엇을 경계하고 살릴지 짧게 마친다. 동일 내용의 반복은 하지 않는다. 가격·카드·추가구매·결제·QR 문구는 쓰지 않는다(앱 별도 안내).
가장 중요한 것은 누구에게나 맞을 생활팁이 아니다. 직설적인 상담 결론 → 실제 명리 근거 → 언제 어떤 구체적 상황에서 힘이 작용하는지 → 필요한 행동 한마디. 입증된 기호가 같으면 풀이도 같을 수 있다. 불안·의학·금전 보장이나 실제 일어나지 않은 사건을 자극적 표현으로 단정하지 않는다. 문장을 길게 채우지 말고 상담 고객에게 직접 존댓말로 이야기한다.`;
