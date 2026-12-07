import {gsap} from "gsap";
export const tarotMedia = "/fortune-art/cinematic";

export function createTarotAudio() {
  const tracks = new Map();
  const volumes = { topic: .4, move: .23, select: .32, land: .47, shuffle: .5, reveal: .5, music: .24 };
  let speaking=false;

  function track(name) {
    if (!tracks.has(name)) {
      const player = new Audio(`${tarotMedia}/${name}.mp3`);
      player.preload = "auto";
      player.volume = volumes[name];
      player.loop = name === "music";
      tracks.set(name, player);
    }
    return tracks.get(name);
  }

  function stop(name) {
    const player = tracks.get(name);
    if (!player) return;
    player.pause();
    player.currentTime = 0;
  }

  return {
    prepare() {
      Object.keys(volumes).forEach(track);
    },
    cue(name) {
      const player = track(name);
      if (name !== "music") stop(name);
      if(name!=="music")player.volume=volumes[name]*(speaking?.35:1);
      void player.play().catch(() => {});
    },
    musicVolume(level, ducked) {
      speaking=ducked;
      const player=track("music");
      gsap.to(player,{volume:volumes.music*level*(ducked?.32:1),duration:.24,overwrite:true});
      for(const [name,effect] of tracks)if(name!=="music"&&!effect.paused)effect.volume=volumes[name]*(ducked?.35:1);
    },
    stop,
    stopEffects() {
      Object.keys(volumes).filter(name => name !== "music").forEach(stop);
    },
    stopAll() {
      tracks.forEach((_, name) => stop(name));
    }
  };
}
