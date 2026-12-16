import {Resolver} from "node:dns/promises";
import {isIP} from "node:net";

const resolver=new Resolver({timeout:900,tries:1});
const canonical="saju-tarot-kiosk.onrender.com";

// The dedicated Render Cluster DNS namespace is checked both ways. Do not
// trust private ranges or caller-supplied proxy or client-IP headers.
export function renderIngressVerifier({reverse=resolver.reverse.bind(resolver),
  forward=resolver.resolve4.bind(resolver),now=Date.now}={}){
  const cache=new Map();
  return async socketAddress=>{
    const ip=socketAddress?.replace(/^::ffff:/u,"");
    if(isIP(ip)!==4||!ip.startsWith("10."))return false;
    const name=ip.replaceAll(".","-")+".proxy-new.default.svc.cluster.local";
    const previous=cache.get(ip);
    if(previous&&previous.until>now())return previous.answer;
    for(const [k,v] of cache)if(v.until<=now())cache.delete(k);
    if(cache.size>=64)return false;
    const answer=(async()=>{
      try{
        const names=await reverse(ip);
        if(!names.some(ptr=>ptr.toLowerCase().replace(/\.$/u,"")===name))return false;
        return (await forward(name+".")).includes(ip);
      }catch{return false;}
    })();
    cache.set(ip,{answer,until:now()+5000});
    answer.then(ok=>{const p=cache.get(ip); if(p?.answer===answer)p.until=now()+(ok?30000:3000);});
    return answer;
  };
}

export async function operationsTransport({secure,peer,scheme,host,env=process.env,pinned,verify}){
  if(secure)return true;
  if(scheme!=="https"||!pinned.size)return false;
  if(env.RENDER==="true"&&env.RENDER_EXTERNAL_HOSTNAME===canonical)
    return host===canonical&&await verify(peer);
  return pinned.has(peer?.replace(/^::ffff:/u,""));
}
