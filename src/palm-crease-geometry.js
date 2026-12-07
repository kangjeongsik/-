export const primaryPalmLines=["life","head","heart","fate"];

const fraction=(points,pred)=>points.filter(pred).length/points.length;
function median(values){
  const sorted=[...values].sort((a,b)=>a-b);
  return sorted[Math.floor(sorted.length/2)];
}
export function palmAxis(region){
  if(!Array.isArray(region)||region.length!==8||
    region.some(p=>!Number.isFinite(p?.x)||!Number.isFinite(p?.y)))return null;
  const [thumb,,index,middle,ring,pinky,,wrist]=region;
  const low=Math.min(...region.map(p=>p.x)),high=Math.max(...region.map(p=>p.x));
  const top=(index.y+middle.y+ring.y+pinky.y)/4;
  const height=wrist.y-top, width=high-low;
  if(height<.12||width<.15)return null;
  return function(p){
    const x=(p.x-low)/width;
    return {x:thumb.x<pinky.x?x:1-x,y:(p.y-top)/height};
  };
}

// These are rejection zones, not templates to draw. x=0 is the thumb side.
// Shared or indistinguishable traces are withheld even if a model named them.
function belongs(points,key,axes){
  if(points.length<4)return false;
  const p=points.map(axes), first=p[0],last=p.at(-1);
  const dx=Math.abs(first.x-last.x),dy=Math.abs(first.y-last.y);
  const mx=median(p.map(v=>v.x)),my=median(p.map(v=>v.y));
  const inPalm=fraction(p,v=>v.x>=-.035&&v.x<=1.035&&v.y>=-.085&&v.y<=1.06);
  if(inPalm<.95)return false;
  if(key==="life")return dx<.61&&dy>=.22&&mx<=.42&&fraction(p,v=>v.x<.57)>=.78&&Math.min(first.y,last.y)<.66;
  if(key==="head")return dx>=.22&&dx>dy*.96&&my>=.23&&my<=.71&&fraction(p,v=>v.y>=.12&&v.y<=.84)>=.82;
  if(key==="heart")return dx>=.26&&dx>dy*1.1&&my>=.015&&my<=.31&&fraction(p,v=>v.y>=-.06&&v.y<=.44)>=.88;
  if(key==="fate")return dy>=.24&&dy>dx*1.14&&mx>=.36&&mx<=.72&&fraction(p,v=>v.x>=.29&&v.x<=.82)>=.80;
  return false;
}
const separation=(p,q)=>Math.hypot(p.x-q.x,p.y-q.y);
function conflict(a,b){
  const near=(one,two)=>fraction(one,p=>two.some(q=>separation(p,q)<.022));
  return Math.max(near(a,b),near(b,a))>.58;
}
export function verifiedPalmCreases(region,named){
  const axes=palmAxis(region);
  if(!axes)return {};
  const resolved={};
  for(const key of primaryPalmLines){
    const paths=(named?.[key]??[]).filter(points=>belongs(points,key,axes));
    if(paths.length)resolved[key]=paths;
  }
  const wrong=new Set();
  for(let i=0;i<primaryPalmLines.length;i++)for(let j=i+1;j<primaryPalmLines.length;j++){
    const a=primaryPalmLines[i],b=primaryPalmLines[j];
    if(!resolved[a]||!resolved[b])continue;
    if(conflict(resolved[a].flat(),resolved[b].flat())){wrong.add(a);wrong.add(b);}
  }
  if(resolved.head&&resolved.heart){
    const y=label=>median(resolved[label].flat().map(p=>axes(p).y));
    if(y("head")-y("heart")<.095){wrong.add("head");wrong.add("heart");}
  }
  for(const key of wrong)delete resolved[key];
  return resolved;
}

// Name a scan path without using the old drawing templates. Selection is over
// actual pixel paths only. Ambiguous competing creases are deliberately omitted.
export function recognizeScannedCrease(region,scanned,key,{confirmedDown=false}={}){
  if(!["life","head","heart"].includes(key))return null;
  const axis=palmAxis(region);
  if(!axis)return null;
  const candidates=[];
  for(const {major,points} of scanned){
    if(!major||points.length<12||!belongs(points,key,axis))continue;
    let path=points.map(axis);
    if(path[0].y>path.at(-1).y)path=path.reverse();
    const first=path[0],last=path.at(-1);
    const dx=Math.abs(first.x-last.x),dy=last.y-first.y;
    const mx=median(path.map(p=>p.x)),my=median(path.map(p=>p.y));
    if(key==="life"){
      const bends=path.slice(1,-1).map(p=>Math.abs(p.x-first.x-(last.x-first.x)*(p.y-first.y)/Math.max(.001,dy)));
      if(dy<.34||first.y>.51||last.y<.61||mx<.10||mx>.40||dx>dy*.84||
        fraction(path,p=>p.x>=.06&&p.x<=.53)<.82||median(bends)<.023)continue;
    }else if(key==="head"){
      const downSupported=confirmedDown&&dy>=.15&&dy<dx*.70&&my>=.27&&fraction(path,p=>p.y>.12&&p.y<.75)>=.88;
      if(dx<.37||my>.67||!downSupported&&(my<.34||fraction(path,p=>p.y>.24&&p.y<.80)<.87))continue;
    }else if(dx<.36||my<.045||my>.235||fraction(path,p=>p.y>-.02&&p.y<.36)<.89)continue;
    candidates.push(points);
  }
  return candidates.length===1?candidates[0]:null;
}
