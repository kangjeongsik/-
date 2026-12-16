import {createHash,randomBytes,scrypt,timingSafeEqual} from "node:crypto";
import {promisify} from "node:util";
import {kioskId} from "../src/product-catalog.js";
import {operatorFor} from "./operations.js";

const derive=promisify(scrypt);
const cookie="fortune_ops", ttl=8*60*60*1000, windowMs=15*60*1000;
const hash=value=>createHash("sha256").update(value).digest("hex");
const encoded=value=>typeof value==="string"&&/^[a-f0-9]{32}:[a-f0-9]{128}$/u.test(value);
const validPassword=value=>typeof value==="string"&&value.length>=12&&value.length<=128;
const lookup=q=>{
  const value=q.headers.cookie?.match(/(?:^|;\s*)fortune_ops=([a-f0-9]{64})(?:;|$)/u)?.[1];
  return value?hash(value):null;
};
const stamp=account=>hash(JSON.stringify([account.passwordHash,account.role,account.storeId,account.revision]));
const operator=(id,row)=>row&&!row.disabled&&(row.role==="owner"?kioskId(row.storeId):["hq","sales","tester"].includes(row.role))?
  {id,role:row.role,...(row.role==="owner"?{storeId:row.storeId}:{}),...(row.mustChange?{mustChange:true}:{})}:null;
