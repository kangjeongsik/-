/* Test-only keepsake portrait. Segmentation labels come from MediaPipe SelfieMulticlass.
   The installation keeps the model on this device. None of the masks or artwork is serialized to storage. */
import {facePortraitViewport} from "./face-portrait-geometry.js";
export const W=320,H=360;
const N=W*H, clamp=(n,a=0,b=1)=>Math.min(b,Math.max(a,n));
const ramp=(a,b,x)=>clamp((x-a)/(b-a));
const ease=(a,b,x)=>{const t=ramp(a,b,x);return t*t*(3-2*t);};
const paper=[251,245,229], ink=[37,29,24];
const quantile=(value,p,fallback)=>{value.sort((a,b)=>a-b);return value[Math.floor((value.length-1)*p)]??fallback;};
const mix=(a,b,f)=>a+(b-a)*f;
const luma=(r,g,b)=>.2126*r+.7152*g+.0722*b;
const inside=(x,y)=>x>=0&&y>=0&&x<W&&y<H;
const at=(a,x,y)=>a[Math.round(clamp(y,0,H-1))*W+Math.round(clamp(x,0,W-1))];
const round=(a)=>Math.round(a*10)/10;
const num=([x,y])=>round(x)+" "+round(y);

export function studyViewport(geometry,aspect){
  const view=facePortraitViewport(geometry,aspect);
  if(!view)throw Error("얼굴의 눈매와 윤곽이 선명한 사진으로 다시 시도해 주세요.");
  const s=.90,dx=160*(1-s),dy=14;
  const project=p=>{const [x,y]=view.project(p);return [dx+x*s,dy+y*s];};
  const xy=view.outline.map(project),xs=xy.map(x=>x[0]),ys=xy.map(x=>x[1]);
  const top=Math.min(...ys),bottom=Math.max(...ys),left=Math.min(...xs),right=Math.max(...xs);
  return {project,s,dx,dy,left,right,top,bottom,cx:(left+right)/2,w:right-left,h:bottom-top};
}

function canvas(w=W,h=H){const c=document.createElement("canvas");c.width=w;c.height=h;return c;}
function box(a,r){
  const v=new Float32Array(N), out=new Float32Array(N), multiple=1/(2*r+1);
  for(let y=0;y<H;y++){
    let sum=a[y*W]*(r+1);
    for(let j=1;j<=r;j++)sum+=a[y*W+j];
    for(let x=0;x<W;x++){
      v[y*W+x]=sum*multiple;
      sum+=a[y*W+Math.min(W-1,x+r+1)]-a[y*W+Math.max(0,x-r)];
    }
  }
  for(let x=0;x<W;x++){
    let sum=v[x]*(r+1);
    for(let j=1;j<=r;j++)sum+=v[j*W+x];
    for(let y=0;y<H;y++){
      out[y*W+x]=sum*multiple;
      sum+=v[Math.min(H-1,y+r+1)*W+x]-v[Math.max(0,y-r)*W+x];
    }
  }
  return out;
}

function mapsFrom(segmenter,source){
  let masks;
  segmenter.segment(source,result=>{
    const origin=result.confidenceMasks;
    if(!origin||origin.length!==6)throw Error("설치된 초상 모델이 올바르지 않습니다.");
    masks=origin.map(mask=>{
      const {width:w,height:h}=mask, data=mask.getAsFloat32Array(), out=new Float32Array(N);
      if(!w||!h||data.length!==w*h)throw Error("초상 부위 데이터를 읽지 못했습니다.");
      if(w===W&&h===H){out.set(data);return out;}
      for(let y=0;y<H;y++){
        const sy=clamp((y+.5)*h/H-.5,0,h-1),i=Math.floor(sy),j=Math.min(h-1,i+1);
        for(let x=0;x<W;x++){
          const sx=clamp((x+.5)*w/W-.5,0,w-1),k=Math.floor(sx),l=Math.min(w-1,k+1);
          out[y*W+x]=mix(mix(data[i*w+k],data[i*w+l],sx-k),mix(data[j*w+k],data[j*w+l],sx-k),sy-i);
        }
      }
      return out;
    });
  });
  if(!masks)throw Error("초상 부위 데이터를 읽지 못했습니다.");
  return masks;
}

