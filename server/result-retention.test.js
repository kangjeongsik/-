import {test} from "node:test";
import assert from "node:assert/strict";
import {spawn} from "node:child_process";
import {once} from "node:events";
import {createServer} from "node:net";
import {mkdtemp,readFile,writeFile} from "node:fs/promises";
import {join} from "node:path";
import {cleanResults,createLocalResultCache,resultExpiry,stampResult} from "./report-sharing.js";

const day=86400000;
const getPort=async()=>{
  const server=createServer();
  await new Promise(resolve=>server.listen(0,"127.0.0.1",resolve));
  const port=server.address().port;
  await new Promise(resolve=>server.close(resolve));
  return port;
};

test("expiry is exact and stable, cache entries cannot outlive it",()=>{
  const createdAt=new Date().toISOString();
  const initial=stampResult({createdAt,viewToken:"t"},30);
  const end=Date.parse(createdAt)+30*day;
  assert.equal(resultExpiry(initial,1),end);
  const rows={initial};
  assert.equal(cleanResults(rows,1,end-1),0);
  assert.equal(cleanResults(rows,1,end),1);
  assert.equal(cleanResults(rows,1,end),0);
  const cache=createLocalResultCache();
  cache.store(initial,1);
  assert.deepEqual(cache.get("t"),initial);
  cache.sweep(end);
  assert.equal(cache.get("t"),null);
});

test("isolated periodic cleanup and HQ retention preserve accounting and live expiry promises",async t=>{
  const root=await mkdtemp(join(".dev41-validation","dev88-test-"));
  const now=Date.now(),validToken="a".repeat(48),oldToken="b".repeat(48);
  const active={type:"face",title:"Sample",createdAt:new Date(now-3*day).toISOString(),viewToken:validToken,
    localPhoto:"data:image/jpeg;base64,DO_NOT_RETAIN",report:{mode:"demo",sections:[{key:"summary",title:"Sample",body:"Text"}]}};
  const expired={...active,createdAt:new Date(now-31*day).toISOString(),viewToken:oldToken};
  const accounting={sales:[{orderId:"fixture",amount:6000,payout:{state:"paid",amount:3000},
    refund:{amount:1000},reportAttempts:[{usage:{estimatedUsd:.01}}]}],aiBudget:{fixture:{cost:100}},leads:{fixture:{commission:70}}};
  for(const [name,data] of Object.entries({...accounting,results:{active,expired}}))
    await writeFile(join(root,name+".json"),JSON.stringify(data));
  const port=await getPort();
  const child=spawn(process.execPath,["server/server.js","--local-reports"],{env:{...process.env,
    PORT:String(port),DATABASE_URL:"",OPENAI_API_KEY:"",FORTUNE_LOCAL_DATA_DIR:root,FORTUNE_ENABLE_RESULT_CLEANUP:"1",
    FORTUNE_OPERATIONS_FIXTURE:"1",FORTUNE_ENABLE_MOCK_PAYMENTS:"0",FORTUNE_SHARE_LISTEN:"0",ADMIN_PIN:"1234",
    FORTUNE_OPERATORS_JSON:JSON.stringify({hq:{role:"hq",token:"fortune-fixture-hq-retention-test-only"},
      owner:{role:"owner",storeId:"default",token:"fortune-fixture-owner-retention-test-only"}})},stdio:"ignore"});
  const exited=once(child,"exit");
  t.after(async()=>{child.kill();await exited;});
  const base="http://127.0.0.1:"+port;
  let ready=false;
  for(let retry=0;retry<30&&!ready;retry++){
    ready=await fetch(base+"/api/health").then(response=>response.ok).catch(()=>false);
    if(!ready)await new Promise(resolve=>setTimeout(resolve,100));
  }
  assert.ok(ready);
  const post=(path,body,cookie="")=>fetch(base+path,{method:"POST",headers:{"Content-Type":"application/json",cookie},body:JSON.stringify(body)});
  const getResult=token=>fetch(base+"/api/public-result/"+token);
  assert.equal((await getResult(oldToken)).status,404);
  assert.equal((await getResult("invalid")).status,404);
  const response=await getResult(validToken);
  assert.equal(response.status,200);
  assert.equal(response.headers.get("cache-control"),"no-store");
  const visible=await response.json();
  assert.equal(Date.parse(visible.expiresAt),Date.parse(active.createdAt)+30*day);
  assert.doesNotMatch(JSON.stringify(visible),/DO_NOT_RETAIN/);
  const login=async token=>{
    const result=await post("/api/operations/login",{credential:token});
    assert.equal(result.status,200);
    return result.headers.get("set-cookie").split(";")[0];
  };
  const hq=await login("fortune-fixture-hq-retention-test-only"),owner=await login("fortune-fixture-owner-retention-test-only");
  assert.equal((await post("/api/operations/retention",{days:1},owner)).status,403);
  assert.deepEqual(await (await post("/api/operations/retention",{},hq)).json(),{days:30});
  assert.equal((await post("/api/operations/retention",{days:0},hq)).status,400);
  assert.deepEqual(await (await post("/api/operations/retention",{days:1},hq)).json(),{ok:true,days:1});
  assert.equal((await (await getResult(validToken)).json()).expiresAt,visible.expiresAt);
  const stored=JSON.parse(await readFile(join(root,"results.json"),"utf8"));
  assert.deepEqual(Object.keys(stored),["active"]);
  assert.doesNotMatch(JSON.stringify(stored),/DO_NOT_RETAIN/);
  const backup=await (await post("/api/admin/export",{pin:"1234"})).json();
  assert.ok(backup.ok);
  assert.equal(backup.results,undefined);
  for(const [name,data] of Object.entries(accounting))
    assert.deepEqual(JSON.parse(await readFile(join(root,name+".json"),"utf8")),data);
});
