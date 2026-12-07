import { defineConfig } from "vite";
export default defineConfig({
  server:{host:"127.0.0.1",proxy:{
    "^/api/premium-live/(health|settings|report)$":{
      target:"http://127.0.0.1:3152",
      bypass:req=>req.socket.localPort!==5263?false:undefined,
      rewrite:path=>path.replace("/api/premium-live/","/api/")
    },
    "^/api/operations/":{
      target:"http://127.0.0.1:3166",
      bypass:req=>req.socket.localPort!==5263?false:undefined
    },
    "^/api/photo-live/(readiness|report)(?:\\?.*)?$":{
      target:"http://127.0.0.1:3170",
      bypass:req=>req.socket.localPort!==5263?false:undefined,
      rewrite:path=>path.replace("/api/photo-live/readiness","/api/dev/photo-readiness").replace("/api/photo-live/report","/api/report")
    },
    "^/api/photo-live/public-result/[a-f0-9]{48}(?:\\?.*)?$":{
      target:"http://127.0.0.1:3170",
      bypass:req=>req.socket.localPort!==5263?false:undefined,
      rewrite:path=>path.replace("/api/photo-live/public-result/","/api/public-result/")
    },
    "/api":process.env.FORTUNE_DEV_API_ORIGIN||"http://127.0.0.1:3001"
  }},
  build:{rollupOptions:{output:{manualChunks:{calendar:["lunar-typescript"]}}}}
});
