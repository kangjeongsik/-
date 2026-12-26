import {products} from "./product-catalog.js";
const storageKey="fortune.pendingOrder.v1";

export function readKioskOrder(){
  try{
    const order=JSON.parse(localStorage.getItem(storageKey));
    if(!order||!/^K[0-9]{8,24}$/.test(order.id)||!/^[a-f0-9]{64}$/.test(order.proof)||
      !products.some(product=>product.key===order.kind)||!Number.isSafeInteger(order.amount)||order.amount<=0)return null;
    return order;
  }catch{return null;}
}

export function writeKioskOrder(order){
  if(order)localStorage.setItem(storageKey,JSON.stringify(order));
  else localStorage.removeItem(storageKey);
}

// Reserve fresh receipts under the same-origin browser lock. Never hold the lock
// across terminal/network confirmation; the persisted receipt blocks later tabs.
// Existing recovery needs no lock because it is status-only. Unsupported browser
// locks fail closed for new charges; separate devices/profiles are not synchronized.
const sameReceipt=(a,b)=>Boolean(a&&b&&a.id===b.id&&a.proof===b.proof&&a.kind===b.kind&&a.amount===b.amount);
export async function claimKioskOrder(order,expected=null,locks=globalThis.navigator?.locks){
  if(expected)return sameReceipt(readKioskOrder(),expected)&&sameReceipt(order,expected);
  if(typeof locks?.request!=="function")throw Error("receipt_lock_unavailable");
  return locks.request(storageKey,{mode:"exclusive",ifAvailable:true},lock=>{
    if(!lock)return false;
    // A malformed/unknown stored value is not permission to start a new charge.
    if(localStorage.getItem(storageKey)!==null)return false;
    writeKioskOrder(order);
    return sameReceipt(readKioskOrder(),order);
  });
}

// Only the matching local receipt may be removed by its ending/closed session.
// Return the latest retained receipt; never delete a replacement guest receipt.
export async function clearKioskOrderIfOwned(expected,locks=globalThis.navigator?.locks){
  // Same storage lock as fresh reservation; unavailable/busy means retain, never clear.
  if(typeof locks?.request!=="function")return readKioskOrder();
  try{return await locks.request(storageKey,{mode:"exclusive",ifAvailable:true},lock=>{
    const pending=readKioskOrder();
    if(!lock||!sameReceipt(pending,expected))return pending;
    try{writeKioskOrder(null);return null;}catch{return pending;}
  });}catch{return readKioskOrder();}
}
export function createKioskOrder(kind,amount){
  const entropy=crypto.getRandomValues(new Uint8Array(36));
  const proof=Array.from(entropy.subarray(4),byte=>byte.toString(16).padStart(2,"0")).join("");
  const suffix=String(new DataView(entropy.buffer).getUint32(0)).padStart(10,"0");
  return {id:`K${Date.now()}${suffix}`,kind,amount,proof};
}

export async function checkKioskPayment(origin,order,{recovering,send=fetch}){
  const response=await send(origin+"/api/payment/"+(recovering?"status":"confirm"),{
    method:"POST",headers:{"Content-Type":"application/json"},signal:AbortSignal.timeout(15000),
    body:JSON.stringify({orderId:order.id,amount:order.amount,productKey:order.kind,reportProof:order.proof})
  });
  const data=await response.json().catch(()=>null);
  const status=data?.status;
  if(response.ok&&status==="PAID"&&(recovering||data.ok===true&&data.orderId===order.id&&data.amount===order.amount))return {status,reused:recovering||data.reused===true};
  const closed=status==="CLOSED"&&(recovering?response.ok:response.status===409);
  const refused=!recovering&&response.status===({
    NOT_CONFIGURED:503,VOICE_NOT_READY:503,AI_NOT_READY:503,SALE_UNAVAILABLE:403,PRICE_CHANGED:400,TEST_NOT_ALLOWED:403
  })[status];
  return {status:closed?"CLOSED":refused?"REFUSED":"UNCONFIRMED",message:refused||closed?data.message:undefined};
}
