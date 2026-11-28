import * as T from 'three';import{RoundedBoxGeometry}from'three/addons/geometries/RoundedBoxGeometry.js';
// Shared upholstered shells, piping, curved arms and slim pedestal feet.
export function createHospitalWaitingRow({add,block,world,seats,angle,ground,x,z,count=3,rotation=0,blue=false}){
 const upholstery=new T.MeshStandardMaterial({color:blue?0x23495b:0x30383c,roughness:.72}),edge=new T.MeshStandardMaterial({color:blue?0x456776:0x4c575c,roughness:.65}),shell=new T.MeshStandardMaterial({color:0x273039,roughness:.42}),metal=new T.MeshStandardMaterial({color:0xb7c1c5,roughness:.30,metalness:.8}),rubber=new T.MeshStandardMaterial({color:0x24292c,roughness:.9}),cs=Math.cos(rotation),sn=Math.sin(rotation),width=count*.71;
 const pos=(a,b,c)=>[x+cs*a+sn*c,b,z-sn*a+cs*c];
 function box(w,h,d,a,b,c,m,r=0){const g=new RoundedBoxGeometry(w,h,d,3,Math.min(.065,w*.22,h*.35,d*.25));g.rotateX(r);add(g,m,...pos(a,b,c),rotation);}
 function pipe(points,r,m){const curve=new T.CatmullRomCurve3(points.map(p=>new T.Vector3(...pos(...p))));add(new T.TubeGeometry(curve,18,r,8,false),m,0,0,0);}
 box(width-.12,.095,.12,0,.32,0,metal);
 for(let i=0;i<count;i++){const a=(i-(count-1)/2)*.71;box(.66,.08,.67,a,.455,.015,shell);box(.64,.145,.65,a,.535,.025,upholstery,-.035);box(.65,.68,.10,a,.91,-.30,shell,-.10);box(.60,.61,.135,a,.92,-.255,upholstery,-.10);box(.54,.13,.04,a,.71,-.163,upholstery,-.10);
 // Fine upholstery seams are geometry so they remain crisp up close.
 pipe([[a-.28,.59,.27],[a-.28,.602,-.19],[a,.602,-.23],[a+.28,.602,-.19],[a+.28,.59,.27]],.004,edge);
 pipe([[a-.27,.66,-.174],[a-.27,1.15,-.224],[a,1.20,-.23],[a+.27,1.15,-.224],[a+.27,.66,-.174]],.004,edge);
 seats.push({...world(...[pos(a,0,0)[0],pos(a,0,0)[2]]),sitHeight:ground+.59,facing:angle+rotation,kind:blue?'hospital navy upholstered waiting chair':'hospital charcoal upholstered waiting chair'});}
 for(let j=0;j<=count;j++){const a=(j-count/2)*.71;pipe([[a,.43,-.12],[a,.76,-.20],[a,.80,-.12],[a,.80,.25],[a,.73,.32],[a,.44,.22]],.018,metal);box(.065,.05,.42,a,.80,.06,upholstery);}
 for(const a of[-width*.34,width*.34]){box(.07,.28,.10,a,.18,0,metal);box(.11,.055,.69,a,.065,.015,metal);for(const c of[-.27,.30])box(.10,.028,.09,a,.027,c,rubber);}
 block(x,z,Math.abs(cs)*(width+.06)+Math.abs(sn)*.84,Math.abs(sn)*(width+.06)+Math.abs(cs)*.84);return{center:{x,z},count,width,rotation};
}
