import {mobileStoreSales} from "./operations-mobile.mjs";
﻿import React,{useCallback,useEffect,useMemo,useState} from "react";
import packageInfo from "../package.json";
import {equipmentStates} from "./equipment-status.js";
import {lobbyProductNames} from "./kiosk-catalog.js";
import {catalogFor,isPhotoProduct} from "./product-catalog.js";
import {saleHeld} from "./catalog-policy.js";
import "./operations.css";
import {TestTransactionHistory} from "./test-transaction-history.jsx";

const menus={
  hq:[["home","대시보드"],["stores","매장 관리"],["devices","기기 관리"],["sales","매출 관리"],["test","테스트 결제 내역"],["catalog","상품 관리"],["settlement","정산 관리"],["leads","영업 관리"],["costs","AI 원가 관리"],["accounts","계정 관리"],["settings","환경 설정"]],
  owner:[["home","대시보드"],["sales","매출 조회"],["devices","매장 기기"],["settlement","정산 내역"]],
  sales:[["leads","영업 관리"]],
  tester:[["test","테스트 결제 내역"]]
};
const hqMainMenu=[["home","요약"],["sales","매출"],["settlement","정산"],["devices","키오스크"]];
const hqMainKeys=new Set(hqMainMenu.map(([key])=>key));
const stages={inquiry:"입점 상담",contract:"계약",installation:"설치 예정",installed:"설치 완료",closed:"종료"};
const roles={hq:"본사",owner:"점주",sales:"영업",tester:"테스트 전용"};
const states={pending:"예정",confirmed:"확정",paid:"지급 완료",refund:"환불",cancel:"취소",mock:"모의 결제"};
const actions={confirm:"확정",paid:"지급 기록",refund:"환불 기록",cancel:"취소 기록",invoice:"청구액 기록",schedule:"일정 저장",simulate_refund:"조정 모의 기록"};
const number=value=>Number.isFinite(value)?value.toLocaleString("ko-KR"):"—";
const won=value=>Number.isFinite(value)?number(value)+"원":"—";
const usd=value=>Number.isFinite(value)?"$"+value.toLocaleString("en-US",{minimumFractionDigits:2,maximumFractionDigits:6}):"—";
const productLabel=key=>lobbyProductNames[key]??key;
const day=value=>value?.slice(0,10)??"";
const net=row=>row.amount-(row.refunded?row.refundAmount:row.cancelled?row.amount:0);
const state=row=>row.mock?"mock":row.refunded?"refund":row.cancelled?"cancel":row.state;
const deviceState=row=>row.online?"온라인":row.lastSeen?"오프라인":"접속 미확인";
const faultState=row=>row.fault&&row.fault!=="network_recovered";
const matches=(query,...fields)=>fields.some(field=>String(field??"").toLowerCase().includes(query.trim().toLowerCase()));
const blankFilters={search:"",start:"",end:"",product:"",device:"",store:"",status:""};
const settlementAmount=(rows,status)=>rows.reduce((sum,row)=>sum+(row.state===status?(row.appliedShare??0):0),0);
const periodLabel=value=>value?value.start+" ~ "+value.end:"미설정";
const adjustmentText=value=>value?.map(item=>`${item.mode==="next_payout"?"다음 정산 차감":"지급 전 조정"} ${won(item.shareDeduction)} (환불 ${won(item.amount)})`).join(" · ")||"";
const inPeriod=(row,period)=>(!period.start||day(row.date)>=period.start)&&(!period.end||day(row.date)<=period.end);

async function request(path,payload={}){
  const response=await fetch("/api/operations/"+path,{method:"POST",credentials:"same-origin",cache:"no-store",
    signal:AbortSignal.timeout(10000),headers:{"Content-Type":"application/json"},body:JSON.stringify(payload)});
  if(!response.ok){
    const body=await response.json().catch(()=>null);
    throw Object.assign(Error(body?.error??({401:"로그인 정보를 확인해주세요. 세션이 만료되었으면 다시 로그인해주세요.",403:"접근 권한이 없습니다.",
      409:"현재 상태에서 처리할 수 없습니다. 거래 상태와 참조 번호를 확인해주세요.",429:"로그인 시도가 많습니다. 잠시 후 다시 시도해주세요."
    })[response.status]??"서버 응답을 확인할 수 없습니다."),{status:response.status});
  }
  return response.json();
}
function download(rows,settlement){
  const columns=["date","storeId","product","deviceId","amount","net","refundAmount","status",
    ...(settlement?["supply","fee","storeBps","storeShare","appliedShare","period","due","adjustment"]:[])];
  const cell=value=>{
    const text=String(value??"");
    return '"'+(/^[\s]*[=+\-@]/u.test(text)?"'":"")+text.replaceAll('"','""')+'"';
  };
  const csv=[columns.join(","),...rows.map(row=>columns.map(key=>cell(row[key])).join(","))].join("\r\n");
  const url=URL.createObjectURL(new Blob(["\uFEFF"+csv],{type:"text/csv;charset=utf-8"}));
  const link=document.createElement("a");link.href=url;link.download=settlement?"fortune-settlement.csv":"fortune-sales.csv";link.click();
  setTimeout(()=>URL.revokeObjectURL(url),1000);
}
function Table({columns,rows,label,compact=false}){
  const [sort,setSort]=useState(null);
  const values=sort?[...rows].sort((a,b)=>{
    const x=a[sort.key],y=b[sort.key];
    if(x==null||y==null)return x==null?(y==null?0:1):-1;
    return sort.direction*(typeof x==="number"&&typeof y==="number"?x-y:String(x).localeCompare(String(y),"ko",{numeric:true}));
  }):rows;
  return <div className={"ops-table-scroll"+(compact?" ops-record-list":"")}><table role="table" aria-label={label}><thead><tr role="row">
    {columns.map(([title,key])=><th key={key} scope="col" aria-sort={sort?.key===key?sort.direction===1?"ascending":"descending":"none"}>
      <button type="button" onClick={()=>setSort({key,direction:sort?.key===key?-sort.direction:1})}>{title}<span aria-hidden="true">{sort?.key===key?sort.direction===1?" ↑":" ↓":" ↕"}</span></button></th>)}
  </tr></thead><tbody>
    {values.map((row,index)=><tr role="row" key={row.orderId??row.key??index}>{columns.map(([heading,key,format])=><td role="cell" key={key} data-heading={compact?heading:undefined}>{format?format(row[key],row):row[key]??"—"}</td>)}</tr>)}
    {!values.length&&<tr><td colSpan={columns.length} className="ops-empty">조건에 맞는 기록이 없습니다.</td></tr>}
  </tbody></table></div>;
}
function Panel({title,children,tools}){
  return <section className="ops-panel"><div className="ops-panel-head"><h2>{title}</h2>{tools}</div>{children}</section>;
}
function Metrics({items}){
  return <div className="ops-metrics">{items.map(([label,value])=><div key={label}><span>{label}</span><strong>{value}</strong></div>)}</div>;
}
function group(rows,key){
  const groups=new Map();
  for(const row of rows){
    const label=row[key]||"—", item=groups.get(label)??{key:label,label,count:0,gross:0,total:0};
    item.count++;item.gross+=row.amount;item.total+=net(row);groups.set(label,item);
  }
  return [...groups.values()];
}
const gross=rows=>rows.reduce((sum,row)=>sum+row.amount,0);
function rangeFor(preset,today,custom){
  if(preset==="custom")return custom;
  if(preset==="today")return {start:today,end:today};
  if(preset==="month")return {start:today.slice(0,7)+"-01",end:today};
  const date=new Date(today+"T00:00:00Z");
  date.setUTCDate(date.getUTCDate()-(date.getUTCDay()+6)%7);
  return {start:date.toISOString().slice(0,10),end:today};
}
function OwnerCostPolicyPanel({run,busy}){
 const [info,setInfo]=useState(null),[store,setStore]=useState(""),[analysis,setAnalysis]=useState(""),[development,setDevelopment]=useState(""),[day,setDay]=useState(""),[notice,setNotice]=useState("");
 const load=()=>run(async()=>{setInfo(await request("owner-cost-policy",{action:"list"}));setNotice("");});
 const selected=info?.stores.find(row=>row.id===store),latest=selected?.history.at(-1);
 const decimal=value=>/^\d{1,3}(?:\.\d{1,2})?$/.test(value)?Math.round(Number(value)*100):null;
 const a=decimal(analysis),d=decimal(development);
 const valid=Boolean(selected&&a!==null&&d!==null&&a>=0&&d>=0&&a+d<=10000&&day>info.today&&(!latest||day>latest.effectiveDay));
 return <Panel title="점주 정산 원가율 · 사전보기 정책">
  <p className="ops-note">승인 매출에서 환불·취소를 차감하고 분석비·개발비를 계산합니다. 향후 적용일 기준의 예상 조회만 변경하며 기존 정산·송금에는 적용하지 않습니다.</p>
  {!info?<button type="button" disabled={busy} onClick={load}>원가율 관리 불러오기</button>:<>
   <label>매장<select value={store} onChange={e=>{setStore(e.target.value);setAnalysis("");setDevelopment("");setDay("");setNotice("");}}><option value="">매장 선택</option>{info.stores.map(row=><option key={row.id} value={row.id}>{row.name}</option>)}</select></label>
   {selected&&<><p>{latest?"최근 정책 "+latest.effectiveDay+" / 분석 "+latest.analysisBps/100+"% · 개발 "+latest.developmentBps/100+"%":"설정된 원가율이 없습니다."}</p>
    <form className="ops-filters" onSubmit={e=>{e.preventDefault();if(!valid)return;void run(async()=>{await request("owner-cost-policy",{action:"save",storeId:store,policy:{analysisBps:a,developmentBps:d,effectiveDay:day,expectedRevision:latest?.revision??0}});setInfo(await request("owner-cost-policy",{action:"list"}));setNotice("사전보기 정책이 저장되었습니다. 실제 지급은 변경되지 않았습니다.");setAnalysis("");setDevelopment("");setDay("");});}}>
     <label>분석비 (%)<input required type="number" min="0" max="100" step="0.01" value={analysis} onChange={e=>setAnalysis(e.target.value)}/></label>
     <label>개발비 (%)<input required type="number" min="0" max="100" step="0.01" value={development} onChange={e=>setDevelopment(e.target.value)}/></label>
     <label>향후 적용일<input type="date" required value={day} onChange={e=>setDay(e.target.value)}/></label>
     <button disabled={!valid||busy}>사전보기 원가율 저장</button></form>
    {notice&&<p role="status">{notice}</p>}</>}
  </>}
 </Panel>;
}

