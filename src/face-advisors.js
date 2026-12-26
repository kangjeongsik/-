export const faceAdvisors=Object.freeze({
  male:Object.freeze({name:"윤재 선생",voiceId:"98PBQN8XwlKnYQ6BdbDl",rate:.88}),
  female:Object.freeze({name:"연화 선생",voiceId:"7oLyBHyhxAjrctX6ZQlw",rate:.94})
});
export const customerFaceAdvisor="female";
export function customerFaceAdvisorOptions(advisors,ownerPreview){
  return ownerPreview?advisors.filter(advisor=>advisor.id===customerFaceAdvisor):advisors;
}
export const staffFaceRecordingAdvisorOnly=(order,session,preview=false)=>Boolean(!preview&&order?.rehearsalLive&&session?.staffFaceScoped&&!session?.customerFacePreview);
export function faceAdvisorId(value){
  return typeof value==="string"&&Object.hasOwn(faceAdvisors,value)?value:
    Object.keys(faceAdvisors).find(id=>faceAdvisors[id].name===value);
}
