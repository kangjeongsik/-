import {useEffect,useState} from "react";

// The deadline only changes the help text. Only the real request can finish a wait.
export function useExtendedWait(active,afterMs){
  const [extended,setExtended]=useState(false);
  useEffect(()=>{
    setExtended(false);
    if(!active)return;
    const deadline=Date.now()+afterMs;
    const update=()=>{if(Date.now()>=deadline)setExtended(true);};
    const timer=setTimeout(update,afterMs);
    document.addEventListener("visibilitychange",update);
    return ()=>{clearTimeout(timer);document.removeEventListener("visibilitychange",update);};
  },[active,afterMs]);
  return active&&extended;
}
