// Advisory only. Never log text, report identifiers, image evidence or names.
export function repetitionCounts(texts){
  const bodies=new Set(),sentences=new Set(),openings=new Set();
  let body=0,sentence=0,opening=0;
  for(const raw of texts){
    const text=raw.normalize("NFC").replace(/\s+/gu," ").trim();
    if(!text)continue;
    if(bodies.has(text))body++;
    bodies.add(text);
    const lines=text.split(/(?<=[.!?。！？])\s+/u);
    if(openings.has(lines[0]))opening++;
    openings.add(lines[0]);
    for(const line of lines){
      if(sentences.has(line))sentence++;
      sentences.add(line);
    }
  }
  return {body,sentence,opening};
}

export function warnRepetition(kind,texts){
  const counts=repetitionCounts(texts);
  if(counts.body||counts.sentence)console.warn("[reading repetition]",kind,counts);
}