function OwnerKioskSummary({context}){
 if(!context)return null;
 const device=context.serverDevice;
 return <Panel title={context.storeName+" · 매장 운영 현황"}>
  <p className="ops-note">등록 기기 {context.registeredDeviceCount}대 · 본 매장 조회 전용</p>
  {!context.registered?<p role="status">본사 매장 등록 확인이 필요합니다.</p>:device?<dl className="ops-facts">
    <div><dt>현재 서버 배정 기기</dt><dd>{device.name} ({device.id})</dd></div>
    <div><dt>운영 설정</dt><dd>{device.operating?"운영":"중지"}</dd></div>
    <div><dt>고객 판매</dt><dd>{device.customerSaleReady?"판매 설정 허용 · 단말 실결제 별도 확인":device.paymentStatus==="unavailable"?"결제 준비 중 · 실제 고객 판매 불가":"판매 준비 상태 확인 필요"}</dd></div>
  </dl>:<p role="status">현재 서버에 배정된 이 매장 기기가 아직 확인되지 않았습니다.</p>}
  <p className="ops-note">모의 결제 {number(context.mockCount)}건은 실매출과 정산에서 제외됩니다. 직원 시험 내역도 별도 관리되며 이 점주 화면에는 포함하지 않습니다.</p>
  <p className="ops-note">이 화면은 서버 배정 정보를 표시합니다. 실시간 화면 보기와 원격 장치 제어는 아직 연결되지 않았습니다.</p>
 </Panel>;
}

