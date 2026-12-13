import React,{useState} from "react";
import {faceAgeBand,facePhotoAllowed,seoulBirthDate} from "./face-age-gate.js";

export function FaceAgeForm({onAdult,onBack}){
  const [band,setBand]=useState(null);
  const [revision,setRevision]=useState(0);
  const restricted=Boolean(band)&&!facePhotoAllowed(band);
  return <form className="face-capture-audience" onSubmit={event=>{
    event.preventDefault();
    const form=event.currentTarget;
    const next=faceAgeBand(new FormData(form).get("birthDate"));
    form.reset();
    setRevision(n=>n+1);
    setBand(next);
    if(facePhotoAllowed(next))onAdult();
  }}>
    <label htmlFor="face-birthdate">생년월일</label>
    <input key={revision} id="face-birthdate" name="birthDate" type="date" autoComplete="off"
      min="1900-01-01" max={seoulBirthDate()} required onChange={()=>setBand(null)}/>
    <small>관상은 만 19세 이상만 이용할 수 있습니다. 생년월일은 저장하거나 전송하지 않습니다.</small>
    {restricted?<p className="face-age-notice" role="alert"><strong>해당 상품 이용 제한 연령입니다.</strong><br/>다른 상품을 선택해 주세요.</p>:
      band===""?<p className="face-age-notice" role="alert">올바른 생년월일을 입력해 주세요.</p>:null}
    <button type="submit" className="photo-secondary">나이 확인</button>
    <button type="button" className={restricted?"photo-primary":"photo-secondary"} onClick={onBack}>다른 상품 보기</button>
  </form>;
}