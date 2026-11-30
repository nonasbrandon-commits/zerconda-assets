export function createMuseumMusic(video){
 const music=document.createElement('audio');
 music.preload='none';
 music.loop=true;
 music.src=new URL('./assets/museum-classical-v537.mp3',import.meta.url).href;

 let inside=false,wanted=false;
 const canPlay=()=>inside&&!document.hidden&&(video.paused||video.ended);
 function refresh(retry=false){
  const next=canPlay();
  if(!next){
   if(wanted||!music.paused)music.pause();
   wanted=false;
  }else if(!wanted||retry&&music.paused){
   wanted=true;
   void music.play().then(()=>{if(!canPlay())music.pause();}).catch(()=>{});
  }
 }

 const onMediaChange=()=>refresh();
 const onGesture=()=>refresh(true);
 for(const type of ['play','pause','ended','error'])video.addEventListener(type,onMediaChange);
 document.addEventListener('visibilitychange',onMediaChange);
 for(const type of ['click','keydown'])document.addEventListener(type,onGesture,true);

 return {
  get playing(){return !music.paused&&!music.ended;},
  get time(){return music.currentTime;},
  update(isInside,distance=0){
   if(isInside)music.volume=1-.42*Math.min(1,distance/65);
   if(inside===isInside)return;
   inside=isInside;
   refresh();
  }
 };
}
