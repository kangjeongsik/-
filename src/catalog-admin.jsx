import React,{useEffect,useState} from "react";
import {catalogFor,isPhotoProduct,kioskId} from "./product-catalog";
import {saleHeld} from "./catalog-policy.js";

export function CatalogAdmin({api,pin,onSaved,operationsRequest,compact=false}){
  const [config,setConfig]=useState(null),[scope,setScope]=useState(""),[notice,setNotice]=useState("");
  const [newStore,setNewStore]=useState("");
  const [device,setDevice]=useState(""),[newDevice,setNewDevice]=useState("");
  const request=(path,body)=>fetch(api+path,{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({pin,...body})});
  useEffect(()=>{let pending=true;(operationsRequest?operationsRequest("catalog"):request("/api/admin/catalog").then(r=>{if(!r.ok)throw Error();return r.json();}))
    .then(value=>{if(pending){setConfig(value);if(value.stores?.[value.storeId]){setScope(value.storeId);if(value.stores[value.storeId].devices?.[value.deviceId])setDevice(value.deviceId);}}}).catch(()=>{if(pending)setNotice("상품 설정을 불러오지 못했습니다.");});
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
      if(operationsRequest)await operationsRequest("catalog",{settings,catalogRevision:config.catalogRevision});
      else{
        const response=await request("/api/admin/settings",{settings,catalogRevision:config.catalogRevision});
        if(!response.ok){const body=await response.json();throw Error(body.error||"저장 실패");}
        onSaved(await fetch(api+"/api/settings",{cache:"no-store"}).then(r=>r.json()));
      }
      const updated=operationsRequest?await operationsRequest("catalog"):await request("/api/admin/catalog").then(r=>{if(!r.ok)throw Error("재조회 실패");return r.json();});
      setConfig(updated);setNotice("저장 후 서버 확인 완료");
    }catch(error){setNotice(error.message);}
  };
  return <section>
    <h2>{compact?"상품 판매 관리":"상품 판매와 매장 설정"}</h2><p>현재 설치 매장 {config.storeId} · 기기 {config.deviceId}</p>
    {compact&&<div className="admin-offer-list" aria-label="고객 판매 상태">{(config.runtimeOffers??[]).map(row=><div className="admin-offer" key={row.key}><b>{row.name}</b><span className="admin-price">{row.price.toLocaleString("ko-KR")}원</span><span className={row.customerSellable?"admin-sellable":"admin-sale-blocked"}>{row.customerSellable===true?"고객 판매 가능 설정":row.customerSellable===false?"고객 판매 중지":"판매 상태 확인 필요"}</span></div>)}{!config.runtimeOffers?.length&&<p role="status">상품별 판매 상태를 확인하지 못했습니다.</p>}</div>}
<CatalogFold compact={compact} title="실제 적용 내역 · 직원 검증 정보"><p>가격 및 활성화 우선순위: 기기 → 매장 → 본사 공통 → 이전 설정. 기기 또는 매장 값이 있으면 공통 변경만으로 덮어쓰지 않습니다. 아래 실제 배정 기기의 서버 적용 내역을 먼저 확인하세요.</p>
    <h3>실제 배정 기기 · 고객 판매와 직원 검증</h3>
    <ul>{config.runtimeOffers?.map(row=><li key={row.key}>{row.name} · {row.price.toLocaleString("ko-KR")}원 ({row.priceSource}) · 설정 {row.configuredSellable?"허용":"중지"} ({row.enabledSource}) · 고객 {row.customerSellable?"설정상 가능":row.saleBlockReason} · 요청 모델 {row.requestedModel??"미설정"}{row.staffTestEligible?" · 직원 TEST 대상 ("+(row.staffModel??"별도 준비 확인")+")":""}</li>)}</ul>
    {config.lastDeviceContact&&<p>마지막 접속 {new Date(config.lastDeviceContact).toLocaleString("ko-KR",{timeZone:"Asia/Seoul"})}</p>}
    </CatalogFold><CatalogFold compact={compact} title="상품 가격 · 판매 설정 변경"><label>설정 범위<select aria-label="설정 범위" value={scope} onChange={event=>{setScope(event.target.value);setDevice("");}}><option value="">공통 상품</option>
      {Object.keys(config.stores).map(id=><option key={id}>{id}</option>)}</select></label>
    <CatalogFold compact={compact} title="매장 · 기기 상세 설정 및 원가"><label>새 매장 ID<input value={newStore} onChange={event=>setNewStore(event.target.value)}/></label>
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
    </CatalogFold>{catalogFor(config,scope,day,true,device).map(item=><details key={item.key}><summary>{item.name} · {saleHeld(item.key)?"판매 중지 · 운영 정책":isPhotoProduct(item.key)?"운영 판매 잠금":item.sellable?"범위 설정 허용":"범위 설정 중지"}</summary>
      {[["name","상품명","text"],["description","설명","text"],["image","대표 이미지 경로","text"],["price","가격","number"],["order","표시 순서","number"],
        ["starts","판매 시작일","date"],["ends","판매 종료일","date"]].filter(([key])=>!operationsRequest||["price","starts","ends"].includes(key)).filter(([key])=>!compact||["price","starts","ends"].includes(key)).map(([key,label,type])=>
        <label key={key}>{label}<input type={type} value={item[key]??""} onChange={e=>change(item.key,key,type==="number"?Number(e.target.value):e.target.value)}/></label>)}
      {[["enabled","판매 활성화"],["recommended","추천 상품"]].filter(([key])=>key!=="enabled"||!isPhotoProduct(item.key)&&!saleHeld(item.key)).filter(([key])=>!operationsRequest||key==="enabled").filter(([key])=>!compact||key==="enabled").map(([key,label])=>
        <label key={key}><input type="checkbox" checked={Boolean(item[key])} onChange={e=>change(item.key,key,e.target.checked)}/>{label}</label>)}
      {!compact&&!operationsRequest&&item.key==="annual"&&<label>연간 판매 표기<select value={item.annualMode??"year"} onChange={e=>change(item.key,"annualMode",e.target.value)}>
        <option value="year">올해의 운세</option><option value="seasonal">연말·연초 신년운세</option></select></label>}
      {compact&&<details className="admin-fold"><summary>상품 표시 및 고급 설정</summary>
{[["name","상품명","text"],["description","설명","text"],["image","대표 이미지 경로","text"],["order","표시 순서","number"]].filter(()=>!operationsRequest).map(([key,label,type])=><label key={key}>{label}<input type={type} value={item[key]??""} onChange={e=>change(item.key,key,type==="number"?Number(e.target.value):e.target.value)}/></label>)}
{!operationsRequest&&<label><input type="checkbox" checked={Boolean(item.recommended)} onChange={e=>change(item.key,"recommended",e.target.checked)}/>추천 상품</label>}
{!operationsRequest&&item.key==="annual"&&<label>연간 판매 표기<select value={item.annualMode??"year"} onChange={e=>change(item.key,"annualMode",e.target.value)}><option value="year">올해의 운세</option><option value="seasonal">연말·연초 신년운세</option></select></label>}
</details>}{!scope&&<CatalogFold compact={compact} title="개발용 AI 예산"><fieldset><legend>내부 AI 예산</legend>
        {[["orderUsd","주문별 최대 USD"],["maxInput","요청당 최대 입력 토큰"],["maxOutput","요청당 최대 출력 토큰"],["maxAttempts","주문별 최대 요청 횟수"]]
          .map(([key,label])=><label key={key}>{label}<input type="number" min={key==="orderUsd"?".000001":"1"} step={key==="orderUsd"?".000001":"1"}
            value={config.aiBudgetByProduct?.[item.key]?.[key]??""} onChange={event=>{
              const policy={...config.aiBudgetByProduct?.[item.key]};
              if(event.target.value==="")delete policy[key];
              else policy[key]=key==="orderUsd"?event.target.value:Number(event.target.value);
              setConfig({...config,aiBudgetByProduct:{...config.aiBudgetByProduct,[item.key]:policy}});
            }}/></label>)}
      </fieldset></CatalogFold>}
    </details>)}
    <p>선택 범위의 설정상 미리보기 (실제 결제 상태와 별도) {catalogFor(config,scope,day,false,device).filter(item=>!isPhotoProduct(item.key)&&!saleHeld(item.key)).map(item=>item.name+" "+item.price.toLocaleString("ko-KR")+"원").join(" · ")||"판매 상품 없음"}</p>
    <button type="button" onClick={save}>상품 및 매장 설정 저장</button><p role="status">{notice}</p></CatalogFold>
  </section>;
}

function CatalogFold({compact,title,children}){return compact?<details className="admin-fold"><summary>{title}</summary>{children}</details>:<>{children}</>}