const own=(object,key)=>Object.hasOwn(object??{},key)?object[key]:null;
async function makeHash(password){
  const salt=randomBytes(16);
  return salt.toString("hex")+":"+(await derive(password,salt,64)).toString("hex");
}
async function verify(password,stored){
  const [salt,expected]=stored.split(":");
  return timingSafeEqual(await derive(password,Buffer.from(salt,"hex"),64),Buffer.from(expected,"hex"));
}
function memoryStore(){
  const data={};
  let queued=Promise.resolve();
  return {read:async()=>data,change(work){const next=queued.then(()=>work(data));queued=next.catch(()=>{});return next;}};
}
export function operationsAuth(bootstrap,{fixture,secure,store=memoryStore()}){
  const attempts=new Map();
  let pending=0;
  const dummy=randomBytes(16).toString("hex")+":"+randomBytes(64).toString("hex");
  const primaryAccount=id=>{const row=own(bootstrap,id);return row?.role==="tester"?null:row;};
  const account=(data,id)=>own(data.accounts,id)??primaryAccount(id);
  const cookieOptions={httpOnly:true,sameSite:"strict",secure,path:"/api/operations"};
  function fixtureOperator(data,credential){
    if(!fixture)return null;
    const initial=operatorFor(bootstrap,credential);
    return initial&&!own(data.accounts,initial.id)?operator(initial.id,account(data,initial.id)):null;
  }
  function sessionOperator(data,q){
    const session=own(data.sessions,lookup(q)),current=session&&account(data,session.id);
    if(current&&session.expires>Date.now()&&session.stamp===stamp(current))return operator(session.id,current);
    return null;
  }
  function resolve(data,q){return sessionOperator(data,q)??fixtureOperator(data,q.body?.credential);}
  function issue(data,q,id,current,token){
    data.sessions??={};
    const now=Date.now();
    for(const [key,row] of Object.entries(data.sessions))if(row.expires<=now)delete data.sessions[key];
    delete data.sessions[lookup(q)];
    if(Object.keys(data.sessions).length>=5000)return false;
    data.sessions[hash(token)]={id,stamp:stamp(current),expires:now+ttl};
    return true;
  }
  return {
    async login(q,s){
      const now=Date.now(),ip=q.ip;
      for(const [key,row] of attempts)if(row.until<=now)attempts.delete(key);
      const throttle=attempts.get(ip)??{count:0,until:now+windowMs};
      if(throttle.count>=12||pending>=4)return s.sendStatus(429);
      const {username,password,credential}=q.body??{};
      const data=await store.read();
      const legacy=fixtureOperator(data,credential);
      const id=legacy?.id??kioskId(username),current=account(data,id);
      let valid=Boolean(legacy);
      if(!valid&&typeof password==="string"&&password.length<=256&&password&&id&&pending<4){
        pending++;
        try{valid=await verify(password,encoded(current?.passwordHash)?current.passwordHash:dummy)&&encoded(current?.passwordHash)&&Boolean(operator(id,current));}
        finally{pending--;}
      }
      if(!valid){
        const recent=attempts.get(ip)??throttle;
        recent.count++;attempts.set(ip,recent);return s.sendStatus(401);
      }
      const token=randomBytes(32).toString("hex");
      const issued=await store.change(latest=>{
        const fresh=account(latest,id);
        return fresh&&stamp(fresh)===stamp(current)&&operator(id,fresh)&&issue(latest,q,id,fresh,token);
      });
      if(!issued)return s.sendStatus(409);
      s.cookie(cookie,token,{...cookieOptions,maxAge:ttl});s.json({ok:true});
    },
    async logout(q,s){
      const key=lookup(q);
      if(key)await store.change(data=>{if(data.sessions)delete data.sessions[key];});
      s.clearCookie(cookie,cookieOptions);s.json({ok:true});
    },
    async role(q){return resolve(await store.read(),q);},
    async list(){
      const data=await store.read();
      return Object.keys({...bootstrap,...data.accounts}).flatMap(id=>{
        const row=account(data,id);
        return kioskId(id)&&row?.role?
        [{id,role:row.role,storeId:row.storeId,disabled:row.disabled===true,mustChange:row.mustChange===true}]:[];
      });
    },
    async save(q,input,stores){
      const id=kioskId(input?.id),{role,storeId,disabled,reset,existing=false}=input??{};
      if(!id||!["hq","owner","sales","tester"].includes(role)||role==="owner"&&!stores.includes(storeId)||
        typeof disabled!=="boolean"||typeof reset!=="boolean")return {status:400};
      const temporaryPassword=reset?randomBytes(18).toString("base64url"):null;
      const passwordHash=reset?await makeHash(temporaryPassword):null;
      return store.change(data=>{
        const actor=resolve(data,q);
        if(actor?.role!=="hq"||actor.mustChange||actor.id===id)return {status:403};
        const previous=account(data,id);
        // A tester is a managed account. Legacy fixture credentials alone cannot manage one.
        if(role==="tester"||previous?.role==="tester"){
          const signedIn=sessionOperator(data,q);
          if(signedIn?.id!==actor.id||!encoded(account(data,actor.id)?.passwordHash))return {status:403};
        }
        if(Boolean(previous)!==existing)return {status:409};
        if(!previous&&!reset)return {status:400};
        data.accounts??={};
        data.accounts[id]={role,...(role==="owner"?{storeId}:{}),disabled,
          passwordHash:passwordHash??previous?.passwordHash,mustChange:reset||previous?.mustChange===true,
          revision:randomBytes(16).toString("hex")};
        return {status:200,...(temporaryPassword?{temporaryPassword}:{})};
      });
    },
    async changePassword(q,s){
      const {currentPassword,password}=q.body??{},data=await store.read();
      const key=lookup(q),actor=key&&resolve(data,q),current=actor&&account(data,actor.id);
      if(!current)return s.sendStatus(401);
      if(!validPassword(password)||typeof currentPassword!=="string"||currentPassword.length>256||currentPassword===password)return s.sendStatus(400);
      if(pending>=4)return s.sendStatus(429);
      const ip=q.ip,now=Date.now(),recent=attempts.get(ip);
      const throttle=recent&&recent.until>now?recent:{count:0,until:now+windowMs};
      if(throttle.count>=12)return s.sendStatus(429);
      if(!encoded(current.passwordHash))return s.sendStatus(401);
      pending++;
      let passwordHash;
      try{
        if(!await verify(currentPassword,current.passwordHash)){
          throttle.count++;attempts.set(ip,throttle);return s.sendStatus(401);
        }
        passwordHash=await makeHash(password);
      }finally{pending--;}
      const token=randomBytes(32).toString("hex");
      const issued=await store.change(latest=>{
        const active=resolve(latest,q),fresh=active&&account(latest,active.id);
        if(active?.id!==actor.id||stamp(fresh)!==stamp(current))return false;
        const updated={role:fresh.role,storeId:fresh.storeId,passwordHash,mustChange:false,revision:randomBytes(16).toString("hex")};
        latest.accounts??={};latest.accounts[actor.id]=updated;
        return issue(latest,q,actor.id,updated,token);
      });
      if(!issued)return s.sendStatus(409);
      s.cookie(cookie,token,{...cookieOptions,maxAge:ttl});s.json({ok:true});
    }
  };
}
