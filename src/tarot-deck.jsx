import React, { Component, Suspense, useEffect, useMemo, useRef, useState } from "react";
import { Canvas, useFrame, useLoader, useThree } from "@react-three/fiber";
import { AdditiveBlending, CanvasTexture, ExtrudeGeometry, MathUtils, PMREMGenerator, Shape, ShapeGeometry, SRGBColorSpace, TextureLoader } from "three";
import { RoomEnvironment } from "three/addons/environments/RoomEnvironment.js";
import { gsap } from "gsap";
import { shuffleProgress, shuffleCardVisible, tarotShuffleTime } from "./tarot-shuffle.js";
import { tarotPositions } from "./tarot-topics";

const foilMap = "/fortune-art/deck/foil.png";
const cardWidth = 1.47;
const cardHeight = 2.2;

function ShuffleTrails({ started }) {
  const points = useRef(null);
  const positions = useMemo(() => new Float32Array(126 * 3), []);
  const sprite = useMemo(() => {
    const canvas = document.createElement("canvas");
    canvas.width = 32;
    canvas.height = 32;
    const context = canvas.getContext("2d");
    const light = context.createRadialGradient(16,16,0,16,16,16);
    light.addColorStop(0,"#fff");
    light.addColorStop(.25,"#ffffffe0");
    light.addColorStop(.68,"#ffffff45");
    light.addColorStop(1,"#ffffff00");
    context.fillStyle = light;
    context.fillRect(0,0,32,32);
    return new CanvasTexture(canvas);
  }, []);
  useEffect(() => () => sprite.dispose(), [sprite]);
  useFrame(({ viewport }) => {
    if (!points.current) return;
    const progress = shuffleProgress(started.current);
    const spread = Math.sin(Math.PI * progress);
    const radius = Math.min(viewport.width * .35, 3.55);
    for (let i = 0; i < positions.length / 3; i++) {
      const arm = i % 3;
      const tail = Math.floor(i / 3) / 41;
      const angle = arm * Math.PI * 2 / 3 + progress * 7.2 - tail * 1.4;
      const distance = (.62 + tail * .45 + (i % 7) * .021) * radius * (.32 + spread * .68);
      positions[i * 3] = Math.cos(angle) * distance;
      positions[i * 3 + 1] = Math.sin(angle) * distance * .28 + .25 + Math.sin(i * 2.4) * .13;
      positions[i * 3 + 2] = Math.sin(angle + .46) * spread * 1.02 + (i % 11) * .07;
    }
    points.current.geometry.attributes.position.needsUpdate = true;
    points.current.material.opacity = spread * .75;
  });
  return <points ref={points} frustumCulled={false}>
    <bufferGeometry><bufferAttribute attach="attributes-position" args={[positions,3]}/></bufferGeometry>
    <pointsMaterial map={sprite} color="#ffcb79" size={.071} opacity={0} transparent depthWrite={false} blending={AdditiveBlending}/>
  </points>;
}

function TarotOrbit({ shuffling }) {
  return <div className={`tarot-deck-orbit${shuffling ? " tarot-orbit-charged" : ""}`}>
    <span className="tarot-orbit-runes">
      {["✧","✶","♄","☉","♃","☽","✧","♀","☿","✷","♆","♅"].map((rune, i) =>
        <i key={i} style={{"--rune-rotation":`${i * 30}deg`}}>{rune}</i>)}
    </span>
    <span className="tarot-orbit-seal"/>
    <span className="tarot-orbit-sweep"/>
  </div>;
}

function makeCardGeometry() {
  const x = cardWidth / 2, y = cardHeight / 2, radius = .046;
  const shape = new Shape();
  shape.moveTo(-x + radius, -y);
  shape.lineTo(x - radius, -y);
  shape.quadraticCurveTo(x, -y, x, -y + radius);
  shape.lineTo(x, y - radius);
  shape.quadraticCurveTo(x, y, x - radius, y);
  shape.lineTo(-x + radius, y);
  shape.quadraticCurveTo(-x, y, -x, y - radius);
  shape.lineTo(-x, -y + radius);
  shape.quadraticCurveTo(-x, -y, -x + radius, -y);
  const face = new ShapeGeometry(shape, 6);
  const points = face.attributes.position, uv = face.attributes.uv;
  for (let i = 0; i < points.count; i++) uv.setXY(i, .5 + points.getX(i)/cardWidth, .5 + points.getY(i)/cardHeight);
  const edge = new ExtrudeGeometry(shape, {depth: .011, bevelEnabled: true, bevelThickness: .0025, bevelSize: .0045, bevelSegments: 2, curveSegments: 6, steps: 1});
  edge.translate(0, 0, -.0055);
  return {face,edge};
}

