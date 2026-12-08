import {useEffect,useRef} from "react";
import {createTheaterScore} from "./annual-score.js";
const source=id=>"/annual-theater-media/audio/"+id+".opus";
export function useAnnualScore({id,music,volume,narrationState,audioContext}){
 const ref=useRef(null),idRef=useRef(id),enabledRef=useRef(music);
 idRef.current=id;enabledRef.current=music;
 useEffect(()=>{
  const controller=createTheaterScore({url:source,transition:1.2,sharedContext:audioContext});ref.current=controller;
  const touch=async()=>{if(enabledRef.current&&await controller.unlock())await controller.play(idRef.current);};
  window.addEventListener("pointerdown",touch,{passive:true,capture:true});
  window.addEventListener("keydown",touch,true);
  const mute=()=>{if(document.hidden)controller.clear(.45);else if(enabledRef.current)void controller.play(idRef.current);};
  document.addEventListener("visibilitychange",mute);
  return()=>{window.removeEventListener("pointerdown",touch,true);window.removeEventListener("keydown",touch,true);document.removeEventListener("visibilitychange",mute);controller.dispose();ref.current=null;};
 },[]);
 useEffect(()=>{const c=ref.current;if(!c)return;
  if(!music||!id||document.hidden)c.clear();else void c.play(id);
 },[id,music]);
 useEffect(()=>{const v=Number(volume);ref.current?.level(Number.isFinite(v)?Math.min(1,v):.42,["loading","playing"].includes(narrationState));},[volume,narrationState]);
}
