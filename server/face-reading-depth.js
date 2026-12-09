// Cultural correspondences from 神相全編 (十二宮訣, 四學堂論, 面三停).
// The application is a modern analogy, not an assessment of a real person.
const matched=(g,id,meaning,interpretation)=>({...g,rule:id,meaning,interpretation,context:null});
const explicit=(g,pattern)=>g.evidence.some(({quote})=>quote&&quote.replace(/각지지 않고 둥근/gu,"둥근").split(/[,，;；]/u).some(part=>
  pattern.test(part)&&!/않|아니|가려|흐릿|불분명|확인.{0,10}어려|확인.{0,10}어렵|판단.{0,10}어려|여부|정도인지|보일 수도|같기도/u.test(part)));
const choiceMeanings={
 forehead:"옛 관상에서는 이마를 인생의 첫 장으로 봤어요. 처음 맡는 일과 사회에 발을 들이는 때를 이야기하던 자리예요.",
 eyes:"옛 관상책에는 눈을 보고 사회에서 어떤 자리를 맡는지 이야기하는 풀이가 있어요. 옛날의 벼슬 이야기를 지금으로 옮기면, 조직에서 맡는 역할에 가까워요.",
 chin:"옛 관상에서는 턱을 인생의 뒷부분과 연결했어요. 나이 들었을 때 생활을 무엇으로 받치고, 누구와 지내는지를 이야기하던 자리예요.",
};
export function deepenFaceRegion(g){
  if(g.tentative)return g;
  if(g.region==="eyes"){
    g={...g,title:"눈매와 사회에서 맡는 자리"};
    const long=explicit(g,/(?:눈|눈매).{0,20}(?:가로로|옆으로).{0,7}길(?:게|고|어요|어 보|쭉)|가로로 긴 눈/u);
    const clear=explicit(g,/(?:흰자.{0,10}(?:검은자|눈동자|홍채)|(?:검은자|눈동자|홍채).{0,10}흰자).{0,24}(?:또렷|선명|뚜렷)|눈빛.{0,8}(?:맑고 또렷|또렷)/u);
    if(long&&clear)return matched(g,"long-clear-eyes",choiceMeanings.eyes,
      "옛 책에서는 가로로 길고 맑은 눈을 함께 보고, 밖에서 책임 있는 자리를 맡는 상징으로 읽었어요. 눈꼬리가 어느 방향으로 향하는지보다, 길이와 또렷함이 함께 보일 때 붙이던 풀이예요.");
    return {...g,meaning:choiceMeanings.eyes,context:clear?
      "사진상으로는 눈의 경계가 또렷한 쪽으로 보여요. 옛 책이 밖에서 맡는 역할을 풀 때 보던 단서 중 하나예요. 가로 길이까지 같은 풀이에 들어맞는지는 분명하지 않아, 여기서는 직함보다 실제로 어떤 일을 맡는지에 초점을 맞춰볼게요.":
      "눈매의 방향과 눈이 길고 맑은지는 다른 기준이에요. 옛 책에서 사회의 역할과 연결한 건 뒤의 두 가지가 함께 있는 경우였어요."};
  }
  if(g.region==="forehead"){
    g={...g,title:"이마와 인생의 초반"};
    const wide=explicit(g,/(?:이마|이마의 폭).{0,15}(?:넓게|넓은|넓어요|넓어|여유 있게)/u);
    const high=explicit(g,/(?:이마|머리선).{0,18}(?:높게|높고|높은|높아|세로로 길|세로 길이가 길)|눈썹.{0,12}머리선.{0,14}(?:넉넉|긴 편)/u);
    if(wide&&high)return matched(g,"roomy-forehead",choiceMeanings.forehead,
      "옛 책은 가로로 넓고 세로로도 여유 있는 이마를, 일찍부터 역할을 펼칠 자리가 넓은 모습에 빗댔어요.");
    return {...g,meaning:choiceMeanings.forehead,context:"옛 관상에서 이마가 가로세로로 여유 있는 모습은, 일찍부터 여러 역할을 맡아볼 자리가 열린다는 비유였어요. 이 사진에선 머리선이 보이지만 그 조합까지 확인되지는 않아서, 실제로 첫 일이 잘 풀렸다는 뜻으로 읽진 않았어요."};
  }
  if(g.region==="browCenter"&&!g.rule){
    const even=explicit(g,/(?:두 눈썹 사이|미간|중앙부).{0,24}(?:평평|고르게)/u);
    return {...g,meaning:"두 눈썹 사이를 옛 관상에서는 명궁이라고 불렀어요. 다른 얼굴 부위의 풀이를 모아 보는 중심 자리예요.",
      context:even?"사진에서 가운데가 평평해 보이죠. 옛 책에서는 이 부분이 평평하고 맑게 보이는 경우를, 다른 사람의 도움을 얻는 이야기와 연결했어요. 여기서 확인한 건 평평한 윤곽이라, 누가 도와줄지까지 정해 말하는 풀이는 아니에요.":"옛 책은 두 눈썹 사이의 여백만 보는 게 아니라, 가운데가 평평하고 맑게 이어지는 모습까지 함께 봤어요. 그런 조합을 다른 사람의 도움을 얻는 이야기와 연결했죠. 사진에서 확인한 여백만으로 그 풀이를 그대로 붙이진 않았어요."};
  }
  if(g.region==="brows"&&!g.rule&&!g.disputed){
    return {...g,context:"옛 책에서 눈썹은 형제자매가 서로 힘이 되는지를 이야기하던 자리예요. 눈썹이 진한 것만으로 관계가 좋다는 뜻은 아니고, 눈썹 끝이 눈 바깥까지 이어지는지처럼 모양과 위치를 함께 보던 풀이예요."};
  }
  if(g.region==="chin"){
    const round=explicit(g,/(?:아래턱|턱끝|턱선).{0,20}(?:둥글|둥근)/u);
    const full=explicit(g,/(?:아래턱|턱 전체).{0,21}(?:살집이 (?:있|느껴)|도톰|두툼|볼륨이 (?:있|느껴|충분))/u);
    if(round&&full)return matched(g,"round-full-chin",choiceMeanings.chin,
      "옛 책은 둥근 턱끝에 아래턱 전체의 도톰함이 더해진 모습을, 나이 들어서도 곁에 함께하는 사람이 있는 장면으로 풀었어요.");
    return {...g,meaning:choiceMeanings.chin,context:round?
      "사진상으로는 턱끝이 둥글게 이어지는 쪽으로 보여요. 옛 책에서 곁에 사람이 모인다고 읽은 건 아래턱 전체도 도톰할 때였어요. 여기서는 보이는 둥근 선을 중심으로, 노후를 재산이나 수명보다 함께할 사람이 있는 삶으로 풀어볼게요.":
      "옛 책이 턱에서 본 노후는 단지 몇 살까지 사는지가 아니라, 나이 들어서도 생활을 받쳐 줄 사람이 있는지에 관한 이야기였어요."};
  }
  if(g.region==="nose"&&!g.rule){
    const straight=g.evidence.some(x=>x.feature==="bridge"&&x.value==="straight");
    const full=g.evidence.some(x=>x.feature==="tip"&&x.value==="full");
    const pre=straight?"보이는 콧등은 옛 책이 재물을 모으는 모습에서 먼저 살핀 조건 하나와 맞아요.":full?
       "도톰한 코끝은 옛 책이 재물을 모으는 모습에서 살핀 조건 하나예요.":"옛 관상에서 재물을 볼 때는 콧대의 모양과 코끝이 함께 만드는 윤곽을 봤어요.";
    return {...g,context:pre+" 옛 책이 곳간에 재물이 쌓인다고 비유한 건 곧고 높은 콧대와 도톰한 코끝이 함께 보일 때예요. 그 조합이 확인되지 않았으니 많이 번다는 뜻은 붙이지 않고, 여기서는 재물 이야기의 핵심인 ‘벌어들인 뒤 무엇이 남는가’에 초점을 둘게요."};
  }
  return g;
}
