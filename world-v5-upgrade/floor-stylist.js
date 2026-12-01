const line='Welcome to Thread and Coast.';

export function createFloorGreeting(name,notify){
 let clip,near=false;
 const say=()=>{
  if(!clip){
   clip=new Audio(new URL('./floor-welcome-v608.mp3',import.meta.url).href);
   clip.preload='none';
  }
  if(!clip.paused)return;
  notify(name+': '+line);
  clip.currentTime=0;
  clip.play()?.catch(()=>{});
 };
 return {
  say,
  update(distance,present){
   if(!present||distance>5.5){near=false;return;}
   if(distance<3.5&&!near){near=true;say();}
  },
 };
}
