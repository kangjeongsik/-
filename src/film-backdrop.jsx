import React,{useEffect,useRef,useState} from "react";
import "./film-backdrop.css";
// Static artwork only. The pending <img> remains the same DOM image after
// decoding so there is no second asset request or blank swap.
export function FilmBackdrop({source}){
 const wanted=useRef(source);wanted.current=source;
 const [layers,setLayers]=useState({ready:null,previous:null,pending:source||null,phase:source?"loading":"empty"});
 useEffect(()=>{
  setLayers(old=>!source?{ready:null,previous:null,pending:null,phase:"empty"}:
   source===old.ready?{ready:old.ready,previous:null,pending:null,phase:"ready"}:
   {ready:old.ready,previous:null,pending:source,phase:"loading"});
 },[source]);
 useEffect(()=>{
  if(!layers.pending)return;const pending=layers.pending;
  const timer=setTimeout(()=>{if(wanted.current===pending)setLayers(old=>old.pending===pending?{ready:null,previous:null,pending:null,phase:"fallback"}:old)},3000);
  return()=>clearTimeout(timer);
 },[layers.pending]);
 useEffect(()=>{
  if(!layers.previous)return;const ready=layers.ready;
  const timer=setTimeout(()=>setLayers(old=>old.ready===ready?{...old,previous:null}:old),500);
  return()=>clearTimeout(timer);
 },[layers.previous,layers.ready]);
 function settle(candidate,ok){
  if(wanted.current!==candidate)return;
  setLayers(old=>old.pending!==candidate?old:ok?{ready:candidate,previous:old.ready===candidate?null:old.ready,pending:null,phase:"ready"}:{ready:null,previous:null,pending:null,phase:"fallback"});
 }
 function load(event,candidate){
  const image=event.currentTarget;
  if(!image.naturalWidth){settle(candidate,false);return}
  if(typeof image.decode!=="function"){settle(candidate,true);return;}
  void image.decode().then(()=>settle(candidate,true),()=>settle(candidate,false));
 }
 if(!source)return null;
 const entries=[layers.previous&&[layers.previous,"previous"],layers.ready&&[layers.ready,"ready"],layers.pending&&[layers.pending,"pending"]].filter(Boolean);
 return <div className="film-backdrop" data-backdrop-phase={layers.phase} aria-hidden="true">
   {entries.map(([url,role])=><img key={url} src={url} alt="" draggable={false} className={"film-backdrop-layer "+role}
     onLoad={role==="pending"?event=>load(event,url):undefined} onError={role==="pending"?()=>settle(url,false):undefined}/>)}
 </div>;
}