function Dashboard({data,navigate}){
  const [preset,setPreset]=useState("month"),[custom,setCustom]=useState({start:data.today,end:data.today});
  const period=rangeFor(preset,data.today,custom);
  const rows=(data.transactions??[]).filter(row=>!row.mock&&inPeriod(row,period));
  const isHq=data.role==="hq";
  const daily=group(rows.map(row=>({...row,day:day(row.date)})),"day").sort((a,b)=>a.label.localeCompare(b.label));
  const max=Math.max(1,...daily.map(item=>Math.abs(item.total)));
  const salesNet=rows.reduce((sum,row)=>sum+net(row),0);
  const storeRows=useMemo(()=>mobileStoreSales(data.storeSales??[],rows),[data.storeSales,rows]);
  const detail=(
    <div className="ops-columns">
      <Panel title="일별 순매출">
        {daily.length?<ul className="ops-chart">{daily.map(item=><li key={item.key}><span>{item.label}</span>
          <span className="ops-chart-track" aria-hidden="true"><i style={{width:Math.abs(item.total)/max*100+"%"}}/></span><strong>{won(item.total)}</strong></li>)}</ul>:<p className="ops-empty">매출 기록이 없습니다.</p>}
      </Panel>
      <Panel title="상품별 판매">
        <Table label="상품별 판매" columns={[["상품","label",productLabel],["건수","count",number],["총매출","gross",won],["순매출","total",won]]} rows={group(rows,"productKey")}/>
      </Panel>
    </div>
  );
  return <>
    <div className="ops-filters">
      <label>조회 기간<select aria-label="조회 기간" value={preset} onChange={e=>setPreset(e.target.value)}>
        <option value="today">오늘</option><option value="week">이번 주</option><option value="month">이번 달</option><option value="custom">기간 선택</option>
      </select></label>
      {preset==="custom"&&<><label>시작일<input type="date" value={custom.start} max={custom.end||undefined} onChange={e=>setCustom({...custom,start:e.target.value})}/></label>
        <label>종료일<input type="date" value={custom.end} min={custom.start||undefined} onChange={e=>setCustom({...custom,end:e.target.value})}/></label></>}
    </div>
    {isHq?<div className="ops-pos-summary" aria-label="선택한 기간의 매출과 정산">
      <div className="ops-pos-card ops-pos-primary"><span>순매출</span><strong>{won(salesNet)}</strong><small>취소·환불 반영</small></div>
      <div className="ops-pos-card"><span>총매출</span><strong>{won(gross(rows))}</strong><small>판매 {number(rows.length)}건</small></div>
      <button type="button" className="ops-pos-card" onClick={()=>navigate("settlement","",period)}><span>정산 예정</span><strong>{won(settlementAmount(rows,"pending"))}</strong><small>정산 내역 보기 →</small></button>
    </div>:<Metrics items={[["총매출",won(gross(rows))],["순매출",won(salesNet)],["판매 건수",number(rows.length)],
      ["정산 예정",won(settlementAmount(rows,"pending"))],["정산 확정",won(settlementAmount(rows,"confirmed"))],["지급 완료",won(settlementAmount(rows,"paid"))]]}/>}
    {!isHq&&data.role==="owner"&&<OwnerKioskSummary context={data.ownerKiosk}/>}
    {isHq&&<Panel title="점포별 매출" tools={<div className="ops-mobile-actions"><button type="button" onClick={()=>navigate("devices")}>키오스크 관리</button><button type="button" onClick={()=>navigate("catalog")}>상품 설정</button></div>}>
      <div className="ops-store-cards">{storeRows.map(store=><button type="button" key={store.id} className="ops-store-card"
        onClick={()=>navigate("sales",store.id,period)} aria-label={store.name+" 매출 상세"}>
        <strong>{store.name}</strong><span className="ops-store-net">{won(store.net)}</span><span>순매출 · {number(store.count)}건</span>
        <small>총매출 {won(store.gross)} · 상세 보기 →</small></button>)}</div>
      {!storeRows.length&&<p className="ops-empty">등록된 점포가 없습니다.</p>}
    </Panel>}
    {isHq?<details className="ops-advanced ops-pos-detail"><summary>매출 분석 더 보기</summary>
      <Metrics items={[["정산 확정",won(settlementAmount(rows,"confirmed"))],["지급 완료",won(settlementAmount(rows,"paid"))],
        ["매장",number(data.stores.length)],["기기",number(data.devices.length)],["장애 기록",number(data.devices.filter(faultState).length)]]}/>
      {detail}
    </details>:detail}
  </>;
}
function Select({label,values,value,onChange,disabled}){
  return <label>{label}<select aria-label={label} value={value} disabled={disabled} onChange={e=>onChange(e.target.value)}><option value="">전체</option>
    {values.map(item=>{const [key,name]=Array.isArray(item)?item:[item,item];return <option key={key} value={key}>{name}</option>;})}
  </select></label>;
}
const unique=(rows,key)=>[...new Set(rows.map(row=>row[key]).filter(Boolean))].sort();
function RecordAction({action,row,disabled,apply,detail,reference}){
  const box=React.useRef(null);
  const prompt=action!=="schedule"&&action!=="simulate_refund";
  return <>
    <button type="button" disabled={disabled} onClick={()=>prompt?box.current.showModal():apply()}>{actions[action]}</button>
    {prompt&&<dialog className="ops-check" ref={box} aria-label={actions[action]+" 확인"}>
      <strong>{actions[action]} 처리를 진행할까요?</strong>
      <p>{row.storeId} · {row.orderId}</p><p>{detail}</p>{reference&&<p>참조 {reference}</p>}
      <button type="button" onClick={()=>box.current.close()}>돌아가기</button>
      <button type="button" disabled={disabled} onClick={()=>{box.current.close();apply();}}>{actions[action]} 진행</button>
    </dialog>}
  </>;
}
function Records({data,settlement,request,run,busy,refresh,initialFilters}){
  const hq=data.role==="hq";
  const [filters,setFilters]=useState(()=>({...blankFilters,...initialFilters})),[ledger,setLedger]=useState(null);
  const drawer=React.useRef(null);
  const [tip,setTip]=useState(false);
  const [mobile,setMobile]=useState(()=>!!window.matchMedia?.("(max-width:680px)").matches);
  useEffect(()=>{
    if(!window.matchMedia)return;
    const media=window.matchMedia("(max-width:680px)");
    const sync=()=>setMobile(media.matches);
    media.addEventListener("change",sync);
    return ()=>media.removeEventListener("change",sync);
  },[]);
  const useDrawer=hq&&mobile;
  const [notice,setNotice]=useState(0);
  useEffect(()=>{
    if(!notice)return;
    const timer=setTimeout(()=>setNotice(0),2500);
    return ()=>clearTimeout(timer);
  },[notice]);
  const [reference,setReference]=useState(""),[amount,setAmount]=useState("");
  const [refund,setRefund]=useState(""),[period,setPeriod]=useState({start:data.today,end:data.today,due:""});
  const all=data.transactions??[];
  const source=settlement&&hq&&filters.store?(ledger?.store===filters.store?ledger.transactions:[]):all;
  const rows=source.filter(row=>inPeriod(row,filters)&&
    (!filters.product||row.productKey===filters.product)&&(!filters.device||row.deviceId===filters.device)&&
    (!filters.store||row.storeId===filters.store)&&(!filters.status||state(row)===filters.status)&&
    matches(filters.search,row.product,row.storeId,row.deviceId,row.orderId))
    .map(row=>({...row,net:row.mock?null:net(row),status:state(row),period:periodLabel(row.settlementPeriod),
      due:row.settlementPeriod?.due??"미설정",adjustment:adjustmentText(row.adjustments)}))
    .sort((a,b)=>day(b.date).localeCompare(day(a.date)));
  const real=rows.filter(row=>!row.mock);
  const change=(key,value)=>setFilters(current=>({...current,[key]:value}));
  const load=async store=>{
    const next=await request("settlement",{storeId:store});
    setLedger({store,projection:next.projection,transactions:next.transactions.map((row,i)=>({...row,orderId:next.orders[i]}))});
  };
  const act=(action,row)=>void run(async()=>{
    await request("settlement",{action,orderId:row.orderId,reference,amountUsd:action==="invoice"?Number(amount):undefined,
      refundAmount:refund!==""?Number(refund):undefined,period:action==="schedule"?period:undefined});
    await load(row.storeId);await refresh();
  });
  const columns=[
    ["일자","date",day],...(hq?[["매장","storeId"]]:[]),["상품","product"],["기기","deviceId"],
    ["총매출","amount",won],["순매출","net",won],["거래 상태","status",value=><span className="ops-chip">{states[value]??value}</span>]
  ];
  if(settlement)columns.push(["공급가","supply",won],["수수료","fee",won],["환불액","refundAmount",won],["최초 산출액","storeShare",won],
    ["정산 반영액","appliedShare",(value,row)=>value==null&&!row.mock&&(row.refunded||row.cancelled)?"정책 검토":won(value)],
    ["정산 대상 기간","period"],["지급 예정일","due"],["조정 후보","adjustment",value=>value||"—"]);
  if(settlement&&hq&&filters.store)columns.push(["기록","orderId",(id,row)=>{
    const options=[];
    if(id&&!row.mock){
      if(!row.closed){
        if(row.state==="pending")options.push("schedule","confirm","refund",...(row.refunded?[]:["cancel"]));
        if(row.state==="confirmed")options.push("paid");
        if(row.state!=="pending"&&data.fixture)options.push("simulate_refund");
      }
      options.push("invoice");
    }
    return <div className="ops-inline">{options.map(action=><RecordAction key={action} row={row} action={action} reference={reference} detail={action==="invoice"?"청구 "+usd(Number(amount)):action==="refund"?"환불 "+won(Number(refund)):action==="cancel"?"매출 "+won(row.amount):"정산 반영액 "+won(row.appliedShare)}
      disabled={busy||!["confirm","schedule"].includes(action)&&!reference||action==="confirm"&&row.storeShare==null||
        action==="invoice"&&amount===""||["refund","simulate_refund"].includes(action)&&!(Number(refund)>0)}
      apply={()=>act(action,row)}/>)}</div>;
  }]);
  const applicable=value=>settlementAmount(real,value);
  return <>
    {settlement&&<Metrics items={[["정산 예정",won(applicable("pending"))],["확정",won(applicable("confirmed"))],["지급 완료",won(applicable("paid"))]]}/>}
    {!settlement&&<Metrics items={[["조회 매출",won(gross(real))],["조회 순매출",won(real.reduce((sum,row)=>sum+row.net,0))],["조회 건수",number(real.length)]]}/>}
    <Panel title={settlement?"정산 거래":"판매 거래"} tools={<button type="button" title="현재 필터에 해당하는 거래만 저장합니다" onClick={()=>download(rows,settlement)} disabled={!rows.length}>CSV 다운로드</button>}>
      {hq&&<div className="ops-record-tools">
        {useDrawer&&<button type="button" aria-haspopup="dialog" onClick={()=>drawer.current.showModal()}>필터 · {Object.values(filters).filter(Boolean).length}</button>}
        {"showPopover" in HTMLElement.prototype&&<button type="button" popovertarget="record-help">금액 안내</button>}
        <span className="ops-tip"><button aria-label="CSV 도움말" aria-describedby="csv-tip" type="button" onBlur={()=>setTip(false)} onKeyDown={e=>{if(e.key==="Escape")setTip(false)}} onClick={()=>setTip(!tip)}>?</button>
          <span role="tooltip" id="csv-tip" hidden={!tip}>현재 필터에 해당하는 거래만 저장합니다. 모의 거래도 포함합니다.</span>
        </span>
        <aside id="record-help" popover="auto">조회 합계는 모의 거래를 제외합니다. 순매출은 환불·취소 금액을 뺀 값입니다.{settlement&&" 정산 합계는 정산 반영액 기준입니다."}</aside>
        <span role="status">표시 {rows.length}건{rows.length!==real.length&&" · 모의 "+(rows.length-real.length)+"건 포함"}</span>
        <small style={{overflowWrap:"anywhere"}}>{[filters.store,filters.device,filters.product&&productLabel(filters.product),states[filters.status],filters.start&&filters.start+"부터",filters.end&&filters.end+"까지",filters.search&&"검색 "+filters.search].filter(Boolean).join(" · ")}</small>
        <span role="status">{notice>0&&<span className="ops-toast">필터를 초기화했습니다.</span>}</span>
      </div>}
      {React.createElement(useDrawer?"dialog":"div",useDrawer?{ref:drawer,className:"ops-drawer","aria-label":"거래 필터"}:{},<>
      {useDrawer&&<button type="button" onClick={()=>drawer.current.close()}>필터 닫기</button>}
      <div className="ops-filters">
        <label>검색<input value={filters.search} onChange={e=>change("search",e.target.value)} placeholder="상품, 매장, 기기"/></label>
        <label>시작일<input type="date" value={filters.start} onChange={e=>change("start",e.target.value)}/></label>
        <label>종료일<input type="date" min={filters.start||undefined} value={filters.end} onChange={e=>change("end",e.target.value)}/></label>
        <Select label="상품" values={unique(all,"productKey").map(key=>[key,productLabel(key)])} value={filters.product} onChange={value=>change("product",value)}/>
        <Select label="기기" values={unique(all.filter(row=>!filters.store||row.storeId===filters.store),"deviceId")} value={filters.device} onChange={value=>change("device",value)}/>
        <Select label="상태" values={Object.entries(states)} value={filters.status} onChange={value=>change("status",value)}/>
        {hq&&<Select label="매장" values={data.stores} value={filters.store} disabled={busy} onChange={value=>{
          setFilters(current=>({...current,store:value,device:""}));
          if(settlement&&value)void run(()=>load(value));
        }}/>}
        <button type="button" onClick={()=>{setFilters(blankFilters);setLedger(null);if(hq){drawer.current?.close();setNotice(Date.now());}}}>필터 초기화</button>
      </div>
      {useDrawer&&<button type="button" disabled={busy} className="ops-primary" onClick={()=>drawer.current.close()}>{rows.length}건 보기</button>}
      </>)}
      {settlement&&hq&&filters.store&&<div className="ops-filters">
        <label>기록 참조 번호<input value={reference} onChange={e=>setReference(e.target.value)}/></label>
        <label>공급자 청구액 (USD)<input type="number" min="0" step="any" value={amount} onChange={e=>setAmount(e.target.value)}/></label>
        <label>환불 기록액<input type="number" min="1" value={refund} onChange={e=>setRefund(e.target.value)}/></label>
        {[["start","정산 시작일"],["end","정산 종료일"],["due","지급 예정일"]].map(([key,label])=><label key={key}>{label}
          <input type="date" value={period[key]} onChange={e=>setPeriod({...period,[key]:e.target.value})}/></label>)}
      </div>}
      <Table compact={hq} label={settlement?"정산 거래":"판매 거래"} columns={columns} rows={rows}/>
      {settlement&&<p className="ops-note">확정 또는 지급 이후 환불의 정산 조정 정책은 검토 중입니다.</p>}
    </Panel>
    {settlement&&hq&&ledger?.store===filters.store&&ledger?.projection?.length>0&&<Panel title="정산 조정 모의 계산">
      <p className="ops-note">지급 예정일이 있는 정산의 차감 가능액을 계산합니다. 미차감액은 다음 정산으로 이월할 후보 금액입니다.</p>
      <Table label="정산 조정 모의 계산" rows={ledger.projection} columns={[["참조","reference"],
        ["방식","mode",value=>value==="next_payout"?"차기 정산 차감":"지급 전 조정"],["조정액","requested",won],
        ["예상 차감","deductions",value=>value.length?value.map(entry=>`${entry.orderId} · ${won(entry.amount)}`).join(", "):"—"],["이월 잔액","remaining",won]]}/>
    </Panel>}
  </>;
}
function Directory({data,devices,run,refresh,busy}){
  const [query,setQuery]=useState(""),[status,setStatus]=useState(""),[draft,setDraft]=useState(null),[saved,setSaved]=useState("");
  const hq=data.role==="hq";
  const kind=devices?"device":"store";
  const open=row=>{
    setSaved("");
    setDraft(devices?{kind,id:row?.deviceId??"",name:row?.name??row?.deviceId??"",storeId:row?.storeId??"",
      fromStore:row?.registered?row.storeId:"",operating:row?.operating!==false,existing:Boolean(row)}:
      {kind,id:row?.storeId??"",name:row?.name??"",location:row?.location??"",contact:row?.contact??"",
        contractStart:row?.contractStart??"",contractEnd:row?.contractEnd??"",contract:{type:"direct",...row?.contract},existing:Boolean(row)});
  };
  const field=(key,value)=>setDraft(current=>({...current,[key]:value}));
  const contract=(key,value)=>setDraft(current=>({...current,contract:{...current.contract,[key]:value}}));
  const action=["상세","edit",(_,row)=><button type="button" onClick={()=>open(row)}>열기</button>];
  const rows=devices?data.devices.filter(row=>matches(query,row.storeId,row.deviceId,row.fault)&&
    (!status||(status==="장애 기록"?faultState(row):deviceState(row)===status)))
    .map(row=>({...row,key:row.storeId+"/"+row.deviceId,status:deviceState(row)})):
    data.storeSales.filter(row=>matches(query,row.storeId,row.name,row.location)).map(row=>({...row,key:row.storeId,devices:data.devices.filter(device=>device.storeId===row.storeId).length}));
  return <Panel title={devices?"설치 기기":"매장 목록"} tools={hq&&<button type="button" onClick={()=>open(null)}>{devices?"기기 등록":"매장 등록"}</button>}>
    <div className="ops-filters"><label>검색<input value={query} onChange={e=>setQuery(e.target.value)}/></label>
      {devices&&<Select label="상태" values={["온라인","오프라인","접속 미확인","장애 기록"]} value={status} onChange={setStatus}/>}</div>
    <Table label={devices?"설치 기기":"매장 목록"} rows={rows} columns={devices?[
      ...(hq?[["매장","storeId"]]:[]),["기기","deviceId"],["기기명","name"],["운영 상태","operating",value=>value==null?"미등록":value?"운영":"중지"],
      ["연결","status"],["최근 접속","lastSeen",value=>value?new Date(value).toLocaleString("ko-KR",{timeZone:"Asia/Seoul"}):"—"],
      ["최근 장애","fault"],["화면 버전","clientVersion"],["점검","equipment",value=>value?Object.entries(value).map(([key,state])=>equipmentStates[key]?.[state]??"미확인").join(" · "):"미기록"]
      ,...(hq?[action]:[])
    ]:[["매장","name"],["매장 ID","storeId"],["위치","location"],["기기 수","devices",number],["판매 건수","count",number],["총매출","amount",won],["순매출","netAmount",won],action]}/>
    {draft&&<form className="ops-filters ops-edit" onSubmit={e=>{e.preventDefault();void run(async()=>{
      await request("directory",{entry:draft});await refresh();setDraft(null);setSaved("저장했습니다.");
    });}}>
      <label>ID<input required disabled={draft.existing} value={draft.id} onChange={e=>field("id",e.target.value)}/></label>
      <label>{devices?"기기명":"매장명"}<input required value={draft.name} onChange={e=>field("name",e.target.value)}/></label>
      {devices?<><Select label="배정 매장" values={data.stores} value={draft.storeId} onChange={value=>field("storeId",value)}/>
        <label>운영 상태<select value={draft.operating?"on":"off"} onChange={e=>field("operating",e.target.value==="on")}>
          <option value="on">운영</option><option value="off">중지</option></select></label></>:<>
        {[["location","주소","text"],["contact","점주 연락처","text"],["contractStart","계약 시작일","date"],["contractEnd","계약 종료일","date"]].map(([key,label,type])=>
          <label key={key}>{label}<input type={type} value={draft[key]} onChange={e=>field(key,e.target.value)}/></label>)}
        <label>계약 유형<select value={draft.contract.type} onChange={e=>contract("type",e.target.value)}>
          <option value="direct">직접 운영</option><option value="revenueShare">수익 배분</option><option value="deviceSupply">건별 공급</option><option value="subscription">월 구독</option>
        </select></label>
        {[["supply","건별 공급가"],["fee","수수료"],["storeBps","배분율 (bp)"]].map(([key,label])=><label key={key}>{label}
          <input type="number" min="0" value={draft.contract[key]??""} onChange={e=>contract(key,e.target.value===""?null:Number(e.target.value))}/></label>)}
      </>}
      <button disabled={busy}>저장</button><button type="button" onClick={()=>setDraft(null)}>닫기</button>
    </form>}
    {saved&&<p role="status">{saved}</p>}
  </Panel>;
}
function Catalog({data,run,busy,refresh}){
  const [config,setConfig]=useState(null),[storeId,setStore]=useState(""),[deviceId,setDevice]=useState("");
  const [changes,setChanges]=useState({}),[supply,setSupply]=useState(undefined),[notice,setNotice]=useState("");
  const load=async()=>setConfig(await request("catalog"));
  useEffect(()=>{void run(load);},[run]);
  if(!config)return <Panel title="상품 판매 설정"><p role="status">{busy?"상품 설정을 불러오는 중입니다.":"상품 설정을 확인할 수 없습니다."}</p></Panel>;
  const store=config.stores[storeId];
  const rows=catalogFor(config,storeId,data.today,true,deviceId);
  const reset=()=>{setChanges({});setSupply(undefined);setNotice("");};
  const change=(key,field,value)=>setChanges(current=>({...current,[key]:{...current[key],[field]:value}}));
  return <Panel title="7개 상품 판매 설정"><p>현재 배정 기기 {config.storeId} / {config.deviceId}. 기기 → 매장 → 본사 공통 → 이전 설정 순서로 적용됩니다. 선택 범위와 실제 적용 결과를 구분합니다.</p>
    <Table label="실제 배정 기기 고객 판매·직원 시험" rows={config.runtimeOffers??[]} columns={[
      ["상품","name",(_,row)=>productLabel(row.key)],["적용 가격","price",won],["가격 출처","priceSource"],
      ["설정 허용","configuredSellable",(value,row)=>(value?"허용":"중지")+" ("+row.enabledSource+")"],
      ["고객 판매","customerSellable",(value,row)=>value?"설정상 가능":row.saleBlockReason],
      ["요청 모델","requestedModel",value=>value??"미설정"],["직원 TEST","staffTestEligible",(value,row)=>value?(row.staffModel??"별도 준비 확인"):"대상 아님"]
    ]}/><form onSubmit={e=>{e.preventDefault();void run(async()=>{
    await request("catalog",{catalogRevision:config.catalogRevision,changes:{storeId,deviceId,catalog:changes,supply}});await load();await refresh();reset();setNotice("저장했습니다.");
  });}}>
    <div className="ops-filters">
      <Select label="적용 매장" values={Object.keys(config.stores)} value={storeId} onChange={value=>{setStore(value);setDevice("");reset();}}/>
      {store&&<Select label="적용 기기" values={Object.keys(store.devices??{})} value={deviceId} onChange={value=>{setDevice(value);reset();}}/>}
      {store&&!deviceId&&<label>매장 공통 건별 공급가<input type="number" min="0" value={supply===undefined?(store.contract?.supply??""):(supply??"")}
        onChange={e=>setSupply(e.target.value===""?null:Number(e.target.value))}/></label>}
    </div>
    <Table label="7개 상품 가격과 판매" rows={rows} columns={[["상품","name",(_,row)=>productLabel(row.key)],
      ["적용 가격","price",won],["저장할 판매가","editedPrice",(_,row)=><input type="number" min="1" required aria-label={productLabel(row.key)+" 판매가"}
        value={changes[row.key]?.price??row.price} onChange={e=>change(row.key,"price",e.target.value===""?"":Number(e.target.value))}/>],
      ["계약 공급가","supply",()=>won(supply===undefined?store?.contract?.supply:supply)],
      ["판매 허용","enabled",(value,row)=>saleHeld(row.key)?"판매 중지 · 운영 정책":isPhotoProduct(row.key)?"운영 잠금":<input type="checkbox" aria-label={productLabel(row.key)+" 판매 허용"}
        checked={changes[row.key]?.enabled??value} onChange={e=>change(row.key,"enabled",e.target.checked)}/>],
      ...[["판매 시작일","starts"],["판매 종료일","ends"]].map(([label,key])=>[label,key,(value,row)=><input type="date" aria-label={productLabel(row.key)+" "+label}
        value={changes[row.key]?.[key]??value??""} onChange={e=>change(row.key,key,e.target.value)}/>]),
      ["선택 범위 설정","sellable",(value,row)=>!isPhotoProduct(row.key)&&!saleHeld(row.key)&&value?"설정 허용":"판매 중지"]]}/>
    <p className="ops-note">수정한 항목만 선택한 범위에 저장합니다. 공급가는 매장 계약의 건별 단가입니다.</p>
    <button disabled={busy||!Object.keys(changes).length&&supply===undefined}>상품 설정 저장</button>
    {notice&&<p role="status">{notice}</p>}
  </form></Panel>;
}
function Leads({data,run,refresh,busy}){
  const [query,setQuery]=useState(""),[stage,setStage]=useState(""),[agent,setAgent]=useState(""),[lead,setLead]=useState(null),[reference,setReference]=useState("");
  const patch=(key,value)=>setLead(current=>({...current,[key]:value}));
  const save=payload=>void run(async()=>{await request("lead",{lead:payload});await refresh();setLead(null);setReference("");});
  return <Panel title="입점 및 설치" tools={<button type="button" onClick={()=>setLead({id:crypto.randomUUID(),account:"",stage:"inquiry",assignee:"",commission:null})}>입점 상담 추가</button>}>
    <div className="ops-filters"><label>검색<input value={query} onChange={e=>setQuery(e.target.value)}/></label>
      <Select label="상태" values={Object.entries(stages)} value={stage} onChange={setStage}/>
      {data.role==="hq"&&<Select label="담당자" values={unique(data.leads,"assignee")} value={agent} onChange={setAgent}/>}</div>
    <Table label="영업 대장" rows={data.leads.filter(item=>(!stage||stage===item.stage)&&(!agent||agent===item.assignee)&&matches(query,item.account,item.assignee))}
      columns={[["업체명","account"],["상태","stage",value=>stages[value]],["담당","assignee"],["수당","commission",won],
        ["지급 기록","commissionPayment",value=>value?won(value.amount):"—"],["상세","id",(_,item)=><button type="button" onClick={()=>{setLead(item);setReference("");}}>열기</button>]]}/>
    {lead&&<form className="ops-filters ops-edit" onSubmit={e=>{e.preventDefault();save({...lead,assignee:lead.assignee||undefined});}}>
      <label>업체명<input required maxLength="80" value={lead.account} onChange={e=>patch("account",e.target.value)}/></label>
      <label>단계<select value={lead.stage} onChange={e=>patch("stage",e.target.value)}>{Object.entries(stages).map(([key,label])=><option key={key} value={key}>{label}</option>)}</select></label>
      {data.role==="hq"&&<><label>담당자 ID<input value={lead.assignee} onChange={e=>patch("assignee",e.target.value)}/></label>
        {[["contractValue","계약 실적 금액"],["commissionBps","수당률 (bp)"],["commission","수당"]].map(([key,label])=><label key={key}>{label}
          <input type="number" min="0" value={lead[key]??""} onChange={e=>patch(key,e.target.value===""?null:Number(e.target.value))}/></label>)}</>}
      <button disabled={busy}>저장</button><button type="button" onClick={()=>setLead(null)}>닫기</button>
      {data.role==="hq"&&lead.stage==="installed"&&!lead.commissionPayment&&<><label>지급 참조 번호<input value={reference} onChange={e=>setReference(e.target.value)}/></label>
        <button type="button" disabled={busy||!reference} onClick={()=>save({id:lead.id,paymentReference:reference})}>영업수당 지급 기록</button></>}
    </form>}
  </Panel>;
}
export function Costs({data,run,refresh,busy}){
  const [rate,setRate]=useState(data.exchangeRate??""),[notice,setNotice]=useState("");
  const [product,setProduct]=useState(""),[policy,setPolicy]=useState({}),[budgetNotice,setBudgetNotice]=useState("");
  const costs=Object.entries(data.productCosts??{}).map(([key,value])=>({key,...value}));
  const total=key=>costs.reduce((sum,row)=>sum+(row[key]??0),0);
  const fmt=(value,known)=>known?won(value):"확인 대기";
  const fx=data.costFx??{},ecb=data.ecbReference??{};
  const fxNote=fx.rate==null?"원화 환율 확인 대기":fx.source==="manual"?"수동 환율 적용":(fx.date||"")+" 한국은행 고시 기준";
  return <>
    <p role="status">{fxNote}{fx.autoEnabled&&" · 한국시간 매일 "+fx.schedule+" 확인"}{fx.state==="retained_after_error"&&" · 갱신 실패, 최근 확인 환율 유지"}</p>
    {ecb.enabled&&<p role="status"><a href={ecb.sourceLink} target="_blank" rel="noreferrer">ECB 참고환율</a> · 유로 기준 교차계산 · 현재 한국환율 아님
      <small> 고시일 {ecb.publicationDate??"확인 대기"} · 다음 확인 {ecb.nextCheckAt?new Date(ecb.nextCheckAt).toLocaleString("ko-KR",{timeZone:"Asia/Seoul"}):"20:00 (한국시간)"}
      {ecb.state==="source_unavailable"&&" · 최신 갱신 실패"}{!ecb.activeForNewEstimates&&" · 신규 참고 추정 적용 대기 또는 공식·수동 환율 우선"}</small></p>}
    <Panel title="원화 환산 기준"><form className="ops-filters" onSubmit={e=>{e.preventDefault();void run(async()=>{
      await request("catalog",{changes:{catalog:{},exchangeRate:rate===""?null:Number(rate)}});await refresh();setNotice("환율을 저장했습니다.");
    });}}><label>USD당 KRW<input type="number" min=".000001" step="any" value={rate} onChange={e=>setRate(e.target.value)}/></label>
      <button disabled={busy}>환율 저장</button>{notice&&<span role="status">{notice}</span>}</form></Panel>
    <Metrics items={[["분석 원가 추정",fmt(total("knownAiKrw"),total("pricedKrwOrders"))],
      ["음성 원가 추정",fmt(total("voiceKrw"),total("pricedVoiceEntries"))],
      ["공급사 확인 청구액",fmt(total("billedKrw"),total("billedKrwOrders"))],
      ["분석 비용 미확인 시도",number(total("unknownAiAttempts"))]]}/>
    {Boolean(ecb.enabled||total("ecbAnalysisOrders")||total("ecbVoiceOrders"))&&<Panel title="ECB 참고 추정 (정산 제외)">
      <p>신규 분석·음성 내부 참고치만 표시합니다. 거래별 저장된 고시일 기준이며 이미 정산한 금액, 공급사 청구액과 별개입니다.</p>
      <Metrics items={[["분석 참고 추정",fmt(total("ecbAnalysisKrw"),total("ecbAnalysisOrders"))],
        ["음성 참고 추정",fmt(total("ecbVoiceKrw"),total("ecbVoiceOrders"))]]}/>
    </Panel>}
    <Panel title="상품별 원가 (원화)">
      <p>거래 당시 환율 기준입니다. 원화 환산 근거가 없는 기록은 확인 대기로 표시합니다. 음성 추정은 확인된 생성만 포함하며 실제 청구액과 다를 수 있습니다.</p>
      <Table label="상품별 AI 원가" rows={costs} columns={[["상품","key",productLabel],
        ["분석 추정","knownAiKrw",(v,row)=>fmt(v,row.pricedKrwOrders)],
        ["분석 건당 추정","pricedKrwOrders",(v,row)=>fmt(v?Math.round(row.knownAiKrw/v):null,v)],
        ["음성 추정","voiceKrw",(v,row)=>fmt(v,row.pricedVoiceEntries)],
        ["공급사 확인 청구","billedKrw",(v,row)=>fmt(v,row.billedKrwOrders)],
        ["미확정 예약","uncertainKrw",(v,row)=>fmt(v,row.uncertainKrwOrders)],
        ["입력 토큰","input",number],["출력 토큰","output",number],["캐시 토큰","cached",number],
        ["실패","failedAttempts",number],["분석 미확인","unknownAiAttempts",number]]}/>
    </Panel>
    <Panel title="상품별 AI 예산">
      <form className="ops-filters" onSubmit={e=>{e.preventDefault();void run(async()=>{
        await request("catalog",{budget:{product,policy}});setBudgetNotice("예산을 저장했습니다.");
      });}}>
        <Select label="예산 상품" values={Object.entries(lobbyProductNames)} value={product} disabled={busy}
          onChange={value=>{setProduct(value);setPolicy({});setBudgetNotice("");if(value)void run(async()=>{
            const config=await request("catalog");setPolicy(config.aiBudgetByProduct?.[value]??{});
          });}}/>
        {product&&<>
          {[["orderUsd","주문별 최대 USD"],["maxInput","요청당 입력 토큰"],["maxOutput","요청당 출력 토큰"],["maxAttempts","주문별 최대 요청"]].map(([key,label])=>
            <label key={key}>{label}<input type="number" min={key==="orderUsd"?".000001":"1"} step={key==="orderUsd"?".000001":"1"}
              value={policy[key]??""} onChange={e=>setPolicy(current=>{
                const next={...current};
                if(e.target.value==="")delete next[key];
                else next[key]=key==="orderUsd"?e.target.value:Number(e.target.value);
                return next;
              })}/></label>)}
          <button disabled={busy}>예산 저장</button></>}
        {budgetNotice&&<span role="status">{budgetNotice}</span>}
      </form>
    </Panel>
    <Panel title="상품별 추정 원가와 공헌이익">
      <Table label="원화 원가 요약" rows={costs} columns={[["상품","key",productLabel],
        ["텍스트","knownAiKrw",(v,row)=>row.pricedTextAttempts?won(v-row.imageAiKrw):"—"],
        ["이미지","imageAiKrw",(v,row)=>row.pricedImageAttempts?won(v):"—"],["음성","voiceKrw",(v,row)=>row.pricedVoiceEntries?won(v):"—"],
        ["공급가","supplyKrw",(v,row)=>row.supplyOrders?won(v):"—"],["수수료","feesKrw",(v,row)=>row.feeOrders?won(v):"—"],
        ["점주 배분","storeShareKrw",(v,row)=>row.storeShareOrders?won(v):"—"],
        ["공헌이익","contributionKrw",(v,row)=>row.contributionOrders?won(v):"—"]]}/>
    </Panel>
    {data.modelComparisons?.length>0&&<Panel title="보관 모델 비교"><Table label="보관 모델 비교" rows={data.modelComparisons.map(({kind,astra,sol})=>({kind,astra:astra?.usd,sol:sol?.usd}))}
      columns={[["상품","kind",productLabel],["Astra 추정","astra",usd],["Sol 추정","sol",usd]]}/></Panel>}
    {data.validationSamples?.length>0&&<Panel title="보관 검증 표본"><Table label="보관 검증 표본" rows={data.validationSamples}
      columns={[["상품","kind",productLabel],["모델","model"],["추정 (USD)","usd",usd],["입력","input",number],["출력","output",number]]}/></Panel>}
    {data.photoSamples&&<Panel title="수동 이미지 분석 측정">
      <Table label="수동 이미지 분석 측정" rows={data.photoSamples.map(row=>({...row,...row.usage}))} columns={[
        ["일시","at",value=>new Date(value).toLocaleString("ko-KR",{timeZone:"Asia/Seoul"})],["상품","kind",productLabel],
        ["모델","model"],["시간","elapsedMs",value=>Number.isFinite(value)?number(value)+" ms":"—"],
        ["입력 토큰","input",number],["출력 토큰","output",number],["이미지 토큰","image",value=>number(value?.tokens)],
        ["이미지 크기","imageSize",(_,row)=>row.image?.width?`${row.image.width} × ${row.image.height} · ${number(row.image.bytes)} B`:"—"],
        ["사용량 추정 USD","estimatedUsd",usd],["실제 청구","invoice",()=>"미대조"],["상태","code",value=>value??"완료"]]}/>
    </Panel>}
  </>;
}

