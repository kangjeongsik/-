import {photoCultureSample} from "./photo-culture.js";

export const photoDesign={
  face:{name:"관상 풀이",english:"THE MIRROR OF DESTINY",title:"운명의 거울",
    subtitle:"거울에 비친 얼굴을 차분히 살펴보세요. 옛 관상 도감이 얼굴의 윤곽과 각 부분을 어떻게 그렸는지 만나봅니다.",
    capture:"얼굴 촬영",guide:"화면 정면을 바라보고 얼굴 전체를 안내선 안에 맞춰 주세요.",
    instruction:["얼굴 전체를 안내선 안에","눈높이에서 정면을 응시","고른 빛에서 초점 확인"],
    result:"얼굴 형태는 사진에서 관찰할 수 있습니다. 전통 관상은 시대마다 이를 다양한 상징으로 기록했습니다."},
  palm:{name:"손금 풀이",english:"THE SECRET OF PALMISTRY",title:"손금의 비밀",
    subtitle:"오래된 손금 책을 펼치듯 손바닥을 살펴보세요. 사진에서 보이는 주름을 따라 옛 기록이 선에 붙인 이름과 이야기를 만납니다.",
    capture:"손바닥 촬영",guide:"손바닥을 카메라로 향하게 하고 손가락 끝부터 손목까지 안내선 안에 맞춰 주세요.",
    instruction:["왼손 또는 오른손 선택","손가락 끝부터 손목까지","빛 번짐과 그림자 없이"],
    result:"손가락·손목 위치와 손금 윤곽은 별개의 관찰입니다. 전통 손금의 이름과 상징을 문화 해설에서 만나보세요."}
};

export function photoSample(kind){
  return photoCultureSample(kind);
}
