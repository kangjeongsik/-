import test from 'node:test';
import assert from 'node:assert/strict';
import express from 'express';
import fs from 'node:fs';
import path from 'node:path';
import {createHash} from 'node:crypto';
import {authorizeDelivery,installKeepsakeDelivery,mediaKinds,parseRange} from './keepsake-delivery.js';
const token='a'.repeat(48),hash=x=>createHash('sha256').update(x).digest('hex');
const good={order_id:'K1234567890',token_hash:hash(token),status:'PAID',amount:2000,provider:'fixture-authorized-gateway',provider_receipt_hash:hash('receipt-only-for-fixture'),product:'premium',style:'modern',wish:'wealth',revision:'2027-gold-v1'};
const reading={type:'premium',viewToken:token,report:{mode:'ai'},createdAt:'2026-01-01T00:00:00Z',expiresAt:'2099-01-01T00:00:00Z'};
const sale={orderId:good.order_id,productKey:'premium',provider:'fixture-authorized-gateway',amount:10000};
const auth=(grant=good,r=reading,s=sale,t=token)=>authorizeDelivery({grant,reading:r,sale:s,token:t});
test('grant exact payment, report and allowed selection only',()=>{
 assert.equal(auth()?.style,'modern');
 for(const g of [{status:'REFUNDED'},{status:'CANCELLED'},{amount:0},{amount:1999},{provider:'mock'},{provider_receipt_hash:null},{token_hash:hash('x')},{product:'annual',style:'traditional'},{wish:'../secret'},{revision:'wrong'}])assert.equal(auth({...good,...g}),null);
 for(const r of [{partial:true},{failed:true},{report:{mode:'demo'}},{expiresAt:'2020-01-01T00:00:00Z'},{viewToken:'b'.repeat(48)}])assert.equal(auth(good,{...reading,...r}),null);
 for(const s of [{cancellation:{}},{refund:{}},{provider:'mock'},{orderId:'K9876543210'},{amount:0}])assert.equal(auth(good,reading,{...sale,...s}),null);
 assert.equal(auth(good,reading,sale,'b'.repeat(48)),null);
});
test('valid single video ranges and invalid multi/range bounds',()=>{
 assert.deepEqual(parseRange(undefined,100),{start:0,end:99,partial:false});
 assert.deepEqual(parseRange('bytes=3-7',100),{start:3,end:7,partial:true});
 assert.deepEqual(parseRange('bytes=-10',100),{start:90,end:99,partial:true});
 assert.deepEqual(parseRange('bytes=95-',100),{start:95,end:99,partial:true});
 for(const x of ['bytes=1-0','bytes=100-','bytes=0-1,3-4','bytes=-0','bytes=-','x=0-1','bytes=9999999999999999999-'])assert.equal(parseRange(x,100),null);
});
test('native Express HTTP delivers all eight fixture videos and exact PNG/JPG, denies invalid access, preserves range/download',async()=>{
 const root=process.env.KEEPSAKE_QA_ASSETS;
 assert.ok(root,'QA assets missing');
 const app=express();let grant=good, r=reading,s=sale, enabled=true,missing=false;
 app.use((_,res,next)=>{res.set('Access-Control-Allow-Origin','*');next()});
 const ext={video:'mp4',card:'png',wallpaper:'jpg'},mimes={video:'video/mp4',card:'image/png',wallpaper:'image/jpeg'};
 const file=(sel,k)=>path.resolve(root,sel.style,sel.wish+'-'+k+'.'+ext[k]);
 const store={
  snapshot:async()=>({...grant,reading:r,sale:s}),
  list:async sel=>mediaKinds(sel.style).filter(k=>!(missing&&k==='video')).map(kind=>({kind,mime:mimes[kind],length:fs.statSync(file(sel,kind)).size})),
  read:async(sel,k,start,count)=>fs.readFileSync(file(sel,k)).subarray(start,start+count)
 };
 installKeepsakeDelivery(app,{enabled:()=>enabled,store,retentionDays:async()=>30});
 const server=app.listen(0,'127.0.0.1');await new Promise(resolve=>server.once('listening',resolve));
 const url='http://127.0.0.1:'+server.address().port+'/api/keepsake-delivery/'+token;
 try{
  const lost=await fetch(url.replace(token,'b'.repeat(48)));assert.equal(lost.status,404);
  for(const style of ['traditional','modern'])for(const wish of ['wealth','relationship','achievement','peace']){
   grant={...good,style,wish};const sel=auth(grant);const meta=await fetch(url);assert.equal(meta.status,200);
   assert.equal(meta.headers.get('access-control-allow-origin'),null);
   const payload=await meta.json();assert.equal(payload.style,style);assert.equal(payload.wish,wish);
   for(const k of mediaKinds(style)){
    const get=await fetch(url+'/'+k+'?download=1');assert.equal(get.status,200);
    const data=Buffer.from(await get.arrayBuffer());const expected=fs.readFileSync(file(sel,k));assert.equal(hash(data),hash(expected));assert.match(get.headers.get('content-disposition'),/^attachment/);
    const head=await fetch(url+'/'+k,{method:'HEAD'});assert.equal(Number(head.headers.get('content-length')),expected.length);
    const small=await fetch(url+'/'+k,{headers:{Range:'bytes=0-31'}});assert.equal(small.status,206);assert.equal(Buffer.from(await small.arrayBuffer()).compare(expected.subarray(0,32)),0);
   }
  }
  let res=await fetch(url+'/video',{headers:{Range:'bytes=0-1,5-7'}});assert.equal(res.status,416);
  res=await fetch(url+'/../secret');assert.equal(res.status,404);
  res=await fetch(url,{headers:{'Sec-Fetch-Site':'cross-site'}});assert.equal(res.status,404);
  grant={...good,style:'traditional',product:'annual'};assert.equal((await fetch(url)).status,404);
  grant={...good};s={...sale,refund:{}};assert.equal((await fetch(url+'/video')).status,404);s=sale;
  grant={...good,status:'REFUNDED'};assert.equal((await fetch(url+'/video')).status,404);
  grant=good;missing=true;assert.equal((await fetch(url)).status,503);missing=false;
  enabled=false;assert.equal((await fetch(url)).status,404);
 }finally{server.closeAllConnections();await new Promise(resolve=>server.close(resolve))}
});
