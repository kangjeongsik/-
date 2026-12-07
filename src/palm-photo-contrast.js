// Accent local luminance on the actual palm. Never move pixels or draw creases.
// A soft inset keeps the skin boundary out of the enhancement.
export function palmLocalContrast(luma,width,height,region){
  if(!Array.isArray(region)||region.length<5||
    region.some(p=>![p?.x,p?.y].every(v=>Number.isFinite(v)&&v>0&&v<1)))return luma;
  const w=width,h=height,step=w+1,points=region.map(p=>({x:p.x*w,y:p.y*h}));
  const r=Math.max(4,Math.round(Math.min(w,h)*.024));
  const sums=new Float32Array((w+1)*(h+1));
  for(let y=0;y<h;y++){
    let row=0;
    for(let x=0;x<w;x++){row+=luma[y*w+x];sums[(y+1)*step+x+1]=sums[y*step+x+1]+row;}
  }
  const output=luma.slice();
  for(let y=1;y<h-1;y++){
    const bounds=[];
    for(let i=0,j=points.length-1;i<points.length;j=i++){
      const a=points[i],b=points[j];
      if((a.y>y)!==(b.y>y))bounds.push(a.x+(y-a.y)*(b.x-a.x)/(b.y-a.y));
    }
    if(!bounds.length)continue;
    bounds.sort((a,b)=>a-b);
    const top=Math.max(0,y-r),bottom=Math.min(h,y+r+1);
    for(let i=0;i+1<bounds.length;i+=2){
      const [left,right]=[bounds[i],bounds[i+1]];
      for(let x=Math.max(1,Math.ceil(left));x<Math.min(w-1,right);x++){
        const fade=Math.min(1,(x-left)/r,(right-x)/r);
        if(fade<=0)continue;
        const l=Math.max(0,x-r),u=Math.min(w,x+r+1);
        const average=(sums[bottom*step+u]-sums[bottom*step+l]-sums[top*step+u]+sums[top*step+l])/((bottom-top)*(u-l));
        const here=luma[y*w+x],local=here-average;
        if(Math.abs(local)<1.0||here<32||here>225&&local>=-2)continue;
        output[y*w+x]=Math.min(255,Math.max(0,here+Math.max(-26,Math.min(15,local*1.05))*fade));
      }
    }
  }
  return output;
}

export async function palmAnalysisImage(photo){
  if(!photo?.region||!photo?.image)return photo?.image;
  const img=new Image(),canvas=document.createElement("canvas");
  try{
    img.src=photo.image;await img.decode();
    canvas.width=img.naturalWidth;canvas.height=img.naturalHeight;
    const ctx=canvas.getContext("2d",{willReadFrequently:true});
    ctx.drawImage(img,0,0);
    const data=ctx.getImageData(0,0,canvas.width,canvas.height),rgba=data.data;
    const luma=new Float32Array(rgba.length/4);
    for(let i=0;i<luma.length;i++)luma[i]=rgba[i*4]*.2126+rgba[i*4+1]*.7152+rgba[i*4+2]*.0722;
    const enhanced=palmLocalContrast(luma,canvas.width,canvas.height,photo.region);
    for(let i=0;i<luma.length;i++){
      const delta=enhanced[i]-luma[i];
      if(delta){rgba[i*4]+=delta;rgba[i*4+1]+=delta;rgba[i*4+2]+=delta;}
    }
    ctx.putImageData(data,0,0);
    for(const quality of [.89,.83,.76,.69]){
      const value=canvas.toDataURL("image/jpeg",quality);
      if(value.startsWith("data:image/jpeg;base64,/9j/")&&value.length<=85000)return value;
    }
    return photo.image;
  }catch{return photo.image;}
  finally{img.removeAttribute("src");canvas.width=0;}
}
