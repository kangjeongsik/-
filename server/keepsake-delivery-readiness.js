import {expectedMedia,postgresMediaImporter} from "./keepsake-media-import.js";

export function keepsakeDeliveryPolicy({hasStorage,localReports,publicPrelaunch,deliveryEnabled,importEnabled}){
 const probe=Boolean(hasStorage&&!localReports&&deliveryEnabled&&!importEnabled);
 return {probe,available:probe&&!publicPrelaunch};
}

const blocked=(count=0)=>({ready:false,count});
const key=x=>[x.style,x.wish,x.kind].join("/");

// Startup-only, aggregate read. Never queries customer/receipt/grant contents or writes data.
export async function inspectKeepsakeDeliveryReadiness(pool){
 if(!pool)return blocked();
 let client,count=0,transaction=false;
 try{
  client=await pool.connect();
  await client.query("BEGIN READ ONLY");transaction=true;
  await client.query("SET LOCAL statement_timeout=8000");
  await client.query("SET LOCAL lock_timeout=2000");
  const names=["public.keepsake_delivery_media","public.keepsake_delivery_grants"];
  const {rows:[schema]}=await client.query("SELECT to_regclass($1) IS NOT NULL AS media,to_regclass($2) IS NOT NULL AS grants",names);
  if(!schema?.media||!schema?.grants)return blocked();
  const {rows:[acl]}=await client.query("SELECT count(*)::int AS n FROM pg_class CROSS JOIN LATERAL aclexplode(relacl) a WHERE oid IN (to_regclass($1)::oid,to_regclass($2)::oid) AND a.grantee=0",names);
  if(acl?.n!==0)return blocked();
  const expected=expectedMedia(),rows=await postgresMediaImporter(client).status();
  const seen=new Set();
  for(const asset of expected){
   const matches=rows.filter(row=>key(row)===key(asset));
   if(matches.length===1&&matches[0].sha256===asset.sha256&&matches[0].bytes===asset.bytes&&matches[0].mime===asset.mime)seen.add(key(asset));
  }
  count=seen.size;
  return {ready:expected.length===20&&rows.length===20&&count===20,count};
 }catch{return blocked(count)}
 finally{
  if(client){
   let rollbackFailed=false;
   if(transaction)try{await client.query("ROLLBACK")}catch{rollbackFailed=true}
   client.release(rollbackFailed);
  }
 }
}
