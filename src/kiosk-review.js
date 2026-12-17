import {annualSaleYear} from "./product-catalog.js";
export const isCustomerValidation = mode => mode==="customer-validation";
// Same Render service, explicitly selected staff validation mode, never a gateway to charging a card.
export const isPublicPrelaunch = (host, mode) => mode==="production" ? false :
  isCustomerValidation(mode) || mode==="rehearsal" || host==="saju-tarot-kiosk.onrender.com";
export const loopbackHost = host => ["localhost","127.0.0.1","[::1]"].includes(host);
export const isKioskReview = (host,path) => loopbackHost(host) && path === "/kiosk-review";
export const seoulDay = (now=new Date()) => {
  const parts=new Intl.DateTimeFormat("sv-SE",{timeZone:"Asia/Seoul",year:"numeric",month:"2-digit",day:"2-digit"}).formatToParts(now);
  const at=type=>parts.find(x=>x.type===type).value;
  return [at("year"),at("month"),at("day")].join("-");
};
export const kioskAnnualYear = (offer,review,now) => annualSaleYear(seoulDay(now),offer?.annualMode??(review?"seasonal":"year"));
export const reviewReportMode = (review,mode) => review?"demo":mode;
export const terminalPending = (test,recoverable,paymentStatus) => !test && !recoverable && paymentStatus==="unavailable";
