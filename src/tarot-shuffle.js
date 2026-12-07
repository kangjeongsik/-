export const tarotShuffleTime = 3500;
export const shuffleCardCount = 26;

export function shuffleProgress(started, now = performance.now()) {
  return started === null ? 0 : Math.max(0, Math.min(1, (now - started) / tarotShuffleTime));
}

export function shuffleCardVisible(distance, deal) {
  const half = shuffleCardCount / 2;
  return deal < .36 ? distance >= -half && distance < half : Math.abs(distance) <= 5;
}
