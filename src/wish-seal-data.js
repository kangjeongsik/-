export const wishSeals=[
  {id:"gold",title:"황금",meaning:"애써 쌓은 것을 오래 간직하는 마음",color:"#f3c57e",petals:8,twist:0},
  {id:"achievement",title:"성취",meaning:"한 걸음씩 끝까지 가는 마음",color:"#ebb7a6",petals:4,twist:.15},
  {id:"bond",title:"인연",meaning:"소중한 사람에게 마음을 잇는 일",color:"#efa8bc",petals:3,twist:.30},
  {id:"calm",title:"평온",meaning:"마음을 쉬게 하는 나만의 자리",color:"#a9cfc3",petals:2,twist:.12},
  {id:"leap",title:"도약",meaning:"익숙한 자리에서 한 걸음 더 나아가는 용기",color:"#b6c1ef",petals:5,twist:.36},
  {id:"promise",title:"약속",meaning:"스스로에게 건넨 다짐",color:"#dac6a7",petals:6,twist:.08}
];

const clean=(value,max)=>Array.from(String(value??"").replace(/[\p{Cc}\p{Cf}]/gu,"").trim()).slice(0,max).join("");

export function wishSealFields(input={}){
  return {type:wishSeals.some(seal=>seal.id===input.type)?input.type:wishSeals[0].id,
    name:clean(input.name,12),wish:clean(input.wish,24),
    element:["목","화","토","금","수"].includes(input.element)?input.element:""};
}

export function wishSealLink(origin,value){
  return origin+"/preview/wish-seal#"+new URLSearchParams(wishSealFields(value)).toString();
}

export function validWishSealPrice(value){
  return Number.isSafeInteger(value)&&value>=0&&value<=1000000;
}
