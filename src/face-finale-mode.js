// No famous-person portrait has been cleared for commercial use.
export const faceFinaleModes=Object.freeze(["off","animal","celebrity"]);
export const celebrityFinaleAvailable=false;
export const isAvailableFaceFinaleMode=mode=>mode==="off"||mode==="animal"||(mode==="celebrity"&&celebrityFinaleAvailable);
export const publicFaceFinaleMode=mode=>isAvailableFaceFinaleMode(mode)?mode:"off";

export function shouldShowFaceFinale({mode,kind,mobile=false,sample=false,complete=false,alreadyShown=false}={}){
 return publicFaceFinaleMode(mode)==="animal"&&kind==="face"&&!mobile&&!sample&&complete&&!alreadyShown;
}
