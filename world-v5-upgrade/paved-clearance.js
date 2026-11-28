export function pavedTriangleOverlaps(x,z,p,r=0){
 if(x<Math.min(p[0],p[2],p[4])-r||x>Math.max(p[0],p[2],p[4])+r||z<Math.min(p[1],p[3],p[5])-r||z>Math.max(p[1],p[3],p[5])+r)return false;
 const sign=(a,b,c,d)=>(c-a)*(z-b)-(d-b)*(x-a),a=sign(p[0],p[1],p[2],p[3]),b=sign(p[2],p[3],p[4],p[5]),c=sign(p[4],p[5],p[0],p[1]);
 if(a>=0&&b>=0&&c>=0||a<=0&&b<=0&&c<=0)return true;
 for(let i=0;i<6;i+=2){const j=(i+2)%6,dx=p[j]-p[i],dz=p[j+1]-p[i+1],t=Math.max(0,Math.min(1,((x-p[i])*dx+(z-p[i+1])*dz)/(dx*dx+dz*dz||1)));if(Math.hypot(x-p[i]-t*dx,z-p[i+1]-t*dz)<=r)return true;}return false;
}
