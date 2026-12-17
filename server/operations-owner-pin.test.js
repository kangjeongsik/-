import test from "node:test";
import assert from "node:assert/strict";
import {randomBytes,scryptSync} from "node:crypto";
import {operationsAuth} from "./operations-auth.js";

const password=randomBytes(18).toString("base64url");
const salt=randomBytes(16);
const passwordHash=salt.toString("hex")+":"+scryptSync(password,salt,64).toString("hex");
const req=(body={},cookie="",ip="local")=>({body,headers:{cookie},ip});
const response=()=>({
  code:200,data:null,cookies:{},cleared:[],
  sendStatus(code){this.code=code;return this;},
  status(code){this.code=code;return this;},
  json(data){this.data=data;return this;},
  cookie(name,value,options){this.cookies[name]={value:name+"="+value,options};return this;},
  clearCookie(name){this.cleared.push(name);return this;}
});
const invoke=async(auth,method,q)=>{const s=response();await auth[method](q,s);return s;};
const setup=()=>operationsAuth({hq:{role:"hq",passwordHash}},{secure:true,fixture:false,ownerDevicePin:true});
const hq=async(auth)=>(await invoke(auth,"login",req({username:"hq",password}))).cookies.fortune_ops.value;
const owner="sajutaro001",pin="5068",make={id:owner,role:"owner",storeId:"kiosk-1",disabled:false,reset:true};
const stores=["kiosk-1","kiosk-2"];
const finish=(auth,d,p=pin,confirmation=p)=>invoke(auth,"finishOwnerEnrollment",req({id:owner,pin:p,confirmation},d));
const ownerLogin=(auth,password,cookie,ip)=>invoke(auth,"login",req({username:owner,password},cookie,ip));

test("owner enrollment needs HQ, has no default PIN, and restricts login and session to the enrolled kiosk",async()=>{
  const auth=setup(),head=await hq(auth);
  assert.deepEqual(await auth.save(req({},head),make,stores),{status:200});
  assert.equal((await ownerLogin(auth,"1234")).code,401);
  assert.equal((await invoke(auth,"enrollOwner",req({id:owner,pin,confirmation:pin}))).code,403);
  const armed=await invoke(auth,"enrollOwner",req({id:owner},head));
  assert.deepEqual(armed.data,{ok:true});
  assert.equal(await auth.role(req({},head)),null);
  const boot=armed.cookies.fortune_owner_kiosk.value;
  assert.equal((await finish(auth,boot)).code,403);
  assert.equal((await ownerLogin(auth,"1234")).code,401);
  const first=await ownerLogin(auth,"1234",boot);
  assert.deepEqual(first.data,{pinSetupRequired:true});
  assert.equal(first.cookies.fortune_ops,undefined);
  assert.equal(await auth.role(req({},boot)),null);
  assert.equal((await finish(auth,boot,"1234")).code,400);
  assert.equal((await finish(auth,boot,pin,"6079")).code,400);
  const paired=await finish(auth,boot);
  assert.deepEqual(paired.data,{ok:true});
  const device=paired.cookies.fortune_owner_kiosk;
  assert.equal((await ownerLogin(auth,"1234",device.value)).code,401);
  assert.equal(device.options.secure,true);
  assert.equal(device.options.httpOnly,true);
  assert.equal(device.options.sameSite,"strict");
  assert.equal((await ownerLogin(auth,pin,"")).code,401);
  assert.equal((await ownerLogin(auth,pin,"fortune_owner_kiosk="+"a".repeat(64))).code,401);
  const {fortune_ops:session}=(await ownerLogin(auth,pin,device.value)).cookies;
  assert.equal(session.options.maxAge,300000);
  assert.equal(await auth.role(req({},session.value)),null);
  const both=session.value+"; "+device.value;
  assert.deepEqual(await auth.role(req({},both)),{id:owner,role:"owner",storeId:"kiosk-1"});
  assert.equal((await auth.save(req({},both),{...make,id:"sajutaro002"},stores)).status,403);
  assert.equal((await invoke(auth,"changePassword",req({currentPassword:pin,password:"another-long-password"},both))).code,403);
  const resetHQ=await hq(auth);
  assert.equal((await invoke(auth,"enrollOwner",req({id:owner,pin,confirmation:pin},resetHQ))).code,409);
  assert.deepEqual(await auth.save(req({},resetHQ),{...make,existing:true},stores),{status:200});
  assert.equal(await auth.role(req({},both)),null);
  assert.equal((await ownerLogin(auth,pin,device.value)).code,401);
  const staged=await invoke(auth,"enrollOwner",req({id:owner},resetHQ));
  const newDevice=staged.cookies.fortune_owner_kiosk.value;
  assert.equal((await ownerLogin(auth,"1234",device.value)).code,401);
  assert.deepEqual((await ownerLogin(auth,"1234",newDevice)).data,{pinSetupRequired:true});
  const repaired=await finish(auth,newDevice,"8492");
  assert.equal(repaired.code,200);
  assert.equal((await ownerLogin(auth,"8492",device.value)).code,401);
  assert.equal((await ownerLogin(auth,"8492",repaired.cookies.fortune_owner_kiosk.value)).code,200);
});

