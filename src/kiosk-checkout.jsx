import React, {useEffect, useRef} from "react";
import {birthTimeLabel} from "./birth-input";

export function CheckoutBirth({person, title}) {
  return <article className="checkout-birth">
    {title&&<h3>{title}</h3>}
    <dl>
      <div><dt>생년월일</dt><dd>{person.birth}<small>{person.calendar==="lunar"?(person.leap?"음력 · 윤달":"음력"):"양력"}</small></dd></div>
      <div><dt>태어난 시간</dt><dd>{person.timeUnknown?"모름":birthTimeLabel(person).split(" · ")[0]}</dd></div>
      <div><dt>성별</dt><dd>{person.gender==="female"?"여성":"남성"}</dd></div>
    </dl>
  </article>;
}

export function Checkout({kind, title, art, description, price, heading, children, edit, editLabel, back, approve, busy, error, recovering, noCharge, terminalUnavailable, consent=true, homeControl}) {
  const titleRef=useRef(null);
  useEffect(()=>{
    window.scrollTo(0,0);
    titleRef.current?.focus({preventScroll:true});
  },[kind]);
  return <main className="checkout-screen" data-product={kind}>
    <header className="checkout-header">{homeControl&&<nav className="checkout-home-nav" aria-label="처음으로">{homeControl}</nav>}<span>FORTUNE <i/> 운명의 문</span><h1 ref={titleRef} tabIndex={-1}>선택한 콘텐츠 확인</h1></header>
    <div className="checkout-layout">
      <section className="checkout-feature" aria-label="선택한 콘텐츠">
        <img src={art} alt="" fetchPriority="high" draggable="false"/>
        <div className="checkout-feature-copy"><h2>{title}</h2>{description&&<p>{description}</p>}</div>
      </section>
      <section className="checkout-details">
        <div className="checkout-details-title"><h2>{heading}</h2>{edit&&<button type="button" className="checkout-quiet" disabled={busy} onClick={edit}>{editLabel}</button>}</div>
        {children}
        <div className="checkout-total"><span>{noCharge?"지금 결제할 금액":"결제 금액"}{noCharge&&<small className="checkout-catalog-price">상품 이용가 {price}원</small>}</span><strong>{noCharge?"0":price}<small>원</small></strong></div>
        {!noCharge&&!recovering&&<p className="checkout-instruction" role={terminalUnavailable?"status":undefined}>{terminalUnavailable?"결제 단말기가 연결되지 않았습니다. 직원에게 문의해 주세요.":"결제 단말기의 안내에 따라 카드로 결제해 주세요."}</p>}
        {error&&<p className="checkout-error" role="alert">{error}</p>}
        <button type="button" className="checkout-primary" disabled={busy||!consent||terminalUnavailable} onClick={approve}>
          {busy?"확인 중…":recovering?"기존 접수 확인":terminalUnavailable?"결제 준비 중":noCharge?"결제 없이 계속":"카드 결제 시작"} <span aria-hidden="true">→</span>
        </button>
      </section>
    </div>
    <footer className="checkout-footer"><button type="button" className="checkout-quiet" disabled={busy} onClick={back}>← 이전으로</button><small>본 콘텐츠는 전통 사주·타로 해석과 AI 기술을 활용한 오락 및 참고용 콘텐츠입니다.</small></footer>
  </main>;
}
