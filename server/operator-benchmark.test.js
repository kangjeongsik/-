import test from "node:test";
import assert from "node:assert/strict";
import {benchmarkPolicy,benchmarkKey} from "../src/operator-benchmark-policy.js";
import {reserveBudget,settleBudget} from "./ai-budget.js";
test("one-time operator benchmark reservations share a persistent ten dollar ceiling",()=>{
 const ledger={};
 const reserve=(n,amount)=>reserveBudget(ledger,{...benchmarkPolicy({attemptLimit:40},n<2?"premium":"saju","session:"+n),id:"request:"+n,amount});
 reserve(1,6000000);reserve(2,1400000);reserve(3,1400000);
 assert.throws(()=>reserve(4,1300000),/ai_budget_exceeded/);
 settleBudget(ledger,"request:2",200000);
 reserve(4,1300000);
 assert.equal(ledger.scopes[benchmarkKey].used,8900000);
});
test("benchmark does not mutate paid policy and honors smaller configured order ceiling",()=>{
 const base={orderLimit:500000,attemptLimit:4};
 assert.equal(benchmarkPolicy(base,"saju","q").orderLimit,500000);
 assert.deepEqual(base,{orderLimit:500000,attemptLimit:4});
});
