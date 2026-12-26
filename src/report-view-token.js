// Mobile QR bearer parsing must never throw on a malformed copied URL.
export function publicReportToken(pathname){
  const match=typeof pathname==="string"&&/^\/view\/([^/]+)\/?$/u.exec(pathname);
  if(!match)return null;
  try{const token=decodeURIComponent(match[1]);return /^[a-f0-9]{48}$/u.test(token)?token:null;}catch{return null;}
}
