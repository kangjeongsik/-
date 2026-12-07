export const guidedTurnLimit=.29;
export const faceDirections = ["front", "left", "right"];
export function captureDirection(turn) {
  if (!Number.isFinite(turn)) return null;
  if (Math.abs(turn) <= .055) return "front";
  // Raw, unmirrored self-facing camera. Positive screen-x is the subject's left.
  if (turn >= .10 && turn <= guidedTurnLimit) return "left";
  if (turn <= -.10 && turn >= -guidedTurnLimit) return "right";
  return null;
}
export function createGuidedFaceCapture({limit = 16000, retryLimit = 6500, onChange = () => {}} = {}) {
  let phase = "idle", until = 0, shots = {}, stable = null, last = -Infinity, message = "", preferred = "front";
  const pending = () => faceDirections.filter(key => !shots[key]);
  const snapshot = () => ({phase, pending:pending(), preferred, message, captured:faceDirections.filter(key=>shots[key])});
  const emit = () => onChange(snapshot());
  const transition = (next, notice = "") => { phase = next; message = notice; stable = null; emit(); };
  function tick(now) {
    if (phase === "capture" && now >= until)
      transition(shots.front ? "retry-offer" : "no-front", shots.front ? "" : "정면 얼굴이 선명하게 잡히지 않았어요. 조명과 카메라 위치를 확인해 주세요.");
    else if (phase === "retry" && now >= until)
      transition("front-only-offer", "옆모습이 충분히 선명하지 않아 정면 사진만 사용할 수 있어요.");
  }
  function start(now) { shots = {}; preferred = "front"; last = -Infinity; until = now + limit; transition("capture"); }
  function retry(now) {
    if (phase !== "retry-offer" || !shots.front || !pending().length) return false;
    preferred = pending()[0]; until = now + retryLimit; transition("retry"); return true;
  }
  function frontOnly() {
    if (!shots.front || !["capture","retry","retry-offer","front-only-offer"].includes(phase)) return false;
    shots = {front: shots.front}; transition("done-front"); return true;
  }
  function next() {
    if (!shots.front || !["capture","retry"].includes(phase)) return;
    const list = pending();
    if (list.length > 1) { preferred = list[(list.indexOf(preferred)+1)%list.length]; emit(); }
  }
  function feed(detection, now, makeShot) {
    tick(now);
    if (!["capture","retry"].includes(phase) || !Number.isFinite(now) || now <= last) return false;
    last = now;
    const dir = captureDirection(detection?.turn);
    if (!dir || !detection?.qualityOk || !detection?.bounds || shots[dir] || (!shots.front && dir !== "front")) {
      stable = null; return false;
    }
    const close = stable?.dir === dir && now-stable.last <= 450 && Math.abs(stable.turn-detection.turn)<=.038 &&
      ["left","right","top","bottom"].every(k=>Math.abs(stable.bounds[k]-detection.bounds[k])<=.023);
    stable = {dir,turn:detection.turn,bounds:detection.bounds,first:close?stable.first:now,last:now};
    if (now-stable.first < 120) return false;
    const shot = makeShot?.();
    if (!shot) return false;
    shots[dir] = shot; stable = null; preferred = pending()[0] ?? null;
    if (!preferred) transition("done");
    else emit();
    return true;
  }
  return {start,feed,tick,retry,frontOnly,next,snapshot,images:()=>({...shots}),clear(){shots={};preferred="front";transition("idle");}};
}