function Accounts({data,busy,run,refresh,ownerDevicePin,onEnrolled}){
  const [entry,setEntry]=useState(null),[notice,setNotice]=useState(""),[temporary,setTemporary]=useState("");
  const [enrolling,setEnrolling]=useState(null);
  const pair=row=>{setEntry(null);setTemporary("");setNotice("");setEnrolling(row);};
  const open=row=>{setEnrolling(null);setEntry(row?{...row,existing:true,reset:false}:{id:"",role:"owner",storeId:"",disabled:false,reset:true});setTemporary("");setNotice("");};
  const edit=(key,value)=>setEntry(current=>({...current,[key]:value}));
  return <Panel title="등록 계정" tools={<button type="button" onClick={()=>open(null)}>계정 등록</button>}>
    <Table label="등록 계정" rows={data.accounts} columns={[["아이디","id"],["권한","role",value=>roles[value]??value],["소속 매장","storeId"],
      ["사용 상태","disabled",value=>value?"중지":"사용"],["등록 상태","mustChange",(value,row)=>ownerDevicePin&&row.role==="owner"?(row.deviceRegistered?"키오스크 등록됨":"설치 시 PIN 설정"):(value?"최초 비밀번호 변경 필요":"—")],
      ["관리","manage",(_,row)=>row.id===data.id?"현재 계정":<><button type="button" onClick={()=>open(row)}>수정</button>{ownerDevicePin&&row.role==="owner"&&!row.disabled&&!row.deviceRegistered&&<button type="button" onClick={()=>pair(row)}>이 키오스크 등록</button>}</>]]}/>
    {entry&&<form className="ops-filters ops-edit" onSubmit={e=>{e.preventDefault();void run(async()=>{
      const result=await request("account",{account:entry});
      setTemporary(result.temporaryPassword??"");setNotice(ownerDevicePin&&entry.role==="owner"&&entry.reset?"저장했습니다. 이 계정은 키오스크에서 새 PIN을 설정하기 전까지 로그인할 수 없습니다.":"저장했습니다.");setEntry(null);await refresh();
    });}}>
      <label>아이디<input required disabled={entry.existing} value={entry.id} onChange={e=>edit("id",e.target.value)}/></label>
      <label>역할<select value={entry.role} onChange={e=>edit("role",e.target.value)}>{Object.entries(roles).map(([key,label])=><option key={key} value={key}>{label}</option>)}</select></label>
      {entry.role==="owner"&&<Select label="소속 매장" values={data.stores} value={entry.storeId??""} onChange={value=>edit("storeId",value)}/>}
      <label><input type="checkbox" checked={entry.disabled} onChange={e=>edit("disabled",e.target.checked)}/>사용 중지</label>
      {entry.existing&&<label><input type="checkbox" checked={entry.reset} onChange={e=>edit("reset",e.target.checked)}/>{ownerDevicePin&&entry.role==="owner"?"PIN 초기화 및 키오스크 등록 해제":"임시 비밀번호 재발급"}</label>}
      <button disabled={busy}>계정 저장</button><button type="button" onClick={()=>setEntry(null)}>닫기</button>
    </form>}
    {enrolling&&<form className="ops-filters ops-edit" onSubmit={e=>{e.preventDefault();void run(async()=>{
      await request("owner-enrollment",{id:enrolling.id});
      onEnrolled(enrolling.id);
    });}}>
      <p><strong>{enrolling.id} · {enrolling.storeId}</strong><br/>매장 키오스크에서만 진행하세요. 등록을 시작하면 본사가 로그아웃됩니다. 점주는 5분 안에 초기번호 1234로 들어가 새 PIN을 직접 정합니다.</p>
      <button disabled={busy}>등록 시작 및 본사 로그아웃</button><button type="button" disabled={busy} onClick={()=>pair(null)}>취소</button>
    </form>}
    {notice&&<p role="status">{notice}</p>}
    {temporary&&<div className="ops-banner"><strong>임시 비밀번호</strong> <code>{temporary}</code>
      <p>이 화면에서 한 번만 표시합니다. 계정 사용자는 처음 로그인할 때 비밀번호를 변경해야 합니다.</p>
      <button type="button" onClick={()=>setTemporary("")}>가리기</button></div>}
  </Panel>;
}

