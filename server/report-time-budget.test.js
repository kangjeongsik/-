import test from "node:test";
import assert from "node:assert/strict";
import {createReport,prepareReport,reportFailure} from "./report.js";

const person={birth:"1992-06-15",time:"11:50",gender:"female"};
const partner={birth:"1994-09-20",time:"13:10",gender:"male"};
const date="2026-12-07";
const sdkTimeout=()=>Object.assign(new Error("fixture SDK deadline"),{name:"APIConnectionTimeoutError"});

test("daily and couple can use more SDK time but fit below the client deadline",async t=>{
  let now=0;
  t.mock.method(performance.constructor.prototype,"now",()=>now);
  for(const [kind,first,second] of [["saju",90000,90000],["couple",95000,90000]]){
    const timeouts=[];
    const ai={responses:{create:async(_request,{timeout})=>{
      timeouts.push(timeout);
      now+=timeout;
      throw sdkTimeout();
    }}};
    await assert.rejects(createReport(ai,"gpt-6.2-sol",prepareReport(kind,{person,partner,relationship:"dating"},date)),error=>{
      assert.equal(reportFailure(error),"provider_timeout");
      assert.deepEqual(timeouts,[first,second]);
      assert.equal(error.reportUsage.elapsedMs,timeouts.reduce((a,b)=>a+b,0));
      assert(error.reportUsage.elapsedMs<200000);
      return true;
    });
  }
});

test("compact deadline preserves later-group budget and avoids a doomed retry",async t=>{
  let now=0;
  t.mock.method(performance.constructor.prototype,"now",()=>now);
  const prepared={...prepareReport("premium",{person},date),compactPremium:true};
  for(const elapsed of [50000,80000]){
    const timeouts=[];
    const ai={responses:{create:async(_request,{timeout})=>{
      timeouts.push(timeout);
      now+=timeouts.length===1?elapsed:timeout;
      throw sdkTimeout();
    }}};
    await assert.rejects(createReport(ai,"gpt-6.2-sol",prepared),error=>{
      assert.equal(reportFailure(error),"provider_timeout");
      assert.deepEqual(timeouts,elapsed===50000?[80000,35000]:[80000]);
      assert.deepEqual(error.reportUsage.attempts.map(({group,phase,retryReason})=>[group,phase,retryReason]),
        elapsed===50000?[["identity","initial",undefined],["identity","retry","provider_timeout"]]:[["identity","initial",undefined]]);
      return true;
    });
  }
});
