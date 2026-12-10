import React from "react";import {createRoot} from "react-dom/client";import {FaceEventControl} from "../src/face-event-preview.jsx";
const root=createRoot(document.getElementById("root"));
const real=URL.revokeObjectURL;window.revoked=[];window.created=[];
const create=URL.createObjectURL;URL.createObjectURL=function(blob){const u=create.call(this,blob);window.created.push(u);return u;};
URL.revokeObjectURL=function(url){window.revoked.push(url);return real.call(this,url);};
async function detect(image){const c=document.createElement("canvas");c.width=c.height=1;const ctx=c.getContext("2d");ctx.drawImage(image,0,0,1,1);
 const [r,g,b]=ctx.getImageData(0,0,1,1).data;if(r===0&&g===0&&b===0)return null;
 const x=r/255;
 return {ratios:Array(9).fill(x),marks:[[.25,.38],[.38,.39],[.62,.39],[.75,.38],[.5,.54],[.31,.68],[.69,.68],[.5,.69],[.5,.85],[.5,.17],[.18,.51],[.82,.51],[.5,.78],[.5,.42]]};
}
root.render(<FaceEventControl detect={detect}/>);