import React, {useState} from "react";
import {BirthInput, futureBirth, validPerson} from "./birth-input";
import {Checkout, CheckoutBirth} from "./kiosk-checkout";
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

export function CouplePayment({people,edit,approve,busy,error,price,test,recovering,mock,relationship,terminalUnavailable=false,title,art,description,homeControl}){
  const [consent,setConsent]=useState(false);
  return <Checkout homeControl={homeControl} kind="couple" title={title} art={art} description={description} price={price} heading="두 사람의 출생 정보 확인"
    edit={edit} editLabel="출생 정보 수정" back={edit} approve={approve} busy={busy} error={error}
    recovering={recovering} noCharge={test||mock} terminalUnavailable={terminalUnavailable} consent={consent}>
    <div className="checkout-relationship">두 분의 관계 <strong>{relationships[relationship]}</strong></div>
    <div className="checkout-pair">{people.map((person,i)=><CheckoutBirth key={i} person={person} title={person.name?.trim()||(i===0?"첫 번째 사람":"두 번째 사람")}/>)}</div>
    <label className="checkout-consent"><input type="checkbox" checked={consent} disabled={busy} onChange={event=>setConsent(event.target.checked)}/>
      <span>두 사람 모두 출생 정보 제공에 동의합니다.<small>인연 증서를 공유하면 링크를 가진 사람에게 두 사람의 애칭이 표시됩니다.</small></span>
    </label>
  </Checkout>;
}