function mainBlob(a,seed,min){
  const seen=new Uint8Array(N),q=new Int32Array(N);
  let strongest=0,winner=null;
  for(let i=0;i<N;i++){
    if(seen[i]||a[i]<.32)continue;
    let cursor=0,end=1,hits=0;seen[i]=1;q[0]=i;
    while(cursor<end){
      const j=q[cursor++],y=Math.floor(j/W),x=j%W;
      if(a[j]>.48&&seed(x,y))hits++;
      for(const k of [x>0?j-1:-1,x<W-1?j+1:-1,j-W,j+W]){
        if(k<0||k>=N||seen[k]||a[k]<.32)continue;
        seen[k]=1;q[end++]=k;
      }
    }
    if(end<min||hits<6)continue;
    const s=hits*3+Math.min(end,hits*8);
    if(s>strongest){strongest=s;winner=q.slice(0,end);}
  }
  const mask=new Float32Array(N);
  if(winner)for(const i of winner)mask[i]=1;
  return box(box(mask,1),1);
}

export function portraitFields(pixel,maps,view){
  const {left,right,top,bottom,cx,w,h}=view;
  const hair=new Float32Array(N), head=new Float32Array(N), body=new Float32Array(N), face=new Float32Array(N), light=new Float32Array(N);
  for(let i=0;i<N;i++){
    const x=i%W,y=Math.floor(i/W),p=i*4;
    const valid=pixel[p+3]>240?1:0;
    const subject=1-ease(.53,.92,maps[0][i]);
    light[i]=valid?luma(pixel[p],pixel[p+1],pixel[p+2]):170;
    hair[i]=valid*subject*maps[1][i]*(1-ease(w*.72,w*.97,Math.abs(x-cx)))*(1-ease(bottom+h*.28,bottom+h*.43,y));
    face[i]=valid*subject*maps[3][i];
    head[i]=valid*subject*Math.min(1,maps[2][i]+maps[3][i]);
    body[i]=valid*subject*maps[4][i]*ease(top+h*.56,bottom+h*.05,y);
  }
  const faceMask=mainBlob(face,(x,y)=>x>left+w*.31&&x<right-w*.31&&y>top+h*.40&&y<bottom-h*.15,150);
  if(faceMask.reduce((n,v)=>n+(v>.5),0)<500)throw Error("사진에서 얼굴 영역을 충분히 찾지 못했습니다. 조명을 고르게 하고 얼굴과 어깨가 보이게 다시 시도해 주세요.");
  const neighborhood=box(hair,2);
  for(let i=0;i<N;i++)hair[i]*=ease(.14,.55,neighborhood[i]);
  const hairMask=mainBlob(hair,(x,y)=>Math.abs(x-cx)<w*.69&&y<top+h*.55,55);
  // Neck and ears are drawn from the segmented skin, not a synthetic bust shape.
  const headMask=mainBlob(head,(x,y)=>Math.abs(x-cx)<w*.26&&y>top+h*.34&&y<bottom,120);
  const bodyMask=mainBlob(body,(x,y)=>Math.abs(x-cx)<w*.75&&y>bottom-h*.02,85);
  const medium=box(box(light,3),2),wide=box(box(medium,9),7);
  return {hairMask,faceMask,headMask,bodyMask,medium,wide};
}

