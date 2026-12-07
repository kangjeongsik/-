export function reportParagraphs(body){
  const paragraphs=body.split(/\n+/u).map(text=>text.trim()).filter(Boolean);
  if(paragraphs.length!==1||body.length<=240)return paragraphs;
  const sentences=paragraphs[0].split(/(?<=[.!?。])\s+/u);
  if(sentences.length<3)return paragraphs;
  return Array.from({length:Math.ceil(sentences.length/2)},(_,i)=>sentences.slice(i*2,i*2+2).join(" "));
}

function pointThatFits(value, fits) {
  const letters=Array.from(value);
  let low=1, high=letters.length, limit=0;
  while(low<=high){
    const mid=Math.floor((low+high)/2);
    if(fits(letters.slice(0,mid).join("").trimEnd())){limit=mid;low=mid+1;}
    else high=mid-1;
  }
  const prefix=letters.slice(0,limit).join("");
  const sentence=Array.from(prefix.matchAll(/[.!?。](?=\s|$)/gu)).at(-1);
  const word=Array.from(prefix.matchAll(/\s+/gu)).at(-1);
  const boundary=sentence&&sentence.index>=prefix.length*.45?sentence.index+1:
    word&&word.index>=prefix.length*.45?word.index:prefix.length;
  const end=boundary||letters[0].length;
  return [value.slice(0,end).trimEnd(),value.slice(end).trimStart()];
}

export function paginateReport(chapters, fits){
  const pages=[];
  let groups=[];
  const flush=()=>{if(groups.length){pages.push(groups);groups=[];}};
  for(const chapter of chapters){
    let continued=false;
    for(let paragraph of reportParagraphs(chapter.body)){
      while(paragraph){
        const last=groups.at(-1);
        const same=last?.key===chapter.key;
        const candidate=value=>same?
          [...groups.slice(0,-1),{...last,paragraphs:[...last.paragraphs,value]}]:
          [...groups,{key:chapter.key,title:chapter.title,continued,paragraphs:[value]}];
        if((same||groups.length<2)&&fits(candidate(paragraph))){
          groups=candidate(paragraph);
          continued=true;
          break;
        }
        if(groups.length){flush();continue;}
        const [head,tail]=pointThatFits(paragraph,value=>fits(candidate(value)));
        groups=candidate(head);
        flush();
        continued=true;
        paragraph=tail;
      }
    }
  }
  flush();
  return pages;
}

export function measureReport(container,chapters){
  const measure=container.querySelector("[data-measure]");
  const limit=container.clientHeight;
  if(!limit||!container.clientWidth||!measure)return [];
  const make=(tag,text)=>{const node=document.createElement(tag);node.textContent=text;return node;};
  const fits=groups=>{
    measure.replaceChildren();
    for(const group of groups){
      const section=document.createElement("section");
      section.className="fortune-page-section";
      section.append(make("h2",group.title+(group.continued?" · 계속":"")));
      for(const value of group.paragraphs)section.append(make("p",value));
      measure.append(section);
    }
    return measure.getBoundingClientRect().height<=limit-.5;
  };
  const pages=paginateReport(chapters,fits);
  measure.replaceChildren();
  return pages;
}
