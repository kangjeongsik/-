import test from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
const source=readFileSync(new URL("./server.js",import.meta.url),"utf8");
const fragment=source.slice(source.indexOf("async function applyRetentionChange("),source.indexOf('app.post("/api/admin/change-pin"'));
test("actual settings transaction helper validates stale under same lock before retention stamp",async()=>{
 let rows={old:{}},stamps=0,settings={resultRetentionDays:30,storeName:"A",salesEnabled:false};
 const helper=new Function("reportRetentionDays","resultStore","stampResult","opsSettings","catalogRevision","stableCatalog","clone",fragment+";return {applyAdminSettingsChange,updateRetention}")(x=>x.resultRetentionDays,{change:async f=>f(rows)},(x,prev)=>{stamps++;return {...x,previous:prev}},{change:async f=>f(settings)},s=>String(s.salesEnabled),x=>x,structuredClone);
 const first=await helper.applyAdminSettingsChange(settings,{resultRetentionDays:45,storeName:"B"},{expectedSettings:{resultRetentionDays:30,storeName:"A"}});
 assert.equal(first.resultRetentionDays,45);assert.equal(rows.old.previous,30);assert.equal(stamps,1);
 await assert.rejects(helper.applyAdminSettingsChange(settings,{resultRetentionDays:60},{expectedSettings:{resultRetentionDays:30}}),/stale_catalog/);assert.equal(settings.resultRetentionDays,45);assert.equal(stamps,1);
 await assert.rejects(helper.applyAdminSettingsChange(settings,{resultRetentionDays:90,salesEnabled:true},{replacesCatalog:true,revision:"wrong",expectedSettings:{resultRetentionDays:45}}),/stale_catalog/);assert.equal(settings.salesEnabled,false);assert.equal(stamps,1);
 await helper.updateRetention(60);assert.equal(settings.resultRetentionDays,60);assert.equal(stamps,2);
 assert(source.includes("opsSettings.change(settings=>applyAdminSettingsChange(settings,changes"));
});
