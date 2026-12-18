import {selectLocalVoice} from "./foreign-report-local.js";

const lines={
en:{welcome:"Welcome to Fortune Gate. Please choose a reading.",input:"Enter your birth details. If you do not know your birth time, choose Unknown.",topics:"Choose a topic for your tarot reading.",questions:"Choose one question for the cards to answer.",pay:"Review your selection before you continue.",approved:"Your reading is ready to begin.",shuffle:"The deck is being shuffled.",pick:"Choose three cards.",reveal:"These are your three cards."},
ja:{welcome:"運命の門へようこそ。鑑定をお選びください。",input:"出生情報を入力してください。時刻がわからない場合は、不明を選んでください。",topics:"タロット占いのテーマを選んでください。",questions:"カードに尋ねたい質問を一つ選んでください。",pay:"次に進む前に、選択内容をご確認ください。",approved:"鑑定を始められます。",shuffle:"カードをシャッフルしています。",pick:"カードを三枚選んでください。",reveal:"こちらが選んだ三枚です。"},
"zh-CN":{welcome:"欢迎来到命运之门。请选择一种解读。",input:"请输入出生资料，不清楚出生时间时，请选择不清楚。",topics:"请选择塔罗解读的主题。",questions:"请选择一个想问的问题。",pay:"继续前，请核对所选内容。",approved:"现在可以开始解读了。",shuffle:"正在洗牌。",pick:"请选择三张牌。",reveal:"这就是你选的三张牌。"}
};
const stage={input:"input",tarotTopics:"topics",tarotQuestions:"questions",pay:"pay",approved:"approved",tarotShuffle:"shuffle",tarotPick:"pick",tarotReveal:"reveal"};
let owner=null;
export function startLocaleGuidance(locale,key,{signal,engine=globalThis.speechSynthesis,Utterance=globalThis.SpeechSynthesisUtterance,doc=globalThis.document,timeout=3500}={}){
 let resolve,reject;
 const started=new Promise((yes,no)=>{resolve=yes;reject=no;});
 const voice=selectLocalVoice(engine?.getVoices?.(),locale);
 const line=lines[locale]?.[key];
 if(!voice||!line||!Utterance||signal?.aborted||doc?.hidden){
  reject(new Error("Voice unavailable"));
  return {started,stop:()=>{}};
 }
 owner?.stop();
 const u=new Utterance(line), current={stop};
 let began=false,done=false,timer;
 function finish(error,cancel){
  if(done)return;
  done=true;
  clearTimeout(timer);
  signal?.removeEventListener("abort",stop);
  doc?.removeEventListener("visibilitychange",hidden);
  u.onstart=u.onend=u.onerror=null;
  if(owner===current){
   owner=null;
   if(cancel)engine.cancel();
  }
  if(!began)reject(new Error(error||"Voice ended before starting"));
 }
 function stop(){finish("Voice cancelled",true);}
 function hidden(){if(doc?.hidden)stop();}
 u.voice=voice;u.lang=voice.lang;u.rate=.94;
 u.onstart=()=>{if(done)return;began=true;clearTimeout(timer);resolve(true);};
 u.onend=()=>finish();
 u.onerror=()=>finish("Voice playback failed");
 owner=current;
 signal?.addEventListener("abort",stop,{once:true});
 doc?.addEventListener("visibilitychange",hidden);
 timer=setTimeout(()=>finish("Voice did not start",true),timeout);
 try{engine.speak(u);}catch{finish("Voice playback failed");}
 return {started,stop};
}
export function confirmLocaleVoice(locale,signal){return startLocaleGuidance(locale,"welcome",{signal,timeout:6500}).started;}
export function playLocaleStage(locale,screen){
 if(!stage[screen])return undefined;
 const clip=startLocaleGuidance(locale,stage[screen]);
 clip.started.catch(()=>{});
 return clip.stop;
}
