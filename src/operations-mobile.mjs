export function mobileStoreSales(stores,transactions){
  const summary=new Map(stores.map(entry=>{
    const {storeId:id,name}=entry;
    return [id,{id,name,count:0,net:0,gross:0}];
  }));
  for(const row of transactions){
    if(row.mock||!row.storeId)continue;
    const store=summary.get(row.storeId)??{id:row.storeId,name:row.storeId,count:0,net:0,gross:0};
    store.count++;
    store.gross+=row.amount;
    store.net+=row.amount-(row.refunded?row.refundAmount:row.cancelled?row.amount:0);
    summary.set(row.storeId,store);
  }
  return [...summary.values()].sort((a,b)=>b.net-a.net||a.name.localeCompare(b.name,"ko"));
}
