const districts=[
 ['starter','Western neighborhood','#76cfb0'],
 ['coastal','Ocean cottages','#65bcf4'],
 ['premier','Modern residences','#f5c775'],
 ['villa','Garden Estates','#eda184'],
 ['apartment','Apartment district','#d2a6ef']
];

export function paintSaleMap(canvas,listings,office){
 const ctx=canvas.getContext('2d');
 const groups=districts.map(([kind,title,color])=>({title,color,homes:listings.filter(home=>home.kind===kind)})).filter(group=>group.homes.length);
 const points=[office,...listings];
 const minX=Math.min(...points.map(p=>p.x))-45,maxX=Math.max(...points.map(p=>p.x))+45;
 const minZ=Math.min(...points.map(p=>p.z))-45,maxZ=Math.max(...points.map(p=>p.z))+45;
 const scale=Math.min(590/(maxX-minX),420/(maxZ-minZ));
 const project=p=>[322+(p.x-(minX+maxX)/2)*scale,304+(p.z-(minZ+maxZ)/2)*scale];
 ctx.fillStyle='#142627';ctx.fillRect(0,0,1024,576);
 ctx.fillStyle='#f4e6c7';ctx.font='bold 33px Georgia, serif';ctx.fillText('Areas with homes for sale',28,49);
 ctx.fillStyle='#21383a';ctx.fillRect(24,77,604,468);
 ctx.save();ctx.beginPath();ctx.rect(24,77,604,468);ctx.clip();
 ctx.strokeStyle='#385254';ctx.lineWidth=1;
 for(let x=32;x<628;x+=34){ctx.beginPath();ctx.moveTo(x,77);ctx.lineTo(x,545);ctx.stroke();}
 for(let y=90;y<545;y+=34){ctx.beginPath();ctx.moveTo(24,y);ctx.lineTo(628,y);ctx.stroke();}
 const used=[];
 groups.forEach(({homes,color},index)=>{
  for(const property of homes){
   const [x,y]=project(property);ctx.fillStyle=color+'aa';ctx.beginPath();ctx.arc(x,y,3.5,0,Math.PI*2);ctx.fill();
  }
  const [x,y]=project({x:homes.reduce((sum,p)=>sum+p.x,0)/homes.length,z:homes.reduce((sum,p)=>sum+p.z,0)/homes.length});
  const [dx,dy]=[[0,-24],[23,12],[-24,12],[24,-18],[-24,-18],[0,26]].find(([a,b])=>
   x+a>46&&x+a<601&&y+b>108&&y+b<523&&used.every(([u,v])=>Math.hypot(x+a-u,y+b-v)>29))||[0,-24];
  const px=x+dx,py=y+dy;used.push([px,py]);
  ctx.strokeStyle=color;ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(px,py);ctx.stroke();
  ctx.fillStyle=color;ctx.beginPath();ctx.arc(px,py,14,0,Math.PI*2);ctx.fill();
  ctx.fillStyle='#122223';ctx.font='bold 17px system-ui';ctx.textAlign='center';ctx.fillText(index+1,px,py+6);ctx.textAlign='left';
 });
 const [ox,oy]=project(office);
 ctx.fillStyle='#fff4de';ctx.beginPath();ctx.moveTo(ox,oy-8);ctx.lineTo(ox+8,oy);ctx.lineTo(ox,oy+8);ctx.lineTo(ox-8,oy);ctx.closePath();ctx.fill();
 ctx.font='bold 18px system-ui';ctx.fillText('↑ N',570,110);
 ctx.restore();
 ctx.fillStyle='#b6cac8';ctx.font='600 19px system-ui';ctx.fillText(listings.length+' homes available',656,105);
 groups.forEach(({title,color,homes},index)=>{
  const y=147+index*65;
  ctx.fillStyle=color;ctx.font='bold 21px system-ui';ctx.fillText((index+1)+'  '+title,656,y);
  ctx.fillStyle='#c3d1ce';ctx.font='18px system-ui';ctx.fillText(homes.length+(homes.length===1?' home':' homes'),683,y+24);
 });
 ctx.fillStyle='#fff4de';ctx.font='18px system-ui';ctx.fillText('◆  Real estate office',656,509);
 ctx.fillStyle='#b6cac8';ctx.font='17px system-ui';ctx.fillText('Visit the home to tour or buy.',656,541);
}
