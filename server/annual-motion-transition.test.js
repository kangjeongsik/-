import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
const read=f=>readFileSync(new URL('../src/'+f,import.meta.url),'utf8');
test('annual scenery replay retains a visible seam and never extends the closing or waiting sequence',()=>{
 const jsx=read('annual-theater-media.jsx'),css=read('annual-theater.css');
 assert(jsx.includes('const repeat=!waiting&&id!=="closing";'));
 assert(jsx.includes('if(id==="closing"){setPhase("ended");advance(true);return;}'));
 assert(jsx.includes('if(repeat){replay();return;}'));
 assert(jsx.includes('canvas.getContext("2d").drawImage(video,0,0)'));
 assert(jsx.includes('video.currentTime=0;waitForMedia();'));
 assert(jsx.includes('if(loopActive.current)'));
 assert(css.includes('animation:annual-loop-seam .75s ease both'));
 assert(css.includes('.time-film-layer[data-phase=looping] video{opacity:1}'));
});
