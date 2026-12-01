const streetKey=([x,z,angle])=>{
 const vertical=Math.abs(Math.cos(angle))>.5;
 const coordinate=vertical?x:z;
 return (vertical?'x':'z')+Math.round(coordinate/96)*96;
};

export function curbsideModelChoices(slot,index,usedByStreet,models){
 const street=streetKey(slot);
 const used=usedByStreet.get(street)??new Set();
 usedByStreet.set(street,used);
 const start=index%models.length;
 return models.slice(start).concat(models.slice(0,start))
  .filter(model=>!used.has(model.kind))
  .map(model=>({...model,markPlaced:()=>used.add(model.kind)}));
}

export function reservedCurbsideModels(){
 // The existing fixed-duty trucks and trail SUVs are placed separately.
 return new Map([
  ['z0',new Set(['blackridge-hd'])],
  ['z-96',new Set(['blackridge-hd'])],
  ['x96',new Set(['trail-suv','blackridge-hd'])],
 ]);
}
