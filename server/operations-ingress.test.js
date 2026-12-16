import assert from "node:assert/strict";
import test from "node:test";
import {operationsTransport,renderIngressVerifier} from "./operations-ingress.js";
const ip="10.29.195.121", dns="10-29-195-121.proxy-new.default.svc.cluster.local", host="saju-tarot-kiosk.onrender.com";
const pinned=new Set(["10.27.91.62"]);
const env={RENDER:"true",RENDER_EXTERNAL_HOSTNAME:host};
test("Render verifies the actual rotated peer via reverse and forward cluster DNS",async()=>{
 let n=0;
 const verify=renderIngressVerifier({reverse:async x=>{assert.equal(x,ip);n++;return [dns];},forward:async name=>{assert.equal(name,dns+".");return [ip];}});
 assert.equal(await operationsTransport({peer:"::ffff:"+ip,scheme:"https",host,env,pinned,verify}),true);
 assert.equal(await operationsTransport({peer:ip,scheme:"https",host,env,pinned,verify}),true);
 assert.equal(n,1);
});
test("fails closed on missing pin opt-in, wrong host, plain or malformed scheme",async()=>{
 const verify=()=>{throw Error("must not check");};
 for(const patch of [{pinned:new Set()},{host:"bad.test"},{scheme:"http"},{scheme:"https, http"},{scheme:undefined}]){
  assert.equal(await operationsTransport({peer:ip,scheme:"https",host,env,pinned,verify,...patch}),false);
 }
});
test("caller-controlled private address or old pin must not bypass platform DNS identity",async()=>{
 let n=0;
 const verify=renderIngressVerifier({reverse:async()=>["attacker.example",dns+".other"],forward:async()=>{n++;return [ip];}});
 assert.equal(await verify(ip),false);
 assert.equal(await verify("127.0.0.1"),false);
 assert.equal(await verify("1.2.3.4"),false);
 assert.equal(await operationsTransport({peer:[...pinned][0],scheme:"https",host,env,pinned,verify}),false);
 assert.equal(n,0);
});
test("wrong forward result and DNS failure are denied; other deployments retain the existing exact allowlist",async()=>{
 const verify=renderIngressVerifier({reverse:async()=>[dns],forward:async()=>["10.29.195.122"]});
 assert.equal(await verify(ip),false);
 const down=renderIngressVerifier({reverse:async()=>{throw Error("unavailable");}});
 assert.equal(await down(ip),false);
 assert.equal(await operationsTransport({peer:"::ffff:10.27.91.62",scheme:"https",host,env:{},pinned,verify}),true);
 assert.equal(await operationsTransport({peer:ip,scheme:"https",host,env:{},pinned,verify}),false);
 assert.equal(await operationsTransport({secure:true,pinned:new Set()}),true);
});
