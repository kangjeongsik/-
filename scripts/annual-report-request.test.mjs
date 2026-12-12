
import test from 'node:test';
import assert from 'node:assert/strict';
import {requestReport,resumeReport} from '../src/report-request.js';
import {annualJourneyReady} from '../src/annual-theater.js';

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

test('partial terminal payload is not accepted as a saved complete report',async t=>{
  t.mock.method(globalThis,'fetch',async()=>Response.json({...result,partial:true}));
  await assert.rejects(requestReport('/report',payload),{message:'invalid_response'});
});

test('annual must have all 12 months and all chapters before the theater can start',()=>{
  const keys=['summary','spring','summer','autumn','winter','closing','wealth','career','love',...Array.from({length:12},(_,i)=>'month'+(i+1))];
  const sections=keys.map(key=>({key,title:key,body:'Ready.'}));
  const complete={...result,annualYear:2027,report:{...result.report,sections}};
  assert.equal(annualJourneyReady(complete),true);
  assert.equal(annualJourneyReady({...complete,partial:true}),false);
  assert.equal(annualJourneyReady({...complete,failed:true}),false);
  assert.equal(annualJourneyReady({...complete,report:{...complete.report,sections:sections.filter(s=>s.key!=='month5')}}),false);
  assert.equal(annualJourneyReady({...complete,report:{...complete.report,sections:sections.filter(s=>s.key!=='love')}}),false);
});

test('retry polls running receipt without generating again when saved result arrives',async t=>{
  const calls=[];
  t.mock.method(globalThis,'fetch',async(_url,request)=>{
    calls.push(JSON.parse(request.body));
    if(calls.length<3)return Response.json({code:'reading_in_progress'},{status:409});
    return Response.json(result);
  });
  assert.deepEqual(await resumeReport('/report',{...payload,input:{example:true}},{checkFirst:true,pollMs:1}),result);
  assert.equal(calls.length,3);
  assert.ok(calls.every(call=>call.orderId===payload.orderId&&call.input===undefined));
});

test('unfinished receipt starts one resume with the same receipt after lookup',async t=>{
  const calls=[];
  t.mock.method(globalThis,'fetch',async(_url,request)=>{
    calls.push(JSON.parse(request.body));
    if(calls.length===1)return Response.json({code:'report_not_ready'},{status:404});
    return Response.json(result);
  });
  const input={example:true};
  await resumeReport('/report',{...payload,input},{checkFirst:true,pollMs:1});
  assert.deepEqual(calls,[payload,{...payload,input}]);
});

test('cancel while checking busy receipt does not send another request',async t=>{
  const abort=new AbortController();let count=0;
  t.mock.method(globalThis,'fetch',async()=>{
    count++;
    setTimeout(()=>abort.abort(),5);
    return Response.json({code:'reading_in_progress'},{status:409});
  });
  await assert.rejects(resumeReport('/report',payload,{checkFirst:true,waitSignal:abort.signal,pollMs:50}),{message:'client_cancelled'});
  assert.equal(count,1);
});
