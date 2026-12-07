// Shared playback contract. A story is authored as complete themes, not extracted report sentences.
export const photoStoryVersion=3;
export const photoStoryOutputLimit=6500;
export const storyThemes={face:["wealth","work","relationships","later"],palm:["work","wealth","relationships","choices"]};
export const storyLabels={wealth:"재물 이야기",work:"일과 성취",relationships:"인연 이야기",later:"인생 후반부",choices:"선택과 변화"};
export function assemblePhotoStory(kind,chapters,sections){
  if(!Array.isArray(chapters)||chapters.length<2||chapters.length>4)return null;
  const visible=new Set(sections.filter(s=>s.visibility==="visible").map(s=>s.key));
  const themes=new Set(),scenes=[];
  for(const chapter of chapters){
    if(!storyThemes[kind]?.includes(chapter.theme)||themes.has(chapter.theme)||!Array.isArray(chapter.beats)||chapter.beats.length<3||chapter.beats.length>12)return null;
    themes.add(chapter.theme);
    for(const beat of chapter.beats){
      if(!visible.has(beat.anchor)||typeof beat.text!=="string"||!beat.text.trim()||beat.text.length>130||!['calm','question','reveal','wry','close'].includes(beat.delivery))return null;
      const text=beat.text.trim();
      if(/(?:당신|고객님|선생님).{0,25}(?:부자가 될|정력이 좋|수명이|타고났|성격입니다|성공할|바람을 피)/u.test(text))return null;
      if(scenes.some(s=>s.text===text))return null;
      scenes.push({anchor:beat.anchor,text,label:storyLabels[chapter.theme],role:beat.delivery==='close'?'closing':'tradition',rate:beat.delivery==='wry'?.96:.91,pause:beat.delivery==='question'?1500:beat.delivery==='close'?1600:750});
    }
    if(chapter.beats.at(-1).delivery!=="close")return null;
  }
  const size=scenes.reduce((n,s)=>n+s.text.length,0);
  if(size<650||size>2200)return null;
  return {version:photoStoryVersion,title:(kind==='face'?'운명의 거울':'손금의 비밀')+' · 명인 상담',scenes};
}