test("five failed kiosk PIN attempts lock the account across IP addresses; HQ reset unlocks enrollment",async()=>{
  const auth=setup(),head=await hq(auth);
  await auth.save(req({},head),make,stores);
  const paired=await invoke(auth,"enrollOwner",req({id:owner,pin,confirmation:pin},head));
  const device=paired.cookies.fortune_owner_kiosk.value;
  await ownerLogin(auth,"1234",device);
  assert.equal((await finish(auth,device)).code,200);
  for(let i=0;i<5;i++)assert.equal((await ownerLogin(auth,"8805",device,"attempt-"+i)).code,401);
  assert.equal((await ownerLogin(auth,pin,device,"next-ip")).code,429);
  const second=await hq(auth);
  await auth.save(req({},second),{...make,existing:true},stores);
  const repaired=await invoke(auth,"enrollOwner",req({id:owner,pin,confirmation:pin},second));
  const next=repaired.cookies.fortune_owner_kiosk.value;
  assert.deepEqual((await ownerLogin(auth,"1234",next)).data,{pinSetupRequired:true});
  assert.equal((await finish(auth,next)).code,200);
});

test("kiosk cannot silently switch to another account; HQ still works remotely",async()=>{
  const auth=setup(),head=await hq(auth);
  await auth.save(req({},head),make,stores);
  await auth.save(req({},head),{...make,id:"sajutaro002",storeId:"kiosk-2"},stores);
  const paired=await invoke(auth,"enrollOwner",req({id:owner,pin,confirmation:pin},head));
  const h=await hq(auth),d=paired.cookies.fortune_owner_kiosk.value;
  assert.equal((await invoke(auth,"enrollOwner",req({id:"sajutaro002",pin,confirmation:pin},h+"; "+d))).code,409);
  assert.equal((await auth.role(req({},h))).role,"hq");
});

test("enrollment rollout OFF preserves legacy owner sessions and never makes 1234 usable",async()=>{
  const legacy={hq:{role:"hq",passwordHash},[owner]:{role:"owner",storeId:"kiosk-1",passwordHash}};
  const opts={secure:true,fixture:false,ownerDevicePin:false};
  const state={};
  const store={read:async()=>state,change:async work=>work(state)};
  const auth=operationsAuth(legacy,{...opts,store});
  const accepted=await ownerLogin(auth,password);
  assert.equal(accepted.data.ok,true);
  const cookie=accepted.cookies.fortune_ops.value;
  assert.deepEqual(await operationsAuth(legacy,{...opts,store}).role(req({},cookie)),{id:owner,role:"owner",storeId:"kiosk-1"});
  assert.equal((await ownerLogin(auth,"1234")).code,401);
  const head=await hq(auth);
  assert.equal((await invoke(auth,"enrollOwner",req({id:owner},head))).code,404);
  assert.equal((await finish(auth,head)).code,404);
});

test("freezing new enrollment never removes an already paired owner's token and PIN requirements",async()=>{
  const opts={secure:true,fixture:false};
  const state={},store={read:async()=>state,change:async work=>work(state)};
  const bootstrap={hq:{role:"hq",passwordHash}};
  const on=operationsAuth(bootstrap,{...opts,ownerDevicePin:true,store});
  const head=await hq(on);
  assert.equal((await on.save(req({},head),make,stores)).status,200);
  const armed=await invoke(on,"enrollOwner",req({id:owner},head));
  const device=armed.cookies.fortune_owner_kiosk.value;
  assert.equal((await ownerLogin(on,"1234",device)).data.pinSetupRequired,true);
  assert.equal((await finish(on,device)).data.ok,true);
  const off=operationsAuth(bootstrap,{...opts,ownerDevicePin:false,store});
  assert.equal((await ownerLogin(off,pin)).code,401);
  const session=(await ownerLogin(off,pin,device)).cookies.fortune_ops;
  assert.equal(session.options.maxAge,300000);
  assert.equal(await off.role(req({},session.value)),null);
  assert.deepEqual(await off.role(req({},session.value+"; "+device)),{id:owner,role:"owner",storeId:"kiosk-1"});
  const ownerHash=state.accounts[owner].deviceHash;
  const remoteHQ=await hq(off);
  assert.equal((await off.save(req({},remoteHQ),{...make,existing:true},stores)).status,409);
  assert.equal(state.accounts[owner].deviceHash,ownerHash);
});
