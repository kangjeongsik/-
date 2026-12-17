import React,{useState} from "react";
import {createRoot} from "react-dom/client";
import {AnalysisWaitLoop} from "../src/analysis-wait-loop.jsx";
function Fixture(){
  const [kind,setKind]=useState("premium"),[ready,setReady]=useState(false);
  window.qa={setKind,setReady};
  return ready?<p role="status">Ready</p>:<><p role="status">Waiting</p><AnalysisWaitLoop key={kind} kind={kind}/></>;
}
createRoot(document.getElementById("root")).render(<Fixture/>);
