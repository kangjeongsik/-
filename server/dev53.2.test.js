import assert from "node:assert/strict";
import test from "node:test";
import {kioskCatalog,lobbyProductNames,readKioskSettings} from "../src/kiosk-catalog.js";
import {catalogFor} from "../src/product-catalog.js";

test("missing sales state shows seven cards and permits no new orders",()=>{
  const {cards,available}=kioskCatalog({prices:{annual:7000}});
  assert.deepEqual(cards.map(([key])=>lobbyProductNames[key]),
    ["오늘의 사주","타로 카드","커플 애정궁합","프리미엄 종합사주","올해의 운세","관상 풀이","손금 풀이"]);
  assert.equal(available.size,0);
});

test("display preserves configured metadata and purchase eligibility follows offers",()=>{
  const settings={catalog:{annual:{enabled:true,starts:"2026-12-01",price:7700,image:"/fortune-art/lobby/annual.webp"},
    palm:{enabled:true},tarot:{order:0},saju:{order:1}}};
  const menuOffers=catalogFor(settings,"default","2026-11-30",true);
  const result=kioskCatalog({menuOffers,offers:menuOffers.filter(item=>item.sellable)});
  assert.deepEqual(result.cards.slice(0,2).map(([key])=>key),["tarot","saju"]);
  const annual=result.cards.find(([key])=>key==="annual");
  assert.equal(annual[2],7700);
  assert.equal(annual[3].image,"/fortune-art/lobby/annual.webp");
  assert.equal(result.available.has("annual"),false);
  assert.equal(result.available.has("palm"),false);
  assert.equal(kioskCatalog({offers:catalogFor(settings,"default","2026-12-03")}).available.has("annual"),true);
});

test("settings load fails closed on error or a missing offers list",async()=>{
  await assert.rejects(readKioskSettings("",async()=>new Response('{"offers":[]}',{status:500})),/settings_unavailable/);
  await assert.rejects(readKioskSettings("",async()=>Response.json({})),/settings_unavailable/);
  assert.deepEqual(await readKioskSettings("",async()=>Response.json({offers:[]})),{offers:[]});
});
