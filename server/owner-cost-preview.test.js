import {test} from "node:test";
import assert from "node:assert/strict";
import {appendOwnerCostPolicy,previewOwnerCosts} from "./owner-cost-preview.js";
const actor={role:"hq",id:"hq1"},settings={stores:{direct1:{},other:{}}},today="2026-12-30";
const policy={analysisBps:1234,developmentBps:567,effectiveDay:"2026-12-31",expectedRevision:0};
test("HQ-only integer basis points, future effective revision and no backdate",()=>{
 const state={};const req={actor,settings,today,storeId:"direct1",input:policy};
 for(const patch of [{actor:{role:"owner",storeId:"direct1",id:"owner1"}},{actor:{...actor,mustChange:true}},{storeId:"unknown"},{input:{...policy,analysisBps:1.5}},{input:{...policy,analysisBps:9900,developmentBps:101}},{input:{...policy,effectiveDay:today}}])assert.throws(()=>appendOwnerCostPolicy(state,{...req,...patch}));
 const result=appendOwnerCostPolicy(state,req);assert.equal(result.revision,1);
 assert.throws(()=>appendOwnerCostPolicy(state,req),/stale_policy/);
 assert.throws(()=>appendOwnerCostPolicy(state,{...req,input:{...policy,expectedRevision:1,effectiveDay:policy.effectiveDay}}),/stale_policy/);
 assert.equal(appendOwnerCostPolicy(state,{...req,input:{...policy,expectedRevision:1,effectiveDay:"2027-01-01"}}).revision,2);
 assert.equal(Object.keys(state.stores).length,1);
});
test("exact decimal percentages, partial refunds, cancellation, mocks and another store",()=>{
 const state={};appendOwnerCostPolicy(state,{actor,settings,today,storeId:"direct1",input:policy});
 const row={storeId:"direct1",date:"2026-12-31",amount:10000,refundAmount:1234,refunded:true,cancelled:false,storeBps:5000,settlementType:"revenueShare",state:"paid"};
 const rows=[row,{...row,amount:4000,refundAmount:0,refunded:false,cancelled:true},{...row,mock:true,amount:999999},{...row,storeId:"other",amount:777777}];
 const options={rows,storeId:"direct1",history:state.stores.direct1,from:"2026-12-31",to:"2026-12-31",contractType:"revenueShare"};
 const result=previewOwnerCosts(options);
 assert.deepEqual(result,{status:"preview",revenue:8766,analysis:1081,development:497,profit:7188,estimatedPayout:3594,covered:2,uncovered:0,actualPayoutChanged:false});
 assert.equal(previewOwnerCosts({...options,rows:[{...row,settlementType:"direct"}]}).estimatedPayout,null);
 assert.equal(previewOwnerCosts({...options,history:[]}).profit,null);
 assert.equal(previewOwnerCosts({...options,rows:[]}).estimatedPayout,null);
 assert.equal(previewOwnerCosts({...options,rows:[{...row,settlementType:null}]}).estimatedPayout,null);
 assert.equal(previewOwnerCosts({...options,rows:[{...row,storeBps:null}]}).estimatedPayout,null);
 assert.equal(previewOwnerCosts({...options,contractType:"direct"}).estimatedPayout,3594);
 assert.equal(row.state,"paid");
});
