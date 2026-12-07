// Local, projected landmark regions for HUD styling. Not a 3D reconstruction or analysis input.
const ridges={
  forehead:[162,21,54,103,67,109,10,338,297,332,284,251,389,300,293,334,336,168,107,105,66,70],
  cheekL:[123,116,117,118,119,100,126,209,206,205,187,147,93],
  cheekR:[352,345,346,347,348,329,355,429,426,425,411,376,323],
  nose:[168,245,193,122,196,49,129,98,97,2,326,327,358,279,419,351,417,465],
  chin:[170,32,194,175,418,262,395,377,152,148]
};
const usable=p=>p&&Number.isFinite(p.x)&&Number.isFinite(p.y)&&p.x>=0&&p.x<=1&&p.y>=0&&p.y<=1;

export function captureScanMesh(points){
  if(!Array.isArray(points))return null;
  const surfaces=Object.fromEntries(Object.entries(ridges).flatMap(([name,indices])=>{
    const area=indices.map(index=>points[index]);
    return area.every(usable)?[[name,area.map(({x,y})=>({x,y}))]]:[];
  }));
  return Object.keys(surfaces).length?{surfaces}:null;
}
export function smoothFacePath(points,closed=false){
  if(!Array.isArray(points)||points.length<(closed?3:2)||!points.every(usable))return "";
  const unique=closed&&points.length>3&&points[0].x===points.at(-1).x&&points[0].y===points.at(-1).y?points.slice(0,-1):points;
  const svg=p=>Math.round(p.x*1000)+","+Math.round(p.y*1000);
  const between=(a,b)=>svg({x:(a.x+b.x)/2,y:(a.y+b.y)/2});
  const last=unique.length-1;
  let path="M"+(closed?between(unique[last],unique[0]):svg(unique[0]));
  for(let i=closed?0:1;i<last;i++)path+=" Q"+svg(unique[i])+" "+between(unique[i],unique[i+1]);
  return path+(closed?" Q"+svg(unique[last])+" "+between(unique[last],unique[0])+" Z":" L"+svg(unique[last]));
}

export function faceScanPhase({image,ready,count,capturing,geometry}){
  if(image)return "review";
  if(!ready)return "idle";
  if(capturing)return "sample";
  if(count===1)return "lock";
  if(count===2)return "detail";
  if(count===3||count==="prepare")return "sweep";
  return geometry?.bounds?"align":"seek";
}
