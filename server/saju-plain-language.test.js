import assert from "node:assert/strict";
import test from "node:test";
import {readFileSync} from "node:fs";
import {sajuPlainLanguageInstructions} from "./saju-plain-language.js";

test("daily and premium share the wording rules, with distinct periods",()=>{
  const daily=sajuPlainLanguageInstructions("daily","base");
  const premium=sajuPlainLanguageInstructions("premium","base");
  for(const text of [daily,premium]){
    assert.match(text,/한 번에 이해/);
    assert.match(text,/첫 줄을 바꿔 말하지 않는다/);
    assert.match(text,/검토하라는 뜻에 시험해 보세요를 붙이지 않는다/);
    assert.match(text,/역법 계산, 나이, 기간, 점수, 필수 키와 JSON 형식은 바꾸지 않는다/);
  }
  assert.match(daily,/오늘 하루에만 적용/);
  assert.match(premium,/올해와 분기/);
});
test("fallback and unrelated products retain exactly the previous instruction",()=>{
  for(const kind of ["tarot","couple","face","palm","unknown"])assert.equal(sajuPlainLanguageInstructions(kind,"base"),"base");
  for(const kind of ["daily","premium"])assert.equal(sajuPlainLanguageInstructions(kind,"base",false),"base");
});
test("the legacy app wires the style only into its daily and premium calls",()=>{
  const server=readFileSync(new URL("./server.js",import.meta.url),"utf8");
  assert.equal([...server.matchAll(/instructions:sajuPlainLanguageInstructions\("(daily|premium)"/gu)].length,2);
  assert.match(server,/daily_saju_v25_9_21/);
  assert.match(server,/premium_saju_v25_9_21/);
});