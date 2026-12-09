export const TAROT_VOICE_START_DELAY_MS=900;
export const TAROT_VOICE_WAIT_BUDGET_MS=4500;

// Past and future may span two existing pages. Warm those per result only;
// keep the exact text, chapter order and match to the server's authorized hash.
export const tarotNarrationText=scene=>[scene?.bridge,scene?.text].filter(Boolean).join(" ");
export const isTarotPriorityScene=scene=>/^(past|direction)-[01]$/u.test(scene?.key??"")&&!scene.clip&&!scene.finale;
export const tarotPriorityScripts=scenes=>[...new Set(scenes.filter(isTarotPriorityScene).map(tarotNarrationText).filter(Boolean))];
