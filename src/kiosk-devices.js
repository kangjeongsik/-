const cameraKey="fortune-kiosk-camera";

export function kioskCameraId(){
  try{return localStorage.getItem(cameraKey)||"";}catch{return "";}
}

export function saveKioskCamera(id){
  try{
    if(id)localStorage.setItem(cameraKey,id);
    else localStorage.removeItem(cameraKey);
    return true;
  }catch{return false;}
}

export function openKioskCamera(id=kioskCameraId(),{width=640,height=480}={}){
  if(!globalThis.navigator?.mediaDevices?.getUserMedia)
    throw new DOMException("Camera API unavailable","NotSupportedError");
  return navigator.mediaDevices.getUserMedia({audio:false,video:{
    ...(id?{deviceId:{exact:id}}:{facingMode:{ideal:"user"}}),
    width:{ideal:width},height:{ideal:height}
  }});
}

export function palmCaptureHasDetail(width,height){
  return Math.max(width,height)>=960&&Math.min(width,height)>=540;
}

export function stopKioskCamera(stream){
  for(const track of stream?.getTracks()??[])track.stop();
}

export function cameraProblem(error){
  switch(error?.name){
    case "NotAllowedError":
    case "SecurityError":return "카메라 권한이 거부되었습니다. 직원에게 알려 주세요.";
    case "NotFoundError":
    case "OverconstrainedError":return "선택된 카메라를 찾지 못했습니다. USB 연결을 확인해 주세요.";
    case "NotReadableError":
    case "AbortError":return "카메라를 열 수 없습니다. 다른 프로그램에서 사용 중인지 확인해 주세요.";
    case "NotSupportedError":return "이 브라우저 주소에서 카메라를 사용할 수 없습니다.";
    default:return "카메라 연결을 확인한 뒤 다시 시도해 주세요.";
  }
}
