export const faceTransformConcepts={
 young:{label:"젊어진다면",title:"내가 젊어진다면?"},
 older:{label:"나이가 든다면",title:"내가 나이가 든다면?"},
 idol:{label:"아이돌이 된다면",title:"내가 아이돌이 된다면?"},
 feminine:{label:"성별이 바뀐다면",title:"내 성별이 바뀐다면?"}
};
export const transformClientMs=7000;
export const transformDisplayMs=60_000;
export const isFaceTransformConcept=id=>Object.hasOwn(faceTransformConcepts,id);
export function faceTransformInput({available,kind,adult,edit,share,concept}={}){
 if(!available||kind!=="face"||adult!==true||edit!==true||!isFaceTransformConcept(concept))return null;
 return {adult:true,consent:true,concept,share:share===true};
}
export const transformImage=src=>typeof src==="string"&&src.length<=8_000_000&&/^data:image\/(?:jpeg|png|webp);base64,[A-Za-z0-9+/]+={0,2}$/u.test(src)?src:null;
export const posterShareKey=value=>typeof value==="string"&&/^[a-f0-9]{64}$/u.test(value)?value:null;
export function faceTransformCue(scenes){
 if(!Array.isArray(scenes)||scenes.length<7)return null;
 // Pause before a substantive cue, around 30–60 seconds from the end by
 // caption pacing. No pause on very short, sample or observation-only plans.
 let best=null,time=0;
 for(let i=scenes.length-1;i>=Math.ceil(scenes.length*.5);i--){
   const text=scenes[i]?.text??"";
   time+=Math.min(45000,Math.max(3800,Array.from(text).length*150));
   const left=scenes.length-i;
   if(left>=3&&left<=5&&time>=27000&&time<=65000&&
     (best===null||Math.abs(time-45000)<best.distance))best={i,distance:Math.abs(time-45000)};
 }
 return best?.i??null;
}
