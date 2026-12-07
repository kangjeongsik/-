import {photoPlainStory} from "./photo-plain-reading.js";

export function photoTestPresentation(consultation,sections,hasFilmGreeting=false,kind="face"){
  if(!consultation?.scenes?.length)return consultation;
  const withoutGreeting=hasFilmGreeting?{welcome:[]}:{};
  if(consultation.version===3)return {...consultation,...withoutGreeting};
  if(consultation.version!==2)return consultation;
  const written=photoPlainStory(kind,sections,hasFilmGreeting);
  if(written)return written;
  const visible=new Map(sections.filter(section=>section.visibility==="visible").map(section=>[section.key,section]));
  const scenes=consultation.scenes.filter(scene=>visible.has(scene.anchor)).map(scene=>{
    const source=visible.get(scene.anchor);
    const text=scene.text;
    const stageFocus=scene.anchor!=="nose"?[scene.anchor]:
      /콧방울|난대|정위/u.test(text)?["noseWings"]:
      /코끝|준두/u.test(text)?["noseTip"]:["nose"];
    return {...scene,label:scene.role==="opening"?"사진에서 찾은 첫 단서":
      scene.role==="closing"?"상담 정리":source.title,stageFocus};
  });
  return scenes.length?{...consultation,...withoutGreeting,version:3,scenes}:consultation;
}
