export function collectOwnedMapHomes({registered=[],realEstate,apartments=[],ownedApartment,cityview,starter,brickSite=starter?.homeSite}={}){
 const homes=[...registered];
 for(const lot of realEstate?.mapLots()||[]){
  if(lot.built&&realEstate.records[lot.id]?.owned&&!registered.some(point=>point.id==="westhaven-"+lot.id))homes.push({x:lot.x,z:lot.z});
 }
 const apartment=ownedApartment&&apartments.find(b=>b.id===ownedApartment.building);
 if(apartment)homes.push(apartment.entry||apartment);
 for(const building of cityview?.buildings||[]){
  if(building.ownership?.list().some(floor=>floor.mine))homes.push(building.mapLocation());
 }
 const account=starter?.access.identity();
 if(account&&brickSite){
  let saved=starter.homeRecord;
  if(!saved){
   try{saved=JSON.parse(localStorage.getItem('zerconda-starter-home-v1:'+encodeURIComponent(account.id))||'null');}catch{}
  }
  if(saved?.ownerId===account.id)homes.push(brickSite.entry||brickSite);
 }
 // Several ownership systems also register a door lock. Keep one pin per home.
 const unique=[];
 for(const point of homes){
  if(!point||!Number.isFinite(point.x)||!Number.isFinite(point.z))continue;
  if(!unique.some(p=>Math.hypot(p.x-point.x,p.z-point.z)<5))unique.push({x:point.x,z:point.z});
 }
 return unique;
}

export function drawOwnedHomePins(ctx,homes,sx,sz,width,height,label,numberAt=null){
 ctx.save();
 let count=0;
 const projected=[];
 for(const home of homes){
  const x=sx(home.x),y=sz(home.z);
  if(x<10||x>width-10||y<10||y>height-10)continue;
  if(projected.some(p=>Math.hypot(x-p.x,y-p.y)<16))continue;
  projected.push({x,y});count++;
  ctx.strokeStyle='#0c3b32';ctx.fillStyle='#b8f6c7';ctx.lineWidth=2;
  ctx.beginPath();ctx.arc(x,y,8.5,0,Math.PI*2);ctx.fill();ctx.stroke();
  ctx.fillStyle='#173d31';ctx.beginPath();
  ctx.moveTo(x-5.4,y-.5);ctx.lineTo(x,y-5.3);ctx.lineTo(x+5.4,y-.5);
  ctx.lineTo(x+3.7,y-.5);ctx.lineTo(x+3.7,y+4.8);ctx.lineTo(x-3.7,y+4.8);
  ctx.lineTo(x-3.7,y-.5);ctx.closePath();ctx.fill();
  ctx.fillStyle='#b8f6c7';ctx.fillRect(x-1,y+1.5,2,3.4);
  for(const [dx,dy] of [[0,-18],[0,18],[50,0],[-50,0],[0,-40],[0,40]]){
   const n=numberAt?.(home.x,home.z)||0;
   if(label(n?'My home '+n:'My home',x+dx,y+dy,'#153e31','#c0f5c9',true))break;
  }
 }
 ctx.restore();
 return count;
}
