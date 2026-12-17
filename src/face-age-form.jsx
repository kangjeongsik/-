import React,{useState} from "react";
import {TouchEditor} from "./birth-input.jsx";
import {faceAgeBand,facePhotoAllowed,faceConsultationStage} from "./face-age-gate.js";

export function FaceAgeForm({onAdult,onBack}){
  const [birth,setBirth]=useState("");
  const [editing,setEditing]=useState(false);
  const [band,setBand]=useState(null);
  const restricted=Boolean(band)&&!facePhotoAllowed(band);
  return <>
    <form className="face-capture-audience face-age-form" onSubmit={event=>{
      event.preventDefault();
      if(!birth)return;
      const now=new Date(),next=faceAgeBand(birth,now),stage=faceConsultationStage(birth,now);
      setBirth("");
      setBand(next);
      if(facePhotoAllowed(next))onAdult(stage);
    }}>
      <label id="face-birthdate-label" htmlFor="face-birthdate">생년월일</label>
      <button id="face-birthdate" type="button" className="face-age-entry" aria-haspopup="dialog"
        aria-label={birth?"생년월일 "+birth:"생년월일 입력"}
        onClick={()=>{setBand(null);setEditing(true);}}>
        {birth||"생년월일 입력"}{!birth&&<small>예: 1985-07-19</small>}
      </button>
      <small>관상은 만 19세 이상만 이용할 수 있습니다. 생년월일은 저장하거나 전송하지 않습니다. 연령대만 상담 예시를 고르는 데 사용합니다.</small>
      {restricted?<p className="face-age-notice" role="alert"><strong>해당 상품 이용 제한 연령입니다.</strong><br/>다른 상품을 선택해 주세요.</p>:
        band===""?<p className="face-age-notice" role="alert">올바른 생년월일을 입력해 주세요.</p>:null}
      <div className="face-age-actions">
        <button type="submit" className="photo-primary" disabled={!birth}>나이 확인</button>
        <button type="button" className="photo-secondary" onClick={onBack}>다른 상품 보기</button>
      </div>
    </form>
    {editing&&<TouchEditor field="birth" value={{birth,calendar:"solar"}} close={()=>setEditing(false)}
      commit={value=>{setBirth(value);setBand(null);setEditing(false);}}/>}
  </>;
}