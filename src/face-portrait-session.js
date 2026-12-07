const mime=new Set(["image/png","image/jpeg","image/webp"]);
export function sessionPortrait(value){
  if(!value||!mime.has(value.mime)||typeof value.data!=="string"||!value.data||value.data.length>6990512||
    !/^[A-Za-z0-9+/]+={0,2}$/u.test(value.data))return null;
  return {aiPortrait:"data:"+value.mime+";base64,"+value.data};
}
export function portraitTracks(points){
  const a=points?.[33],b=points?.[263],nose=points?.[1],chin=points?.[152];
  const good=p=>p&&Number.isFinite(p.x)&&Number.isFinite(p.y)&&p.x>=.01&&p.x<=.99&&p.y>=.01&&p.y<=.99;
  if(![a,b,nose,chin].every(good)||b.x-a.x<.10||nose.x<=a.x||nose.x>=b.x||chin.y-nose.y<.06)return null;
  const groups={
    nose:[[168,6,197,195,5,4,1],[129,98,97,2,326,327,358]],
    noseTip:[[129,98,97,2,326,327,358]],
    chin:[[234,93,132,58,172,136,150,149,176,148,152,377,400,378,379,365,397,288,361,323,454]],
    eyes:[[33,160,158,133,153,144,33],[362,385,387,263,373,380,362]],
    brows:[[70,63,105,66,107],[336,296,334,293,300]],
    lips:[[61,40,37,0,267,270,291,321,314,17,84,91,61]],
    cheeks:[[234,93,132,50,101],[454,323,361,280,330]],
    forehead:[[162,21,54,103,67,109,10,338,297,332,284,251,389]],
    browCenter:[[107,168,336]]
  };
  const out={};
  for(const [label,lines] of Object.entries(groups)){
    if(!lines.every(seq=>seq.every(i=>good(points[i]))))continue;
    out[label]=lines.map(seq=>seq.map(i=>Math.round(points[i].x*1000)+","+Math.round(points[i].y*1000)).join(" "));
  }
  return out;
}
export const thermalSize=size=>Number(size)===58?{dots:384,area:48,roll:58}:{dots:576,area:72,roll:80};
export function thermalTone(rgba){
  for(let i=0;i<rgba.length;i+=4){
    const gray=.2126*rgba[i]+.7152*rgba[i+1]+.0722*rgba[i+2];
    const ink=rgba[i+3]>=128&&gray<160?0:255;
    rgba[i]=rgba[i+1]=rgba[i+2]=ink;rgba[i+3]=255;
  }
  return rgba;
}
