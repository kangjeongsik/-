export const tarotCategories = {
  love: { label: "연애운", description: "설렘과 사랑이 자라는 흐름", focus: "서로에게 다가가는 방식, 감정의 거리, 관계를 키울 수 있는 행동을 살펴본다." },
  reunion: { label: "재회·인연", description: "다시 이어질 인연과 새로운 만남", focus: "지나간 관계의 반복과 현재의 거리, 과거 또는 새 인연에 마음을 여는 조건을 살펴본다." },
  money: { label: "금전운", description: "돈의 흐름과 균형을 잡는 선택", focus: "유입과 지출, 자원을 지키는 습관과 균형을 찾는 선택을 살펴본다." },
  work: { label: "직장생활", description: "일터에서의 역할, 협업과 변화", focus: "현재의 역할, 동료와의 협업, 업무의 부담과 변화를 살펴본다." },
  study: { label: "학교·학업", description: "배움의 리듬과 집중을 찾는 방법", focus: "배움의 리듬, 집중을 높이는 환경, 부담을 줄이는 학습 습관을 살펴본다." },
  business: { label: "사업운", description: "기회의 흐름과 사업의 방향", focus: "사업의 기회가 열리는 조건, 자원의 흐름과 주의할 전환점을 살펴본다." },
  relationships: { label: "인간관계", description: "사람 사이의 거리와 신뢰", focus: "대화, 경계 설정, 신뢰를 쌓는 태도를 살펴본다." },
  career: { label: "진로·미래", description: "갈림길에서 살펴볼 가능성", focus: "방향을 선택할 때의 기준과 전환을 준비할 때 확인할 신호를 살펴본다." },
  general: { label: "종합운", description: "지금 내게 필요한 메시지", focus: "세 카드가 함께 가리키는 삶의 흐름과 현재 우선할 선택을 살펴본다." }
};

export const tarotTopics = {
  ...Object.fromEntries(Object.entries(tarotCategories).map(([key, category]) => [key, category.label])),
  crush: "짝사랑"
};

export const tarotPositions = ["과거와 원인", "현재 상황", "앞으로의 방향"];
