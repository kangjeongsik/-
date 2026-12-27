import { gsap } from "gsap";

export const lobbyMedia = "/fortune-art/lobby";

export function lobbyCanAnimate() {
  return !matchMedia("(prefers-reduced-motion: reduce)").matches
    && !navigator.connection?.saveData
    && !(navigator.deviceMemory && navigator.deviceMemory <= 2)
    && !(navigator.hardwareConcurrency && navigator.hardwareConcurrency <= 2);
}

export function createLobbyAudio() {
  const tracks = new Map();
  let targetVolume = null;
  function track(name) {
    if (!tracks.has(name)) {
      const player = new Audio(`${lobbyMedia}/${name}.mp3`);
      player.preload = "auto";
      player.loop = name === "music";
      player.volume = {music: 0, touch: .31, choose: .33, energy: .24, orbit: .22}[name];
      tracks.set(name, player);
    }
    return tracks.get(name);
  }
  return {
    touchPlayer() { return track("touch"); },
    prepare() { track("touch"); track("choose"); track("energy"); track("orbit"); },
    cue(name) {
      const player = track(name);
      player.currentTime = 0;
      void player.play().catch(() => {});
    },
    music(level) {
      if (targetVolume === level && !tracks.get("music")?.paused) return;
      targetVolume = level;
      const player = tracks.get("music") || (level > 0 ? track("music") : null);
      if (!player) return;
      gsap.killTweensOf(player);
      if (level > 0) {
        if (player.paused) void player.play().catch(() => {});
        gsap.to(player, {volume:level, duration:.5, ease:"power2.out"});
      } else {
        gsap.to(player, {volume:0, duration:.24, onComplete:() => player.pause()});
      }
    },
    stopEffects() {
      for (const name of ["touch","choose","energy","orbit"]) tracks.get(name)?.pause();
    },
    dispose() {
      for (const player of tracks.values()) {
        gsap.killTweensOf(player);
        player.pause();
      }
    }
  };
}
