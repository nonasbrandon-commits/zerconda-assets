export const STORE_PAVED_LOT={x0:-685,x1:-609,z0:-398,z1:-342};

export function onStorePaving(x,z,r=0){
 const {x0,x1,z0,z1}=STORE_PAVED_LOT;
 return Math.hypot(Math.max(x0-x,0,x-x1),Math.max(z0-z,0,z-z1))<=r;
}

export function moveStoreLandscaping(root,trees,saplings,ferns,rocks,canPlant){
 const radius=tree=>Math.max(2.4,tree.h*.15);
 const occupied=trees.filter(tree=>!onStorePaving(tree.x,tree.z,radius(tree)));
 function relocate(item,margin,spacing=0){
  if(!onStorePaving(item.x,item.z,margin))return false;
  for(let distance=2;distance<=72;distance+=2){
   for(let sample=0;sample<24;sample++){
    const angle=sample*Math.PI/12;
    const x=item.x+Math.cos(angle)*distance,z=item.z+Math.sin(angle)*distance;
    if(x<=-715||x>=-660||onStorePaving(x,z,margin)||!canPlant(x,z))continue;
    if(spacing&&occupied.some(other=>Math.hypot(x-other.x,z-other.z)<spacing))continue;
    item.x=x;item.z=z;
    return true;
   }
  }
  throw Error('No grass placement beside the store');
 }
 for(const [index,tree] of trees.entries()){
  if(relocate(tree,radius(tree),3.8)){
   occupied.push(tree);
   root.children[index].position.set(tree.x,.02,tree.z);
  }
 }
 for(const item of saplings)relocate(item,Math.max(1.3,item.h*.27));
 for(const item of ferns)relocate(item,1.25);
 for(const item of rocks)relocate(item,item.size+.3);
}
