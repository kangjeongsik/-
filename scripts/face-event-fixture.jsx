import React from "react";import {createRoot} from "react-dom/client";import {FaceEventControl} from "../src/face-event-preview.jsx";
const root=createRoot(document.getElementById("root"));
const real=URL.revokeObjectURL;window.revoked=[];
URL.revokeObjectURL=function(url){window.revoked.push(url);return real.call(this,url);};
root.render(<FaceEventControl/>);