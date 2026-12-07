import React, {useEffect, useRef, useState} from "react";
import { Lunar } from "lunar-typescript";

const initials=[..."ㄱㄲㄴㄷㄸㄹㅁㅂㅃㅅㅆㅇㅈㅉㅊㅋㅌㅍㅎ"];
const vowels=[..."ㅏㅐㅑㅒㅓㅔㅕㅖㅗㅘㅙㅚㅛㅜㅝㅞㅟㅠㅡㅢㅣ"];
const finals=["",..."ㄱㄲㄳㄴㄵㄶㄷㄹㄺㄻㄼㄽㄾㄿㅀㅁㅂㅄㅅㅆㅇㅈㅊㅋㅌㅍㅎ"];
const compounds={ㅗㅏ:"ㅘ",ㅗㅐ:"ㅙ",ㅗㅣ:"ㅚ",ㅜㅓ:"ㅝ",ㅜㅔ:"ㅞ",ㅜㅣ:"ㅟ",ㅡㅣ:"ㅢ",ㄱㅅ:"ㄳ",ㄴㅈ:"ㄵ",ㄴㅎ:"ㄶ",ㄹㄱ:"ㄺ",ㄹㅁ:"ㄻ",ㄹㅂ:"ㄼ",ㄹㅅ:"ㄽ",ㄹㅌ:"ㄾ",ㄹㅍ:"ㄿ",ㄹㅎ:"ㅀ",ㅂㅅ:"ㅄ"};
const split=Object.fromEntries(Object.entries(compounds).map(([a,b])=>[b,[...a]]));
const syllable=(a,b,c="")=>String.fromCharCode(0xac00+(initials.indexOf(a)*21+vowels.indexOf(b))*28+finals.indexOf(c));

export function appendHangul(text,key) {
  const last=text.at(-1), prefix=text.slice(0,-1);
  const code=last?.charCodeAt(0)-0xac00;
  if(code>=0&&code<11172){
    const a=initials[Math.floor(code/588)],b=vowels[Math.floor(code/28)%21],c=finals[code%28];
    if(vowels.includes(key)){
      if(c){
        const [remain,next]=split[c]||["",c];
        return prefix+syllable(a,b,remain)+syllable(next,key);
      }
      if(compounds[b+key])return prefix+syllable(a,compounds[b+key]);
    }else if(finals.includes(key)&&!c)return prefix+syllable(a,b,key);
    else if(compounds[c+key]&&c)return prefix+syllable(a,b,compounds[c+key]);
  }
  if(initials.includes(last)&&vowels.includes(key))return prefix+syllable(last,key);
  return text+key;
}

export function validBirth(value) {
  if(!/^\d{4}-\d{2}-\d{2}$/.test(value.birth))return false;
  const [y,m,d]=value.birth.split("-").map(Number);
  if(y<1900||y>2100||m<1||m>12||d<1||d>31)return false;
  if(value.calendar==="solar")return new Date(Date.UTC(y,m-1,d)).getUTCDate()===d;
  try{const lunar=Lunar.fromYmdHms(y,value.leap?-m:m,d,12,0,0);return lunar.getDay()===d&&lunar.getMonth()===(value.leap?-m:m);}
  catch{return false;}
}
export const validTime = time => /^(?:[01]\d|2[0-3]):[0-5]\d$/.test(time);
export const validPerson = value => validBirth(value)&&(value.timeUnknown||validTime(value.time));

export function futureBirth(value) {
  if(!validBirth(value))return false;
  const [year,month,day]=value.birth.split("-").map(Number);
  const solarDate=value.calendar==="lunar"?Lunar.fromYmdHms(year,value.leap?-month:month,day,12,0,0).getSolar().toYmd():value.birth;
  const today=new Intl.DateTimeFormat("en-CA",{timeZone:"Asia/Seoul",year:"numeric",month:"2-digit",day:"2-digit"}).format(new Date());
  return solarDate>today;
}

const dateFormat = digits => [digits.slice(0,4),digits.slice(4,6),digits.slice(6,8)].filter(Boolean).join("-");
const titles={name:"이름",birth:"생년월일"};
const rows=["ㅂㅈㄷㄱㅅㅛㅕㅑㅐㅔ","ㅁㄴㅇㄹㅎㅗㅓㅏㅣ","ㅋㅌㅊㅍㅠㅜㅡ","ㅃㅉㄸㄲㅆㅒㅖ"];
const two=value=>String(value).padStart(2,"0");
export const clockTime=(period,hour,minute)=>`${two(Number(hour)%12+(period==="pm"?12:0))}:${two(minute)}`;
export function birthTimeLabel({time,timeUnknown}){
  if(timeUnknown)return "출생시간 모름";
  if(!validTime(time))return "시간 선택";
  const [hour,minute]=time.split(":").map(Number);
  return `${hour<12?"오전":"오후"} ${hour%12||12}시 ${two(minute)}분 · ${time}`;
}
function eraseHangul(text){
  const code=(text.at(-1)?.charCodeAt(0)??0)-0xac00;
  const prefix=text.slice(0,-1);
  if(code<0||code>=11172)return prefix;
  const a=initials[Math.floor(code/588)],b=vowels[Math.floor(code/28)%21],c=finals[code%28];
  return prefix+(c?syllable(a,b,split[c]?.[0]||""):split[b]?syllable(a,split[b][0]):a);
}

