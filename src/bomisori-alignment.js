// Keep provider timing only when the original script is an exact match. No normalized-text guessing.
export function verifiedBomisoriAlignment(value,text){
 const chars=Array.from(text??"");if(!chars.length||chars.length>700||!value||!Array.isArray(value.characters)||value.characters.length!==chars.length||value.characters.some((c,i)=>c!==chars[i]))return null;
 const starts=value.character_start_times_seconds,ends=value.character_end_times_seconds;
 if(!Array.isArray(starts)||!Array.isArray(ends)||starts.length!==chars.length||ends.length!==chars.length)return null;
 if(starts.some((s,i)=>!Number.isFinite(s)||!Number.isFinite(ends[i])||s<0||ends[i]<s||ends[i]>180||(i>0&&(s<starts[i-1]||ends[i]<ends[i-1]))))return null;
 if(!(ends.at(-1)>0))return null;
 return {starts,ends};
}
export function validatedTiming(value,length){
 if(!Number.isSafeInteger(length)||length<1||length>700||!value||!Array.isArray(value.starts)||!Array.isArray(value.ends)||value.starts.length!==length||value.ends.length!==length)return null;
 const {starts,ends}=value;
 if(starts.some((s,i)=>!Number.isFinite(s)||!Number.isFinite(ends[i])||s<0||ends[i]<s||ends[i]>180||(i>0&&(s<starts[i-1]||ends[i]<ends[i-1]))))return null;
 return ends.at(-1)>0?{starts,ends}:null;
}
// Decode duration is authoritative. Reject an implausible alignment span and keep the prior estimated clock.
export function alignedCharPosition(value,length,position,duration){
 const v=validatedTiming(value,length);if(!v||!Number.isFinite(position)||!Number.isFinite(duration)||duration<=0||v.ends.at(-1)>duration+0.5||v.ends.at(-1)<duration*0.45)return null;
 let lo=0,hi=length;while(lo<hi){const mid=(lo+hi)>>1;if(v.starts[mid]<=position)lo=mid+1;else hi=mid;}
 return Math.max(0,Math.min(length-1,lo-1));
}
