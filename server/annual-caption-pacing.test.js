import test from 'node:test';
import assert from 'node:assert/strict';
import {annualCaptionPages,annualCaptionAt,annualClipProgress,annualCaptionDisplay} from '../src/annual-caption-pacing.js';
import {bomisoriScriptPages} from '../src/bomisori-script-pages.js';
const speech='새로운 일이 들어오면 먼저 지금 하고 있는 업무를 점검하세요. 조급하게 결정하는 대신 가까운 사람의 이야기를 충분히 듣고 차분하게 살펴보세요. '+('한 문장이 아주 길어도 읽기 편한 위치에서 자막만 나누되 실제 낭독 문장은 하나의 원본으로 유지합니다. '.repeat(12));
test('caption-only pages are bounded, lossless, and never replace the provider request pages',()=>{const before=bomisoriScriptPages(speech),pages=annualCaptionPages(speech);assert.equal(pages.join(''),speech);assert(pages.every(x=>Array.from(x).length<=72));assert(pages.length>before.length);assert.deepEqual(bomisoriScriptPages(speech),before);assert.equal(annualCaptionAt(pages,0),0);assert.equal(annualCaptionAt(pages,1),pages.length-1);});
test('clock position, not wall timer, governs caption progress and exact multi-clip offset',()=>{const p={offset:0,length:700,total:900,position:2,duration:10};const before=annualClipProgress(p);assert.equal(annualClipProgress(p),before);assert(annualClipProgress({...p,position:4})>before);assert.equal(annualClipProgress({offset:700,length:200,total:900,position:0,duration:4}),700/900);assert.equal(annualClipProgress({offset:700,length:200,total:900,position:4,duration:4}),1);assert.equal(annualClipProgress({...p,duration:0}),null);});
test('long unspaced Korean text and emoji preserve graphemes',()=>{const t='가나다라마바사아자차카타파하'.repeat(20)+'👩‍👩‍👦‍👦';const pages=annualCaptionPages(t);assert.equal(pages.join(''),t);assert(pages.every(x=>Array.from(x).length<=72));assert(pages.at(-1).includes('👩‍👩‍👦‍👦'));});

test('caption prefers clause boundaries and never isolates a possessive phrase or renders a blank whitespace page',()=>{
 const text='계획을 세울 때에는 지금 맡고 있는 일과 주변의 변화가 어떤 관계인지 함께 살펴보세요. 중요한 결정을 앞둔 시기에는 건강을 먼저 챙기세요.';
 const pages=annualCaptionPages(text);assert.equal(pages.join(''),text);
 assert.equal(pages.slice(0,2).join(''),text.slice(0,text.indexOf('.')+1)); // longer sentence displayed as the requested two paired pages
 assert(!pages.some(page=>page.trimEnd().endsWith('주변의')));
 assert(pages.every(page=>Array.from(page).length<=40));
 const spaced=' '.repeat(100)+text+' '.repeat(100),p=annualCaptionPages(spaced);assert(p.every(page=>page.trim()));assert.equal(p.join(''),spaced);
});

test('caption line wrapping keeps a possessive with its noun without changing words',()=>{const text='주변의 변화가 어떤 관계인지';const display=annualCaptionDisplay(text);assert(display.includes('주변의\u00a0변화가'));assert(display.includes('어떤\u00a0관계인지'));assert.equal(display.replaceAll('\u00a0',' '),text);});

test("short sentence is one beat and long sentence fits two without rewriting",()=>{const short="오늘은 쉬어도 좋아요.";assert.deepEqual(annualCaptionPages(short),[short]);const long="계획을 세울 때에는 지금 맡고 있는 일과 주변의 변화가 어떤 관계인지 함께 살펴보세요.";const pages=annualCaptionPages(long);assert.equal(pages.length,2);assert.equal(pages.join(""),long);assert(!pages[0].trimEnd().endsWith("주변의"));});
