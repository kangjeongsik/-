// Keep a partial visible feature distinct from an unobserved feature.
const neg=/가려서 보이지|보이지 않|알 수 없|판단.{0,10}어려|확인.{0,10}어려|않아|않다고|아니|흐릿|그림자 때문/u;
const base=/이마|머리선/u;
const options=[
 ["sides",/이마.{0,15}(?:양옆|옆선|양쪽).{0,20}(?:완만|곡선|부드럽)/u,
   "사진에서 보이는 이마 양옆은 완만하게 이어져요.",
   "전통 관상에서는 이마를 보고 인생 초반의 흐름을 이야기했어요. 지금은 양옆의 선을 중심으로, 처음 맡은 일에 어떤 경험을 가져갈지 살펴볼게요."],
 ["width",/이마.{0,22}(?:가로|폭|양옆).{0,16}(?:넓|여유)|(?:가로|폭).{0,12}넓/u,
   "사진상 보이는 범위에서는 이마가 가로로 여유 있는 쪽에 가까워 보여요.",
   "전통 관상에서는 이마의 폭과 길이에 여유가 있으면, 처음부터 여러 역할을 경험할 자리가 열린다고 풀었어요. 세로 길이까지 뚜렷한 건 아니니, 여기서는 가로 폭이 주는 ‘일찍 경험의 폭을 넓히는 이야기’로 이어볼게요."],
 ["height",/(?:이마|머리선).{0,26}(?:세로로 길|세로 길이가 길|높은 편|높게|높아|세로 폭이 넓)/u,
   "사진상 보이는 범위에서는 이마가 세로로 긴 쪽에 가까워 보여요.",
   "전통 관상에서는 이마의 폭과 길이를 함께 보고 인생 초반의 기회를 이야기했어요. 지금 사진은 세로로 이어지는 모습이 더 잘 보여서, 여기서는 그 의미를 ‘처음 배운 일을 다음 자리까지 이어가는 이야기’로 풀어볼게요."],
 ["curve",/(?:이마|머리선).{0,36}(?:완만한 곡|부드러운 곡|곡선|둥글게)/u,
   "사진에서 보이는 이마 윗선은 완만하게 이어져요.",
   "이마 전체의 폭과 높이를 함께 볼 때라면 인생 초반에 만나는 기회까지 이야기하지만, 지금 사진은 윗선이 가장 잘 보여요. 이 부분을 중심으로, 새로운 일을 시작할 때 어떻게 자리를 잡아갈지 풀어볼게요."],
 ["center",/이마.{0,28}(?:가운데|중앙|눈썹 위).{0,16}(?:평평|고르|매끈)/u,
   "사진상 이마가 전부 보이지는 않지만, 눈썹 위로 보이는 가운데 부분은 고르게 이어져요.",
   "전통 관상에서는 이마 전체로 인생 초반의 흐름을 살폈어요. 여기서는 가운데 윤곽이 보여, 첫 일을 시작할 때 배울 순서와 내 자리를 알아가는 이야기를 중심으로 풀어볼게요."],
];
export function readPartialForehead(raw){
 if(typeof raw!=="string"||raw.length>280)return null;
 const clauses=raw.split(/[.!?,;。！？]|(?:을 이루며|으로 이어지며|으로 보이며)\s+(?=중앙|가운데|옆선)/u).map(x=>x.trim()).filter(x=>base.test(x)&&!neg.test(x));
 const candidates=options.filter(([,rx])=>clauses.some(x=>rx.test(x)));
 // Do not overwrite a correctly matched two-dimensional reading elsewhere.
 const found=candidates[0];
 if(!found)return null;
 const [direction,,observation,context]=found;
 return {direction,observation,context};
}
export function faceForeheadLean(section,group){
 const fallback=readPartialForehead(section?.visibility==="limited"?section.partialForeheadObservation:section?.observation);
 if(!fallback||group?.rule||section?.visibility==="unseen")return group;
 return {...group,region:"forehead",title:"이마와 인생의 초반",
   meaning:"전통 관상에서는 이마를 인생의 첫 장으로 봐요. 배움을 시작하고 처음 맡을 자리를 살피는 부위예요.",
   observation:fallback.observation,detailObservation:section?.partialForeheadObservation??section?.observation,interpretation:null,context:fallback.context,rule:null,
   readingAngle:"forehead-"+fallback.direction,readingCertainty:"visible-part",evidence:group?.evidence??[]};
}
