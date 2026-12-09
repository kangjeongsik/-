import test from "node:test";
import assert from "node:assert/strict";
import {buildSourcedFaceConsultation,makeSourcedFacePlan} from "./sourced-face-consultation.js";
import {photoCulturePrompt} from "./face-recovery-culture.js";
const visible=(key,observation)=>({key,observation,visibility:"visible"});
const brows=visible("brows","양쪽 눈썹은 완만하게 굽고 눈과 나란히 이어져 보여요.");
const nose=s=>buildSourcedFaceConsultation([visible("nose",s)])[0];
test("starts with traditional meaning, then the photographed detail, then only the matching historic rule",()=>{
 const a=nose("콧등이 오똑하게 솟아 있고, 콧등이 곧게 이어져 보여요. 코끝은 도톰하고 둥근 모양이에요.");
 const b=nose("정면 사진에서 콧구멍이 위를 향해 분명히 드러나요. 콧대는 낮고 넓게 이어져 보여요.");
 const plan=makeSourcedFacePlan([brows,visible("nose","콧등이 오똑하게 솟아 있고, 콧등이 곧게 이어져 보여요. 코끝은 도톰하고 둥근 모양이에요.")]);
 assert.match(a.meaning,/재물운/);assert.equal(a.rule,"full-straight-nose");assert.match(a.interpretation,/넉넉한 모양/);
 assert.equal(b.rule,"upturned-nostrils");assert.match(b.interpretation,/잘 모이지 않/);
 const lines=plan.plan.scenes.filter(s=>s.anchor==="nose");
 assert.ok(lines[0].text.indexOf("재물운")<lines[0].text.indexOf("콧등"));
 assert.match(lines[1].text,/옛 관상책/);
});
test("round tip alone, uncertain angle and a hidden feature do not generate a fortune claim",()=>{
 assert.equal(nose("콧대는 비교적 곧아요. 코끝은 둥글게 마무리돼요.").rule,null);
 assert.equal(nose("정면에서 카메라 각도 때문에 콧구멍이 위를 향한 듯 보여요. 코끝은 둥글어요.").rule,null);
 assert.equal(buildSourcedFaceConsultation([{key:"nose",visibility:"unseen",observation:"정면 사진에서 콧구멍이 위를 향해 분명히 드러나요."}]).length,0);
 assert.equal(buildSourcedFaceConsultation([visible("nose","이마는 평평하고 턱끝이 좌우 중앙에 놓여 있어요.")]).length,0);
});
test("speech does not invent observations about other parts or repeat an opening",()=>{
 const s=makeSourcedFacePlan([brows,visible("chin","턱끝은 둥글고 턱선 전체가 완만해 보여요."),visible("nose","콧대는 곧고 크게 꺾이는 부분이 없이 이어져요.")]);
 assert.equal(s.groups.length,3);
 assert.equal(new Set(s.plan.scenes.map(x=>x.text)).size,4);
 assert.ok(s.groups.every(g=>g.source.url.includes("第631卷")&&g.evidence.every(e=>e.region===g.region)));
});
test("vision receives no narrator schema and palm remains unchanged",()=>{
 const legacy=photoCulturePrompt("face",null,{faceConsultation:true});
 const reviewer=photoCulturePrompt("face",null,{faceConsultation:true,sourceFirst:true});
 assert.ok(legacy.schema.properties.faceConsultation);
 assert.equal(reviewer.schema.properties.faceConsultation,undefined);
 assert.doesNotMatch(reviewer.prompt,/고객 앞에서 실제 읽어 줄 대본/);
 assert.deepEqual(photoCulturePrompt("palm","right"),photoCulturePrompt("palm","right",{sourceFirst:true}));
});

test("visual observations are edited into spoken Korean without changing the saved evidence",()=>{
 const s=buildSourcedFaceConsultation([
  visible("browCenter","미간 폭은 과도하게 좁거나 넓지 않고, 눈썹 안쪽 끝이 서로 가까이 모이지도 멀어지지도 않게 떨어져 있다."),
  visible("brows","눈썹은 안쪽에서 바깥쪽으로 완만한 곡선을 이루며 길게 뻗는다.")
 ]);
 assert.match(s[0].observation,/아주 좁거나 넓지는 않아요/);
 assert.match(s[1].observation,/길게 뻗어요/);
 assert.match(s[0].evidence[0].quote,/떨어져 있다/);
});