export function preloadTarotBack(back) {
  useLoader.preload(TextureLoader, [back, foilMap]);
}

class SceneBoundary extends Component {
  state = { failed: false };
  static getDerivedStateFromError() {
    return { failed: true };
  }
  render() {
    return this.state.failed ? this.props.fallback : this.props.children;
  }
}

function CardScene({ cards, picked, motion, back, effects, shuffling, shuffleStarted, startShuffle, stage, surface, sceneReady, onSceneReady }) {
  const [texture, foil] = useLoader(TextureLoader, [back, foilMap]);
  texture.colorSpace = SRGBColorSpace;
  texture.anisotropy = 12;
  foil.anisotropy = 8;
  const faceMaterial = {
    map: texture, metalnessMap: foil, roughnessMap: foil, metalness: .92, roughness: 1,
    specularIntensity: .055, clearcoat: .015, clearcoatRoughness: .5, envMapIntensity: .19
  };
  const {face,edge} = useMemo(makeCardGeometry, []);
  const row = useRef(null);
  const rendered = useRef(false);
  const { gl, scene } = useThree();
  useEffect(() => {
    const room = new RoomEnvironment();
    const generator = new PMREMGenerator(gl);
    const environment = generator.fromScene(room, .08);
    scene.environment = environment.texture;
    room.dispose();
    generator.dispose();
    return () => {
      scene.environment = null;
      environment.dispose();
      face.dispose();
      edge.dispose();
    };
  }, [gl, scene, face, edge]);

  useFrame(({ clock, viewport, size, camera }, delta) => {
    if (!stage.current || !surface.current || !size.width || !size.height) return;
    const units = viewport.height / size.height;
    const stageHeight = stage.current.offsetHeight;
    if (!stageHeight) return;
    if (!rendered.current) {
      rendered.current = true;
      onSceneReady(true);
    }
    if (shuffling && sceneReady && shuffleStarted.current === null) startShuffle();
    // The renderer is the deck surface, not the whole screen. Only the physical portrait kiosk uses a smaller card fit.
    const portraitKiosk = surface.current.ownerDocument.defaultView?.matchMedia("(orientation: portrait) and (min-width: 700px) and (min-height: 950px)").matches;
    const scale = Math.min(stageHeight * units / (portraitKiosk ? 3.35 : 2.94), viewport.width / (portraitKiosk ? 3.18 : 2.52)) * (portraitKiosk ? .83 : 1);
    const time = effects ? clock.elapsedTime : 0;
    const progress = shuffleProgress(shuffleStarted.current);
    const spread = MathUtils.smoothstep(progress, .04, .35) * (1 - MathUtils.smoothstep(progress, .68, 1));
    const deal = shuffling && effects ? MathUtils.smoothstep(progress, .82, 1) : 1;
    const state = motion.current;
    state.display = effects ? MathUtils.damp(state.display, state.position, 28, delta) : state.position;
    row.current.scale.setScalar(scale);
    const rowY = (size.height / 2 - stageHeight / 2 - stage.current.offsetTop) * units;
    row.current.position.y = rowY;
    row.current.children.forEach((card, index) => {
      const flight = state.flight;
      if (flight?.index === index) {
        const lift = MathUtils.smoothstep(flight.progress, 0, .31);
        const travel = MathUtils.smootherstep(flight.progress, .25, 1);
        const depth = .13 * scale + lift * .98 * (1 - travel);
        const factor = (camera.position.z - depth) / camera.position.z;
        const target = flight.target.getBoundingClientRect();
        const bounds = surface.current.getBoundingClientRect();
        const targetX = (target.left + target.width / 2 - bounds.left - size.width / 2) * units;
        const targetY = (size.height / 2 - (target.top + target.height / 2 - bounds.top)) * units;
        const y = MathUtils.lerp(rowY + .13 * lift, targetY, travel) + Math.sin(Math.PI * travel) * .22;
        card.visible = true;
        card.position.set(targetX * travel * factor / scale, (y * factor - rowY) / scale, depth / scale);
        card.rotation.set(-.12 * (1 - travel) + Math.sin(travel * Math.PI) * .16,
          Math.sin(travel * Math.PI) * -.54, Math.sin(travel * Math.PI) * .18 * -Math.sign(targetX));
        card.scale.setScalar(MathUtils.lerp(1.055, target.height * units * factor / (cardHeight * scale), travel));
        return;
      }
      const collapsed = state.collapse.reduce((total, gap) =>
        total + gap.value * (MathUtils.clamp(index-gap.index,0,1)-MathUtils.clamp(state.display-gap.index,0,1)), 0);
      const distance = index - state.display - collapsed;
      const absolute = Math.abs(distance);
      card.visible = shuffleCardVisible(distance, deal) && !picked.has(cards[index].id);
      if (!card.visible) return;
      const focus = Math.max(0, 1 - absolute);
      card.position.set(
        distance * .83 + Math.tanh(distance * 1.75) * .56,
        -Math.min(absolute, 5) * .075 + Math.sin(time * 1.8) * .035 * focus,
        -.68 * absolute + .13 * focus
      );
      card.rotation.set(
        -.08 - focus * .04,
        -Math.tanh(distance * 1.4) * .65 + state.tilt * focus,
        -Math.tanh(distance) * .13
      );
      card.scale.setScalar(1 + .055 * focus);
      if (deal < 1) {
        const angle = distance * .28 + progress * Math.PI * 1.85;
        const radius = Math.min(2.65, viewport.width / scale * .36);
        card.position.set(
          MathUtils.lerp(Math.cos(angle) * radius * spread, card.position.x, deal),
          MathUtils.lerp(Math.sin(angle) * .69 * spread, card.position.y, deal),
          MathUtils.lerp(Math.sin(angle + .7) * 1.04 * spread - .65 + distance * .018, card.position.z, deal)
        );
        card.rotation.set(
          MathUtils.lerp(spread * (.28 + Math.sin(angle) * .55), card.rotation.x, deal),
          MathUtils.lerp(spread * (angle + (distance % 2) * .6), card.rotation.y, deal),
          MathUtils.lerp(spread * Math.cos(angle) * .64, card.rotation.z, deal)
        );
        card.scale.setScalar(MathUtils.lerp(.56 + .065 * spread, card.scale.x, deal));
      }
    });
  });

  return <>
    <hemisphereLight args={["#ffe3c4", "#302047", .92]}/>
    <directionalLight position={[-3, 4, 5]} intensity={2.35} color="#ffe3b0"/>
    <directionalLight position={[4, 1, -2]} intensity={1.8} color="#b998ed"/>
    <pointLight position={[1, -1, 2]} intensity={2.6} color="#edaa60"/>
    {shuffling && effects && <ShuffleTrails started={shuffleStarted}/>}
    <group ref={row}>
      {cards.map(card => <group key={card.id} visible={false}>
        <mesh geometry={edge}>
          <meshPhysicalMaterial color="#654729" metalness={.54} roughness={.36} clearcoat={.38}/>
        </mesh>
        <mesh geometry={face} position={[0, 0, .0085]}>
          <meshPhysicalMaterial {...faceMaterial}/>
        </mesh>
        <mesh geometry={face} position={[0, 0, -.0085]} rotation={[0, Math.PI, 0]}>
          <meshPhysicalMaterial {...faceMaterial}/>
        </mesh>
      </group>)}
    </group>
  </>;
}