function flowStrands(ctx,fields,v){
  const {hairMask:m,medium:l}=fields,{cx,w,top,h}=v;
  const split=cx-w*.07, crown=top-h*.24;
  const random=n=>{const s=Math.sin(n*1651.763+8.194)*16521.7012;return s-Math.floor(s);};
  function dir(x,y,dx0,dy0){
    const side=x<split?-1:1;
    const b=clamp((y-crown)/(h*.48));
    const bx=side*(1-b*.81),by=.18+b*.99, base=Math.hypot(bx,by);
    let xx=0,xy=0,yy=0;
    for(let a=-4;a<=4;a+=4)for(let b=-4;b<=4;b+=4){
      const dx=at(l,x+a+2,y+b)-at(l,x+a-2,y+b),dy=at(l,x+a,y+b+2)-at(l,x+a,y+b-2);
      xx+=dx*dx;yy+=dy*dy;xy+=dx*dy;
    }
    const angle=Math.atan2(2*xy,xx-yy)/2+Math.PI/2;
    let gx=Math.cos(angle),gy=Math.sin(angle);
    const strength=clamp(Math.hypot(xx-yy,2*xy)/(xx+yy+160))*.68;
    if(gx*bx+gy*by<0){gx=-gx;gy=-gy;}
    let dx=mix(bx/base,gx,strength),dy=mix(by/base,gy,strength);
    if(dx*dx0+dy*dy0<0){dx=-dx;dy=-dy;}
    return [dx,dy];
  }
  const written=new Uint8Array(N);
  for(let row=0;row<22;row++)for(let col=0;col<30;col++){
    const k=1+row*30+col;
    const x=cx-w*.84+((col+random(k+.11))/29)*w*1.68;
    const y=top-h*.34+((row+random(k+.25))/21)*h*1.18;
    if(!inside(x,y)||at(m,x,y)<.90||at(written,x,y))continue;
    const path=[[x,y]];
    let dx=x<split?-1:1,dy=.3,px=x,py=y;
    const length=10+Math.floor(random(k+.75)*26);
    for(let n=0;n<length;n++){
      [dx,dy]=dir(px,py,dx,dy);
      px+=dx*1.55;py+=dy*1.55;
      if(!inside(px,py)||at(m,px,py)<.78||n>4&&at(written,px,py))break;
      path.push([px,py]);
    }
    if(path.length<7)continue;
    for(const [i,j] of path){
      const p=Math.round(j)*W+Math.round(i);
      if(p>=0&&p<N){written[p]=1;written[p-1]=1;written[p+1]=1;}
    }
    let offset=0;
    if(random(k+.45)>.85)offset=1;
    ctx.lineCap="round";ctx.lineJoin="round";
    for(let i=1;i<path.length;i++){
      const t=i/path.length;ctx.beginPath();ctx.moveTo(...path[i-1]);ctx.lineTo(...path[i]);
      ctx.strokeStyle=offset?"rgba(249,235,204,.68)":"rgba(230,209,172,.43)";
      ctx.lineWidth=(.68+offset*.48)*(.55+Math.sin(t*Math.PI)*.90);
      ctx.stroke();
    }
  }
}

