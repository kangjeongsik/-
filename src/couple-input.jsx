import React, {useState} from "react";
import {BirthInput, birthTimeLabel, futureBirth, validPerson} from "./birth-input";
import "./couple.css";

const ready=person=>validPerson(person)&&!futureBirth(person);

const relationships={partners:"연인",married:"부부",dating:"썸",friends:"친구"};
export function CoupleInput({people,setPeople,back,confirm,price,relationship,setRelationship}){
  return <main className="couple-stage couple-entry">
    <header className="couple-result-header"><span className="couple-brand">FORTUNE · 운명의 문</span><h1>두 사람의 출생 정보</h1><p>서로의 동의를 확인한 뒤, 각자의 정보를 입력해 주세요.</p></header>
    <fieldset className="couple-relationships"><legend>두 분의 관계</legend>
      {Object.entries(relationships).map(([key,label])=><button type="button" key={key} aria-pressed={relationship===key} onClick={()=>setRelationship(key)}>{label}</button>)}
    </fieldset>
    <div className="couple-pair">{people.map((person,i)=><div className="couple-input-person" key={i}>
      <p role="status">{ready(person)?"입력 완료":"입력 대기"}</p>
      <BirthInput title={person.name?.trim()||(i===0?"첫 번째 사람":"두 번째 사람")} value={person} setValue={setPeople[i]}/>
      {validPerson(person)&&futureBirth(person)&&<p role="alert">오늘 이후의 날짜는 선택할 수 없습니다.</p>}
    </div>)}</div>
    <footer className="couple-actions"><button onClick={back}>처음으로</button><button className="couple-button" disabled={!people.every(ready)} onClick={confirm}>입력 확인 · {price}원</button></footer>
  </main>;
}

export function CouplePayment({people,edit,approve,busy,error,price,test,productionRehearsal,recovering,mock,relationship,terminalUnavailable=false}){
  const [consent,setConsent]=useState(false);
  return <main className="couple-stage couple-entry couple-checkout">
    <header className="couple-result-header"><span className="couple-brand">FORTUNE · 운명의 문</span><h1>두 사람의 정보 확인</h1><p>커플 애정궁합 · {relationships[relationship]} · {price}원</p></header>
    <img className="couple-checkout-art" src="/fortune-art/lobby/couple.webp" alt=""/>
    <div className="couple-pair couple-confirmation">{people.map((person,i)=><article key={i}>
      <h2>{person.name||(i===0?"첫 번째 사람":"두 번째 사람")}</h2>
      <p>{person.birth} · {person.calendar==="lunar"?`음력${person.leap?" 윤달":""}`:"양력"} · {person.gender==="female"?"여성":"남성"}</p>
      <p>{birthTimeLabel(person)}</p>
    </article>)}</div>
    <div className="couple-consent">
      <p>전통 사주 해석과 AI를 사용하는 오락 및 참고용 체험입니다. 인연 증서를 공유하면 두 사람의 애칭이 링크를 가진 사람에게 표시됩니다.</p>
      <label><input type="checkbox" checked={consent} disabled={busy} onChange={event=>setConsent(event.target.checked)}/> 두 사람 모두 출생 정보 제공에 동의합니다.</label>
      {test&&<p>{productionRehearsal?"실제 AI 풀이를 생성합니다. 실제 결제와 매출은 발생하지 않습니다.":"예시를 확인하는 화면입니다. 실제 결제와 매출은 발생하지 않습니다."}</p>}
      {mock&&!test&&<p>격리 검증용 모의 승인입니다. 실제 결제가 발생하지 않습니다.</p>}
      {error&&<p role="alert">{error}</p>}
    </div>
    {terminalUnavailable&&<p role="status">결제 단말기가 연결되지 않았습니다. 직원에게 문의해 주세요.</p>}<footer className="couple-actions"><button disabled={busy} onClick={edit}>출생 정보 수정</button><button className="couple-button" disabled={busy||!consent||terminalUnavailable} onClick={approve}>{busy?"확인 중…":test?"무료 테스트 시작":recovering?"기존 접수 확인":terminalUnavailable?"결제 준비 중":"결제 승인 요청"}</button></footer>
  </main>;
}