function TimeEditor({value,close,commit}){
  const [hour24,minuteInitial]=(validTime(value.time)?value.time:"00:00").split(":").map(Number);
  const [period,setPeriod]=useState(hour24<12?"am":"pm");
  const [hour,setHour]=useState(hour24%12||12);
  const [minute,setMinute]=useState(minuteInitial);
  const dialog=useRef(null);
  useEffect(()=>{dialog.current.showModal();},[]);
  const time=clockTime(period,hour,minute);
  return <dialog ref={dialog} className="fortune-keyboard fortune-time-editor" aria-label="출생시간 입력"
    onCancel={event=>{event.preventDefault();close();}}>
    <h2>출생시간 입력</h2>
    <p>{birthTimeLabel({time})}</p>
    <div className="fortune-time-fields">
      <label>오전·오후<select aria-label="오전·오후" value={period} onChange={event=>setPeriod(event.target.value)}><option value="am">오전</option><option value="pm">오후</option></select></label>
      <label>시<select aria-label="시" value={hour} onChange={event=>setHour(Number(event.target.value))}>{Array.from({length:12},(_,i)=><option key={i} value={i+1}>{i+1}시</option>)}</select></label>
      <label>분<select aria-label="분" value={minute} onChange={event=>setMinute(Number(event.target.value))}>{Array.from({length:60},(_,i)=><option key={i} value={i}>{two(i)}분</option>)}</select></label>
    </div>
    <div className="fortune-editor-actions"><button onClick={close}>취소</button><button className="primary" onClick={()=>commit(time)}>확인</button></div>
  </dialog>;
}

export function TouchEditor({field,value,close,commit}){
  const numeric=field==="birth";
  const maxLength=24;
  const [draft,setDraft]=useState(numeric?(value[field]||"").replace(/\D/g,""):(value[field]||""));
  const dialog=useRef(null);
  useEffect(()=>{dialog.current.showModal();},[]);
  const formatted=numeric?dateFormat(draft):draft;
  const valid=!numeric||validBirth({...value,birth:formatted});
  const type=key=>setDraft(prev=>numeric?(prev+key).slice(0,8):appendHangul(prev,key).slice(0,maxLength));
  return <dialog ref={dialog} className={`fortune-keyboard fortune-editor-${field}`} aria-label={titles[field]+" 입력"} onCancel={e=>{e.preventDefault();close();}}>
    <h2>{titles[field]} 입력</h2>
    <p>{field==="birth"?"연도 4자리, 월 2자리, 일 2자리":field==="time"?"24시간제로 시와 분을 입력해 주세요.":"화면의 한글 자판을 터치해 주세요."}</p>
    <input aria-label={titles[field]+" 값"} value={formatted} inputMode={numeric?"numeric":"text"} onChange={e=>setDraft(numeric?e.target.value.replace(/\D/g,"").slice(0,8):e.target.value.slice(0,maxLength))}/>
    <div className={numeric?"fortune-num-pad":"fortune-hangul-pad"}>
      {numeric ? [..."1234567890"].map(key=><button key={key} onClick={()=>type(key)}>{key}</button>) : rows.map(row=><div key={row}>{[...row].map(key=><button key={key} onClick={()=>type(key)}>{key}</button>)}</div>)}
    </div>
    {numeric&&!valid&&draft.length===(field==="birth"?8:4)&&<p role="alert">입력한 {titles[field]}을 확인해 주세요.</p>}
    <div className="fortune-editor-actions">
      {!numeric&&<button onClick={()=>type(" ")}>띄어쓰기</button>}
      <button onClick={()=>setDraft("")}>지우기</button>
      <button aria-label="뒤로 지우기" onClick={()=>setDraft(v=>numeric?v.slice(0,-1):eraseHangul(v))}>⌫</button>
      <button onClick={close}>취소</button>
      <button className="primary" disabled={!valid} onClick={()=>commit(formatted)}>확인</button>
    </div>
  </dialog>;
}

export function BirthInput({title,value,setValue}){
  const [field,setField]=useState(null);
  const edit=patch=>setValue({...value,...patch});
  const selector=(key,options)=>options.map(([id,name])=><button type="button" key={id} aria-pressed={value[key]===id} onClick={()=>edit(key==="calendar"?{calendar:id,leap:false}:{[key]:id})}>{name}</button>);
  return <section className="fortune-touch-form" aria-label={title}>
    <h2>{title}</h2>
    <div><small>이름 · 선택</small><button className="fortune-entry fortune-name-entry" onClick={()=>setField("name")}>{value.name||"이름 입력"}</button></div>
    <div><small>달력 구분</small><div className="fortune-options">{selector("calendar",[["solar","양력"],["lunar","음력"]])}{value.calendar==="lunar"&&<button aria-pressed={value.leap} onClick={()=>edit({leap:!value.leap})}>윤달</button>}</div></div>
    <div><small>생년월일</small><button className="fortune-entry" aria-invalid={!!value.birth&&!validBirth(value)} onClick={()=>setField("birth")}>{value.birth||"생년월일 입력"}</button>{value.birth&&!validBirth(value)&&<small role="alert">달력 구분과 날짜를 확인해 주세요.</small>}</div>
    <div><small>출생시간</small><div className="fortune-options"><button aria-pressed={!!value.time&&!value.timeUnknown} onClick={()=>setField("time")}>{value.time?birthTimeLabel(value):"시간 선택"}</button><button aria-pressed={!!value.timeUnknown} onClick={()=>edit({timeUnknown:!value.timeUnknown,time:""})}>모름</button></div></div>
    <div><small>성별</small><div className="fortune-options">{selector("gender",[["male","남성"],["female","여성"]])}</div></div>
    {field==="time"?<TimeEditor value={value} close={()=>setField(null)} commit={time=>{edit({time,timeUnknown:false});setField(null);}}/>:
      field&&<TouchEditor field={field} value={value} close={()=>setField(null)} commit={text=>{edit({[field]:text});setField(null);}}/>}
  </section>;
}
