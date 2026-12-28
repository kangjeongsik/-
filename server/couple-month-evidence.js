// Bind explicit monthly readings to the same evidence sent to the writer.
// Dates used just for scheduling and ordinary durations are not forecasts.
const timingClaim=/월\s*운(?!동)|세\s*운(?!\s+(?:계획|목표|일정))|운세(?!와\s*무관)|(?:연애|결혼|재회|애정|부부|화해|인연|관계|만남|재물|궁합)\s*운(?!동)|(?:일지|원국|지지|천간|명리|사주|오행|두\s*분|두\s*사람|관계|인연|연애|결혼|재회|애정|부부|화해).{0,32}(?:충이|충을|(?<!조)합[이을]|삼합|육합|운이|운은|운을|운의|들어옵|들어오|성사)|(?:충|(?<!조)합|삼합|육합)(?:이|을|의)\s*(?:보|생기|들어|작용|이루|강해|나타)/u;
const monthRef=/(?<!\d)(?:(?:(\d{4})\s*년|(올해|내년|작년|지난해|후년))\s*)?(\d{1,2})\s*월(?!요일)|(?<!\d)(\d{4})[-./](\d{1,2})(?!\d)/gu;
const offsets={올해:0,내년:1,작년:-1,지난해:-1,후년:2};

export function outsideCoupleTiming(text,timing){
 const allowed=(timing??[]).map(({month})=>/^(\d{4})년\s*(\d{1,2})월$/u.exec(month))
   .filter(Boolean).map(m=>({year:Number(m[1]),month:Number(m[2])}));
 for(const sentence of text.normalize("NFKC").split(/\.(?!\d)|[!?。！？\n]/u)){
  if(!timingClaim.test(sentence))continue;
  let previous;
  for(const m of sentence.matchAll(monthRef)){
   const month=Number(m[3]??m[5]);
   let year=Number(m[1]??m[4])||null;
   if(m[2])year=allowed[0]?.year+offsets[m[2]];
   if(!year&&previous?.year&&/^\s*(?:부터|에서|~|–|-)\s*$/u.test(sentence.slice(previous.end,m.index))){
    year=previous.year+(month<previous.month?1:0);
   }
   // Carry the stated year through lists, including a supported Dec/Jan transition.
   if(!year&&previous?.year&&/^\s*(?:과|와|,|·|및)\s*$/u.test(sentence.slice(previous.end,m.index))){
    year=previous.year;
    if(month<previous.month&&allowed.some(x=>x.year===year+1&&x.month===month))year++;
   }
   if(!allowed.some(x=>x.month===month&&(year===null||year===x.year)))return true;
   previous={year,month,end:m.index+m[0].length};
  }
 }
 return false;
}
