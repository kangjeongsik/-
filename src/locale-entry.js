// Readiness is explicit: an unverified locale must never fall through to Korean.
export const kioskLanguageOptions=Object.freeze([
  {tag:"ko",native:"한국어",caption:"Korean"}, {tag:"en",native:"English",caption:"영어"},
  {tag:"ja",native:"日本語",caption:"Japanese"}, {tag:"zh-CN",native:"简体中文",caption:"Simplified Chinese"}
]);
export const publicLocaleEnabled = value=>value==="1";
export const intlProducts=Object.freeze(["saju","tarot","couple","annual","premium"]);
export const foreignLanguage=code=>["en","ja","zh-CN"].includes(code);
export const entryCopy=Object.freeze({
en:{
 voiceOn:"Voice on",voiceOff:"Voice off",staffAction:"Staff access",brand:"Gate of Destiny",title:"Choose your reading",sub:"Each reading draws on a different tradition. Choose the one that interests you.",back:"Change language",terms:"Traditional interpretations for entertainment and reflection, not predictions or professional advice.",
 tools:"Checking this device's language and voice…", notready:"This language is not ready on this device. No personal details have been collected and no payment has been taken. Choose another language or ask a staff member.", sale:"Checking today's availability…",staff:"An earlier order needs a staff member. Do not make another payment.",unavailable:"Not available",camera:"The camera consultation is not yet available in this language.",note:"Recommended",empty:"No readings are available right now.",
 names:{saju:"Today's Four Pillars",tarot:"Three-card Tarot",couple:"Relationship Reading",premium:"Life Journey",annual:"Your Year Ahead",face:"Face Reading",palm:"Palm Reading"},
 desc:{saju:"Explore today's theme through your birth chart.",tarot:"Pick a question and draw three cards.",couple:"Explore the rhythm between two people.",premium:"A deeper look across the chapters of your life.",annual:"Follow the themes of the coming months.",face:"A playful look at traditional face-reading symbols.",palm:"Explore the lines in the palm of your hand."}},
ja:{
 voiceOn:"音声オン",voiceOff:"音声オフ",staffAction:"スタッフ用",brand:"運命の扉",title:"占いを選んでください",sub:"今日の気分に合う占いをお選びください。",back:"言語を選び直す",terms:"伝統的な占術を使った娯楽コンテンツです。未来を保証したり、専門的な助言を提供したりするものではありません。",
 tools:"この端末の言語と音声を確認しています…",notready:"この端末ではまだ日本語の鑑定をご利用いただけません。個人情報の入力も決済も行われていません。他の言語を選ぶか、スタッフにお声がけください。",sale:"本日の提供状況を確認しています…",staff:"前回の受付があります。再度決済せず、スタッフにお声がけください。",unavailable:"現在ご利用いただけません",camera:"この言語では写真による鑑定はまだご利用いただけません。",note:"おすすめ",empty:"現在ご利用いただける占いはありません。",
 names:{saju:"今日の四柱推命",tarot:"3枚のタロット",couple:"ふたりの相性",premium:"総合運勢",annual:"一年の運勢",face:"人相占い",palm:"手相占い"},
 desc:{saju:"生年月日から、今日の過ごし方のヒントを探ります。",tarot:"質問を選び、気になるカードを3枚引きます。",couple:"ふたりの個性と関係性をひも解きます。",premium:"生まれ持った個性から人生の流れをたどります。",annual:"一年を月ごとに見ていきます。",face:"伝統的な人相の見方を楽しめます。",palm:"手のひらの線を伝統的な手相術で読み解きます。"}},
"zh-CN":{
 voiceOn:"语音已开启",voiceOff:"语音已关闭",staffAction:"工作人员验证",brand:"命运之门",title:"请选择解读项目",sub:"从不同的传统文化中，挑一项你最感兴趣的解读。",back:"重新选择语言",terms:"传统命理解读仅供娱乐和参考，不预测未来，也不构成专业建议。",
 tools:"正在检查此设备的语言和语音支持…",notready:"这台设备暂时无法提供简体中文解读。尚未收集个人信息，也未扣款。请选择其他语言或联系工作人员。",sale:"正在查询可用项目…",staff:"您有一笔尚未处理完的订单。请勿重复付款，请联系工作人员。",unavailable:"暂不可用",camera:"暂不提供该语言的拍照解读。",note:"推荐",empty:"目前没有可用的解读项目。",
 names:{saju:"今日四柱",tarot:"三张塔罗牌",couple:"双人缘分",premium:"人生综合解读",annual:"全年运势",face:"面相解读",palm:"手相解读"},
 desc:{saju:"从出生信息看看今天的主题。",tarot:"先选一个问题，再抽三张牌。",couple:"看看两人相处时的默契与差异。",premium:"了解不同人生阶段的主题。",annual:"按月看看一年的变化。",face:"体验传统面相文化的趣味解读。",palm:"了解手掌纹路的传统象征。"}}
});
export function formatLocalePrice(number,locale){
 return new Intl.NumberFormat(locale,{style:"currency",currency:"KRW",currencyDisplay:"narrowSymbol",maximumFractionDigits:0}).format(number);
}
