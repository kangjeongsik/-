import {AdditiveBlending, BufferAttribute, BufferGeometry, CanvasTexture, OrthographicCamera, Points, PointsMaterial, Scene, WebGLRenderer} from "three";
import {gsap} from "gsap";

export function playLobbyBurst(canvas) {
  const gl=canvas.getContext("webgl2",{alpha:true,antialias:false,powerPreference:"low-power"});
  if(!gl)return null;
  let renderer;
  try {
    renderer=new WebGLRenderer({canvas,context:gl,alpha:true,antialias:false});
  } catch {
    return null;
  }
  renderer.setPixelRatio(Math.min(devicePixelRatio,1.35));
  renderer.setSize(canvas.clientWidth,canvas.clientHeight,false);
  renderer.setClearColor(0,0);
  const scene=new Scene();
  const camera=new OrthographicCamera(-140,140,140,-140,.1,10);
  camera.position.z=4;
  const geometry=new BufferGeometry();
  const points=new Float32Array(36*3);
  geometry.setAttribute("position",new BufferAttribute(points,3));
  const textureCanvas=document.createElement("canvas");
  textureCanvas.width=textureCanvas.height=32;
  const context=textureCanvas.getContext("2d");
  const gradient=context.createRadialGradient(16,16,0,16,16,16);
  gradient.addColorStop(0,"#fff");
  gradient.addColorStop(.28,"#ffffffa0");
  gradient.addColorStop(1,"#fff0");
  context.fillStyle=gradient;
  context.fillRect(0,0,32,32);
  const map=new CanvasTexture(textureCanvas);
  const material=new PointsMaterial({map,color:"#ffcf81",size:8,transparent:true,depthWrite:false,
    blending:AdditiveBlending,opacity:.8});
  const dust=new Points(geometry,material);
  dust.frustumCulled=false;
  scene.add(dust);
  const motion={time:0};
  const animation=gsap.to(motion,{time:1,duration:.61,ease:"power2.out",onUpdate:()=>{
    for(let i=0;i<36;i++){
      const angle=i*2.39996;
      const distance=motion.time*(32+(i*47)%103);
      points[i*3]=Math.cos(angle)*distance;
      points[i*3+1]=Math.sin(angle)*distance-18*motion.time**2;
    }
    geometry.attributes.position.needsUpdate=true;
    material.opacity=.91*(1-motion.time**2);
    renderer.render(scene,camera);
  }});
  return ()=>{
    animation.kill();
    geometry.dispose();
    material.dispose();
    map.dispose();
    renderer.dispose();
    renderer.forceContextLoss();
  };
}