function FlatDeck({ cards, position, picked, back, shuffling, startShuffle, flying }) {
  useEffect(() => { if (shuffling) startShuffle(); }, [shuffling, startShuffle]);
  return <div className={`tarot-deck-flat${shuffling ? " tarot-flat-shuffling" : ""}`} style={shuffling ? {"--tarot-shuffle-time": `${tarotShuffleTime}ms`} : undefined} aria-hidden="true">
    {cards.map((card, index) => Math.abs(index - position) <= 3 && !picked.has(card.id) && index !== flying &&
      <img key={card.id} src={back} alt="" draggable="false" style={{ "--offset": index - position, zIndex: 4 - Math.abs(index - position) }}/>)}
  </div>;
}

function supportsWebGL() {
  try {
    const context = document.createElement("canvas").getContext("webgl2");
    if (!context) return false;
    const info = context.getExtension("WEBGL_debug_renderer_info");
    const renderer = info ? context.getParameter(info.UNMASKED_RENDERER_WEBGL) : "";
    context.getExtension("WEBGL_lose_context")?.loseContext();
    return !/swiftshader|llvmpipe|softpipe|software rasterizer|basic render driver/i.test(renderer);
  } catch {
    return false;
  }
}

export default function TarotDeck({ cards, selected, select, back, effects, shuffling, shuffleStarted, startShuffle, shuffleRendererReady, shuffleFallback, cue }) {
  const middle = Math.floor(cards.length / 2);
  const [index, setIndex] = useState(middle);
  const [lost, setLost] = useState(() => !supportsWebGL());
  const useFallback = lost || shuffleFallback;
  const [settled, setSettled] = useState(true);
  const [sceneReady,setSceneReady] = useState(false);
  const [flying, setFlying] = useState(null);
  const motion = useRef({ position: middle, display: middle, tilt: 0, collapse: [] });
  const gesture = useRef(null);
  const tween = useRef(null);
  const moveWatchdog = useRef(null);
  const flightTween = useRef(null);
  const flightWatchdog = useRef(null);
  const stage = useRef(null);
  const surface = useRef(null);
  const slots = useRef([]);
  const ghost = useRef(null);
  const picked = new Set(selected.map(card => card.id));
  const last = cards.length - 1;
  const card = cards[index];
  const available = card && selected.length < tarotPositions.length && !picked.has(card.id);

  useEffect(() => () => {
    tween.current?.kill();
    clearTimeout(moveWatchdog.current);
    flightTween.current?.kill();
    clearTimeout(flightWatchdog.current);
    gsap.killTweensOf(motion.current.collapse);
  }, []);
  useEffect(() => {
    const element = surface.current;
    const view = stage.current;
    const update = () => element.style.setProperty("--tarot-viewport-height", `${view.offsetHeight}px`);
    const observer = new ResizeObserver(update);
    observer.observe(view);
    update();
    const loseContext = event => {
      event.preventDefault();
      tween.current?.kill();
      clearTimeout(moveWatchdog.current);
      const position = Math.round(motion.current.position);
      Object.assign(motion.current, { position, display: position, tilt: 0 });
      setIndex(position);
      setSettled(true);
      setLost(true);
    };
    element.addEventListener("webglcontextlost", loseContext, true);
    return () => {
      observer.disconnect();
      element.removeEventListener("webglcontextlost", loseContext, true);
    };
  }, []);

  function goTo(target, audible = true) {
    if (shuffling || motion.current.flight || selected.length === tarotPositions.length) return;
    let next = MathUtils.clamp(target, 0, last);
    if (picked.has(cards[next].id)) {
      const direction = Math.sign(target - index) || 1;
      const candidates = cards.map((value, i) => ({value, i})).filter(({value}) => !picked.has(value.id));
      next = candidates.reduce((best, {i}) => {
        const score = Math.abs(i-next) + (Math.sign(i-next) === direction ? 0 : .1);
        return score < best.score ? {index:i, score} : best;
      }, {index, score:Infinity}).index;
    }
    if (audible && next !== index) cue("move");
    setIndex(next);
    tween.current?.kill();
    clearTimeout(moveWatchdog.current);
    if (effects && !lost && (Math.abs(motion.current.position - next) > .01 || motion.current.tilt)) {
      setSettled(false);
      tween.current = gsap.to(motion.current, {
        position: next, tilt: 0, duration: Math.min(.62, .36 + Math.abs(motion.current.position - next) * .033),
        ease: "power3.out", onComplete: () => {clearTimeout(moveWatchdog.current);setSettled(true);}
      });
      moveWatchdog.current=setTimeout(()=>{tween.current?.kill();Object.assign(motion.current,{position:next,display:next,tilt:0});setSettled(true);},900);
    } else {
      Object.assign(motion.current, { position: next, display: next, tilt: 0 });
      setSettled(true);
    }
  }

  function choose() {
    if (shuffling || !available || !settled || motion.current.flight || gesture.current || Math.abs(motion.current.position - index) > .13) return;
    cue("select");
    const flight = {index, progress:0, target:slots.current[selected.length]};
    motion.current.flight = flight;
    setFlying(index);
    function land() {
      if(motion.current.flight!==flight)return;
      motion.current.flight = null;
      clearTimeout(flightWatchdog.current);
      flightWatchdog.current = null;
      flightTween.current?.kill();
      setFlying(null);
      cue("land");
      const gap = { index, value: effects ? 0 : 1 };
      motion.current.collapse.push(gap);
      if(effects)gsap.to(gap,{value:1,duration:.57,ease:"power2.inOut"});
      select(card);
      if (selected.length >= 2) return;
      const next = cards.findIndex((value, i) => i > index && !picked.has(value.id));
      if (next >= 0) goTo(next, false);
      else {
        for (let previous = index - 1; previous >= 0; previous--) {
          if (!picked.has(cards[previous].id)) {
            goTo(previous, false);
            break;
          }
        }
      }
    }
    if (!effects || !flight.target) {
      land();
      return;
    }
    function updateGhost() {
      const element = ghost.current;
      if (!element || !element.getClientRects().length) return;
      const origin = stage.current.getBoundingClientRect();
      const bounds = surface.current.getBoundingClientRect();
      const target = flight.target.getBoundingClientRect();
      const lift = MathUtils.smoothstep(flight.progress, 0, .31);
      const travel = MathUtils.smootherstep(flight.progress, .25, 1);
      const arc = Math.sin(travel * Math.PI);
      const x = MathUtils.lerp(origin.left + origin.width / 2, target.left + target.width / 2, travel) - bounds.left;
      const y = MathUtils.lerp(origin.top + origin.height / 2 - 18 * lift, target.top + target.height / 2, travel) - bounds.top - arc * 26;
      const portraitKiosk = surface.current.ownerDocument.defaultView?.matchMedia("(orientation: portrait) and (min-width: 700px) and (min-height: 950px)").matches;
      const height = MathUtils.lerp(Math.min(origin.height * .76, origin.width * .48) * (portraitKiosk ? .83 : 1) * (1 + .17 * lift), target.height, travel);
      element.style.height = `${height}px`;
      element.style.transform = `translate3d(${x}px,${y}px,0) translate(-50%,-50%) rotate(${arc * -12}deg)`;
    }
    flightWatchdog.current = setTimeout(land,1400);
    flightTween.current = gsap.to(flight, { progress:1, duration:.76, ease:"none", onUpdate:updateGhost, onComplete:land });
  }

  function start(event) {
    if (shuffling || motion.current.flight || selected.length === tarotPositions.length || !event.isPrimary || event.button !== 0) return;
    tween.current?.kill();
    clearTimeout(moveWatchdog.current);
    gesture.current = { id: event.pointerId, x: event.clientX, position: motion.current.position, distance: 0, lastX: event.clientX, lastTime: event.timeStamp, velocity: 0 };
    event.currentTarget.setPointerCapture(event.pointerId);
  }

  function drag(event) {
    const active = gesture.current;
    if (active?.id !== event.pointerId) return;
    const delta = event.clientX - active.x;
    active.distance = Math.max(Math.abs(delta), active.distance);
    if (active.distance <= 8) return;
    const speed = (event.clientX - active.lastX) / Math.max(event.timeStamp - active.lastTime, 1);
    active.velocity = MathUtils.lerp(active.velocity, speed, .6);
    active.lastX = event.clientX;
    active.lastTime = event.timeStamp;
    const stride = Math.max(55, Math.min(event.currentTarget.clientHeight * .32, event.currentTarget.clientWidth * .23));
    const position = MathUtils.clamp(active.position - delta / stride, 0, last);
    setSettled(false);
    motion.current.position = position;
    motion.current.tilt = effects ? MathUtils.clamp(delta / 500, -.28, .28) : 0;
    const next = Math.round(position);
    if (next !== index && event.timeStamp - (active.lastCue ?? -Infinity) > 145) {
      cue("move");
      active.lastCue = event.timeStamp;
    }
    setIndex(next);
  }

  function end(event, cancelled = false) {
    const active = gesture.current;
    if (active?.id !== event.pointerId) return;
    gesture.current = null;
    if (cancelled || active.distance <= 8) {
      const bounds = event.currentTarget.getBoundingClientRect();
      if (!cancelled && settled && Math.abs(motion.current.position - index) < .13 &&
        Math.abs(event.clientX - bounds.left - bounds.width / 2) <= Math.min(bounds.height * .26, bounds.width * .33) &&
        Math.abs(event.clientY - bounds.top - bounds.height / 2) <= bounds.height * .44 && available) {
        choose();
        return;
      }
      goTo(Math.round(motion.current.position));
      return;
    }
    const delta = event.clientX - active.x;
    const momentum = effects && event.timeStamp - active.lastTime < 90
      ? MathUtils.clamp(active.velocity * 1.65, -5, 5) : 0;
    const target = Math.round(motion.current.position - momentum);
    const snap = Math.round(active.position);
    goTo(target === snap && Math.abs(delta) > 24 ? snap - Math.sign(delta) : target);
  }

  const fallback = <div className="tarot-deck-fallback" aria-hidden="true">
    <FlatDeck cards={cards} position={index} picked={picked} back={back} shuffling={shuffling && effects} startShuffle={startShuffle} flying={flying}/>
    {flying!==null&&<img className="tarot-flight-ghost" ref={ghost} src={back} alt="" />}
  </div>;
  return <section className="tarot-deck" aria-label="78장 타로 덱" onKeyDown={event => {
    if (event.key === "ArrowLeft" || event.key === "ArrowRight" || event.key === "Home" || event.key === "End") {
      event.preventDefault();
      goTo({ ArrowLeft: index - 1, ArrowRight: index + 1, Home: 0, End: last }[event.key]);
    }
  }}>
    <div ref={stage} className="tarot-deck-stage" aria-hidden="true"
      onPointerDown={start} onPointerMove={drag} onPointerUp={end}
      onPointerCancel={event => end(event, true)} onLostPointerCapture={event => end(event, true)}>
      <TarotOrbit shuffling={shuffling}/>
      <div className="tarot-deck-shadow"/>
      {shuffling&&!useFallback&&!sceneReady&&<img className="tarot-deck-preview-back" src={back} alt=""/>}
    </div>
    <div className="tarot-deck-render" ref={surface} aria-hidden="true">
      {useFallback ? fallback : <SceneBoundary fallback={fallback}>
        <Canvas style={{pointerEvents:"none"}} dpr={[1, 1.8]} camera={{ position: [0, 0, 5.7], fov: 36 }} gl={{ alpha: true, antialias: true }}>
          <Suspense fallback={null}><CardScene {...{ cards, picked, motion, back, effects, shuffling, shuffleStarted, startShuffle, stage, surface, sceneReady }} onSceneReady={()=>{
            shuffleRendererReady.current = true;
            setSceneReady(true);
          }}/></Suspense>
        </Canvas>
      </SceneBoundary>}
    </div>
    <div className="tarot-deck-controls">
      <button type="button" disabled={index === 0 || flying!==null || selected.length===3} onClick={() => goTo(index - 1)} aria-label="이전 카드">‹</button>
      <button type="button" className="tarot-deck-select" disabled={!available || !settled || flying!==null} onClick={choose}>이 카드 선택</button>
      <button type="button" disabled={index === last || flying!==null || selected.length===3} onClick={() => goTo(index + 1)} aria-label="다음 카드">›</button>
    </div>
    <div className="tarot-deck-index" aria-live={gesture.current ? "off" : "polite"}>{index + 1} / {cards.length}</div>
    <ol className="tarot-holding-slots" aria-label="카드 선택 슬롯" aria-busy={flying!==null}>
      {tarotPositions.map((position,i)=><li key={position} className="tarot-slot" data-current={!shuffling && selected.length===i}
        aria-label={`${position}, ${selected[i]?"카드 선택 완료":"비어 있음"}`} aria-current={!shuffling && selected.length===i?"step":undefined}>
        <div className="tarot-slot-card" ref={node=>{slots.current[i]=node;}}>
          {selected[i]&&<img src={back} alt="" draggable="false"/>}
        </div>
        <span>{position}</span>
      </li>)}
    </ol>
  </section>;
}
