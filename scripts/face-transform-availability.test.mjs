import test from "node:test";
import assert from "node:assert/strict";
import {build} from "esbuild";
import {createRequire} from "node:module";
import React from "react";
import {renderToStaticMarkup} from "react-dom/server";
const compiled=await build({entryPoints:["src/face-transform.jsx"],bundle:true,platform:"node",write:false,format:"cjs",external:["react"],loader:{".css":"empty"}});
const mod={exports:{}};
new Function("module","require",compiled.outputFiles[0].text)(mod,createRequire(import.meta.url));
const {FaceTransformConsent}=mod.exports;
const opts=["young","older","idol","feminine"];
test("all styles stay visible during a readiness check and temporary unavailability",()=>{
 for(const status of ["checking","unavailable"]){
  const html=renderToStaticMarkup(React.createElement(FaceTransformConsent,{status,value:{concept:"idol",adult:true,edit:true,share:true},onRetry:()=>{}}));
  for(const style of opts)assert.match(html,new RegExp('data-ending="'+style+'"'));
  assert.match(html,/class="face-ending-confirm" disabled=""/);
  assert.doesNotMatch(html,/type="checkbox"/);
  assert.equal(html.includes('class="photo-secondary"'),status==="unavailable");
 }
});
test("each ready entry starts with explicit adult, edit and QR consent off",()=>{
 const html=renderToStaticMarkup(React.createElement(FaceTransformConsent,{status:"ready",value:{concept:"idol"}}));
 assert.doesNotMatch(html,/<select/);
 assert.equal((html.match(/type="checkbox"/g)||[]).length,3);
 assert.doesNotMatch(html,/checked=/);
});