test("unmatched observations get one scene, not a repeated explanation or a fortune prediction",()=>{
 const result=makeSourcedFacePlan([brows,visible("nose","콧대는 이마 쪽에서 코끝까지 비교적 곧게 이어져 보여요. 코끝은 둥글게 맺혀요."),visible("chin","턱선은 양쪽에서 턱끝으로 내려오며 급격히 꺾이지 않고 완만한 곡선으로 모인다.")]);
 const {scenes}=result.plan;
 assert.equal(scenes.length,4);
 assert.equal(scenes.filter(s=>s.text.includes("실제 성격이나 미래")).length,1);
 assert.match(scenes.find(s=>s.label==="코와 재물운").text,/재물운을 보는 자리예요\. 콧대/);
 assert.match(scenes.at(-1).text,/턱끝으로 부드럽게 모여요\.$/);
 assert.doesNotMatch(scenes.map(s=>s.text).join(" "),/돈이 샌|모인다\./);
 assert.ok(result.groups.every(g=>g.rule===null&&g.interpretation===null));
});
test("broken observations are not spoken and negated findings never set a rule",()=>{
 const result=makeSourcedFacePlan([brows,visible("nose","정면 사진에서는 콧구멍이 위를 향한 모양은 아니에요."),visible("chin","턱선의 왼쪽에는 특히")]);
 assert.equal(result.groups.some(g=>g.region==="chin"),false);
 assert.equal(result.groups.find(g=>g.region==="nose").rule,null);
});

test("the eye corner is a required reference for the extended-brow reading",()=>{
 const classify=observation=>buildSourcedFaceConsultation([visible("brows",observation)])[0]?.rule;
 assert.equal(classify("눈썹 끝이 눈꼬리 너머까지 이어져요."),"brows-past-eye-corners");
 assert.equal(classify("눈썹 끝이 눈꼬리 너머로 이어지지는 않아요."),null);
 assert.equal(classify("눈썹 끝이 바깥쪽으로 길게 이어져요."),null);
});

test("negated brow comparison from an actual AI result does not get the opposite interpretation",()=>{
 const g=buildSourcedFaceConsultation([visible("brows","눈썹은 전체가 완만한 곡선이고 눈썹 끝이 눈꼬리보다 바깥으로 크게 나가 보이지는 않아요.")])[0];
 assert.ok(g);assert.equal(g.rule,null);
});
test("structured observations distinguish visible nostrils, upturn, and photographic angle",()=>{
 const sections=[visible("nose","콧등은 정면에서 큰 굴곡 없이 비교적 곧게 내려와 보여요.")];
 const onlyOpen={view:"front",nose:{bridge:"straight",bridgeProfile:"unclear",tip:"not_full",tipDirection:"unclear",openings:"clearly_visible"}};
 const observed=buildSourcedFaceConsultation(sections,onlyOpen)[0];
 assert.match(observed.observation,/콧구멍이 또렷하게 보여요/);
 assert.equal(observed.rule,null);
 const up={...onlyOpen,nose:{...onlyOpen.nose,tipDirection:"upturned"}};
 const taken=buildSourcedFaceConsultation(sections,up)[0];
 assert.equal(taken.rule,"upturned-nostrils");
 assert.deepEqual(taken.evidence,[{region:"nose",feature:"upturnedOpenings",value:"confirmed"}]);
 assert.equal(buildSourcedFaceConsultation(sections,{...up,view:"angled"})[0].rule,null);
 assert.equal(buildSourcedFaceConsultation(sections.map(x=>({...x,visibility:"limited"})),up).length,0);
 const full={view:"front",nose:{bridge:"straight",bridgeProfile:"prominent",tip:"full",tipDirection:"not_upturned",openings:"not_clearly_visible"}};
 const opposite=buildSourcedFaceConsultation(sections,full)[0];
 assert.equal(opposite.rule,"full-straight-nose");
 assert.match(opposite.interpretation,/넉넉한/);
});

