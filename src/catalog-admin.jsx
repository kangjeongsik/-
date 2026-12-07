import React,{useEffect,useState} from "react";
import {catalogFor,isPhotoProduct,kioskId} from "./product-catalog";

export function CatalogAdmin({api,pin,onSaved,operationsRequest}){
  const [config,setConfig]=useState(null),[scope,setScope]=useState(""),[notice,setNotice]=useState("");
  const [newStore,setNewStore]=useState("");
  const [device,setDevice]=useState(""),[newDevice,setNewDevice]=useState("");
  const request=(path,body)=>fetch(api+path,{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({pin,...body})});
  useEffect(()=>{let pending=true;(operationsRequest?operationsRequest("catalog"):request("/api/admin/catalog").then(r=>{if(!r.ok)throw Error();return r.json();}))
    .then(value=>{if(pending)setConfig(value);}).catch(()=>{if(pending)setNotice("상품 설정을 불러오지 못했습니다.");});
    return()=>{pending=false;};},[api,pin]);
  if(!config)return <p role="status">{notice||"상품 설정을 불러오는 중입니다."}</p>;
  const store=config.stores[scope];
  const day=new Intl.DateTimeFormat("en-CA",{timeZone:"Asia/Seoul",dateStyle:"short"}).format(new Date());
  const change=(key,field,value)=>setConfig(current=>{
    const store=current.stores[scope];
    const map=(device?store.devices[device].catalog:scope?store.catalog:current.catalog)??{};
    const catalog={...map,[key]:{...map[key],[field]:value}};
    const updated=device?{...store,devices:{...store.devices,[device]:{...store.devices[device],catalog}}}:{...store,catalog};
    return scope?{...current,stores:{...current.stores,[scope]:updated}}:{...current,catalog};
  });
  const storeField=(field,value)=>setConfig(current=>({...current,stores:{...current.stores,[scope]:{...current.stores[scope],[field]:value}}}));
  const contract=(field,value)=>storeField("contract",{type:"direct",...store.contract,[field]:value});
  const save=async()=>{
    try{
      const {catalog,stores,exchangeRate,aiBudgetByProduct}=config;
      const settings={catalog,stores,exchangeRate,aiBudgetByProduct};
      if(operationsRequest)await operationsRequest("catalog",{settings});
      else{
        const response=await request("/api/admin/settings",{settings});
        if(!response.ok){const body=await response.json();throw Error(body.error||"저장 실패");}
        onSaved(await fetch(api+"/api/settings").then(r=>r.json()));
      }
      setNotice("저장했습니다.");
    }catch(error){setNotice(error.message);}
  };
  return <section>
    <h2>상품 판매와 매장 설정</h2><p>현재 설치 매장 {config.storeId} · 기기 {config.deviceId}</p>
    {config.lastDeviceContact&&<p>마지막 접속 {new Date(config.lastDeviceContact).toLocaleString("ko-KR",{timeZone:"Asia/Seoul"})}</p>}
    <label>설정 범위<select aria-label="설정 범위" value={scope} onChange={event=>{setScope(event.target.value);setDevice("");}}><option value="">공통 상품</option>
      {Object.keys(config.stores).map(id=><option key={id}>{id}</option>)}</select></label>
    <label>새 매장 ID<input value={newStore} onChange={event=>setNewStore(event.target.value)}/></label>
    <button type="button" disabled={!kioskId(newStore)||Object.hasOwn(config.stores,newStore)}
      onClick={()=>{setConfig({...config,stores:{...config.stores,[newStore]:{name:newStore,catalog:{}}}});setScope(newStore);setDevice("");setNewStore("");}}>매장 추가</button>
    {store&&<fieldset><legend>기기별 상품 재정의</legend>
      <label>기기<select aria-label="기기" value={device} onChange={e=>setDevice(e.target.value)}><option value="">매장 공통</option>
        {Object.keys(store.devices??{}).map(id=><option key={id}>{id}</option>)}</select></label>
      <label>새 기기 ID<input value={newDevice} onChange={e=>setNewDevice(e.target.value)}/></label>
      <button type="button" disabled={!kioskId(newDevice)||Object.hasOwn(store.devices??{},newDevice)}
        onClick={()=>{storeField("devices",{...store.devices,[newDevice]:{catalog:{}}});setDevice(newDevice);setNewDevice("");}}>기기 추가</button>
      {device&&<button type="button" onClick={()=>storeField("devices",{...store.devices,[device]:{...store.devices[device],catalog:{}}})}>기기 상품 설정을 매장 기준으로 복원</button>}
    </fieldset>}
    {store&&<fieldset><legend>매장 계약</legend>
      <label>매장명<input maxLength="80" value={store.name} onChange={e=>storeField("name",e.target.value)}/></label>
      <label>설치 위치<input value={store.location??""} onChange={e=>storeField("location",e.target.value)}/></label>
      <label>계약 유형<select value={store.contract?.type??"direct"} onChange={e=>contract("type",e.target.value)}>
        <option value="direct">직접 운영</option><option value="revenueShare">수익 배분</option>
        <option value="deviceSupply">건별 공급</option><option value="subscription">월 구독</option></select></label>
      {[["supply","건별 공급단가"],["fee","결제 수수료"],["storeBps","매장 배분율 (10000 = 100%)"]].map(([key,label])=>
        <label key={key}>{label}<input type="number" min="0" value={store.contract?.[key]??""} onChange={e=>contract(key,e.target.value===""?null:Number(e.target.value))}/></label>)}
    </fieldset>}
    <label>원가 환율 (USD당 KRW)<input type="number" min="1" value={config.exchangeRate??""}
      onChange={e=>setConfig({...config,exchangeRate:e.target.value===""?null:Number(e.target.value)})}/></label>
    {catalogFor(config,scope,day,true,device).map(item=><details key={item.key}><summary>{item.name} · {operationsRequest&&isPhotoProduct(item.key)?"운영 판매 잠금":item.sellable?"판매 중":"판매 중지"}</summary>
      {[["name","상품명","text"],["description","설명","text"],["image","대표 이미지 경로","text"],["price","가격","number"],["order","표시 순서","number"],
        ["starts","판매 시작일","date"],["ends","판매 종료일","date"]].filter(([key])=>!operationsRequest||["price","starts","ends"].includes(key)).map(([key,label,type])=>
        <label key={key}>{label}<input type={type} value={item[key]??""} onChange={e=>change(item.key,key,type==="number"?Number(e.target.value):e.target.value)}/></label>)}
      {[["enabled","판매 활성화"],["recommended","추천 상품"]].filter(([key])=>!operationsRequest||key==="enabled"&&!isPhotoProduct(item.key)).map(([key,label])=>
        <label key={key}><input type="checkbox" checked={Boolean(item[key])} onChange={e=>change(item.key,key,e.target.checked)}/>{label}</label>)}
      {!operationsRequest&&item.key==="annual"&&<label>연간 판매 표기<select value={item.annualMode??"year"} onChange={e=>change(item.key,"annualMode",e.target.value)}>
        <option value="year">올해의 운세</option><option value="seasonal">연말·연초 신년운세</option></select></label>}
      {!scope&&<fieldset><legend>내부 AI 예산</legend>
        {[["orderUsd","주문별 최대 USD"],["maxInput","요청당 최대 입력 토큰"],["maxOutput","요청당 최대 출력 토큰"],["maxAttempts","주문별 최대 요청 횟수"]]
          .map(([key,label])=><label key={key}>{label}<input type="number" min={key==="orderUsd"?".000001":"1"} step={key==="orderUsd"?".000001":"1"}
            value={config.aiBudgetByProduct?.[item.key]?.[key]??""} onChange={event=>{
              const policy={...config.aiBudgetByProduct?.[item.key]};
              if(event.target.value==="")delete policy[key];
              else policy[key]=key==="orderUsd"?event.target.value:Number(event.target.value);
              setConfig({...config,aiBudgetByProduct:{...config.aiBudgetByProduct,[item.key]:policy}});
            }}/></label>)}
      </fieldset>}
    </details>)}
    <p>판매 미리보기 {catalogFor(config,scope,day,false,device).filter(item=>!operationsRequest||!isPhotoProduct(item.key)).map(item=>item.name+" "+item.price.toLocaleString("ko-KR")+"원").join(" · ")||"판매 상품 없음"}</p>
    <button type="button" onClick={save}>상품 및 매장 설정 저장</button><p role="status">{notice}</p>
  </section>;
}
