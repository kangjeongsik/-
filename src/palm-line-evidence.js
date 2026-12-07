export const palmLineKeys=["life","head","heart","fate","sun","mercury"];

const length=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
export function palmLineEvidence(raw,sections,{percent=false}={}){
  if(!raw||typeof raw!=="object"||Array.isArray(raw)||!Array.isArray(sections))return {};
  const visible=new Set(sections.filter(s=>s.visibility==="visible").map(s=>s.key));
  const output={};
  for(const key of palmLineKeys){
    const line=raw[key];
    if(!visible.has(key)||!Array.isArray(line)||line.length<3||line.length>8)continue;
    if(!line.every(p=>p&&[p.x,p.y].every(n=>percent?Number.isInteger(n)&&n>1&&n<99:Number.isFinite(n)&&n>.01&&n<.99)))continue;
    const candidate=line.map(({x,y})=>percent?{x:x/100,y:y/100}:{x,y});
    const steps=candidate.slice(1).map((p,i)=>length(p,candidate[i]));
    const end=length(candidate[0],candidate.at(-1)),total=steps.reduce((a,b)=>a+b,0);
    const fine=["sun","mercury"].includes(key);
    if(end<(fine ? .027 : .035)||total>end*1.7||steps.some(n=>n<(fine ? .007 : .010)||n>.39))continue;
    if(Object.values(output).some(other=>candidate.every(p=>other.some(q=>length(p,q)<.026))))continue;
    output[key]=candidate;
  }
  return output;
}