function paintBase(pixel,fields,view,bands){
  const {hairMask,faceMask,headMask,bodyMask,medium,wide}=fields;
  const {cx,w,h,top,bottom}=view;
  const rgba=new Uint8ClampedArray(N*4), sampled=[],hairTones=[],garmentTones=[];
  for(let i=0;i<N;i+=3){
    const x=i%W,y=Math.floor(i/W),u=Math.abs(x-cx)/w,t=(y-top)/h;
    if(u<.36&&t>.34&&t<.65&&faceMask[i]>.95&&hairMask[i]<.05)sampled.push(medium[i]);
    if(hairMask[i]>.9)hairTones.push(medium[i]);
    if(bodyMask[i]>.9)garmentTones.push(medium[i]);
  }
  const faceMid=quantile(sampled,.51,160),hairMid=quantile(hairTones,.5,65),bodyMid=quantile(garmentTones,.5,49);
  for(let i=0;i<N;i++){
    const x=i%W,y=Math.floor(i/W),p=i*4,u=(x-cx)/w,t=(y-top)/h;
    const f=faceMask[i],skin=headMask[i],hair=hairMask[i],clothes=bodyMask[i];
    let red=paper[0],green=paper[1],blue=paper[2];
    const put=(r,g,b,k)=>{red=mix(red,r,k);green=mix(green,g,k);blue=mix(blue,b,k);};
    if(pixel[p+3]<220){rgba[p]=red;rgba[p+1]=green;rgba[p+2]=blue;rgba[p+3]=255;continue;}
    const base=wide[i],tone=medium[i];
    const local=(tone-base)*.70+(tone-faceMid)*.30;
    if(clothes>.02){
      const texture=ease(bodyMid-9,bodyMid+42,tone)+.30*ease(5,28,tone-base);
      const garment=clamp(24+Math.round(texture*5)*7,23,84);
      put(garment+13,garment+4,garment-3,ease(.12,.81,clothes)*ease(356,326,y));
      bands[i]=clothes>.63&&y<335?(texture>.44?4:5):bands[i];
    }
    if(skin>.02){
      const faceShade=ease(-7,-28,local)*(.28+.72*ease(.10,.41,Math.abs(u)));
      const underJaw=ease(.83,1.00,t)*(1-ease(1.16,1.39,t))*(.4+.6*ease(-4,-30,local));
      const secondary=(1-f)*.54*ease(12,-27,local);
      const shade=clamp(Math.max(faceShade,underJaw*(1-f),secondary));
      const deep=ease(.42,.90,shade), soft=ease(.06,.62,shade);
      if(f>.4)put(249,239,215,ease(.06,.85,f));
      if(shade>.05)put(151,121,91,ease(.05,.77,skin)*(.33*soft+.33*deep));
      if(skin>.7&&shade>.34)bands[i]=shade>.61?3:2;
      if(skin>.18&&skin<.68&&f<.50&&t>.39&&y<bottom+h*.25)put(93,70,47,ease(.08,.42,skin)*(1-ease(.43,.78,skin))*.56);
    }
    if(hair>.02){
      const bright=ease(hairMid-8,hairMid+45,tone)*.72+ease(-2,26,tone-base)*.28;
      const core=ease(.13,.82,hair);
      const band=Math.round(bright*4)/4;
      put(ink[0]+55*band,ink[1]+48*band,ink[2]+40*band,core);
      if(hair>.57)bands[i]=5;
    }
    rgba[p]=red;rgba[p+1]=green;rgba[p+2]=blue;rgba[p+3]=255;
  }
  return rgba;
}

function measuredFeatures(ctx,geometry,portrait,v,fields){
  const draw=(d,c,w)=>{
    if(!d)return;
    ctx.strokeStyle=c;ctx.lineWidth=w;ctx.lineCap="round";ctx.lineJoin="round";ctx.stroke(new Path2D(d));
  };
  const shade="rgba(78,51,30,.69)";
  const face=geometry.facePortrait;
  ctx.save();ctx.translate(v.dx,v.dy);ctx.scale(v.s,v.s);
  const edges=portrait.ink?.edges??[];
  for(const line of edges){
    if(line.name==="jaw")draw(line.d,"#49372b",2.05);
    if(line.name.startsWith("temple"))draw(line.d,"rgba(74,48,31,.64)",1.30);
    if(line.name==="mouth")draw(line.d,"#473127",1.9);
    if(line.name==="lower-lip")draw(line.d,shade,.88);
    if(line.name==="nose-left"||line.name==="nose-right")draw(line.d,shade,1.18);
    if(line.name==="nose-tip")draw(line.d,shade,.79);
    if(line.name.startsWith("brow"))draw(line.d,"#37281e",2.18);
  }
  for(const eye of portrait.ink?.eyes??[]){
    ctx.save();ctx.clip(new Path2D(eye.mask));
    ctx.fillStyle="#39291e";ctx.beginPath();ctx.arc(eye.cx,eye.cy,eye.r,0,Math.PI*2);ctx.fill();
    ctx.fillStyle="#fef6e6";ctx.beginPath();ctx.arc(eye.cx-eye.r*.28,eye.cy-eye.r*.30,Math.max(.68,eye.r*.24),0,Math.PI*2);ctx.fill();
    ctx.restore();
    draw(eye.upper,"#332319",2.00);draw(eye.lower,shade,1.00);
  }
  ctx.restore();

  // Small ink brush accents based on measured nose/lip geometry, not a generic expression.
  for(const [source,alpha,minw,maxw] of [[face?.noseTip,.57,.82,2.2],[face?.mouthSeam,.39,.65,1.25]]){
    if(!source||source.length<6)continue;
    const points=source.map(v.project);
    for(let i=1;i<points.length;i++){
      const a=points[i-1],b=points[i],mid=[(a[0]+b[0])/2,(a[1]+b[1])/2];
      if(at(fields.hairMask,...mid)>.28)continue;
      const ratio=i/(points.length-1);
      const pigment=1-ease(28,75,at(fields.medium,...mid)-at(fields.wide,...mid));
      draw("M"+num(a)+" Q"+num(mid)+" "+num(b),"rgba(72,43,24,"+(alpha*pigment)+")",
        mix(minw,maxw,.5+.5*Math.cos(ratio*4*Math.PI)));
    }
  }
}

