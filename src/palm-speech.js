// Screen-reader dictionary voices spell range signs out in Korean.
// Keep the same meaning in the visible script and in the spoken version.
export function palmSpeech(text){
  return typeof text==="string"?text.replace(/˜/gu,"~").normalize("NFKC")
    .replace(/([가-힣0-9]+)\s*(?:[~〜～∼˜]|[–—])\s*([가-힣0-9]+)/gu,"$1에서 $2까지")
    .replace(/\s*[~〜～∼˜]+\s*/gu," ")
    .replace(/([가-힣]+)\s*\/\s*([가-힣]+)/gu,(_,a,b)=>a+((a.charCodeAt(a.length-1)-0xac00)%28?"과 ":"와 ")+b)
    .replace(/\s*[·ㆍ•・]\s*/gu,", ")
    .replace(/([,.!?])(?:\s*[,.!?])+/gu,"$1")
    .replace(/\s+/gu," ").trim():"";
}

const plainEndings={
  보인다:"보여요",이어진다:"이어져요",나타난다:"나타나요",관찰된다:"보여요",확인된다:"확인돼요",
  시작한다:"시작해요",출발한다:"출발해요",향한다:"향해요",만난다:"만나요",갈라진다:"갈라져요",
  가늘어진다:"가늘어져요",두꺼워진다:"두꺼워져요",남는다:"남아요",뚜렷하다:"뚜렷해요",
  "분명하다":"분명해요","흐릿하다":"흐릿해요",짧다:"짧아요",길다:"길어요",있다:"있어요",않는다:"않아요",
  휘어진다:"휘어져요",기울어진다:"기울어져요",끊긴다:"끊겨요",이른다:"이르러요"
};
const endings=new RegExp("("+Object.keys(plainEndings).join("|")+")(?=\\s*[.!?。]|$)","gu");
export function palmObservationSentence(text){
  const line=palmSpeech(text).replace(/바깥쪽\s*\(\s*새끼손가락 쪽\s*\)/gu,"바깥쪽인 새끼손가락 쪽");
  const spoken=line.replace(endings,(_,ending)=>plainEndings[ending]);
  return spoken&&!/[.!?。]$/u.test(spoken)?spoken+".":spoken;
}
