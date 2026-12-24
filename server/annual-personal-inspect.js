// Opt-in, diagnostic only. It evaluates the opening against the caller's actual calculation plan.
// No scores, no inferred biography, no provider or file access.
const present=x=>typeof x==='string'&&x.trim().length>0;
const monthToken=/(?<!\d)(1[0-2]|[1-9])\s*월(?!요일)/gu;
const elementAliases={목:['목','나무'],화:['화','불'],토:['토','흙'],금:['금','쇠','금속'],수:['수','물']};
const relationAliases={'충':['충','상충'],'합':['합'],'육합':['육합'],'천간합':['천간합'],'삼합':['삼합'],'반합':['반합'],'형':['형'],'파':['파'],'해':['해'],'원진':['원진'],'자형':['자형']};
const placeAliases={'일주':['일주','일지','태어난 날의 자리'],'월주':['월주','월지','태어난 달의 자리'],'시주':['시주','시지','태어난 시간의 자리'],'년주':['년주','연주','년지','연지','태어난 해의 자리']};
const escapeRe=s=>s.replace(/[.*+?^\${}()|[\]\\]/g,'\\$&');
const clean=s=>s.normalize('NFKC').replace(/\u200b|\u2060|\ufeff/gu,'');
const stripDates=s=>s.replace(/\d{4}\s*년/gu,'');
const roleSuffix='(?=\\s|[,.!?;:]|$|(?:이|가|은|는|을|를|에|의|과|와|도|이자|으로|로|이라|이며|이고|입니|였|인|기운|흐름|작용|운|자리|성향|관계|역할|힘|이란))';
function tokenMatches(text,token){
 if(!present(token))return [];
 const re=new RegExp(escapeRe(token)+roleSuffix,'gu');
 return [...text.matchAll(re)].filter(m=>!/^(?:이|가|은|는|을|를)?\s*(?:아니(?:라|고|며|면|에요|예요)|아닙니다|없(?:는|고|습니다)|해당하지 않)/u.test(text.slice(m.index+m[0].length,m.index+m[0].length+16).trimStart().match(/^[^,.!?;]{0,14}/u)?.[0]??''));
}
function hasToken(text,token){return tokenMatches(text,token).length>0}
const placeLayer={
 '일주':{whole:['일주','태어난 날의 자리'],stem:['일간','태어난 날의 천간'],branch:['일지','태어난 날의 지지']},
 '월주':{whole:['월주','태어난 달의 자리'],stem:['월간','태어난 달의 천간'],branch:['월지','태어난 달의 지지']},
 '시주':{whole:['시주','태어난 시간의 자리'],stem:['시간의 천간','시 천간','시천간','시간','태어난 시간의 천간'],branch:['시지','태어난 시간의 지지']},
 '년주':{whole:['년주','연주','태어난 해의 자리'],stem:['년간','연간','태어난 해의 천간'],branch:['년지','연지','태어난 해의 지지']}
};
function layerRelationAliases(period){
 const place=placeLayer[period.place],stem=period.relation==='천간합';
 return {good:place?[...place.whole,...place[stem?'stem':'branch']]:present(period.place)?[period.place]:[],
 wrong:place?place[stem?'branch':'stem']:[],relations:relationAliases[period.relation]??(present(period.relation)?[period.relation]:[])};
}
const technicalSingle=new Set(['충','합','형','파','해']);
function relationPairs(text,places,relations,includeNegated=false){
 const hits=[];
 for(const p of places)for(const r of relations){
   const pr=escapeRe(p)+(p==='일주'?'(?!일)':''),rr=escapeRe(r).replace('천간합','천간\\s*합');
   const relEnd=technicalSingle.has(r)?'(?=\\s*(?:관계|작용|기운|이 생|가 생|이 들|가 들|을 이|를 이|을 맺|를 맺|이 들어|이 발생|이 일어|하는|한다|입니다|으로 작용|이어서|이라서|이라|이므로|때문)|[.!?,;]|$)':roleSuffix;
   // Don't cross a different clearly named natal layer when linking place and relation.
   const other=Object.values(placeLayer).flatMap(a=>[...a.whole,...a.stem,...a.branch]).filter(q=>q!==p).sort((a,b)=>b.length-a.length).map(escapeRe);
   const between='(?:(?!(?:'+other.join('|')+'))[^.!?;,]){0,22}';
   const re=new RegExp('(?:'+pr+between+rr+relEnd+'|'+rr+relEnd+between+pr+')','gu');
   for(const m of text.matchAll(re)){
    const negated=/(?:아닌|아니라|아닙니다|없습니다|형성되지 않|이루지 않)/u.test(m[0]+text.slice(m.index+m[0].length,m.index+m[0].length+14));
    if(negated&&!includeNegated)continue;
    hits.push({index:m.index,end:m.index+m[0].length,text:m[0],negated});
   }
 }
 return hits;
}
// Plain-language evidence is accepted only when the actual role, natal layer and exact
// relation are all named by a specific, bounded paraphrase, in the same causal clause.
// It is not a generic positive/negative keyword substitute.
const plainRolePhrases={
 정재:/(?:일한 만큼 거두|꾸준(?:한|히 들어오는) 수입|안정적(?:인)? 수입)[^.!?;]{0,18}기운/u,
 편재:/(?:넓게 기회를 찾|새로운 수입 기회|변화하는 수입)[^.!?;]{0,18}기운/u,
 겁재:/(?:내 몫과 남의 몫|나와 닮은|함께할 때 몫)[^.!?;]{0,24}기운/u,
 비견:/(?:나와 같은|스스로 움직이)[^.!?;]{0,18}기운/u,
 식신:/(?:재주를 결과로|재능을 성과로)[^.!?;]{0,18}기운/u,
 상관:/(?:생각을 표현|의견을 표현)[^.!?;]{0,18}기운/u,
 정관:/(?:책임과 신용|책임과 신뢰)[^.!?;]{0,18}기운/u,
 편관:/(?:급한 요구|갑작스러운 책임)[^.!?;]{0,18}기운/u,
 정인:/(?:도움과 배움|도움을 받아 배우)[^.!?;]{0,18}기운/u,
 편인:/(?:낯선 것을 익히|새 방식을 배우)[^.!?;]{0,18}기운/u
};
const plainRole=(text,role)=>Boolean(plainRolePhrases[role]?.test(text));
const plainRelationPatterns={
 충:"(?:정면으로\\s*부딪|정면으로\\s*충돌)",
 파:"(?:익숙한\\s*(?:약속|호흡)|서로\\s*맞던\\s*호흡|맞던\\s*호흡)[^.!?;]{0,12}어긋",
 해:"(?:속뜻|속마음)[^.!?;]{0,10}엇갈",
 형:"(?:같은\\s*)?(?:긴장|부담)[^.!?;]{0,10}(?:되풀이|반복)",
 육합:"(?:서로\\s*잘\\s*맞물|서로\\s*다정하게\\s*맞물)"
};
function plainRelationWitness(text,period){
 if(!(hasToken(text,period.role)||plainRole(text,period.role)))return [];
 if(/(?:아닌|아니라|아닙니다|이루지 않|형성되지 않|어긋나지 않|부딪히지 않|맞물리지 않)/u.test(text))return [];
 const stem=period.relation==="천간합",layer=placeLayer[period.place];if(!layer)return [];
 let anchors,rel;
 if(stem){
  if(period.place!=="일주")return []; // other stem places keep exact validated vocabulary
  const e=stemElements[period.natalSign],words=(elementAliases[e]??[]).filter(x=>x!==e).map(escapeRe).join("|");if(!words)return [];
  anchors=["태어난 날의 천간","태어난 날의 나를 나타내는 기운"];
  const plain="(?:나|본인|자신|당신)(?:를|을)\\s*나타내는\\s*(?:(?:햇빛|등불|큰 나무|꽃과 덩굴|큰 산|논밭|무쇠|보석|큰 강|이슬비)\\s*(?:같은|에 비유하는)\\s*)?(?:"+words+")\\s*(?:의\\s*)?기운";
  anchors=[...anchors.map(escapeRe),plain];
  rel="(?:직접\\s*)?(?:짝을\\s*이루|짝을\\s*맺|결합하)";
 }else{
  rel=plainRelationPatterns[period.relation];if(!rel)return [];
  anchors=layer.whole.map(escapeRe);
 }
 const re=new RegExp('(?:'+anchors.join('|')+')[^.!?;]{0,32}'+rel,'gu');
 return [...text.matchAll(re)].filter(m=>!/^(?:지\s*않|지\s*못|지\s*않는)/u.test(text.slice(m.index+m[0].length).trimStart())).map(m=>({index:m.index,end:m.index+m[0].length,text:m[0]}));
}
function relationBound(text,period){
 const {good,wrong,relations}=layerRelationAliases(period);
 if(relationPairs(text,wrong,relations).length)return false;
 return relationPairs(text,good,relations).length>0||plainRelationWitness(text,period).length>0;
}
function monthPartition(year,month){
 return new Date(Date.UTC(year,month,0)).getUTCDate();
}
function explicitTimeConflict(clause,p,year){
 const d1=/^(\d{4})-(\d{2})-(\d{2})/u.exec(p.start??''),d2=/^(\d{4})-(\d{2})-(\d{2})/u.exec(p.end??'');
 if(!d1||!d2||Number(d1[1])!==year||Number(d1[2])!==p.month)return false;
 const start=Number(d1[3]),last=monthPartition(year,p.month),end=Number(d2[2])===p.month?Number(d2[3]):last+1;
 const place=new RegExp('(?<!\\d)'+p.month+'\\s*월\\s*(?:(\\d{1,2})\\s*일|(?:의\\s*)?(초순|중순|하순|초반|중반|후반|초|중|말|뒤쪽|앞쪽))(?=\\s|[,.!?;]|이후|이전|부터|까지|뒤|전|에|의|$)\\s*(?:(?:경계|무렵)\\s*)?(이후|이전|부터|까지|뒤|전)?','gu');
 if(/(?:한\s*달\s*내내|월\s*전체|달\s*전체|전\s*기간|월초부터\s*월말까지)/u.test(clause)&&(start>1||end<=last))return true;
 for(const m of clause.matchAll(place)){
  let lo,hi;
  if(m[1]){lo=Number(m[1]);hi=lo;}
  else if(/초순|초반|초$|앞쪽/.test(m[2])){lo=1;hi=/초반|앞쪽/.test(m[2])?15:10;}
  else if(/중/.test(m[2])){lo=11;hi=20;}
  else{lo=/후반|뒤쪽/.test(m[2])?16:21;hi=last;}
  if(lo<1||lo>last)return true;
  if(m[3]==='이후'||m[3]==='부터'||m[3]==='뒤')hi=last;
  if(m[3]==='이전'||m[3]==='까지'||m[3]==='전'){lo=1;}
  // An approximate band may overlap; hold only a clear contradiction or explicit over-broad start/end claim.
  if(hi<start||lo>=end)return true;
  if(m[1]&&((m[3]==='부터'||m[3]==='이후')&&lo<start||(m[3]==='까지'||m[3]==='이전')&&hi>=end&&!(hi===end&&/이전|전/.test(m[3]))))return true;
  if(!m[1]&&((m[3]==='부터'||m[3]==='이후'||m[3]==='뒤')&&end<=last||(m[3]==='까지'||m[3]==='이전'||m[3]==='전')&&start>1))return true;
 }
 return false;
}
const termMonth={1:'소한',2:'입춘',3:'경칩',4:'청명',5:'입하',6:'망종',7:'소서',8:'입추',9:'백로',10:'한로',11:'입동',12:'대설'};
function explicitYearConflict(clause,period,year){
 return [...clause.matchAll(/(20\d{2})\s*년\s*(?:의\s*)?(1[0-2]|[1-9])\s*월(?!요일)/gu)].some(m=>Number(m[2])===period.month&&Number(m[1])!==year);
}
function termDirectionConflict(clause,p){
 const start=/^\d{4}-(\d{2})-(\d{2})/u.exec(p.start??''),end=/^\d{4}-(\d{2})-(\d{2})/u.exec(p.end??'');
 if(!start||!end||Number(start[1])!==p.month)return false;
 const after=Number(start[2])>1,before=Number(end[1])===p.month;
 const term=termMonth[p.month];if(!term)return false;
 const re=new RegExp('(?:'+term+'|절입|절기(?:\\s*경계)?)\\s*(?:무렵|경계)?\\s*(이전|이후|전|후|뒤|전까지|부터)','gu');
 return [...clause.matchAll(re)].some(m=>after&&/^(?:이전|전)/u.test(m[1])||before&&/^(?:이후|후|뒤|부터)/u.test(m[1]));
}
function relationClaimConcern(clause,p){
 if(!present(p.place)||!present(p.relation))return false;
 const {good,wrong,relations}=layerRelationAliases(p);
 if(relationPairs(clause,wrong,relations,true).length)return true;
 if(relationPairs(clause,good,relations,true).some(m=>m.negated))return true;
 // A plan records one selected witness, not every actual month relation. Other specific
 // relationships asserted at that same place need source review, not an invented contradiction.
 const others=Object.keys(relationAliases).filter(r=>r!==p.relation&&r!=='합'&&!(p.relation==='충'&&r==='상충'));
 if(relationPairs(clause,good,others,true).some(m=>!m.negated))return true;
 // Exact selected relation explicitly attached to a different specific natal place.
 const different=Object.entries(placeLayer).filter(([k])=>k!==p.place).flatMap(([,layer])=>[...layer.whole,...layer.stem,...layer.branch]);
 if(!relationPairs(clause,good,relations).length&&relationPairs(clause,different,relations,true).some(m=>!m.negated))return true;
 return false;
}
const stemElements={갑:'목',을:'목',병:'화',정:'화',무:'토',기:'토',경:'금',신:'금',임:'수',계:'수'};

