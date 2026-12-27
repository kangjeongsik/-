// The lobby uses preloaded HTML audio. The result graph is only needed later.
// Resume a previously created graph in the trusted event, never construct one there.
export function resumeLobbyContext(narration) {
  const previous = narration.audioContext();
  if (previous && previous.state !== "closed" && previous.state !== "running") {
    void narration.unlock();
  }
}

// A fresh context can synchronously wait for an output device. Keep that
// work out of both the gesture task and the first paint/audio boundary.
// If interrupted, normal consultation controls retain their own unlock.
export function prepareAfterWelcome(player, current, narration, win = window) {
  let requested = false;
  return () => {
    if (requested || narration.audioContext() || !win.requestIdleCallback) return;
    requested = true;
    win.requestIdleCallback(() => {
      if (win.document.hidden || current.current !== player || player.paused ||
          player.ended || player.error || narration.audioContext()) return;
      if (win.navigator.userActivation?.hasBeenActive === false) return;
      void narration.unlock();
    });
  };
}