function RetentionSettings({run,busy}){
  const [days,setDays]=useState(""),[notice,setNotice]=useState("");
  useEffect(()=>{
    let active=true;
    request("retention").then(value=>{if(active)setDays(String(value.days));})
      .catch(()=>{if(active)setNotice("현재 보관기간 설정을 불러오지 못했습니다.");});
    return()=>{active=false;};
  },[]);
  return <Panel title="상담 결과 보관">
    <p>기본 30일입니다. 변경한 기간은 앞으로 생성되는 결과에 적용합니다.</p>
    <form onSubmit={event=>{event.preventDefault();void run(async()=>{
      setNotice("");
      const saved=await request("retention",{days:Number(days)});
      setDays(String(saved.days));setNotice("보관기간을 저장했습니다.");
    });}}>
      <label>결과 보관기간(일)<input type="number" min="1" max="365" required value={days}
        onChange={event=>setDays(event.target.value)}/></label>
      <button disabled={busy||!days}>보관기간 저장</button>
    </form>
    {notice&&<p role="status">{notice}</p>}
  </Panel>;
}

function useOperationsInstall(){
  const [prompt,setPrompt]=useState(null);
  const [showHelp,setShowHelp]=useState(false);
  const [installed,setInstalled]=useState(()=>window.matchMedia("(display-mode: standalone)").matches||navigator.standalone===true);
  useEffect(()=>{
    const link=document.querySelector('link[rel="manifest"]');
    const previous=link?.getAttribute("href");
    if(link)link.href="/operations.webmanifest";
    const ready=event=>{event.preventDefault();setPrompt(event);};
    const done=()=>{setInstalled(true);setPrompt(null);setShowHelp(false);};
    window.addEventListener("beforeinstallprompt",ready);
    window.addEventListener("appinstalled",done);
    return ()=>{
      if(link&&previous)link.setAttribute("href",previous);
      window.removeEventListener("beforeinstallprompt",ready);
      window.removeEventListener("appinstalled",done);
    };
  },[]);
  const install=async()=>{
    if(!prompt){setShowHelp(current=>!current);return;}
    try{await prompt.prompt();if((await prompt.userChoice).outcome==="accepted")setInstalled(true);}
    catch{setShowHelp(true);}
    finally{setPrompt(null);}
  };
  return {installed,showHelp,install};
}
function OperationsInstall({model}){
  if(model.installed)return null;
  return <div className="ops-install"><button type="button" onClick={()=>void model.install()}>홈 화면에 설치</button>
    {model.showHelp&&<p role="status">갤럭시 Chrome 오른쪽 위 ⋮에서 ‘홈 화면에 추가’ 또는 ‘앱 설치’를 선택하세요. 카카오톡·ChatGPT 안에서 열었다면 먼저 Chrome에서 열어 주세요.</p>}</div>;
}

