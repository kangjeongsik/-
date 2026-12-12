// Editorial paraphrases keep the card's idea, not the example domain.
// Used only for the question-led reading, including its three authored doors.
const financeTopics=new Set(["money","business"]);
const romanceTopics=new Set(["love","crush","reunion"]);
const neutralMoney={
 "M21":[null,"마지막 단계가 남았어요. 끝난 것처럼 넘기기보다 빠진 확인을 먼저 마치세요."],
 "2-11":[null,"급히 말하거나 정하면 빠뜨리는 부분이 생겨요. 결론을 내기 전에 놓친 조건이 있는지 한 번 더 보세요."],
 "3-0":["눈앞에 작게 시작할 기회가 있어요. 실제로 가능한 첫걸음인지 확인해 보세요.","좋아 보인다는 이유로 바로 받아들이기보다, 실제로 이어갈 수 있는지 살펴보세요."],
 "3-1":["서로 다른 두 가지를 동시에 챙길 땐 어느 쪽도 밀어붙이지 말고 여유를 남겨 두세요. 지금 꼭 지키고 싶은 것부터 골라 보세요.",null],
 "3-3":[null,"잃고 싶지 않다는 마음 때문에 너무 꼭 쥐고 있었는지 보세요. 한꺼번에 놓기보다 작은 여유부터 만들어 보세요."],
 "3-6":[null,"기다린 시간만으로 더 기다려야 할 이유가 생기진 않아요. 처음과 비교해 실제로 달라진 게 있는지 살펴보세요."],
 "3-8":[null,"겉으로 여유가 있어 보여도 그 상태를 유지하기 버거울 수 있어요. 보여주기보다 스스로 편안한 범위에 집중하세요."],
 "3-9":[null,"오래 이어온 약속이라고 서로 같은 뜻으로 받아들인 건 아닐 수 있어요. 계속 지킬 기준을 함께 확인하세요."],
 "3-10":["작아도 꾸준히 이어갈 수 있는 첫걸음이 보여요. 무리 없는 범위에서 직접 해보세요.","생각만 늘리기보다 부담 없이 확인할 수 있는 한 가지부터 해보세요."],
 "3-12":[null,"다른 사람의 몫까지 챙기느라 내 여유를 잃지는 않았는지 보세요. 가능한 범위를 먼저 정하세요."],
 "3-13":[null,"겉으로 안정돼 보여도 내가 감당할 몫이 클 수 있어요. 계속 지킬 수 있는 약속인지 살펴보고 정하세요."]
};
const interpersonal={
 "0-13":["하고 싶은 말과 바라는 바를 분명히 전해도 좋아요. 다만 대화의 결론까지 혼자 정하려 하진 마세요.","내가 원하는 관계의 속도를 상대도 감당할 수 있는지 살펴보세요. 답을 재촉할수록 소통이 어려워질 수 있어요."],
 "1-1":["서로 먼저 건넨 말이나 제안이 있었는지 돌아보세요. 일방적으로 어울리는 것보다 둘이 기꺼이 참여할 때 가까워져요.","서로 관심을 표현하는 방식이 다를 수 있어요. 한 사람만 계속 노력하는 관계는 아닌지 보세요."],
 "3-1":["만남과 각자의 일상을 함께 챙길 수 있어야 관계도 편안해요. 무리하게 약속을 늘리기보다 둘 다 여유 있는 때를 골라 보세요.","여유가 없을 때 더 애쓰면 대화까지 부담이 될 수 있어요. 한 가지 약속을 덜고 지킬 수 있는 말만 해보세요."],
 "3-7":["한 번의 멋진 말보다 작은 배려를 지키는 모습에 힘이 있어요. 꾸준히 할 수 있는 행동 하나를 골라 보세요.","애쓰는 양만 늘고 같은 오해가 돌아온다면 대화 방식을 바꿔 볼 때예요."],
 "3-8":["내 일상을 지킬 수 있을 때 관계에도 여유를 두기 쉬워요. 가까워지기 위해 내 기준까지 양보할 필요는 없어요.",null],
 "3-13":["거창한 약속보다 서로 실제로 지켜온 것에 힘이 실려요. 두 사람이 앞으로도 편하게 이어갈 수 있는지를 보세요.",null]
};
const neutralRomance={
 "1-0":["새롭게 관심이 가는 부분이 있으면 부담 없는 시도부터 해보세요.","아쉬운 결과를 새로운 약속으로 덮기보다, 내 상태를 먼저 돌아보고 정하세요."]
};
const neutralCues={
 "1-6":["마음을 끄는 것과 실제로 해볼 수 있는 것은 어떻게 다른가요?","선택을 줄이면 무엇을 계속 이어갈 수 있나요?"],
 "3-0":["생각하던 일을 실제로 시작할 구체적인 기회가 있나요?","처음 들은 이야기와 달리 뒤늦게 감당할 일이 더 생기진 않나요?"],
 "3-1":["두 가지를 함께 챙기려면 어디에 여유를 남길 수 있나요?","한 가지를 줄이면 무엇을 더 꾸준히 지킬 수 있나요?"],
 "3-3":["지켜야 할 것과 조금 내려놓아도 될 것을 나눠봤나요?","잃을까 두려워 필요한 변화까지 막고 있진 않나요?"],
 "3-9":[null,"오래 함께 지키기로 한 약속에 모두 같은 뜻을 두고 있나요?"]
};
const personalCues={
 "0-13":["내가 원하는 것은 분명하게 말하되 상대가 다르게 답할 자리도 남겼나요?","답을 재촉하지 않고 내가 바라는 것을 전할 수 있나요?"],
 "3-1":["둘 다 무리하지 않고 시간을 낼 수 있는 때는 언제인가요?","서로 편안함을 되찾으려면 지금 어떤 약속부터 줄일 수 있나요?"]
};
export function questionCardMeaning(topic,question,card,base){
 const i=card.reversed?1:0,id=card.id;
 const personal=romanceTopics.has(topic);
 // Direct confession only belongs to the direct-confession prompts.
 const allowConfession=(topic==="love"&&question==="say")||(topic==="crush"&&question==="confess");
 if(personal&&id==="1-1")return allowConfession?base:interpersonal[id][i];
 if(personal&&id==="1-0"&&i===1&&!allowConfession)
   return "서운함을 덮기 위해 서두르지 마세요. 먼저 내 마음을 살피고 어떤 대화가 필요한지 생각해 보세요.";
 return (personal?interpersonal[id]?.[i]:neutralRomance[id]?.[i])??
   (financeTopics.has(topic)?null:neutralMoney[id]?.[i])??base;
}
export function questionCardCue(topic,card,base){
 const i=card.reversed?1:0,id=card.id;
 return (romanceTopics.has(topic)?personalCues[id]?.[i]:null)??
   (financeTopics.has(topic)?null:neutralCues[id]?.[i])??base;
}

