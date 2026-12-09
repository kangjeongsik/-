import test from "node:test";
import assert from "node:assert/strict";
import {mobileReportChapters} from "../src/mobile-report-chapters.js";
import {photoCultureSample} from "../src/photo-culture.js";
import {demoReport,prepareReport} from "../server/report.js";
import {tarotDeck} from "../src/tarot-data.js";

const person={birth:"1992-06-15",time:"11:50",gender:"female",calendar:"solar"};
const partner={birth:"1994-09-20",time:"13:10",gender:"male",calendar:"solar"};
const day="2026-12-09";
const sample=kind=>demoReport(prepareReport(kind,kind==="tarot"?{
  topic:"love",cards:tarotDeck.slice(0,3).map(({id},i)=>({id,reversed:i===1}))
}:{person,partner,relationship:"dating"},day,"10:00:00")).sections;

function checkCoverage(kind,sections,wanted){
  const groups=mobileReportChapters(kind,sections);
  assert.deepEqual(groups.map(({id})=>id),wanted);
  const rows=groups.flatMap(g=>g.items);
  assert.equal(rows.length,sections.length);
  rows.sort((a,b)=>a.index-b.index).forEach((row,index)=>{
    assert.equal(row.index,index);
    assert.equal(row.section,sections[index]);
    assert.equal(row.label,sections[index].title);
  });
  for(const group of groups){
    assert.ok(group.title.trim());
    assert.ok(group.description.trim());
    assert.ok(group.description.length<60);
    assert.ok(group.items.every((row,i)=>!i||group.items[i-1].index<row.index));
  }
  return groups;
}

test("오늘의 사주 실제 기본 항목은 오늘·일·관계·근거로 묶인다",()=>{
  const groups=checkCoverage("saju",sample("saju"),["today","work-money","everyday","background"]);
  assert.deepEqual(groups[1].items.map(({section})=>section.key),["money","business","work"]);
});

test("타로는 카드 순서와 질문 요약, 다음 선택을 쉽게 찾을 수 있다",()=>{
  const groups=checkCoverage("tarot",sample("tarot"),["answer","cards","choice"]);
  assert.deepEqual(groups[1].items.map(({section})=>section.key),["past","present","direction","connection"]);
});

test("궁합은 관계 종류로 달라지는 본래 제목과 활동·회복을 보존한다",()=>{
  const groups=checkCoverage("couple",sample("couple"),["people","heart","repair","together"]);
  assert.ok(groups.find(g=>g.id==="repair").items.some(({section})=>section.key==="recovery"));
  assert.ok(groups.find(g=>g.id==="together").items.some(({section})=>section.key==="activities"));
});

test("프리미엄은 기존 및 날짜별 원문을 연도·월·대운으로 나눈다",()=>{
  const groups=checkCoverage("premium",sample("premium"),["character","work-money","people","life","years","months","closing"]);
  for(const [id,prefix] of [["life","period"],["years","year"],["months","month"]]){
    assert.ok(groups.find(g=>g.id===id).items.some(({section})=>section.key===prefix+"1"));
  }
  const compact=[{key:"monthly",title:"다가오는 달",headline:"선택과 기회",body:"원래 본문"}];
  assert.deepEqual(mobileReportChapters("premium",compact)[0].items[0],{section:compact[0],index:0,label:"다가오는 달"});
});

for(const [kind,ids] of [["face",["overall","upper","lower","tradition"]],["palm",["overall","main-lines","other-marks","tradition"]]]){
  test(kind+"는 관찰 문장 및 용어를 바꾸지 않고 위치로 찾아볼 수 있다",()=>{
    const sections=photoCultureSample(kind).report.sections;
    const groups=checkCoverage(kind,sections,ids);
    assert.ok(groups[1].items.some(({section})=>section.observation&&section.glossary));
  });
}

test("중복·새 키·누락된 제목은 버리지 않고 원래 인덱스를 따라 탐색할 수 있다",()=>{
  const first=Object.freeze({key:"work",title:"첫 번째 직장 조언",body:"원래의 글"});
  const second=Object.freeze({key:"work",title:"추가 직장 조언",body:"다른 글"});
  const newest=Object.freeze({key:"future",title:" ",headline:"새로운 선택",body:"새 글"});
  const noTitle=Object.freeze({body:"제목을 알 수 없는 글"});
  const sections=Object.freeze([first,newest,second,noTitle]);
  const groups=mobileReportChapters("saju",sections);
  assert.deepEqual(groups.map(g=>g.id),["work-money","other"]);
  assert.deepEqual(groups[0].items.map(row=>row.index),[0,2]);
  assert.deepEqual(groups[1].items,[{section:newest,index:1,label:"새로운 선택"},{section:noTitle,index:3,label:"풀이 4"}]);
  for(const kind of ["annual","unrecognized","__proto__"]){
    assert.deepEqual(mobileReportChapters(kind,sections).map(g=>[g.id,g.items.map(row=>row.index)]),[["all",[0,1,2,3]]]);
  }
  assert.deepEqual(mobileReportChapters("face",undefined),[]);
  assert.deepEqual(mobileReportChapters("saju",[null]),[]);
});
