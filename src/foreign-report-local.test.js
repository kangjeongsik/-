
import test from "node:test";
import assert from "node:assert/strict";
import {localizedSections, selectLocalVoice, readSubtitleLines, privateReadingLocale, privateReadingLanguageUrl} from "./foreign-report-local.js";

const variants={
  en:{title:"Choices",body:"Take the slower route this time. Compare the results before making a decision.",voice:"en-US"},
  ja:{title:"運勢",body:"今回は落ち着いて行動しましょう。選ぶ前に一度見比べてください。",voice:"ja-JP"},
  "zh-CN":{title:"近期运势",body:"这次不妨放慢脚步。在作出选择之前，先比较结果。",voice:"zh-CN"}
};
for(const [locale,fixture] of Object.entries(variants)){
  const {title,body,voice}=fixture;
  test(locale+" accepts localized report and rejects Korean fallback/cross locale",()=>{
    const result={reportLocale:locale,localized:{sections:[{title,body}]}};
    assert.deepEqual(localizedSections(result,locale),[{title,body}]);
    assert.deepEqual(localizedSections(result,"ko"),[]);
    assert.deepEqual(localizedSections({reportLocale:locale,localized:{sections:[{title,body:"한국어 해석입니다."}]}},locale),[]);
  });
  test(locale+" requires matching installed local voice and emits caption segments",()=>{
    const installed={lang:voice,localService:true};
    assert.equal(selectLocalVoice([{lang:"ko-KR",localService:true},{lang:voice,localService:false},installed],locale),installed);
    assert.equal(selectLocalVoice([{lang:"ko-KR",localService:true},{lang:voice,localService:false}],locale),null);
    const lines=readSubtitleLines(body,locale);
    assert.equal(lines.length,2);
    assert.deepEqual(lines.map(line=>body.includes(line)),[true,true]);
  });
  test(locale+" preserves already authorized QR path; rejects other routes",()=>{
    const token="ab".repeat(24), link="https://example.test/view/"+token+"?source=photo-local#poster=abc";
    const url=new URL(privateReadingLanguageUrl(link,locale,"https://example.test"));
    assert.equal(url.pathname,"/view/"+token);
    assert.equal(url.hash,"#poster=abc");
    assert.equal(url.searchParams.get("source"),"photo-local");
    assert.equal(privateReadingLocale(url),locale);
    assert.equal(privateReadingLocale(new URL("https://example.test/view/invalid?lang="+locale)),null);
    assert.equal(privateReadingLanguageUrl("/admin",locale,"https://example.test"),"/admin");
  });
}
