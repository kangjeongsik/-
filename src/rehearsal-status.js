export function normalizeRehearsalSession(raw){
 if(typeof raw?.enabled!=="boolean"||typeof raw?.ready!=="boolean"||
    (raw.enabled&&(!Number.isFinite(raw.remainingMs)||raw.remainingMs<=0)))throw Error("Invalid rehearsal session");
 return {enabled:raw.enabled,ready:raw.ready,remainingMs:raw.enabled?raw.remainingMs:0,
   photoReady:raw.enabled&&raw.photoReady===true,bomisoriReady:raw.enabled&&raw.bomisoriReady===true};
}

export function rehearsalStatus(session,failed=false){
 if(failed)return {label:"상태 확인 불가",canToggle:false};
 if(!session)return {label:"확인 중",canToggle:false};
 if(!session.enabled)return {label:"연결 종료",canToggle:session.ready};
 return {label:session.ready?"실연결":"연결 준비 안 됨",canToggle:true};
}
