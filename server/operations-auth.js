import {createHash,randomBytes,scrypt,timingSafeEqual} from "node:crypto";
import {promisify} from "node:util";
import {kioskId} from "../src/product-catalog.js";
import {operatorFor} from "./operations.js";

const derive=promisify(scrypt);
const cookie="fortune_ops", ttl=8*60*60*1000, windowMs=15*60*1000;
const hash=value=>createHash("sha256").update(value).digest("hex");
const encoded=value=>typeof value==="string"&&/^[a-f0-9]{32}:[a-f0-9]{128}$/u.test(value);
const deviceCookie="fortune_owner_kiosk", ownerTtl=5*60*1000, enrollmentTtl=5*60*1000, deviceTtl=365*24*60*60*1000;
const validPin=value=>typeof value==="string"&&/^[0-9]{4,12}$/u.test(value)&&!(/^(.)\1+$/u.test(value)||"012345678901".includes(value)||"987654321098".includes(value));
const deviceToken=q=>q.headers.cookie?.match(/(?:^|;\s*)fortune_owner_kiosk=([a-f0-9]{64})(?:;|$)/u)?.[1];
const deviceMatches=(q,row)=>Boolean(deviceToken(q)&&row?.deviceHash===hash(deviceToken(q)));
const pendingDevice=(q,row)=>Boolean(deviceToken(q)&&row?.pendingUntil>Date.now()&&row.pendingDeviceHash===hash(deviceToken(q)));
const pinMaterial=(q,pin)=>deviceToken(q)+":"+pin;
const validPassword=value=>typeof value==="string"&&value.length>=12&&value.length<=128;
const lookup=q=>{
  const value=q.headers.cookie?.match(/(?:^|;\s*)fortune_ops=([a-f0-9]{64})(?:;|$)/u)?.[1];
  return value?hash(value):null;
};
const stamp=account=>hash(JSON.stringify([account.passwordHash,account.role,account.storeId,account.revision,...(account.deviceHash?[account.deviceHash]:[])]));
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
export function operationsAuth(bootstrap,{fixture,secure,ownerDevicePin=false,store=memoryStore()}){
  const attempts=new Map();
  let pending=0;
  const dummy=randomBytes(16).toString("hex")+":"+randomBytes(64).toString("hex");
  const primaryAccount=id=>{const row=own(bootstrap,id);return row?.role==="tester"?null:row;};
  const account=(data,id)=>own(data.accounts,id)??primaryAccount(id);
  const cookieOptions={httpOnly:true,sameSite:"strict",secure,path:"/api/operations"};
  function fixtureOperator(data,credential){
    if(!fixture)return null;
    const initial=operatorFor(bootstrap,credential);
    return initial&&!(ownerDevicePin&&initial.role==="owner")&&!own(data.accounts,initial.id)?operator(initial.id,account(data,initial.id)):null;
  }
  const needsOwnerDevice=row=>row?.role==="owner"&&(ownerDevicePin||Boolean(row.deviceHash));
  function sessionOperator(data,q){
    const session=own(data.sessions,lookup(q)),current=session&&account(data,session.id);
    if(current&&(!needsOwnerDevice(current)||deviceMatches(q,current))&&session.expires>Date.now()&&session.stamp===stamp(current))return operator(session.id,current);
    return null;
  }
  function resolve(data,q){return sessionOperator(data,q)??fixtureOperator(data,q.body?.credential);}
  const sessionTtl=current=>needsOwnerDevice(current)?ownerTtl:ttl;
  function issue(data,q,id,current,token){
    data.sessions??={};
    const now=Date.now();
    for(const [key,row] of Object.entries(data.sessions))if(row.expires<=now)delete data.sessions[key];
    delete data.sessions[lookup(q)];
    if(Object.keys(data.sessions).length>=5000)return false;
    data.sessions[hash(token)]={id,stamp:stamp(current),expires:now+sessionTtl(current)};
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
      const kioskOwner=needsOwnerDevice(current);
      if(ownerDevicePin&&kioskOwner&&password==="1234"&&operator(id,current)&&!current.deviceHash&&pendingDevice(q,current)){
        const started=await store.change(latest=>{
          const fresh=account(latest,id);
          if(!fresh||fresh.disabled||fresh.deviceHash||!pendingDevice(q,fresh))return false;
          fresh.pendingStarted=true;
          return true;
        });
        if(started)return s.json({pinSetupRequired:true});
      }
      let valid=Boolean(legacy);
      if(kioskOwner&&operator(id,current)&&encoded(current.passwordHash)&&deviceMatches(q,current)&&typeof password==="string"&&/^[0-9]{4,12}$/u.test(password)&&pending<4){
        const allowed=await store.change(latest=>{
          const fresh=account(latest,id);
          if(!fresh||stamp(fresh)!==stamp(current)||!deviceMatches(q,fresh))return false;
          latest.ownerAttempts??={};
          const old=own(latest.ownerAttempts,id),entry=old?.until>now?old:{count:0,until:now+windowMs};
          if(entry.count>=5)return false;
          latest.ownerAttempts[id]={...entry,count:entry.count+1};
          return true;
        });
        if(!allowed)return s.sendStatus(429);
        if(pending>=4)return s.sendStatus(429);
        pending++;
        try{valid=await verify(pinMaterial(q,password),current.passwordHash);}
        finally{pending--;}
      }else if(!valid&&!kioskOwner&&typeof password==="string"&&password.length<=256&&password&&id&&pending<4){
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
        if(!fresh||stamp(fresh)!==stamp(current)||!operator(id,fresh)||!issue(latest,q,id,fresh,token))return false;
        if(kioskOwner&&latest.ownerAttempts)delete latest.ownerAttempts[id];
        return true;
      });
      if(!issued)return s.sendStatus(409);
      s.cookie(cookie,token,{...cookieOptions,maxAge:sessionTtl(current)});s.json({ok:true});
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
        [{id,role:row.role,storeId:row.storeId,disabled:row.disabled===true,mustChange:row.mustChange===true,...(ownerDevicePin&&row.role==="owner"?{deviceRegistered:Boolean(row.deviceHash)}:{})}]:[];
      });
    },
    async save(q,input,stores){
      const id=kioskId(input?.id),{role,storeId,disabled,reset,existing=false}=input??{};
      if(!id||!["hq","owner","sales","tester"].includes(role)||role==="owner"&&!stores.includes(storeId)||
        typeof disabled!=="boolean"||typeof reset!=="boolean")return {status:400};
      const temporaryPassword=reset&&!(ownerDevicePin&&role==="owner")?randomBytes(18).toString("base64url"):null;
      const passwordHash=temporaryPassword?await makeHash(temporaryPassword):null;
      return store.change(data=>{
        const actor=resolve(data,q);
        if(actor?.role!=="hq"||actor.mustChange||actor.id===id)return {status:403};
        const previous=account(data,id);
        // A tester is a managed account. Legacy fixture credentials alone cannot manage one.
        if(role==="tester"||previous?.role==="tester"){
          const signedIn=sessionOperator(data,q);
          if(signedIn?.id!==actor.id||!encoded(account(data,actor.id)?.passwordHash))return {status:403};
        }
        if(previous?.role==="owner"&&previous.deviceHash&&!ownerDevicePin)return {status:409};
        if(Boolean(previous)!==existing)return {status:409};
        if(!previous&&!reset)return {status:400};
        if(previous&&previous.role!==role&&!reset)return {status:400};
        data.accounts??={};
        if(ownerDevicePin&&role==="owner"){
          const keep=previous?.role==="owner"&&previous.storeId===storeId&&!reset;
          data.accounts[id]={role,storeId,disabled,deviceHash:keep?previous.deviceHash:undefined,
            passwordHash:keep?previous.passwordHash:undefined,mustChange:false,revision:randomBytes(16).toString("hex")};
          if(!keep&&data.ownerAttempts)delete data.ownerAttempts[id];
          return {status:200};
        }
        data.accounts[id]={role,...(role==="owner"?{storeId}:{}),disabled,
          passwordHash:passwordHash??previous?.passwordHash,mustChange:reset||previous?.mustChange===true,
          revision:randomBytes(16).toString("hex")};
        return {status:200,...(temporaryPassword?{temporaryPassword}:{})};
      });
    },
    async enrollOwner(q,s){
      if(!ownerDevicePin)return s.sendStatus(404);
      const id=kioskId(q.body?.id);
      if(!id)return s.sendStatus(400);
      const token=randomBytes(32).toString("hex");
      const status=await store.change(data=>{
        const hq=sessionOperator(data,q),target=account(data,id);
        if(hq?.role!=="hq"||hq.mustChange)return 403;
        if(target?.role!=="owner"||target.disabled||target.deviceHash)return 409;
        if(deviceToken(q)&&Object.entries(data.accounts??{}).some(([other,row])=>row.role==="owner"&&
          (deviceMatches(q,row)||other!==id&&pendingDevice(q,row))))return 409;
        data.accounts??={};
        data.accounts[id]={...target,passwordHash:undefined,pendingDeviceHash:hash(token),
          pendingUntil:Date.now()+enrollmentTtl,pendingStarted:false,mustChange:false,revision:randomBytes(16).toString("hex")};
        delete data.sessions[lookup(q)];
        return 200;
      });
      if(status!==200)return s.status(status).json({error:status===403?"본사 로그인이 필요합니다.":"이미 등록된 계정이나 브라우저입니다. 필요하면 먼저 등록을 해제해 주세요."});
      s.clearCookie(cookie,cookieOptions);
      s.cookie(deviceCookie,token,{...cookieOptions,maxAge:enrollmentTtl});
      return s.json({ok:true});
    },
    async finishOwnerEnrollment(q,s){
      if(!ownerDevicePin)return s.sendStatus(404);
      const id=kioskId(q.body?.id),{pin,confirmation}=q.body??{};
      if(!id||!validPin(pin)||pin!==confirmation)return s.status(400).json({error:"같은 PIN을 두 번 입력해 주세요. 숫자 4~12자리이며 연속·반복 숫자는 사용할 수 없습니다."});
      const current=account(await store.read(),id);
      const canFinish=row=>row?.role==="owner"&&!row.disabled&&!row.deviceHash&&row.pendingStarted&&pendingDevice(q,row);
      if(!canFinish(current))return s.status(403).json({error:"설치 등록 시간이 지났거나 등록되지 않은 기기입니다. 본사에서 다시 등록을 시작해 주세요."});
      if(pending>=4)return s.sendStatus(429);
      pending++;
      let passwordHash;
      try{passwordHash=await makeHash(pinMaterial(q,pin));}finally{pending--;}
      const sessionToken=randomBytes(32).toString("hex");
      const ok=await store.change(data=>{
        const fresh=account(data,id);
        if(!canFinish(fresh)||fresh.revision!==current.revision)return false;
        const updated={role:"owner",storeId:fresh.storeId,disabled:false,
          passwordHash,deviceHash:hash(deviceToken(q)),mustChange:false,revision:randomBytes(16).toString("hex")};
        if(!issue(data,q,id,updated,sessionToken))return false;
        data.accounts[id]=updated;
        if(data.ownerAttempts)delete data.ownerAttempts[id];
        return true;
      });
      if(!ok)return s.status(409).json({error:"설치 등록 상태가 바뀌었습니다. 본사에서 확인해 주세요."});
      s.cookie(deviceCookie,deviceToken(q),{...cookieOptions,maxAge:deviceTtl});
      s.cookie(cookie,sessionToken,{...cookieOptions,maxAge:ownerTtl});
      return s.json({ok:true});
    },
    async changePassword(q,s){
      const {currentPassword,password}=q.body??{},data=await store.read();
      const key=lookup(q),actor=key&&resolve(data,q),current=actor&&account(data,actor.id);
      if(!current)return s.sendStatus(401);
      if(needsOwnerDevice(current))return s.sendStatus(403);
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
      s.cookie(cookie,token,{...cookieOptions,maxAge:sessionTtl(current)});s.json({ok:true});
    }
  };
}
