const homeFamilies=[['H','starter'],['P','premier'],['V','villa'],['C','coastal']];
const idNumber=id=>String(id).padStart(2,'0');

export function collectAdminPropertyInventory({locations,listingReader,starter,premier,villas,coastal,apartments,apartmentOwned,cityview,realEstate}){
 const systems={starter,premier,villa:villas,coastal};
 const liveListings=new Set(listingReader({starter,premier,villas,coastal,apartments,apartmentOwned}).map(row=>row.id));
 const rows=locations.filter(row=>!/^A\d/.test(row.id)).map(row=>{
  const kind=homeFamilies.find(([prefix])=>row.id.startsWith(prefix))?.[1];
  const number=Number(row.id.slice(1)),record=systems[kind]?.owned;
  const owned=!!record&&String(record.id)===String(number);
  return {...row,owned,owner:owned?(record.username||record.owner||null):null,
   available:!owned&&!row.botHouse&&liveListings.has(kind+'-'+number)};
 });
 for(const [index,building] of apartments.entries()){
  const code='A'+idNumber(index+1);
  for(const unit of listingReader({apartments:[building]})){
   const listingNumber=Number(unit.id.split('-').at(-1));
   const sameBuilding=!!apartmentOwned&&String(apartmentOwned.building)===String(building.id||`A-${building.x}-${building.z}`);
   const ownedNumber=Number(apartmentOwned?.number);
   const legacySlot=sameBuilding&&listingNumber%100===8&&ownedNumber%100>8&&Math.floor(ownedNumber/100)===Math.floor(listingNumber/100);
   const number=legacySlot?ownedNumber:listingNumber;
   const owned=sameBuilding&&ownedNumber===number;
   rows.push({id:code+'-'+number,name:legacySlot?building.name+' · '+number:unit.title,building:code,category:'A',x:building.x,z:building.z,angle:building.angle||0,
    owned,owner:owned?(apartmentOwned.username||apartmentOwned.owner||null):null,available:!owned});
  }
 }
 for(const building of cityview.buildings){
  const site=building.mapLocation();
  for(const unit of building.ownership.list()){
   const record=building.ownership.records?.[unit.level];
   const reserved=!!unit.admin&&!unit.open;
   rows.push({...site,id:site.id+idNumber(unit.level),category:'CV',building:site.id,
    name:site.name+' · Level '+unit.level,level:unit.level,owner:unit.owner||null,ownerId:record?.ownerId||null,
    owned:!!unit.claimed||!!unit.owner,reserved,available:!unit.claimed&&!unit.owner&&!reserved,open:!!unit.open});
  }
 }
 for(const lot of realEstate?.mapLots()||[]){
  const record=realEstate.records?.[lot.id];
  rows.push({id:'LOT-'+idNumber(lot.id),category:'LOT',name:'Westhaven Lot '+lot.id+(lot.built?' · Built':''),
   x:lot.x,z:lot.z,owned:lot.owned,available:lot.available,owner:record?.username||record?.owner||null});
 }
 rows.push({id:'FREE-ADMIN',name:'Admin · Free apartment',owner:'Admin',ownerId:'admin',owned:true,available:false,x:-650,z:-480});
 return rows;
}

export function propertyTotals(rows){
 const buildings=new Set(rows.map(row=>row.building).filter(Boolean)).size;
 const homes=rows.length+' '+(rows[0]?.category==='LOT'?'lots':'homes');
 return [buildings?buildings+(buildings===1?' building':' buildings'):null,homes,
  rows.filter(row=>row.available).length+' available',
  rows.filter(row=>row.owned??!!row.owner).length+' owned',
  rows.some(row=>row.reserved)?rows.filter(row=>row.reserved).length+' reserved':null,
  rows.some(row=>row.botHouse)?rows.filter(row=>row.botHouse).length+' Bot House':null].filter(Boolean).join(' · ');
}
export function propertyStatus(row){
 if(row.botHouse)return 'Bot House · NPC residents · Unavailable for purchase';
 if(row.owner)return 'Owner: '+row.owner;
 if(row.owned)return 'Owned';
 if(row.reserved)return 'Reserved for Admin';
 if(row.open)return 'Available · Open to visitors';
 return row.available?'Available':'Unavailable';
}

// Read live records while this tab is mounted. Keep open sections intact on refresh.
export function watchAdminProperties(list,getRows,render){
 const identity=()=>JSON.stringify(getRows().map(({id,name,owner,owned,available,reserved})=>[id,name,owner,owned,available,reserved]));
 let before=identity();
 const timer=setInterval(()=>{
  if(!list.isConnected){clearInterval(timer);return;}
  if(list.contains(document.activeElement)&&document.activeElement.matches('input,textarea,select'))return;
  const after=identity();
  if(after===before)return;
  before=after;
  render();
 },1200);
}
