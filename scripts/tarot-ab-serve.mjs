import {createServer} from "vite";
import {readFile,writeFile,mkdir} from "node:fs/promises";
import {gunzipSync} from "node:zlib";
const origin="http://127.0.0.1:5251";
const server=await createServer({server:{host:"127.0.0.1",port:5251,strictPort:true},plugins:[{name:"isolated-tarot-ab",configureServer(s){
 s.middlewares.use(async(req,res,next)=>{
  const pathname=req.url?.split("?")[0];
  if(pathname==="/tarot-ab-import"&&req.method==="POST"){
   if(req.headers.origin!==origin){res.statusCode=403;res.end();return;}
   try{
    let bytes=0,pack=""; for await(const chunk of req){bytes+=chunk.length;if(bytes>40000)throw Error("size");pack+=chunk;}
    pack=pack.trim();if(!/^[A-Za-z0-9+/]+=*$/.test(pack))throw Error("base64");
    const data=JSON.parse(gunzipSync(Buffer.from(pack,"base64"),{maxOutputLength:200000}));
    const expected=JSON.parse(await readFile("scripts/tarot-ab-input.local.json","utf8"));
    if(JSON.stringify(data.input)!==JSON.stringify(expected)||!data.results?.astra||!data.results?.sol)throw Error("different test input");
    await mkdir(".tarot-ab",{recursive:true});
    await writeFile(".tarot-ab/received.local.b64",pack);res.end("OK "+pack.length);
   }catch(e){res.statusCode=400;res.end("Invalid test result: "+e.message);}
   return;
  }
  if(pathname!=="/tarot-ab-example.json")return next();
  try{const data=await readFile("scripts/tarot-ab-result.local.json","utf8");res.setHeader("content-type","application/json; charset=utf-8");res.setHeader("cache-control","no-store");res.end(data);}
  catch{res.statusCode=404;res.end();}
 });
}}]});
await server.listen();
server.printUrls();