export function Operations(){
  const installModel=useOperationsInstall();
  const [recordFilters,setRecordFilters]=useState(null);
  const navigate=(key,store,period)=>{setRecordFilters((key==="sales"||key==="settlement")&&period?{store,...period}:null);setView(key);setError("");};
  const [data,setData]=useState(null),[view,setView]=useState("home"),[access,setAccess]=useState(null);
  const [username,setUsername]=useState(""),[password,setPassword]=useState(""),[credential,setCredential]=useState("");
  const [error,setError]=useState(""),[busy,setBusy]=useState(false),[enrolled,setEnrolled]=useState(false);
  const [setup,setSetup]=useState(false),[pin,setPin]=useState(""),[confirmPin,setConfirmPin]=useState("");
  const [changing,setChanging]=useState(false),[currentPassword,setCurrentPassword]=useState(""),[newPassword,setNewPassword]=useState("");
  const refresh=useCallback(async()=>setData(await request("overview")),[]);
  const run=useCallback(async action=>{
    setBusy(true);setError("");
    try{await action();}catch(error){if(error.status===401)setData(null);setError(error.message);}
    finally{setBusy(false);}
  },[]);
  useEffect(()=>{
    const controller=new AbortController();
    fetch("/api/operations/access",{signal:controller.signal,cache:"no-store"}).then(response=>response.ok?response.json():null)
      .then(setAccess).catch(()=>{});
    refresh().catch(()=>{});
    return()=>controller.abort();
  },[refresh]);
  const login=payload=>void run(async()=>{
    const result=await request("login",payload);setEnrolled(false);setPassword("");setCredential("");setView("home");setChanging(false);
    if(result.pinSetupRequired){setSetup(true);return;}
    await refresh();
  });
  if(!data&&setup)return <main className="ops-login"><div className="ops-login-card">
    <h1>새 점주 PIN 설정</h1><p>{username} · 다른 사람이 쉽게 추측하지 못할 숫자 PIN을 정해 주세요.</p>
    <form onSubmit={event=>{event.preventDefault();void run(async()=>{
      await request("owner-pin",{id:username,pin,confirmation:confirmPin});setPin("");setConfirmPin("");setSetup(false);await refresh();
    });}}>
      <label>새 PIN<input required type="password" autoComplete="new-password" inputMode="numeric" pattern="[0-9]{4,12}" maxLength={12} value={pin} onChange={e=>setPin(e.target.value)}/></label>
      <label>새 PIN 확인<input required type="password" autoComplete="new-password" inputMode="numeric" pattern="[0-9]{4,12}" maxLength={12} value={confirmPin} onChange={e=>setConfirmPin(e.target.value)}/></label>
      <button className="ops-primary" disabled={busy||pin!==confirmPin}>PIN 등록</button>
    </form>
    <button type="button" disabled={busy} onClick={()=>{setSetup(false);setPin("");setConfirmPin("");setError("");}}>로그인으로 돌아가기</button>
    {error&&<p role="alert" className="ops-alert">{error}</p>}
  </div></main>;
  if(!data)return <main className="ops-login">
    <div className="ops-login-card"><span className="ops-brand">FORTUNE</span><h1>운영관리 로그인</h1>{enrolled&&<p role="status">점주 아이디와 초기번호 1234를 입력한 뒤, 새 PIN을 정해 주세요. 설치 등록은 5분 후 만료됩니다.</p>}
      <form onSubmit={event=>{event.preventDefault();login({username,password});}}>
        <label>아이디<input required autoComplete="username" value={username} onChange={e=>setUsername(e.target.value)}/></label>
        <label>{access?.ownerDevicePin?"비밀번호 또는 점주 PIN":"비밀번호"}<input required type="password" autoComplete="current-password" value={password} onChange={e=>setPassword(e.target.value)}/></label>
        <button disabled={busy} className="ops-primary">로그인</button>
      </form>
      <OperationsInstall model={installModel}/>{access?.fixture&&<details><summary>개발 전용 토큰 로그인</summary><form onSubmit={event=>{event.preventDefault();login({credential});}}>
        <label>테스트 토큰<input required type="password" autoComplete="off" value={credential} onChange={e=>setCredential(e.target.value)}/></label>
        <button disabled={busy}>테스트 접속</button></form></details>}
      {error&&<p role="alert" className="ops-alert">{error}</p>}
    </div>
  </main>;
  if(data.mustChange||changing)return <main className="ops-login"><div className="ops-login-card">
    <h1>비밀번호 변경</h1>
    {data.mustChange&&<p>업무 화면을 열려면 먼저 임시 비밀번호를 변경해주세요.</p>}
    <form onSubmit={event=>{event.preventDefault();void run(async()=>{
      await request("password",{currentPassword,password:newPassword});setCurrentPassword("");setNewPassword("");setChanging(false);await refresh();
    });}}>
      <label>현재 비밀번호<input required type="password" autoComplete="current-password" value={currentPassword} onChange={e=>setCurrentPassword(e.target.value)}/></label>
      <label>새 비밀번호<input required type="password" minLength="12" maxLength="128" autoComplete="new-password" value={newPassword} onChange={e=>setNewPassword(e.target.value)}/></label>
      <button className="ops-primary" disabled={busy}>비밀번호 저장</button>
    </form>
    <button type="button" disabled={busy} onClick={()=>void run(async()=>{await request("logout");setData(null);setChanging(false);setCurrentPassword("");setNewPassword("");})}>로그아웃</button>
    {error&&<p role="alert" className="ops-alert">{error}</p>}
  </div></main>;
  const menu=menus[data.role];
  const [selected,title]=menu.find(([key])=>key===view)??menu[0];
  const isHq=data.role==="hq";
  return <div className={"ops-shell"+(isHq?" ops-pos":"")}>
    <aside className="ops-sidebar">
      <div className="ops-brand">FORTUNE <small>운영관리</small></div>
      <div className="ops-role">{roles[data.role]}{data.storeId?" · "+data.storeId:""}</div>
      <nav aria-label="운영 메뉴" className={isHq?"ops-pos-nav":undefined}>{(isHq?hqMainMenu:menu).map(([key,label])=><button type="button" key={key} aria-current={key===selected?"page":undefined}
        onClick={()=>navigate(key)}>{label}</button>)}</nav>
      {isHq?<details className="ops-pos-more" key={hqMainKeys.has(selected)?"core":"more"} open={!hqMainKeys.has(selected)||undefined}>
        <summary>더 보기</summary>
        <nav aria-label="추가 운영 메뉴">{menu.filter(([key])=>!hqMainKeys.has(key)).map(([key,label])=><button type="button" key={key} aria-current={key===selected?"page":undefined}
          onClick={()=>navigate(key)}>{label}</button>)}
          <button type="button" onClick={()=>{setError("");setChanging(true);}}>비밀번호 변경</button>
          <button type="button" className="ops-logout" disabled={busy} onClick={()=>void run(async()=>{await request("logout");setData(null);setUsername("");})}>로그아웃</button>
        </nav>
      </details>:<>
        {!(access?.ownerDevicePin&&data.role==="owner")&&<button type="button" onClick={()=>{setError("");setChanging(true);}}>비밀번호 변경</button>}
        <button type="button" className="ops-logout" disabled={busy} onClick={()=>void run(async()=>{await request("logout");setData(null);setUsername("");})}>로그아웃</button>
      </>}
    </aside>
    <main className="ops-main">
      <div className="ops-top"><div><p>{roles[data.role]} 워크스페이스</p><h1>{isHq&&selected==="home"?"운영 요약":title}</h1></div>
        <button type="button" disabled={busy} onClick={()=>void run(refresh)}>새로고침</button></div>
      {data.fixture&&<p className="ops-banner" role="status">로컬 합성 데이터로 운영 기능을 확인하고 있습니다.</p>}
      {error&&<p role="alert" className="ops-alert">{error}</p>}
      {selected==="home"&&<><OperationsInstall model={installModel}/><Dashboard data={data} navigate={navigate}/></>}
      {selected==="test"&&<TestTransactionHistory transactions={data.testTransactions??[]} showTitle={false}/>}
      {["stores","devices"].includes(selected)&&<Directory key={selected} data={data} devices={selected==="devices"} run={run} refresh={refresh} busy={busy}/>}
      {["sales","settlement"].includes(selected)&&<Records key={selected} data={data} settlement={selected==="settlement"} initialFilters={recordFilters} request={request} run={run} busy={busy} refresh={refresh}/>}
      {selected==="catalog"&&<Catalog data={data} run={run} refresh={refresh} busy={busy}/>}
      {selected==="leads"&&<Leads data={data} run={run} refresh={refresh} busy={busy}/>}
      {selected==="costs"&&<Costs data={data} run={run} refresh={refresh} busy={busy}/>}
      {selected==="accounts"&&<Accounts data={data} run={run} refresh={refresh} busy={busy} ownerDevicePin={access?.ownerDevicePin} onEnrolled={id=>{setData(null);setUsername(id);setPassword("");setEnrolled(true);}}/>}
      {selected==="settings"&&<>{data.role==="hq"&&<>{data.ownerReadOnlyEnabled&&<Panel title="점주 모바일 조회 계정"><a href="/api/operations/owner-view/hq">원격 점주 조회 계정 등록 및 관리</a></Panel>}<OwnerCostPolicyPanel run={run} busy={busy}/><RetentionSettings run={run} busy={busy}/></>}<Panel title="서비스 환경"><dl className="ops-facts">
        <div><dt>화면 버전</dt><dd>V{packageInfo.version}</dd></div><div><dt>API 버전</dt><dd>V{data.version} {data.version!==packageInfo.version&&"· 버전 불일치"}</dd></div>
        <div><dt>인증</dt><dd>서버 세션{data.fixture?" · 개발 전용 토큰 사용 가능":""}</dd></div>
        <div><dt>AI 키</dt><dd>{data.ai?.keyConfigured?"설정됨":"미설정"}</dd></div>
        <div><dt>이미지 분석 모델</dt><dd>{data.ai?.vision??"미설정"}</dd></div>
        <div><dt>공급자 음성</dt><dd>{data.ai?.voiceAvailable?"설정됨":"비활성"}</dd></div>
      </dl></Panel><Panel title="현재 상담 모델"><Table label="상품별 상담 모델" rows={Object.entries(data.ai?.configured??{}).map(([key,value])=>({key,value}))}
        columns={[["상품","key",productLabel],["모델","value"]]}/></Panel></>}
    </main>
  </div>;
}
