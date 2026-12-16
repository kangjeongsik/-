import React from "react";
import {createRoot} from "react-dom/client";
import RehearsalAdmin from "../src/rehearsal-admin.jsx";
import "../src/style.css";
const noop=()=>{};
createRoot(document.getElementById("root")).render(<RehearsalAdmin pin="fixture-not-a-secret" initial={[]} onSaved={noop} close={noop} onLiveSession={noop}/>);
