import {createHash} from "node:crypto";
import {readFileSync} from "node:fs";
import assert from "node:assert/strict";
import test from "node:test";

// Customer design, content and model policy baseline taken from dev.53.2.
// The shuffle and premium journey files include approved scoped changes.
const baseline={
  "src/product-catalog.js": "a0f7512ec0b7e56819090ef8c992a57ecccc3a2c26776ab3431a2be74e901cf4",
  "src/kiosk-catalog.js": "ab706e55f1199a0fb962a6c882911e4411fdf80bf7d7327170370957ccb18674",
  "src/fortune-story.jsx": "9c4aa4c8b5f879e143ea8331f2fdd1646c523c1c9cc40d7fd5c6586437e06649",
  "src/consultation-scenes.js": "b7496a9e810ff2e9248f0c7dcb4889e3079f13f7c72982d4ab6ad7fe73c4fa5e",
  "src/consultation-film.jsx": "406dae9ffdf3778f1d55f1a1b288b5ec74efbfa72be8544b79028ec639bb1c16",
  "src/consultation-film.css": "bb1e846df15aab4fb403d9a4c18093af428a6172f59f9810b85cd073ee487ca5",
  "src/premium-experience.jsx": "afbd3a896f8c9c8d64fa0f0389bff28407c95fb62ce2f07e4b00a3f7aa6cb0a0",
  "src/premium-experience.css": "a0a91a66ea1f31129d658dcb993a9b558f136ab8164ee8f05080b052aa495d92",
  "src/couple-result.jsx": "77eada99e09ccd0218033fc77fe8282e6986d672575d60c23894dbb1f64ee681",
  "src/tarot-data.js": "8c5179c18735620cd4438c312f10df972c7af5ba5e8a239a56306a1712588a06",
  "src/tarot-topics.js": "7e57660ed748d700755332405c46746da90d84b7a229c36324c8c8f4fa49783a",
  "src/tarot-deck.css": "569c03e5e2e3a21c853178969c106fe6ab503dcc156bd6a21c7b9cdb3f7083c1",
  "src/tarot-media.js": "d6082dc66cc9d32093c2f3b1f201b959a1842267df552ab18aceed9562fd2457",
  "src/tarot-report.jsx": "04bc712a2a4e774ed04a38bc1d658479511e62ec9deb9458051bc20a2ca5b9ac",
  "src/report-view.jsx": "5f09fe00a1d14bf1a20237a76f8cc47e6f2588aaceabe77c83967f19fa562cde",
  "src/report-book.jsx": "93dd931a7afb35d2b1345d0e62a81069e32f2a0db713d0572938babb1532cb18",
  "server/saju.js": "1805e03cc09dc5b9f246e5f05b6b64ac7918ab3d4008c10a5aa9c42e628ae5d6",
  "server/couple.js": "d976f2d2d48026376077d71ed74636e9aed848b37c340f6f526a032c168477f0",
  "server/report.js": "1666804f3d652a1174a6ce2450a1670e9fc1e7b5dc6f344213ae9a58f46b1425",
  "server/report-editorial.js": "91b8547a6afd99145444e356a92ecef7e9da944752aaf1eb93e154bf1d741758",
  "server/destiny-evidence.js": "72c3002442a42a48fa2c23ecbae18c824dfe4c2d33bc5984c7a4557ad9c1b315",
  "server/model-policy.js": "f9a7157e0676c71f4f6c65e5b33cfeb13747711f976b02b812f2d52e5b188ebd"
};

test("preserves the five existing products shared with dev.53.2",()=>{
  for(const [file,expected] of Object.entries(baseline)){
    const source=readFileSync(new URL("../"+file,import.meta.url),"utf8").replace(/\r\n/g,"\n");
    assert.equal(createHash("sha256").update(source).digest("hex"),expected,file);
  }
});
