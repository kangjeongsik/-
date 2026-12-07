const stemPairs = ["甲己", "乙庚", "丙辛", "丁壬", "戊癸"];
const branchRules = {
  육합: ["子丑", "寅亥", "卯戌", "辰酉", "巳申", "午未"],
  충: ["子午", "丑未", "寅申", "卯酉", "辰戌", "巳亥"],
  형: ["子卯", "辰辰", "午午", "酉酉", "亥亥"],
  파: ["子酉", "丑辰", "寅亥", "卯午", "巳申", "未戌"],
  해: ["子未", "丑午", "寅巳", "卯辰", "申亥", "酉戌"]
};
const groupRules = {
  삼합: ["申子辰", "亥卯未", "寅午戌", "巳酉丑"],
  삼회: ["寅卯辰", "巳午未", "申酉戌", "亥子丑"],
  삼형: ["寅巳申", "丑戌未"]
};
const stemNames = "갑을병정무기경신임계";
const branchNames = "자축인묘진사오미신유술해";
const names = ["년주", "월주", "일주", "시주"];
const toKorean = raw => [...raw].map(char => stemNames["甲乙丙丁戊己庚辛壬癸".indexOf(char)] ?? branchNames["子丑寅卯辰巳午未申酉戌亥".indexOf(char)]).join("");
export const relationMeanings = {
  천간합: "겉에 드러나는 두 기운이 관심을 주고받는 관계",
  육합: "가까운 환경에서 맞물리는 지지 관계",
  삼합: "세 지지가 공통된 방향을 이루는 구성",
  삼회: "같은 계절의 세 지지가 함께 놓인 구성",
  충: "두 기운이 맞서 리듬과 변화의 요구가 커지는 관계",
  형: "같은 자리나 관계에서 긴장과 반복을 돌아보는 표식",
  삼형: "세 지지가 함께 형의 구조를 이루는 구성",
  파: "익숙한 흐름이 어긋나는 지점을 살피는 관계",
  해: "겉의 조화와 별개로 생길 수 있는 마찰을 살피는 관계",
  도화살: "표현과 관계에서 시선을 모으는 상징",
  홍염살: "감정 표현과 인상의 매력을 살피는 상징",
  역마살: "이동과 환경 변화에 대한 반응을 살피는 상징",
  화개살: "몰입과 사적인 관심사를 살피는 상징"
};

function matches(table, a, b) {
  return table.some(pair => pair === a + b || pair === b + a);
}

export function pillarRelations(a, b) {
  if (!a || !b) return [];
  return [
    ...(matches(stemPairs, a[0], b[0]) ? ["천간합"] : []),
    ...Object.entries(branchRules).filter(([,table]) => matches(table, a[1], b[1])).map(([kind]) => kind)
  ];
}

export function natalRelations(raw) {
  const known = raw.flatMap((value,i) => value ? [{value, place:names[i]}] : []);
  const pairs = known.flatMap((a,i) => known.slice(i+1).flatMap(b =>
    pillarRelations(a.value,b.value).map(kind => ({kind, places:[a.place,b.place], signs:[a.value,b.value].map(p => toKorean(p[kind==="천간합"?0:1]))}))
  ));
  // A complete triple requires all three distinct branches.
  const groups = Object.entries(groupRules).flatMap(([kind,table]) => table.flatMap(group => {
    const members = known.filter(({value}) => group.includes(value[1]));
    return [...group].every(branch => members.some(({value}) => value[1]===branch))
      ? [{kind, places:members.map(p => p.place), signs:members.map(p => toKorean(p.value[1]))}] : [];
  }));
  const stars = [];
  for (const index of [0,2]) {
    const base = raw[index]?.[1];
    if (!base) continue;
    const group = groupRules.삼합.findIndex(signs => signs.includes(base));
    for (const [kind, targets] of Object.entries({도화살:"酉子卯午", 역마살:"寅巳申亥", 화개살:"辰未戌丑"})) {
      for (const target of known.filter(p => p.place!==names[index]&&p.value[1]===targets[group])) {
        stars.push({kind, base:names[index], place:target.place, sign:toKorean(targets[group])});
      }
    }
  }
  const red = raw[2] && "午午寅未辰辰戌酉子申"["甲乙丙丁戊己庚辛壬癸".indexOf(raw[2][0])];
  for (const target of known.filter(p => p.value[1]===red)) {
    stars.push({kind:"홍염살", base:"일간", place:target.place, sign:toKorean(red)});
  }
  return {connections:[...pairs,...groups], stars};
}
