import test from "node:test";
import assert from "node:assert/strict";
import {expectedMedia} from "./keepsake-media-import.js";
import {inspectKeepsakeDeliveryReadiness,keepsakeDeliveryPolicy} from "./keepsake-delivery-readiness.js";
function fixture({rows=expectedMedia(),acl=0,schema={media:true,grants:true},failed=false}={}){
 const statements=[];let released=false;
 const client={async query(sql,args){statements.push(sql);
  if(sql.startsWith("SELECT to_regclass"))return {rows:[schema]};
  if(sql.includes("aclexplode(relacl)")){assert.deepEqual(args,["public.keepsake_delivery_media","public.keepsake_delivery_grants"]);return {rows:[{n:acl}]}}
  if(sql.includes("sha256(content)")){if(failed)throw Error("fixture");return {rows}}
  return {rows:[]};
 },release(){released=true}};
 return {pool:{connect:async()=>client},statements,released:()=>released};
}
test("20 actual digest/mime/bytes and no PUBLIC privileges enables delivery",async()=>{
 const f=fixture();assert.deepEqual(await inspectKeepsakeDeliveryReadiness(f.pool),{ready:true,count:20});
 assert.equal(f.statements[0],"BEGIN READ ONLY");assert.equal(f.statements.at(-1),"ROLLBACK");assert(f.released());
 assert(!f.statements.some(x=>/INSERT|UPDATE|DELETE|CREATE|ALTER|GRANT /i.test(x)));
});
test("missing table, public grant, incomplete or corrupt assets and database failure stay closed",async()=>{
 const rows=expectedMedia();
 for(const [opts,count] of [[{schema:{media:true,grants:false}},0],[{acl:1},0],[{rows:rows.slice(1)},19],[{rows:[{...rows[0],sha256:"bad"},...rows.slice(1)]},19],[{rows:[{...rows[0],mime:"text/plain"},...rows.slice(1)]},19],[{rows:[...rows,rows[0]]},19],[{failed:true},0]]){
  const f=fixture(opts);assert.deepEqual(await inspectKeepsakeDeliveryReadiness(f.pool),{ready:false,count});assert.equal(f.statements.at(-1),"ROLLBACK");assert(f.released());
 }
 assert.deepEqual(await inspectKeepsakeDeliveryReadiness(null),{ready:false,count:0});
});

test("validation mode probes only; production may deliver only when requested and importer is off",()=>{
 const flags={hasStorage:true,localReports:false,publicPrelaunch:false,deliveryEnabled:true,importEnabled:false};
 assert.deepEqual(keepsakeDeliveryPolicy(flags),{probe:true,available:true});
 assert.deepEqual(keepsakeDeliveryPolicy({...flags,publicPrelaunch:true}),{probe:true,available:false});
 for(const change of [{hasStorage:false},{localReports:true},{deliveryEnabled:false},{importEnabled:true}])assert.deepEqual(keepsakeDeliveryPolicy({...flags,...change}),{probe:false,available:false});
});
