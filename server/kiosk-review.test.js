import test from "node:test";
import assert from "node:assert/strict";
import {isKioskReview,kioskAnnualYear,reviewReportMode,terminalPending} from "../src/kiosk-review.js";

test("review is loopback only and always uses sample mode",()=>{
 assert.equal(isKioskReview("127.0.0.1","/kiosk-review"),true);
 assert.equal(isKioskReview("localhost","/"),false);
 assert.equal(isKioskReview("example.com","/kiosk-review"),false);
 assert.equal(reviewReportMode(true,"live"),"demo");
 assert.equal(reviewReportMode(false,"live"),"live");
});
test("seasonal annual year uses Seoul midnight and honours the offer policy",()=>{
 const before=new Date("2026-11-30T14:59:59Z"),after=new Date("2026-11-30T15:00:00Z");
 assert.equal(kioskAnnualYear(null,true,before),2026);
 assert.equal(kioskAnnualYear(null,true,after),2027);
 assert.equal(kioskAnnualYear({annualMode:"year"},true,after),2026);
 assert.equal(kioskAnnualYear(null,false,after),2026);
 assert.equal(kioskAnnualYear({annualMode:"seasonal"},false,after),2027);
});
test("unavailable terminal blocks new paid action but not recovery or sample",()=>{
 assert.equal(terminalPending(false,null,"unavailable"),true);
 assert.equal(terminalPending(false,{id:"prior"},"unavailable"),false);
 assert.equal(terminalPending(true,null,"unavailable"),false);
});
