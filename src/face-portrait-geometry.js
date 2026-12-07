// Measured vector landmarks and an optional local hair mask are kept for this session.
// The original photo is not included in the portrait object.
const extra={
  browL:[70,63,105,66,107],browR:[336,296,334,293,300],
  nose:[168,6,197,195,5,4,1],noseTip:[129,98,97,2,326,327,358],
  cheekL:[234,93,132,58],cheekR:[454,323,361,288],
  chin:[172,136,150,149,176,148,152,377,400,378,379,365,397],
  forehead:[162,21,54,103,67,109,10,338,297,332,284,251,389],
  browCenter:[107,168,336],
  mouthSeam:[61,78,191,80,81,82,13,312,311,310,415,308,291],
  irisL:[468,469,470,471,472],irisR:[473,474,475,476,477]
};
const names=["outline","eyeL","eyeR","lips",...Object.keys(extra)];
const activeGroups={
  eyes:["eyeL","eyeR"],brows:["browL","browR"],nose:["nose","noseTip"],noseTip:["noseTip"],
  cheeks:["cheekL","cheekR"],chin:["chin"],forehead:["forehead"],browCenter:["browCenter"],lips:["lips"]
};
const baseNames=new Set(["outline","eyeL","eyeR","lips","browL","browR","nose","noseTip"]);
const pointOk=p=>p&&Number.isFinite(p.x)&&Number.isFinite(p.y)&&p.x>=0&&p.x<=1&&p.y>=0&&p.y<=1;
export function facePortraitExtras(points){
  const result={};
  for(const [name,ids] of Object.entries(extra)){
    const selected=ids.map(i=>points?.[i]);
    if(selected.every(pointOk))result[name]=selected.map(({x,y})=>({x,y}));
  }
  return result;
}

export function facePortraitViewport(geometry,aspect){
  if(!geometry||!Number.isFinite(aspect)||aspect<.4||aspect>3.2)return null;
  const [outline]=geometry.paths??[];
  if(!Array.isArray(outline)||outline.length<22||!outline.every(pointOk))return null;
  const minX=Math.min(...outline.map(p=>p.x)),maxX=Math.max(...outline.map(p=>p.x));
  const minY=Math.min(...outline.map(p=>p.y)),maxY=Math.max(...outline.map(p=>p.y));
  const width=(maxX-minX)*aspect,height=maxY-minY;
  if(width<.1||height<.2)return null;
  const scale=Math.min(180/width,205/height);
  const cx=(minX+maxX)*aspect/2,cy=(minY+maxY)/2;
  const toXY=p=>[Math.round((160+(p.x*aspect-cx)*scale)*10)/10,
    Math.round((177+(p.y-cy)*scale)*10)/10];
  return {outline,project:toXY};
}

export function makeFacePortrait(geometry,aspect){
  const view=facePortraitViewport(geometry,aspect);
  if(!view)return null;
  const [outline,eyeL,eyeR,lips]=geometry.paths;
  const toXY=view.project;
  const candidates={...geometry.facePortrait,outline,eyeL,eyeR,lips};
  const paths=[];
  for(const name of names){
    const value=candidates[name];
    if(!Array.isArray(value)||value.length<2||value.length>80||!value.every(pointOk))continue;
    paths.push({name,d:smoothPath(value.map(toXY),["outline","eyeL","eyeR","lips"].includes(name)),base:baseNames.has(name)});
  }
  const wash=typeof geometry.faceWash==="string"&&geometry.faceWash.length<750000&&
    geometry.faceWash.startsWith("data:image/png;base64,")?geometry.faceWash:null;
  const ink=engravingLines(geometry,view);
  return {paths,ink, ...(wash?{wash}:{})};
}