test("turned and covered photos cannot promote contradictory AI details into a reading",()=>{
 const sections=[visible("nose","콧등은 정면에서 비교적 곧고 코끝이 도톰하게 보여요."),brows];
 const evidence={view:"angled",noseCoverage:"clear",browCoverage:"clear",
  nose:{bridge:"straight",bridgeProfile:"prominent",tip:"full",tipDirection:"upturned",openings:"clearly_visible"},
  brows:{leftTail:"past_eye",rightTail:"past_eye"}};
 const angled=buildSourcedFaceConsultation(sections,evidence);
 assert.ok(angled.every(g=>g.rule===null));
 assert.doesNotMatch(angled.find(g=>g.region==="nose").observation,/정면|콧구멍/);
 const covered=buildSourcedFaceConsultation(sections,{...evidence,view:"front",noseCoverage:"hidden",browCoverage:"partly_hidden"});
 assert.deepEqual(covered,[]);
});

test("a real visible opening can explain why a traditional reading is withheld without guessing tip direction",()=>{
 const sections=[brows,visible("nose","콧등은 정면에서 비교적 곧게 이어져 보여요.")];
 const evidence={view:"front",noseCoverage:"clear",nose:{bridge:"straight",bridgeProfile:"unclear",tip:"full",tipDirection:"unclear",openings:"clearly_visible"}};
 const p=makeSourcedFacePlan(sections,evidence);
 const nose=p.groups.find(g=>g.region==="nose");
 assert.equal(nose.rule,null);
 assert.equal(nose.interpretation,null);
 assert.match(nose.context,/콧구멍이 보인다고 해서 코끝이 들렸다는 뜻은 아니에요/);
 assert.equal(p.digest.cards.find(c=>c.regions.includes("nose")).hasContext,true);
 assert.doesNotMatch(p.plan.scenes.filter(x=>x.anchor==="nose").map(x=>x.text).join(" "),/잘 모이지 않는|넉넉한/);
});

test("broad reading only becomes specific with matching independently observed features",()=>{
 const view={view:"front",noseCoverage:"clear",browCoverage:"clear"};
 const sections=[brows,visible("nose","콧등은 비교적 곧게 이어지고, 정면에서 콧구멍의 경계가 뚜렷하게 보여요.")];
 const evidence={...view,nose:{tipDirection:"upturned",openings:"clearly_visible"},brows:{leftTail:"past_eye",rightTail:"past_eye"}};
 const review={...view,nose:{tipDirection:"not_upturned",openings:"clearly_visible"},brows:{leftTail:"aligned",rightTail:"aligned"}};
 const unsafe=makeSourcedFacePlan(sections,evidence,{required:true,evidence:review});
 assert.equal(unsafe.groups.some(g=>g.rule),false);
 const nose=unsafe.groups.find(g=>g.region==="nose");
 assert.match(nose.observation,/또렷하게 보여요/);assert.match(nose.context,/코끝이 위로 들렸는지는 이 사진만으로 알기 어려워요/);
 assert.doesNotMatch(nose.observation,/들려|위를 향/);
 const missing=makeSourcedFacePlan(sections,evidence,{required:true});
 assert.equal(missing,null);
 const match=makeSourcedFacePlan(sections,evidence,{required:true,evidence});
 assert.equal(match.groups.find(g=>g.region==="nose").rule,"upturned-nostrils");
 assert.equal(match.groups.find(g=>g.region==="brows").rule,"brows-past-eye-corners");
 const covered=makeSourcedFacePlan(sections,evidence,{required:true,evidence:{...evidence,noseCoverage:"hidden",browCoverage:"hidden"}});
 assert.equal(covered,null);
});

