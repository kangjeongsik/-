
import test from 'node:test';
import assert from 'node:assert/strict';
import {requestReport} from '../src/report-request.js';

const payload={kind:'annual',mode:'live',orderId:'synthetic'};
const result={type:'annual',charts:[],cards:[],report:{mode:'ai',sections:[{key:'summary',title:'Title',body:'Ready.'}]}};
const bytes=value=>new TextEncoder().encode(JSON.stringify(value)+'\n');

test('annual final event resolves without waiting for the response stream to close',async t=>{
  let cancelled=false;
  t.mock.method(globalThis,'fetch',async(_url,options)=>{
    assert.equal(JSON.parse(options.body).progressive,true);
    return new Response(new ReadableStream({
      start(s){s.enqueue(bytes({chapter:{partial:true}}));s.enqueue(bytes({result}));},
      cancel(){cancelled=true;}
    }),{headers:{'content-type':'application/x-ndjson'}});
  });
  const chapters=[];
  assert.deepEqual(await requestReport('/report',payload,{timeout:700,onFirstChapter:s=>chapters.push(s)}),result);
  assert.equal(cancelled,true);
  assert.deepEqual(chapters,[{partial:true}]);
});

test('annual wait can be stopped without a second report request',async t=>{
  let calls=0;
  const abort=new AbortController();
  t.mock.method(globalThis,'fetch',(_url,{signal})=>new Promise((_,reject)=>{
    calls++;signal.addEventListener('abort',()=>reject(signal.reason),{once:true});
  }));
  const pending=requestReport('/report',payload,{waitSignal:abort.signal});
  abort.abort();
  await assert.rejects(pending,{message:'client_cancelled'});
  assert.equal(calls,1);
});

test('annual terminal errors are not mistaken for a completed reading',async t=>{
  t.mock.method(globalThis,'fetch',async()=>new Response(new ReadableStream({
    start(s){s.enqueue(bytes({code:'provider_timeout'}));}
  }),{headers:{'content-type':'application/x-ndjson'}}));
  await assert.rejects(requestReport('/report',payload,{timeout:700}),{message:'provider_timeout'});
});
