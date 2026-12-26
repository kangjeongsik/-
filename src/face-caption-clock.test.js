import {test} from "node:test";
import assert from "node:assert/strict";
import {faceCaptionAt,faceCaptionPages} from "./face-caption-clock.js";
import {decodeFaceVoice} from "./face-advisor-audio.js";
const t="이마의 모양을 살펴보겠습니다. 이 장면은 전통 상징을 설명하기 위한 가상의 이야기입니다.";
const count=s=>Array.from(s.normalize("NFC").replace(/[^\p{L}\p{N}]/gu,"")).length;
test("lossless semantic pages have no more than two lines and keep report content",()=>{
 for(const text of [t,"긴단어".repeat(50),"  앞부분, 이어지는 문구입니다. 끝!", "A한글 mixed 123? 두번째 사례"]){
  const p=faceCaptionPages(text);
  assert.equal(p.map(x=>x.raw).join(""),text);
  assert.ok(p.every(x=>x.lines.length<=2&&x.lines.every(l=>Array.from(l).length<=15)));
 }
});
test("page bounds use verified character clock exactly; invalid marks fall back without extra calls",()=>{
 const p=faceCaptionPages(t),marks=Array.from({length:count(t)},(_,i)=>2+i*.17),point={start:2,end:10,tokenStarts:marks};
 const boundary=marks[p[1].tokenStart];
 assert.equal(faceCaptionAt(t,point,boundary-.001).page,0);
 assert.equal(faceCaptionAt(t,point,boundary).page,1);
 assert.equal(faceCaptionAt(t,point,boundary).timing,"provider-aligned");
 for(const invalid of [[0,...marks.slice(1)],marks.slice(1),marks.slice().reverse()])assert.equal(faceCaptionAt(t,{...point,tokenStarts:invalid},boundary).timing,"scene-estimate");
 assert.equal(faceCaptionAt(t,{start:2,end:10},2).page,0);
 assert.equal(faceCaptionAt(t,{start:2,end:10},10).page,p.length-1);
});
test("client preserves normal scene count/index and discards invalid optional marks",()=>{
 const audio="SUQzBAAAAAAAAP/7AAA=";
 const p=decodeFaceVoice({advisor:"female",clips:[{audio,cues:[{start:2,end:10,tokenStarts:[2,3,4]},{start:11,end:12,tokenStarts:[3]}]}]},2,"female")[0].points;
 assert.deepEqual(p,[{index:0,start:2,end:10,tokenStarts:[2,3,4]},{index:1,start:11,end:12}]);
 assert.throws(()=>decodeFaceVoice({advisor:"female",clips:[{audio,cues:[{start:2,end:10}]}]},2,"female"),/missing_cues/);
});

test("do not split decomposed Hangul or joined emoji graphemes",()=>{
 const text="가".repeat(14)+"한"+"👩‍💻"+"다".repeat(14)+"끝.";
 const all=Array.from(new Intl.Segmenter("ko",{granularity:"grapheme"}).segment(text),x=>x.segment);
 const pages=faceCaptionPages(text);
 assert.equal(pages.map(p=>p.raw).join(""),text);
 const boundaries=new Set();let n=0;for(const g of all){n+=g.length;boundaries.add(n);}
 n=0;for(const page of pages){n+=page.raw.length;assert.ok(boundaries.has(n));}
 assert.ok(pages.every(page=>page.lines.every(l=>Array.from(new Intl.Segmenter("ko",{granularity:"grapheme"}).segment(l)).length<=15)));
});
test("preserve Korean demonstrative and following noun at a line break where space permits",()=>{
 const text="“그냥 내가 할게.” 이 말, 입 밖으로는 참 쉽게 나옵니다.";
 const pages=faceCaptionPages(text),lines=pages.flatMap(p=>p.lines);
 assert.equal(pages.map(p=>p.raw).join(""),text);
 assert.ok(lines.some(l=>l.startsWith("이 말")));
 assert.ok(!lines.some(l=>/(?:^|\s)이$/u.test(l)));
 assert.ok(lines.every(l=>Array.from(l).length<=15));
});

test("Korean adverb and connector stay with the next phrase; short sentence pages retain raw speech",()=>{
 const text="“그냥 내가 할게.” 이 말, 입 밖으로는 참 쉽게 나오죠. 그런데 부탁이 남을 때가 있습니다.";
 const pages=faceCaptionPages(text),lines=pages.flatMap(p=>p.lines);
 assert.equal(pages.map(p=>p.raw).join(""),text);
 assert.ok(lines.some(l=>l.includes("참 쉽게")));
 assert.ok(lines.some(l=>l.includes("그런데 부탁")));
 assert.ok(!lines.some(l=>/(?:^|\s)(참|그런데)$/u.test(l)));
 assert.ok(lines.every(l=>Array.from(l).length<=15));
 assert.ok(pages.every(p=>p.lines.length<=2));
});

test("keep the reciprocal adverb with its predicate without changing spoken text",()=>{
 const text="두 눈썹의 안쪽 끝이 서로 가까워 보여요.";
 const pages=faceCaptionPages(text);
 assert.equal(pages.map(p=>p.raw).join(""),text);
 assert.deepEqual(pages.flatMap(p=>p.lines),["두 눈썹의 안쪽 끝이","서로 가까워 보여요."]);
 const normalized=text.normalize("NFC").replace(/[^\p{L}\p{N}]/gu,"");
 const marks=Array.from(normalized,(_,i)=>i*.2),clock={start:0,end:marks.at(-1)+.2,tokenStarts:marks};
 assert.equal(faceCaptionAt(text,clock,0).timing,"provider-aligned");
 assert.equal(faceCaptionAt(text,clock,0).raw,text);
});
