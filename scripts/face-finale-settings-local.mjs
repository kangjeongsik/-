import assert from "node:assert/strict";
import {spawn} from "node:child_process";
import {mkdtemp} from "node:fs/promises";
import {createServer} from "node:net";
import {tmpdir} from "node:os";
import path from "node:path";
const socket=createServer();
await new Promise(r=>socket.listen(0,"127.0.0.1",r));
const port=socket.address().port;await new Promise(r=>socket.close(r));
const isolated=await mkdtemp(path.join(tmpdir(),"fortune-finale-settings-"));
const pin="842617", origin="http://127.0.0.1:"+port;
const child=spawn(process.execPath,["server/server.js","--local-reports"],{windowsHide:true,env:{PATH:process.env.PATH,SystemRoot:process.env.SystemRoot,PORT:String(port),DATABASE_URL:"",OPENAI_API_KEY:"",ADMIN_PIN:pin,FORTUNE_LOCAL_DATA_DIR:isolated,FORTUNE_SHARE_LISTEN:"0"},stdio:"inherit"});
const get=()=>fetch(origin+"/api/settings");
const post=(code,mode)=>fetch(origin+"/api/admin/settings",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({pin:code,settings:{faceFinaleMode:mode}})});
try{
 let initial;
 for(let i=0;i<60;i++){try{initial=await get();break;}catch{await new Promise(r=>setTimeout(r,200));}}
 assert.ok(initial,"Isolated server did not start");
 assert.equal((await initial.json()).faceFinaleMode,"off");
 assert.equal((await post("000000","animal")).status,401);
 assert.equal((await post(pin,"celebrity")).status,400);
 assert.equal((await post(pin,"animal")).status,200);
 assert.equal((await (await get()).json()).faceFinaleMode,"animal");
 assert.equal((await post(pin,"off")).status,200);
 assert.equal((await (await get()).json()).faceFinaleMode,"off");
 console.log("PASS: admin only, animal/off persisted, unavailable celebrity rejected");
}finally{child.kill();}
