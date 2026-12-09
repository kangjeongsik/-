import React,{useState} from "react";
import {createRoot} from "react-dom/client";
import {AnnualWaiting} from "../src/annual-theater.jsx";
const nativeSet=window.setTimeout.bind(window);
window.setTimeout=(fn,ms,...args)=>nativeSet(fn,([7500,15000,24000,33000,55000,68000].includes(ms)?ms/100:ms),...args);
window.qa={ready:0,cancel:0,retry:0,warm:0};
const partial={type:"annual",annualYear:2027,partial:true,report:{sections:[{key:"summary",body:"한 해의 첫 문장입니다."}]}};
function Preview(){
 const [result,setResult]=useState(null),[ready,setReady]=useState(false);
 window.qa.update=(state)=>{
   if(state==="ready")setReady(true);
   else if(state==="failed")setResult({...partial,failed:true});
   else setResult(partial);
 };
 return <AnnualWaiting ready={ready} result={result} narration={{prepareScene(){window.qa.warm++;return new Promise(()=>{});}}}
   onReady={()=>window.qa.ready++} onCancel={()=>window.qa.cancel++} onRetry={()=>window.qa.retry++}/>;
}
createRoot(document.getElementById("root")).render(<Preview/>);
