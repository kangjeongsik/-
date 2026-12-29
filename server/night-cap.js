// All amounts in micro USD. 1650 KRW/USD + 10% safety margin. Never reset on day change.
export const limit=Math.floor(30000*1e6/1815);
const fail=()=>{throw Object.assign(Error("night_budget"),{code:"ai_budget_exceeded"})};
const safe=n=>Number.isSafeInteger(n)&&n>=0?n:fail();
export const snapshot=l=>({entries:new Map(Object.entries(l.entries??{}).map(([k,v])=>[k,v.status])),chars:Object.values(l.bomisoriVoice?.orders??{}).reduce((n,v)=>safe(n+safe(v.characters)),0)});
export async function accountNight(client,ctx,prev,ledger,config){
 const entries=Object.entries(ledger.entries??{}),delta=snapshot(ledger).chars-prev.chars;
 const added=entries.filter(([k])=>!prev.entries.has(k));
 const settled=entries.filter(([k,v])=>prev.entries.get(k)==="reserved"&&v.status==="settled");
 if(!added.length&&!settled.length&&!delta)return;
 if((added.length||delta)&&!ctx.active())fail();
 const name="staffNightOnce_20261229";
 const {rows}=await client.query("SELECT value FROM kiosk_data WHERE name=$1 FOR UPDATE",[name]);
 if((added.length||delta)&&!ctx.active())fail();
 const state=rows[0]?.value;if(!state||!state.reserves)fail();
 const now=await dbTime(client);
 if((added.length||delta)&&(now<state.start||now>=state.until+1800000))fail();
 const all=state.reserves;
 let row=all[ctx.key];
 if(!row){
   if(ctx.stage!=="report"||!added.length)fail();
   if(now>state.until-960000||!ctx.cell)fail();
   const cells=state.cells??={};
   const seen=cells[ctx.cell]??0;
   if(seen!==ctx.ordinal||seen>=2)fail();
   if(seen===1){
     if(!ctx.ticket||ctx.ticket!==state.ticket?.key||now>=state.ticket.until)fail();
     delete state.ticket;
   }
   cells[ctx.cell]=seen+1;
   const audio=ctx.foreign?6500*Math.max(200,config.charMicro)+40*config.requestMicro:4800*200;
   row=all[ctx.key]={spent:0,audio:safe(audio),translation:ctx.foreign?2800000:0,items:{}};
 }
 for(const [k,v] of added){
   const amount=safe(v.amount);
   if(!amount||v.status!=="reserved"||Object.hasOwn(row.items,k))fail();
   if(ctx.stage==="pack"){
     if(!ctx.foreign)fail();
     if(v.orderId.startsWith("foreign-audio:")){
       if(!row.audio||amount>row.audio)fail();
       row.spent+=Math.max(amount,ctx.audioFloor||0);row.audio=0;
     }else if(v.orderId.startsWith("foreign-translation:")){
       if(amount>row.translation)fail();
       row.translation=0;row.spent+=amount;
     }else fail();
   }else if(ctx.stage==="report"){
     if(row.reportReserved)fail();
     row.reportReserved=true;
     row.spent+=amount;
   }
   else fail();
   row.items[k]=amount;
 }
 for(const [k,v] of settled){
   if(row.items[k]!==v.amount||safe(v.actual)>v.amount)fail();
   row.spent-=v.amount-v.actual;delete row.items[k];
 }
 if(delta){
   if(ctx.stage!=="voice"||ctx.foreign)fail();
   const cost=safe(delta)*200;
   row.audio=safe(row.audio-cost);row.spent+=cost;
 }
 const total=Object.values(all).reduce((sum,r)=>safe(sum+safe(r.spent)+safe(r.audio)+safe(r.translation)),0);
 if(total>limit)fail();
 state.reservedMicro=total;
 await client.query("UPDATE kiosk_data SET value=$2::jsonb WHERE name=$1",[name,JSON.stringify(state)]);
}
async function dbTime(c){
 const {rows}=await c.query("SELECT floor(extract(epoch from clock_timestamp())*1000)::bigint AS ms");
 return safe(Number(rows[0]?.ms));
}
export async function armNight(pool,key,active){
 const c=await pool.connect();
 try{
  await c.query("BEGIN");
  const name="staffNightOnce_20261229";
  const state=(await c.query("SELECT value FROM kiosk_data WHERE name=$1 FOR UPDATE",[name])).rows[0]?.value;
  const now=await dbTime(c);
  if(!state||!active()||now<state.start||now>state.until-960000||state.ticket?.until>now)fail();
  state.ticket={key,until:Math.min(now+120000,state.until)};
  await c.query("UPDATE kiosk_data SET value=$2::jsonb WHERE name=$1",[name,JSON.stringify(state)]);
  await c.query("COMMIT");return true;
 }catch{await c.query("ROLLBACK");return false;}finally{c.release();}
}
