// One-time operator-only benchmark budget; paid orders and normal sessions are unchanged.
export const benchmarkKey="operator-dec18-latency";
export const benchmarkEnds=Date.parse("2026-12-17T20:30:00Z");
export const benchmarkBudgetUsd=10;
export function benchmarkPolicy(base,kind,orderId){
 const orderLimit=kind==="premium"?6000000:1500000;
 return {...base,orderId,scope:benchmarkKey,scopeLimit:benchmarkBudgetUsd*1000000,
  orderLimit:Math.min(base.orderLimit??orderLimit,orderLimit)};
}
