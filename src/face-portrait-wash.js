import {facePortraitViewport} from "./face-portrait-geometry.js";

const W=320,H=360;
const clamp=(v,a=0,b=1)=>Math.min(b,Math.max(a,v));
const ease=(a,b,x)=>{const t=clamp((x-a)/(b-a));return t*t*(3-2*t);};
const luminance=(r,g,b)=>.2126*r+.7152*g+.0722*b;
function quantile(values,p,fallback){
  values.sort((a,b)=>a-b);
  return values[Math.floor((values.length-1)*p)]??fallback;
}

function subjectBox(view){
  const points=view.outline.map(view.project);
  const left=Math.min(...points.map(p=>p[0])),right=Math.max(...points.map(p=>p[0]));
  const top=Math.min(...points.map(p=>p[1])),bottom=Math.max(...points.map(p=>p[1]));
  return {left,right,top,bottom,cx:(left+right)/2,w:right-left,h:bottom-top};
}

function keepContours(confidence){
  const seen=new Uint8Array(W*H),keep=new Uint8Array(W*H),todo=new Int32Array(W*H);
  for(let i=0;i<seen.length;i++){
    if(seen[i]||confidence[i]<.36)continue;
    let first=0,last=1;
    todo[0]=i;seen[i]=1;
    while(first<last){
      const p=todo[first++],x=p%W;
      for(const q of [x?p-1:-1,x<W-1?p+1:-1,p-W,p+W]){
        if(q<0||q>=seen.length||seen[q]||confidence[q]<.36)continue;
        seen[q]=1;todo[last++]=q;
      }
    }
    if(last>=72)for(let j=0;j<last;j++)keep[todo[j]]=1;
  }
  return keep;
}

// The raster is now only hair ink, never the face. The face is drawn from
// the measured vector paths, so grain, blemishes and camera shadows disappear.
export function paintFacePortrait(data,view){
  const box=subjectBox(view);
  const {top,h,w,cx}=box;
  const light=new Float32Array(W*H),soft=new Float32Array(W*H);
  const confidence=new Float32Array(W*H),out=new Uint8ClampedArray(W*H*4);
  for(let i=0;i<light.length;i++){
    const j=i*4;light[i]=luminance(data[j],data[j+1],data[j+2]);
  }
  for(let y=2;y<H-2;y++)for(let x=2;x<W-2;x++){
    const i=y*W+x;
    soft[i]=(light[i]*4+light[i-2]+light[i+2]+light[i-W*2]+light[i+W*2]+light[i-W-1]+light[i+W+1])/10;
  }
  const hair=[],skin=[];
  for(let y=3;y<H-4;y+=3){
    const dy=(y-top)/h;
    if(dy<-.23||dy>.65)continue;
    for(let x=3;x<W-4;x+=3){
      const dx=Math.abs((x-cx)/w),i=y*W+x;
      if(!data[i*4+3])continue;
      if(dx<.31&&dy<.13)hair.push(soft[i]);
      if(dy>.39&&dx>.14&&dx<.28)skin.push(soft[i]);
    }
  }
  const skinTone=quantile(skin,.61,154);
  const hairTone=quantile(hair,.32,skinTone);
  const delta=skinTone-hairTone;
  if(delta<11)return out;
  const darkLimit=hairTone+clamp(delta*.58,12,52);
  for(let y=3;y<H-3;y++){
    const dy=(y-top)/h;
    if(dy<-.33||dy>.92)continue;
    for(let x=Math.max(3,Math.floor(cx-w*.65));x<Math.min(W-3,cx+w*.65);x++){
      const p=y*W+x,k=p*4;
      if(data[k+3]<180)continue;
      const dx=Math.abs((x-cx)/w);
      const topWidth=.46+.14*ease(-.30,.10,dy);
      const boundary=1-ease(topWidth-.055,topWidth,dx);
      const cap=(1-ease(.16+dx*.22,.28+dx*.24,dy))*ease(-.33,-.20,dy);
      const sides=ease(.32,.45,dx)*(1-ease(.63,.92,dy))*ease(-.08,.06,dy);
      const shape=Math.max(cap,sides);
      if(shape*boundary<.04)continue;
      const isHair=1-ease(darkLimit-12,darkLimit+12,soft[p]);
      const warm=clamp((data[k]-data[k+2])/45,-1,1);
      const similarSkin=warm>.32&&soft[p]>skinTone-40;
      confidence[p]=shape*boundary*isHair*(similarSkin?.72:1);
    }
  }
  const keep=keepContours(confidence);
  for(let y=3;y<H-3;y++)for(let x=3;x<W-3;x++){
    const p=y*W+x,j=p*4;
    if(!keep[p])continue;
    const support=keep[p]+keep[p-1]+keep[p+1]+keep[p-W]+keep[p+W];
    if(support<3)continue;
    // Widely spaced tapered highlights describe hair direction rather than
    // photographic noise. The solid shape carries most of the drawing.
    const u=(x-cx)/w;
    const phase=(y+x*.36+u*u*36+Math.sin(u*5)*2)/11.8;
    const gap=phase-Math.floor(phase);
    const density=ease(.08,.67,confidence[p]);
    const white=gap<.105+(1-density)*.055&&support>=4;
    if(white)continue;
    out[j]=27;out[j+1]=25;out[j+2]=24;
    out[j+3]=support>=5?255:support===4?237:197;
  }
  return out;
}

export async function drawFacePortraitWash(photo,geometry,aspect){
  try{
    const view=facePortraitViewport(geometry,aspect);
    if(!view||typeof photo!=="string"||!/^data:image\/jpeg;base64,/u.test(photo))return null;
    const source=new Image();
    source.src=photo;
    await source.decode();
    if(!source.naturalWidth||!source.naturalHeight)return null;
    const work=document.createElement("canvas"),result=document.createElement("canvas");
    work.width=W;work.height=H;result.width=W*2;result.height=H*2;
    try{
      const ctx=work.getContext("2d",{willReadFrequently:true});
      const destination=result.getContext("2d");
      if(!ctx||!destination)return null;
      ctx.imageSmoothingEnabled=true;
      const [x0,y0]=view.project({x:0,y:0}),[x1,y1]=view.project({x:1,y:1});
      ctx.drawImage(source,x0,y0,x1-x0,y1-y0);
      const picture=ctx.getImageData(0,0,W,H);
      const ink=paintFacePortrait(picture.data,view);
      if(!ink.some((value,index)=>index%4===3&&value>190))return null;
      picture.data.set(ink);ctx.putImageData(picture,0,0);
      destination.imageSmoothingEnabled=true;
      destination.imageSmoothingQuality="high";
      destination.drawImage(work,0,0,result.width,result.height);
      const png=result.toDataURL("image/png");
      return png.length<750000?png:null;
    }finally{
      work.width=0;result.width=0;source.removeAttribute?.("src");
    }
  }catch{return null;}
}
