import React, {useEffect, useRef, useState} from "react";
import {gsap} from "gsap";

const elements=[
  ["목","#86c59b"],["화","#ee907c"],["토","#e8bb72"],["금","#eadab9"],["수","#8daee7"]
];
const media="/fortune-art/saju-oracle";

export function SajuCosmos({chart,compact=false}){
  const host=useRef(null);
  const [live,setLive]=useState(false);
  const counts=chart?.counts||null;
  useEffect(()=>{
    let dispose=()=>{};
    let active=true;
    void import("three").then(THREE=>{
      if(!active||!host.current)return;
      const surface=host.current;
      let renderer,frame=0,observer,visible=!document.hidden;
      try{
        const scene=new THREE.Scene();
        const camera=new THREE.PerspectiveCamera(34,1,.1,80);
        camera.position.set(0,.15,8.2);
        renderer=new THREE.WebGLRenderer({alpha:true,antialias:true,powerPreference:"low-power"});
        renderer.setPixelRatio(Math.min(devicePixelRatio||1,1.45));
        renderer.setSize(surface.clientWidth||320,surface.clientHeight||420,false);
        renderer.outputColorSpace=THREE.SRGBColorSpace;
        renderer.toneMapping=THREE.ACESFilmicToneMapping;
        renderer.toneMappingExposure=1.16;
        renderer.domElement.className="saju-cosmos-canvas";
        renderer.domElement.setAttribute("aria-hidden","true");
        surface.prepend(renderer.domElement);
        const ambient=new THREE.HemisphereLight(0xbeb4ff,0x211328,2.05);
        scene.add(ambient);
        const key=new THREE.PointLight(0xffd59a,54,28);
        key.position.set(2.8,3.3,4.7);scene.add(key);
        const violet=new THREE.PointLight(0x9070ff,24,22);
        violet.position.set(-3,-1.6,2.8);scene.add(violet);

        const rig=new THREE.Group();scene.add(rig);
        const center=new THREE.Mesh(
          new THREE.SphereGeometry(.34,48,36),
          new THREE.MeshPhysicalMaterial({color:0xffddaa,emissive:0xb8773c,emissiveIntensity:.58,metalness:.72,roughness:.19,clearcoat:1,clearcoatRoughness:.13})
        );
        rig.add(center);
        for(let i=0;i<4;i++){
          const ring=new THREE.Mesh(
            new THREE.TorusGeometry(1.85+i*.23,.018+i%2*.006,5,180),
            new THREE.MeshStandardMaterial({color:i%2?0xe7c88b:0x9e825d,metalness:.94,roughness:.22,emissive:0x765020,emissiveIntensity:.14})
          );
          ring.rotation.set(.62+i*.39,.22+i*.46,.25+i*.25);
          ring.userData.drift=(i%2?-.037:.031);
          rig.add(ring);
        }
        const nodes=[];
        elements.forEach(([label,color],i)=>{
          const amount=counts?Math.min(4,counts[label]||0):1;
          const angle=i*Math.PI*2/5-Math.PI/2;
          const radius=2.08;
          const mesh=new THREE.Mesh(
            new THREE.IcosahedronGeometry(.17+amount*.025,2),
            new THREE.MeshPhysicalMaterial({color,emissive:color,emissiveIntensity:amount?.62:.12,metalness:.54,roughness:.24,clearcoat:1})
          );
          mesh.position.set(Math.cos(angle)*radius,Math.sin(angle)*radius*.72,(i%2)*.25-.1);
          const light=new THREE.PointLight(color,amount?1.1:.22,2.2);
          light.position.copy(mesh.position);
          rig.add(mesh,light);nodes.push(mesh);
        });

        const random=(seed)=>{const value=Math.sin(seed*127.1+311.7)*43758.5453;return value-Math.floor(value);};
        const positions=new Float32Array(720*3);
        for(let i=0;i<720;i++){
          positions[i*3]=(random(i+1)-.5)*8;
          positions[i*3+1]=(random(i+721)-.5)*8;
          positions[i*3+2]=(random(i+1441)-.5)*5-1;
        }
        const dustGeometry=new THREE.BufferGeometry();
        dustGeometry.setAttribute("position",new THREE.BufferAttribute(positions,3));
        const dust=new THREE.Points(dustGeometry,new THREE.PointsMaterial({color:0xffdb9f,size:.018,transparent:true,opacity:.62,depthWrite:false,sizeAttenuation:true}));
        scene.add(dust);

        const resize=()=>{
          const width=Math.max(1,surface.clientWidth),height=Math.max(1,surface.clientHeight);
          renderer.setSize(width,height,false);camera.aspect=width/height;camera.updateProjectionMatrix();
        };
        observer=new ResizeObserver(resize);observer.observe(surface);
        const spin=gsap.to(rig.rotation,{y:`+=${Math.PI*2}`,duration:52,ease:"none",repeat:-1});
        const breathe=gsap.to(camera.position,{z:7.7,duration:4.8,ease:"sine.inOut",yoyo:true,repeat:-1});
        const tick=()=>{
          if(!visible||!renderer)return;
          rig.children.forEach(child=>{if(child.userData.drift)child.rotation.y+=child.userData.drift*.006;});
          nodes.forEach((node,i)=>{node.rotation.y+=.004+i*.0003;node.rotation.x+=.0018;});
          dust.rotation.y+=.00011;dust.rotation.x+=.00007;
          camera.lookAt(0,0,0);renderer.render(scene,camera);
          frame=requestAnimationFrame(tick);
        };
        const onVisibility=()=>{visible=!document.hidden;if(visible){cancelAnimationFrame(frame);tick();}else cancelAnimationFrame(frame);};
        document.addEventListener("visibilitychange",onVisibility);
        tick();setLive(true);
        dispose=()=>{
          cancelAnimationFrame(frame);observer?.disconnect();spin.kill();breathe.kill();
          document.removeEventListener("visibilitychange",onVisibility);
          scene.traverse(object=>{object.geometry?.dispose();if(object.material){for(const material of Array.isArray(object.material)?object.material:[object.material])material.dispose();}});
          renderer.dispose();renderer.domElement.remove();
        };
      }catch{
        renderer?.dispose();
      }
    }).catch(()=>{});
    return()=>{active=false;dispose();};
  },[counts]);
  return <section className={`saju-cosmos${compact?" saju-cosmos-compact":""}`} ref={host} data-live={live} aria-label={counts?"실제 사주 계산 결과의 오행 시각화":"오늘의 사주 오행 안내"}>
    <video className="saju-cosmos-film" autoPlay muted loop playsInline preload="metadata" poster={`${media}-poster.webp`} aria-hidden="true">
      <source src={`${media}.mp4`} type="video/mp4"/>
    </video>
    <div className="saju-cosmos-shade"/>
    <div className="saju-cosmos-fallback" aria-hidden="true"><i/><i/><i/><span>✦</span></div>
    <header className="saju-cosmos-heading"><small>FORTUNE · 五行</small><strong>{counts?"오늘, 당신의 오행":"하루의 기운이 모이는 자리"}</strong></header>
    <ul className="saju-cosmos-legend">{elements.map(([label,color])=><li key={label} style={{"--element-color":color}}><i/>{label}{counts&&<b>{counts[label]||0}</b>}</li>)}</ul>
    <small className="saju-cosmos-caption">{counts?"확정된 기둥에서 계산한 오행 구성 · 기운의 개수는 성격이나 운의 강도를 단정하지 않습니다.":"출생 정보를 입력하면 오늘을 이루는 사주 흐름을 펼쳐 보입니다."}</small>
  </section>;
}
