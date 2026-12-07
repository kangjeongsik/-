const majors=[["바보","새로운 시작·모험·자유"],["마법사","실행력·창의력·기회"],["여사제","직관·내면의 지혜"],["여제","풍요·성장·창조"],["황제","질서·책임·안정"],["교황","전통·가르침·가치관"],["연인","관계·선택·조화"],["전차","추진력·목표·승리"],["힘","용기·인내·내면의 힘"],["은둔자","성찰·탐색·지혜"],["운명의 수레바퀴","변화·전환점·흐름"],["정의","균형·판단·책임"],["매달린 사람","관점 전환·기다림"],["죽음","끝·변화·새 출발"],["절제","균형·조율·회복"],["악마","집착·유혹·점검"],["탑","갑작스러운 변화·재정비"],["별","희망·회복·영감"],["달","감정·불확실성·직관"],["태양","기쁨·성공·활력"],["심판","각성·결단·출발"],["세계","완성·성취·새 단계"]];
const suits=["완드","컵","소드","펜타클"];
const rankNames=["에이스","2","3","4","5","6","7","8","9","10","페이지","나이트","퀸","킹"];
const minorMeanings=[
  ["창의적 불씨·의욕","계획·시야 확장","내다보기·기회의 확장","축하·공동의 기반","경쟁·견해 충돌","인정·성과의 가시화","입장 지키기·압박","빠른 소식·전개","지친 경계·끈기","과도한 책임·짐","새 소식·탐색","돌진·변화의 열정","자신감·독립성","비전·행동의 리더십"],
  ["감정이 열리는 시작","교감·상호성","축하·우정의 지지","권태·지나친 무관심","실망·남은 가능성","기억·익숙한 정서","여러 선택·환상","익숙한 감정에서 떠남","만족·소망","정서적 안정·공동체","감수성·감정의 소식","제안·이상과 감정","공감·감정 읽기","감정을 다루는 침착함"],
  ["명료함·결단","교착·결정 보류","상처·아픈 사실","휴식·회복","이겨도 남는 갈등","이행·긴장 완화","우회·계략·신뢰 점검","제약을 느끼는 시야","걱정의 증폭","한 국면의 종결","호기심·경계·관찰","속도·성급한 돌파","분별·분명한 경계","논리·공정한 판단"],
  ["현실적 기회의 씨앗","자원과 일정의 균형","기술·협업·배움","보유와 통제","결핍·도움이 필요한 때","주고받음·지원","기다림·투입 대비 점검","연습·기술의 축적","독립·쌓은 결실","대물림·장기 기반","구체적 기회를 배우기","꾸준함·책임","돌봄·실질적 안정","자원 운영·지속성"]
];

const suitCodes=["wands","cups","swords","pentacles"];

const englishMajors=["The Fool","The Magician","The High Priestess","The Empress","The Emperor","The Hierophant","The Lovers","The Chariot","Strength","The Hermit","Wheel of Fortune","Justice","The Hanged Man","Death","Temperance","The Devil","The Tower","The Star","The Moon","The Sun","Judgement","The World"];
const englishRanks=["Ace","Two","Three","Four","Five","Six","Seven","Eight","Nine","Ten","Page","Knight","Queen","King"];
export { tarotTopics } from "./tarot-topics.js";
export const tarotDeck=[
  ...majors.map(([name,meaning],i)=>({id:"M"+i,name,meaning,english:englishMajors[i],artKey:"cards/major-"+i})),
  ...suits.flatMap((s,si)=>rankNames.map((rank,i)=>({
    id:si+"-"+i,name:s+" "+rank,english:englishRanks[i]+" of "+["Wands","Cups","Swords","Pentacles"][si],
    meaning:minorMeanings[si][i],artKey:"cards/"+suitCodes[si]+"-"+i
  })))
];
