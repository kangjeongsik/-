import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
const read=f=>readFileSync(new URL('../src/'+f,import.meta.url),'utf8');
test('premium arrivals retain the poster through first decoded-frame fade; other films retain existing behavior',()=>{
 const jsx=read('consultation-film.jsx'),css=read('consultation-film.css'),fullbleed=read('cinema-video-fullbleed.css');
 assert(jsx.includes('{(!videoVisible||premium)&&poster&&'));
 assert(css.includes('.adventure-arrival[data-premium] video[data-ready=false]{animation:none}'));
 const selector='.adventure-arrival[data-premium][data-cinema-video-visible="true"] > video[data-ready="true"]';
 assert(fullbleed.includes(selector+' { animation:film-fade .75s ease both; }'));
 assert(fullbleed.includes('@media(prefers-reduced-motion:reduce){'+selector+' { animation:none; }}'));
 assert(jsx.includes('scene.previewLimitMs+3000:45000'));
 assert(jsx.includes('onEnded={finish} onError={()=>setMediaState("error")}'));
});
