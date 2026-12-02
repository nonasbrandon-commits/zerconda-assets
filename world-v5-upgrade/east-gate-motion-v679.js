export function createEastGateMotion(){
 const approachDistance=7;
 const clearDistance=3.15;
 const laneHalfWidth=13.1;
 let openness=0,entrySide=0,exitDistance=0;

 return {update(dt,x,z,authorized){
  const distance=Math.abs(x);
  const side=Math.sign(x);
  const inLane=Math.abs(z)<laneHalfWidth;
  if(!authorized||!inLane||distance>=approachDistance){
   entrySide=0;
   exitDistance=0;
  }else if(exitDistance){
   exitDistance=Math.max(exitDistance,distance);
   if(distance<exitDistance-.45){
    exitDistance=0;
    entrySide=side;
   }
  }else if(!entrySide){
   entrySide=side||1;
  }else if(side===-entrySide&&distance>=clearDistance){
   exitDistance=distance;
   entrySide=0;
  }
  const shouldOpen=authorized&&inLane&&!exitDistance&&distance<approachDistance;
  const step=Math.min(Math.max(dt,0),.1);
  openness=shouldOpen?Math.min(1,openness+step/.68):Math.max(0,openness-step/.52);
  return openness;
 }};
}