// A narrowly bounded everyday definition is equivalent to an explicitly named day-master.
// It still must identify the same stem, elemental suffix, and explanatory element word.
// A self-definition must stand as its own sentence, not another person's quote or a hypothetical.
function selfElementDefinitions(text){
 const aliases=Object.entries(elementAliases).flatMap(([element,names])=>names.map(name=>({element,name}))).sort((a,b)=>b.name.length-a.name.length);
 const words=aliases.map(a=>escapeRe(a.name)).join('|');
 const prefix='(?:사주(?:에서|상)|원국(?:에서|상))\\s*(?:나|본인|자신)(?:를|을)\\s*나타내는\\s*기운(?:은|이|는|가)\\s*([갑을병정무기경신임계])([목화토금수])';
 const re=new RegExp('^'+prefix+'\\s*[,，]\\s*(?:곧|즉)\\s*(?:[^.!?;,:]{1,24}\\s*비유하는\\s*)?('+words+')\\s*(?:기운|오행)?\\s*(?:입니다|이에요|예요)[.!?。！？]?$','u');
 const fragments=text.split(/(?<=[.!?。！？])\s+|\n+/u).map(x=>x.trim()).filter(Boolean);

 // Attribution or an introduced example can span a sentence or line. In this
 // narrow alias path, an ambiguous earlier setup never transfers ownership.
 const attribution=/(?:예(?:를|로)?\s*들어|가령|예시(?:입니다|에요|로|문|를\s*(?:보|들))|가정(?:해|하|인|입니다)|인용(?:해|하|문|입니다)|(?:다음|이렇게|아래|다음과\s*같이)\s*(?:적었|썼|말했|설명했|이야기했|표현했)|(?:다른\s*(?:분|사람|고객)|타인)[^.!?。\n]{0,24}(?:사주|풀이|예시|문장|경우|이야기))/u;
 let ambiguous=false;
 const definitions=[];
 for(const fragment of fragments){
  const m=re.exec(fragment);
  if(m&&!ambiguous)definitions.push({stem:m[1],element:m[2],definedAs:aliases.find(a=>a.name===m[3])?.element});
  if(attribution.test(fragment)||/[“「『"]/u.test(fragment))ambiguous=true;
 }
 return definitions;

}

function natalExplicitConflict(text,natal){
 const stem=escapeRe(natal.dayMaster),e=natal.dayElement,expected=stemElements[natal.dayMaster];
 if(selfElementDefinitions(text).some(v=>v.stem!==natal.dayMaster||v.element!==e||v.definedAs!==e))return true;
 if(!expected||expected!==e)return true;
 const otherElements=Object.entries(elementAliases).filter(([k])=>k!==e).flatMap(([,a])=>a).map(escapeRe).sort((a,b)=>b.length-a.length);
 const others='(?:'+otherElements.join('|')+')';
 const r=new RegExp('(?:일간(?:은|이|의)?\\s*'+stem+'(?:목|화|토|금|수)?|'+stem+e+'(?:\\s*일간)?)(?:은|는|이|가)?\\s*(?:=|즉\\s*|바로\\s*|에 해당하는\\s*)?'+others+'(?:\\s*(?:의|라는|인))?\\s*(?:기운|오행|원소|성질)?\\s*(?:입니다|이에요|예요|이므로|이어서|에 해당|을 뜻|$|[.!?])','gu');
 if([...text.matchAll(r)].length)return true;
 const named=new RegExp('일간(?:은|이|의)?\\s*'+stem+'('+Object.keys(elementAliases).filter(k=>k!==e).join('|')+')(?=\\s|[,.!?;]|이|가|은|는|을|를|입니다|인)','gu');
 return named.test(text);
}
const causalLink=/(?:때문|이므로|이라서|이여서|이어서|여서|이기에|관계에서|관계로|역할로|흐름에서|기운으로|기운이\s*(?:들어와|겹쳐|더해져)|맞물려|맞물리며|만나|겹쳐|이어져|들어와|강해져|나타나|드러나|작용해|작용하여|작용하므로|받으니|받아|맺으니|맺어|이루어|이뤄|이루며|생겨|생기므로|생기는\s*만큼|관계라|기운이라|들어오므로|들어오는\s*만큼)/u;
function hasChartToReadingLink(clause,period){
 const layer=layerRelationAliases(period);
 const anchors=present(period.place)&&present(period.relation)?[...relationPairs(clause,layer.good,layer.relations),...plainRelationWitness(clause,period)]:tokenMatches(clause,period.role).map(m=>({index:m.index,end:m.index+m[0].length}));
 // A cause marker must relate to the witness; a trailing naked technical label doesn't establish interpretation.
 return anchors.some(a=>causalLink.test(clause.slice(a.index,Math.min(clause.length,a.end+35)))||plainRelationWitness(clause,period).some(w=>w.index===a.index&&/(?:어긋나|부딪혀|엇갈려|되풀이되어|반복되어)/u.test(clause.slice(a.index,Math.min(clause.length,a.end+12))))||(!present(period.relation)&&/^(?:으?로|이므로|이라서|의 영향으로)/u.test(clause.slice(a.end).trimStart())));
}
const opportunity=/기회(?:가|는|를|도)?\s*(?:열리|열립|생기|생깁|늘|넓|커지|커집|있|오|찾|만들|잡|살리|드러|맞|받)|(?:좋은|유리한|또렷한|선명한|큰|새로운|좋게 열린)\s*기회|기회(?:입니다|예요)|유리(?:합니다|해요|합니다|해지|할 수|한 시기|한 때)|(?:성과|실력|재능|능력|수입|수익|대가|결실|보상)(?:이|가|을|를)?\s*(?:드러|인정|늘|받|얻|보이|쌓|거두|키우|남기|발휘)|(?:실력|능력|강점|활동)에\s*힘(?:이|을)?\s*(?:실|싣)|(?:활동|도전|시도|발전|확장|성장|성과|실력)\s*(?:의 기회|가 돋보|이 돋보|에 유리|가 활발)|좋(?:습니다|은\s*시기|을\s*때)|(?:수월|도움|유리)(?:하|이|가|을|되)/u;
const caution=/조심|주의(?:하|가 필요|할|해야)|경계|부담(?:이|을|가)?\s*(?:커|늘|쌓|되|주|줄|있|생기)|갈등(?:이|을|가)?\s*(?:생|커|늘|조정|피|줄|있|빚)|충돌(?:이|을|가)?\s*(?:생|커|늘|피|줄|있)|손실(?:이|을|가)?\s*(?:커|늘|나|피|줄|있)|무리(?:하지|하진|가 될|를 피|할 수|하면|가 생)|(?:서두르|단정하|무리하|밀어붙이)지\s*(?:마|않)|(?:지출|비용|책임|피로|일정)(?:이|가|은|는|을|를)?\s*(?:늘|커|더해|쌓|부담|줄이|조절|조정|겹)|(?:피하|점검하|보류하|속도(?:를)?\s*줄이|신중|불리|우려|방심하지)/u;
function positiveSignal(text,kind){
 const re=kind==='opportunity'?opportunity:caution;
 const signalText=text.replace(/도움(?:이|은)?\s*(?:되지\s*않|안\s*되)[^,.!?;]{0,10}/gu,'').replace(/(?:갈등|충돌|부담|손실)(?:이|가|은|는)?\s*(?:줄어|줄고|줄었|해소되어|사라져|없어져)[^,.!?;]{0,12}/gu,'');
 if(!re.test(signalText))return false;
 if(kind==='opportunity'&&/(?:기회|유리|성과)(?:이|가|는)?\s*(?:없|줄어|아니|하지 않|하지 못|떨어지|막히)/u.test(text)&&!/(?:열리|좋은 기회|기회입니다)/u.test(text))return false;
 if(kind==='caution'&&/(?:조심|주의|경계)(?:할|해야)?\s*(?:필요(?:가)?\s*없|이유(?:가)?\s*없)/u.test(text)&&!/(?:갈등|부담|손실|충돌|무리)/u.test(text))return false;
 return true;
}
function localClauses(text){
 // Split complete sentences and explicit contrast markers, but keep ordinary commas within a clause.
 // A local clause mentioning multiple distinct months is ambiguous by design and doesn't qualify.
 return text.split(/(?<=[.!?。！？;])\s*|\n+|(?:[,，]\s*)?(?=\b(?:but|whereas)\b|반면(?:에)?\s|그에\s*비해\s|이에\s*비해\s|다만\s|한편\s|그러나\s|하지만\s)/gu)
 .map(s=>s.trim()).filter(Boolean);
}
function periodEvidence(clause,period){
 const ms=[...stripDates(clause).matchAll(monthToken)].map(m=>Number(m[1]));
 if(!ms.includes(period.month)||new Set(ms).size!==1)return false;
 // A calendar cycle is shared by everyone; it cannot establish personalization by itself.
 const role=hasToken(clause,period.role)||plainRole(clause,period.role), relation=relationBound(clause,period);
 const otherRole=['비견','겁재','식신','상관','편재','정재','편관','정관','편인','정인'].some(r=>r!==period.role&&hasToken(clause,r));
 // If the selected mechanism is a natal relationship, a shared role alone is insufficient.
 if(present(period.place)&&present(period.relation))return relation&&(!otherRole||role);
 return role;
}
const plainImages={갑:"큰 나무",을:"꽃과 덩굴",병:"햇빛",정:"등불",무:"큰 산",기:"논밭",경:"무쇠",신:"보석",임:"큰 강",계:"이슬비"};
function plainNatalIdentity(clause,natal){
 const image=plainImages[natal.dayMaster],words=(elementAliases[natal.dayElement]??[]).filter(x=>x!==natal.dayElement).map(escapeRe).join("|");
 if(!image||!words||/[“「『"]|(?:다른 사람|다른 고객|예시|아닌|아니라|아닙니다)/u.test(clause))return false;
 // Require the person's day-origin, explicit self, exact stem-specific image and actual element.
 const identity=/(?:태어난 날|사주에서)[^.!?;]{0,24}(?:나|본인|자신|당신)(?:를|을)\s*나타내는\s*기운/u;
 const value=new RegExp(escapeRe(image)+'\\s*(?:같은|에 비유하는|에 견주는)\\s*(?:'+words+')\\s*(?:의\\s*)?(?:기운)?','u');
 return identity.test(clause)&&value.test(clause);
}
function natalEvidence(clause,natal){
 const el=elementAliases[natal.dayElement]??[natal.dayElement];

 // This wording is evaluated against the original text and its preceding
 // attribution context, never again as an isolated clause via fallback.
 if(/(?:사주(?:에서|상)|원국(?:에서|상))\s*(?:나|본인|자신)(?:를|을)\s*나타내는\s*기운/u.test(clause))return false;

 if(!present(natal.dayMaster)||!el.some(present))return false;
 const stem=escapeRe(natal.dayMaster);
 const combined=el.filter(present).map(x=>escapeRe(natal.dayMaster+x));
 const stemNamed=new RegExp('(?:일간|일주|태어난\\s*날|태어난\\s*날의\\s*기운|원국)[^.!?;]{0,18}(?:'+[stem,...combined].join('|')+')(?=\\s|[,.!?;]|이|가|은|는|을|를|의|이라|이고|입니다|인|기운|일간|목|화|토|금|수)','u').test(clause)
  ||new RegExp('(?:'+combined.join('|')+')[^.!?;]{0,15}(?:일간|태어난\\s*날|원국)','u').test(clause);
 if(!stemNamed)return false;
 if(/(?:일간|태어난\s*날)[^.!?;]{0,24}(?:아니라|아닙니다)/u.test(clause))return false;
 // Not just a stem label. Require the same natal clause to explain its meaning or interaction.
 const explanation=/(?:때문|이어서|이라서|여서|이므로|이기에|성향|기질|나타나|드러나|의미|상징|뜻|받쳐|돕|만나|더해|이끌|충돌|맞물|겹치|생각|표현|실행|실력|관계|성장|재능|추진|유연|신중|차분|꼼꼼|꾸준|인내|책임|속도|집중|조율|정리|변화|판단|적응|배우|익히)/u;
 return explanation.test(clause);
}
const sceneNoun=/계약(?:서|조건)?|거래처|고객|의뢰|대금|대가|수입|매출|비용|정산|용돈|교재|오답|예산|시안|마감|산출물|견적|면접|지원서|시험|과제|수업|학원|학교|직장|동료|상사|팀원|팀에서|팀의|회의|프로젝트|업무|작업|발표|보고서|초안|제안|상담|약속|소개|연인|배우자|친구|가족|지인|파트너|동아리|모임|협력|공동\s*작업|예약|월급|보너스|물건|납기|연락|문자|일정표|여행|장기\s*계획|이직/u;
const sceneVerb=/맡|제안|받|오면|온다면|수락|물어보|들어오|만나다|만난|만나|열리|생기|고르|협의|확인|비교|요청|연락|발표|보여|정하|준비|작성|조정|바꾸|조율|상담|공유|검토|고치|미루|거절|치르|시험|보내|구체화|서명|참여|맞추|내보이|내주|떠안|밀리|놓치|나누|살피|제시|분담|시작|정리|기록|찾아|풀어|연습|복습/u;
const condition=/(?:이라면|라면|다면|으면|하면|받는다면|게\s*된다면|(?:할|받을|맡을|보게 될|생길|만날|일할|찾을|끝낼|들어올)\s*때|경우(?:에는|엔|라면|에는)?)/u;
const unconditionalBiography=/(?:당신은|당신이|고객님은|현재\s*(?:당신은|고객님은)?)\s*(?:이미\s*)?(?:직장인|회사원|공무원|사업가|자영업자|학생|수험생|대학생|퇴직자|은퇴자|기혼자|미혼자)(?:이기\s*때문|이므로|이시므로|입니다|이시죠|이시고|으로 일하고)/u;
function hasScene(text){
 return localClauses(text).some(s=>condition.test(s)&&sceneNoun.test(s)&&sceneVerb.test(s)&&!unconditionalBiography.test(s));
}
export function inspectPersonalOpening(plan,body){
 const issues=[],matched={natal:false,opportunity:false,caution:false,scene:false};
 const validPeriod=p=>p&&Number.isInteger(p.month)&&p.month>=1&&p.month<=12&&(present(p.role)||(present(p.place)&&present(p.relation)));
 if(!plan?.usable||!plan.natal||!validPeriod(plan.opportunity)||!validPeriod(plan.caution)||plan.opportunity.month===plan.caution.month){return {pass:false,issues:['personal_plan_incomplete'],matched}}
 if(!present(body))return {pass:false,issues:['personal_opening_missing'],matched};
 const text=clean(body);
 // Evaluate the opening itself, not examples appended farther down the report.
 const clauses=localClauses(text);
 matched.natal=selfElementDefinitions(text).some(v=>v.stem===plan.natal.dayMaster&&v.element===plan.natal.dayElement&&v.definedAs===plan.natal.dayElement)||clauses.some(s=>natalEvidence(s,plan.natal)||plainNatalIdentity(s,plan.natal));
 for(const kind of ['opportunity','caution'])matched[kind]=clauses.some(s=>periodEvidence(s,plan[kind])&&positiveSignal(s,kind)&&!explicitTimeConflict(s,plan[kind],plan.year)&&hasChartToReadingLink(s,plan[kind])&&!termDirectionConflict(s,plan[kind])&&!explicitYearConflict(s,plan[kind],plan.year));
 matched.scene=hasScene(text);
 if(natalExplicitConflict(text,plan.natal))issues.push('personal_natal_element_conflict');
 for(const kind of ['opportunity','caution']){const p=plan[kind];for(const clause of clauses.filter(s=>[...s.matchAll(monthToken)].some(m=>Number(m[1])===p.month))){if((explicitYearConflict(clause,p,plan.year)||periodEvidence(clause,p)&&(termDirectionConflict(clause,p)||explicitTimeConflict(clause,p,plan.year)))&&!issues.includes('personal_calendar_conflict'))issues.push('personal_calendar_conflict');if(relationClaimConcern(clause,p)&&!issues.includes('personal_relation_claim_needs_reader'))issues.push('personal_relation_claim_needs_reader');}}
 if(!matched.natal)issues.push('personal_natal_explanation_missing');
 if(!matched.opportunity)issues.push('personal_opportunity_unbound');
 if(!matched.caution)issues.push('personal_caution_unbound');
 if(!matched.scene)issues.push('personal_conditional_scene_missing');
 if(unconditionalBiography.test(text))issues.push('personal_biography_unfounded');
 return {pass:issues.length===0,issues,matched};
}