export function renderStudy(source,geometry,portrait,segmenter){
  const v=studyViewport(geometry,source.width/source.height),work=canvas(),forModel=canvas(),base=canvas(),details=canvas(W*2,H*2),result=canvas(W*2,H*2);
  try{
    const workCtx=work.getContext("2d",{willReadFrequently:true});
    const c=forModel.getContext("2d"),b=base.getContext("2d"),out=result.getContext("2d");
    const [x0,y0]=v.project({x:0,y:0}),[x1,y1]=v.project({x:1,y:1});
    workCtx.imageSmoothingQuality="high";workCtx.drawImage(source,x0,y0,x1-x0,y1-y0);
    c.fillStyle="#bebebe";c.fillRect(0,0,W,H);c.drawImage(work,0,0);
    const data=workCtx.getImageData(0,0,W,H),fields=portraitFields(data.data,mapsFrom(segmenter,forModel),v);
    const bands=new Uint8Array(N);
    data.data.set(paintBase(data.data,fields,v,bands));b.putImageData(data,0,0);
    out.imageSmoothingQuality="high";out.drawImage(base,0,0,result.width,result.height);out.scale(2,2);
    flowStrands(out,fields,v);
    const features=details.getContext("2d");
    features.scale(2,2);measuredFeatures(features,geometry,portrait,v,fields);
    // Where the actual hair overlaps the brows, keep the hair in front.
    const overlap=b.createImageData(W,H);
    fields.hairMask.forEach((score,i)=>overlap.data[i*4+3]=Math.round(ease(.24,.76,score)*255));
    b.putImageData(overlap,0,0);
    features.globalCompositeOperation="destination-out";features.drawImage(base,0,0);
    out.drawImage(details,0,0,W,H);
    return {canvas:result,bands};
  }catch(error){result.width=0;throw error;}
  finally{work.width=forModel.width=base.width=details.width=0;}
}

const ordered8=[
  0,48,12,60,3,51,15,63,32,16,44,28,35,19,47,31,8,56,4,52,11,59,7,55,40,24,36,20,43,27,39,23,
  2,50,14,62,1,49,13,61,34,18,46,30,33,17,45,29,10,58,6,54,9,57,5,53,42,26,38,22,41,25,37,21
];
export function printStudy(study,pixels){
  if(![384,576].includes(pixels))throw Error("영수증 폭을 다시 선택해 주세요.");
  const out=canvas(pixels,Math.round(pixels*H/W)),ctx=out.getContext("2d",{willReadFrequently:true});
  ctx.imageSmoothingQuality="high";ctx.drawImage(study.canvas,0,0,out.width,out.height);
  const raster=ctx.getImageData(0,0,out.width,out.height),scale=out.width/W;
  for(let y=0;y<out.height;y++)for(let x=0;x<out.width;x++){
    const pos=y*out.width+x,i=pos*4, value=luma(raster.data[i],raster.data[i+1],raster.data[i+2]);
    const classHint=study.bands[Math.floor(y/scale)*W+Math.floor(x/scale)]??0;
    const threshold=ordered8[((y&7)<<3)+(x&7)];
    let black=value<111;
    if(!black&&classHint>=2&&value<219){
      const amount=clamp((212-value)/133);
      black=threshold<64*amount*(classHint>=4?.86:.56);
    }else if(!black&&value<145){
      black=threshold<10;
    }
    const bit=black?0:255;
    raster.data[i]=raster.data[i+1]=raster.data[i+2]=bit;
    raster.data[i+3]=255;
  }
  ctx.putImageData(raster,0,0);
  return out;
}
