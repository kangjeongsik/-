import test from "node:test";
import assert from "node:assert/strict";
import {randomBytes,scryptSync} from "node:crypto";
import {operationsAuth} from "./operations-auth.js";
import {operatorFor} from "./operations.js";

const strong=()=>randomBytes(18).toString("base64url");
const hash=password=>{
  const salt=randomBytes(16);
  return salt.toString("hex")+":"+scryptSync(password,salt,64).toString("hex");
};
const request=(body={},cookie)=>({body,headers:cookie?{cookie}:{},ip:"fixture"});
function response(){
  return {
    status:200,setCookie:null,data:null,
    sendStatus(status){this.status=status;return this;},
    cookie(name,token,options){this.setCookie={header:name+"="+token,options};return this;},
    clearCookie(){return this;},
    json(data){this.data=data;return this;}
  };
}
async function login(auth,body){
  const s=response();
  await auth.login(request(body),s);
  return s;
}
const draft={id:"pc1-test",role:"tester",storeId:"real-store",disabled:false,reset:true};
const stores=["real-store"];

test("a managed tester requires signed-in HQ, changes its first password, and has no store authority",async()=>{
  const hqPassword=strong(),ownerPassword=strong();
  const auth=operationsAuth({
    hq:{role:"hq",passwordHash:hash(hqPassword)},
    owner:{role:"owner",storeId:"real-store",passwordHash:hash(ownerPassword)}
  },{secure:true,fixture:false});
  assert.equal((await auth.save(request(),draft,stores)).status,403);
  const owner=(await login(auth,{username:"owner",password:ownerPassword})).setCookie.header;
  assert.equal((await auth.save(request({},owner),draft,stores)).status,403);
  const hq=(await login(auth,{username:"hq",password:hqPassword})).setCookie.header;
  const made=await auth.save(request({},hq),draft,stores);
  assert.equal(made.status,200);
  assert.match(made.temporaryPassword,/^[\w-]{24}$/u);
  assert.equal((await auth.save(request({},hq),draft,stores)).status,409);
  const first=await login(auth,{username:draft.id,password:made.temporaryPassword});
  assert.deepEqual(first.data,{ok:true});
  assert.deepEqual(await auth.role(request({},first.setCookie.header)),{id:draft.id,role:"tester",mustChange:true});
  assert.equal(first.setCookie.options.secure,true);
  assert.equal(first.setCookie.options.httpOnly,true);
  assert.equal(first.setCookie.options.sameSite,"strict");
  assert.equal(first.setCookie.options.path,"/api/operations");

  const permanent=strong(),changed=response();
  await auth.changePassword(request({currentPassword:made.temporaryPassword,password:permanent},first.setCookie.header),changed);
  assert.deepEqual(changed.data,{ok:true});
  assert.equal(await auth.role(request({},first.setCookie.header)),null);
  const testCookie=changed.setCookie.header;
  assert.equal((await login(auth,{username:draft.id,password:made.temporaryPassword})).status,401);
  assert.deepEqual(await auth.role(request({},testCookie)),{id:draft.id,role:"tester"});
  assert.equal((await auth.save(request({},testCookie),{...draft,role:"hq",existing:true},stores)).status,403);
  assert.equal((await auth.save(request({},testCookie),{...draft,id:"extra-test"},stores)).status,403);
  assert.deepEqual((await auth.list()).find(a=>a.id===draft.id),{
    id:draft.id,role:"tester",storeId:undefined,disabled:false,mustChange:false
  });

  const disabled=await auth.save(request({},hq),{...draft,existing:true,reset:false,disabled:true},stores);
  assert.deepEqual(disabled,{status:200});
  assert.equal(await auth.role(request({},testCookie)),null);
  assert.equal((await login(auth,{username:draft.id,password:permanent})).status,401);
  const reset=await auth.save(request({},hq),{...draft,existing:true},stores);
  assert.equal(reset.status,200);
  assert.notEqual(reset.temporaryPassword,made.temporaryPassword);
  assert.equal((await login(auth,{username:draft.id,password:permanent})).status,401);
  const afterReset=await login(auth,{username:draft.id,password:reset.temporaryPassword});
  assert.deepEqual(await auth.role(request({},afterReset.setCookie.header)),{id:draft.id,role:"tester",mustChange:true});
});

test("bootstrap and legacy fixture tokens cannot authenticate a tester or manage one",async()=>{
  const credential=strong()+strong();
  const testerToken=strong()+strong(),testerPassword=strong();
  const bootstrap={
    fixtureHQ:{role:"hq",token:credential},
    bootstrapTest:{role:"tester",token:testerToken,passwordHash:hash(testerPassword)}
  };
  const auth=operationsAuth(bootstrap,{secure:false,fixture:true});
  assert.equal(operatorFor(bootstrap,testerToken),null);
  assert.equal(await auth.role(request({credential:testerToken})),null);
  assert.equal((await login(auth,{credential:testerToken})).status,401);
  assert.equal((await login(auth,{username:"bootstrapTest",password:testerPassword})).status,401);
  assert.equal((await auth.list()).some(x=>x.id==="bootstrapTest"),false);
  assert.equal((await auth.save(request({credential}),draft,stores)).status,403);
  const legacy=await login(auth,{credential});
  assert.deepEqual(legacy.data,{ok:true});
  assert.equal((await auth.save(request({},legacy.setCookie.header),draft,stores)).status,403);
});