// The dominant lines come from measured landmarks, so camera grain and
// photographic shadows do not turn into face outlines.
function engravingLines(geometry,view){
  const [outline,eyeL,eyeR,lips]=geometry.paths;
  const extra=geometry.facePortrait??{},toXY=view.project;
  const mapped=points=>Array.isArray(points)&&points.length>=2&&points.every(pointOk)?points.map(toXY):[];
  const open=points=>points.length>1?smoothPath(points,false):"";
  const closed=points=>points.length>2?smoothPath(points,true):"";
  const face=mapped(outline);
  const edges=[];
  function line(name,points,style){
    const d=open(points);
    if(d)edges.push({name,d,style});
  }
  let chinPoints=mapped(extra.chin),leftSide=mapped(extra.cheekL),rightSide=mapped(extra.cheekR);
  if(face.length===37)line("jaw",face.slice(7,30),"edge");
  else if(chinPoints.length)line("jaw",chinPoints,"edge");
  else if(face.length>2)edges.push({name:"jaw",d:closed(face),style:"edge"});
  if(face.length===37){
    // Fine, separated temples keep the brow and hair treatment distinct.
    line("temple-left",face.slice(27,31),"fine");
    line("temple-right",face.slice(5,9),"fine");
  }else if(!face.length){line("temple-left",leftSide,"fine");line("temple-right",rightSide,"fine");}
  line("brow-left",mapped(extra.browL),"eyebrow");
  line("brow-right",mapped(extra.browR),"eyebrow");

  const eyes=[["left",eyeL,extra.irisL],["right",eyeR,extra.irisR]].flatMap(([name,eye,iris])=>{
    const p=mapped(eye);
    if(p.length<4)return [];
    const minX=Math.min(...p.map(v=>v[0])),maxX=Math.max(...p.map(v=>v[0]));
    const minY=Math.min(...p.map(v=>v[1])),maxY=Math.max(...p.map(v=>v[1]));
    const w=maxX-minX,h=maxY-minY;
    if(w<5||h<1.8)return [];
    const i=mapped(iris),center=i[0]??[(minX+maxX)/2,minY+h*.54];
    const measured=i.length>1?Math.max(...i.slice(1).map(([x,y])=>Math.hypot(x-center[0],y-center[1]))):h*.64;
    const radius=Math.max(1.5,Math.min(w*.28,h*.88,measured));
    const upper=p.length>=6?p.slice(0,4):p.slice(0,3);
    const lower=p.length>=6?p.slice(3):p.slice(2);
    return [{
      name,mask:closed(p),upper:open(upper),lower:open(lower),
      cx:Math.min(maxX-radius*.55,Math.max(minX+radius*.55,center[0])),
      cy:Math.min(maxY,Math.max(minY,center[1])),r:radius
    }];
  });
  const nose=mapped(extra.noseTip);
  line("nose-left",nose.slice(0,3),"feature");
  line("nose-tip",nose.slice(2,5),"fine");
  line("nose-right",nose.slice(-3),"feature");
  let mouth=mapped(extra.mouthSeam);
  const lip=mapped(lips);
  if(!mouth.length&&lip.length>=8){
    const left=lip[0],right=lip[6],centerX=(left[0]+right[0])/2;
    mouth=[left,[centerX,(left[1]+right[1])/2],right];
  }
  line("mouth",mouth,"feature");
  if(lip.length>=12)line("lower-lip",lip.slice(8,12),"fine");

  const ymin=Math.min(...face.map(p=>p[1])),ymax=Math.max(...face.map(p=>p[1]));
  const xmin=Math.min(...face.map(p=>p[0])),xmax=Math.max(...face.map(p=>p[0]));
  const cx=(xmin+xmax)/2,w=xmax-xmin,h=ymax-ymin;
  const left=cx-w*.27,right=cx+w*.27,y=ymax-12;
  // A simple neutral bust base, decorative rather than a body measurement.
  const hem=Math.min(320,ymax+46),f=v=>Math.round(v*10)/10;
  const garment=`M${f(cx-w*.84)} ${hem} Q${f(cx-w*.74)} ${f(hem-13)} ${f(left-3)} ${f(hem-17)} Q${f(cx)} ${f(hem+17)} ${f(right+3)} ${f(hem-17)} Q${f(cx+w*.74)} ${f(hem-13)} ${f(cx+w*.84)} ${hem} Z`;
  const neck=`M${f(left)} ${f(y)}Q${f(left-3)} ${f(y+20)} ${f(left-3)} ${f(hem-17)}M${f(right)} ${f(y)}Q${f(right+3)} ${f(y+20)} ${f(right+3)} ${f(hem-17)}`;
  return {edges,eyes,garment,neck};
}

export function facePortraitHighlight(region,portrait){
  return (activeGroups[region]??[]).filter(name=>portrait?.paths?.some(line=>line.name===name));
}

// Curve interpolation uses only measured points; it doesn't symmetrize the face.
function smoothPath(coords,closed){
  const p=[...coords];
  if(closed&&p.length>2&&p[0][0]===p.at(-1)[0]&&p[0][1]===p.at(-1)[1])p.pop();
  const n=p.length;
  if(n===2)return "M"+p[0].join(" ")+"L"+p[1].join(" ");
  const at=i=>closed?p[(i+n)%n]:p[Math.max(0,Math.min(n-1,i))];
  const fmt=a=>a.map(x=>Math.round(x*10)/10).join(" ");
  let d="M"+fmt(p[0]);
  for(let i=0;i<(closed?n:n-1);i++){
    const before=at(i-1),a=at(i),b=at(i+1),after=at(i+2);
    const c1=a.map((v,k)=>v+(b[k]-before[k])/8);
    const c2=b.map((v,k)=>v-(after[k]-a[k])/8);
    d+="C"+fmt(c1)+" "+fmt(c2)+" "+fmt(b);
  }
  return d+(closed?"Z":"");
}