test("a partly obscured brow is explained once without filling the gap with an older reading",()=>{
 const sections=[brows,visible("browCenter","미간은 비교적 좁지 않게 여백이 확보돼 보여요."),visible("chin","턱끝은 지나치게 뾰족하지 않고 둥근 곡선으로 마감돼 보여요.")];
 const result=makeSourcedFacePlan(sections,{view:"front",browCoverage:"partly_hidden"},{required:true},{quality:"partial"});
 assert.deepEqual(result.groups.map(g=>g.region),["chin","browCenter"]);
 assert.deepEqual(result.groups.map(g=>g.observation),["턱끝은 뾰족하지 않고 둥글어요.","두 눈썹 사이는 많이 좁지 않아요."]);
 assert.match(result.digest.scopeNote,/눈썹 모양을 자세히 확인하기 어려워요/);
 assert.equal(result.plan.scenes.filter(s=>s.text.includes(result.digest.scopeNote)).length,1);
 assert.ok(result.digest.cards.every(c=>!c.hasMatchedReading));
});
test("unverified nose and brow claims cannot reappear in a readable report",()=>{
 const sections=[visible("nose","정면에서 콧구멍이 또렷하고 코끝이 도톰하고 위로 들려 보여요."),
  visible("brows","양쪽 눈썹 끝이 눈꼬리 너머까지 이어져요."),
  visible("browCenter","미간이 비교적 좁고, 미간 중심에 옅은 세로 주름이 보여요."),
  visible("chin","턱끝은 뾰족하지 않고 둥근 모양에 가까워요.")];
 const evidence={view:"front",noseCoverage:"clear",browCoverage:"clear",
   nose:{tip:"full",tipDirection:"upturned"},brows:{leftTail:"past_eye",rightTail:"past_eye"}};
 const p=makeSourcedFacePlan(sections,evidence,{required:true});
 assert.ok(p.digest.scopeNote.includes("눈썹과 코"));
 assert.doesNotMatch(JSON.stringify(p.digest.cards),/콧구멍|눈꼬리 너머|도톰/);
 assert.doesNotMatch(p.plan.scenes.map(s=>s.text).join(" "),/재물운|형제자매/);
});


test("two real-style disagreements only leave the agreed nose shape in the report",()=>{
 const actual={view:"front",noseCoverage:"clear",nose:{bridge:"straight",tip:"full",openings:"not_clearly_visible"}};
 const secondary={...actual,nose:{bridge:"straight",tip:"not_full",openings:"clearly_visible"}};
 const p=makeSourcedFacePlan([brows,visible("nose","콧등이 곧고, 정면에서 콧구멍이 또렷하게 보여요.")],actual,{required:true,evidence:secondary});
 const c=p.digest.cards.find(c=>c.regions[0]==="nose");
 assert.equal(c.basis,"콧등이 거의 곧아요.");
 assert.equal(c.hasMatchedReading,false);
 assert.match(c.interpretation,/코끝 모양과 콧구멍이 얼마나 보이는지 확실하지 않아요/);
 assert.doesNotMatch(p.plan.scenes.map(s=>s.text).join(" "),/콧구멍이 또렷하게 보여요|재물이 넉넉/);
});

test("a clear photo and one explicit unsure review allow a cautious observation, not a fortune rule",()=>{
 const src={view:"front",noseCoverage:"clear",nose:{tip:"full",bridge:"straight"}};
 const secondary={...src,nose:{...src.nose,tip:"unclear"}};
 const sections=[brows,visible("nose","콧등이 비교적 곧고, 코끝이 도톰한 모양으로 보여요.")];
 const p=makeSourcedFacePlan(sections,src,{required:true,evidence:secondary},{questionFirst:true});
 const nose=p.groups.find(g=>g.region==="nose");
 assert.match(nose.observation,/사진상으로는 코끝이 도톰한 쪽/);
 assert.match(nose.context,/함께 보일 때.+재물을 차곡차곡 모으는 모습/);
 assert.equal(nose.rule,null);
 assert.equal(nose.evidence.some(x=>x.feature==="tip"),false);
 assert.doesNotMatch(p.digest.cards[1].interpretation,/이 얼굴에 붙인 옛 비유/);
});
test("conflicting or hidden images do not receive a more-likely claim",()=>{
 const src={view:"front",noseCoverage:"clear",nose:{tip:"full",bridge:"straight"}};
 const sections=[brows,visible("nose","콧등이 반듯하고 코끝이 도톰하게 보여요.")];
 for(const r of [{...src,nose:{...src.nose,tip:"not_full"}},{...src,noseCoverage:"hidden"},{...src,view:"angled"},undefined]){
   const p=makeSourcedFacePlan(sections,src,{required:true,evidence:r});
   assert.doesNotMatch(JSON.stringify(p),/사진상으로는 코끝이 도톰한 쪽/);
 }
});
