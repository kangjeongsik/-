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

// Only the matching local receipt may be removed by its ending/closed session.
// Return the latest retained receipt; never delete a replacement guest receipt.
export function clearKioskOrderIfOwned(expected){
  const pending=readKioskOrder();
  if(!pending||!expected||pending.id!==expected.id||pending.proof!==expected.proof||
    pending.kind!==expected.kind||pending.amount!==expected.amount)return pending;
  try{writeKioskOrder(null);return null;}catch{return pending;}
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
  if(response.ok&&status==="PAID"&&(recovering||data.ok===true))return {status,reused:recovering||data.reused===true};
  const closed=status==="CLOSED"&&(recovering?response.ok:response.status===409);
  const refused=!recovering&&response.status===({
    NOT_CONFIGURED:503,VOICE_NOT_READY:503,SALE_UNAVAILABLE:403,PRICE_CHANGED:400,TEST_NOT_ALLOWED:403
  })[status];
  return {status:closed?"CLOSED":refused?"REFUSED":"UNCONFIRMED",message:refused||closed?data.message:undefined};
}
