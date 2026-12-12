import {STORE_PICKUP} from './store-pickup.js?v=548';
import {REAL_ESTATE_ALLEYS} from './real-estate-alley.js?v=20261212';

export const SERVICE_ALLEYS=[
 {id:'services-alley',name:'Services / Z Tattoo Alley',width:4.2,points:[[-373.52,0],[-373.52,-45.5],[-358.27,-45.5],[-358.27,-96]],stop:[-373.52,-26],side:1,existingWall:true,startOpening:{x0:-377.75,x1:-367.12,z0:-14.02,z1:-9.5},apronRects:[[-377.75,-367.12,-14,-9.5]],fillRects:[[-377.75,-367.12,-40.11,-14],[-377.75,-356.17,-49,-40.11],[-362.5,-356.17,-86.5,-49]],roads:['road south of Z Tattoo','road north of Cityview Apartments']},
 {id:'cityview-pickup',name:'Cityview Apartments Pickup',width:4.2,points:[[-373.52,0],[-373.52,-45.5],[-358.27,-45.5],[-358.27,-96]],stop:[-358.27,-62],side:1,existingWall:true,shareRoadId:'services-alley',roads:['road south of Z Tattoo','road north of Cityview Apartments']},
 ...[[-376,'south'],[-368,'north']].map(([z,id],i)=>({id:'hospital-pickup-'+id,name:'Hospital Rear Pickup '+(i+1),width:4.2,points:[[-418,-360],[-500,-360],[-505,-394],[-568.5,-394],[-568.5,-376],[-568.5,-368],[-568.5,-347],[-574,-338],[-580,-338],[-583,-345],[-583,-374],[-580,-394],[-505,-394],[-500,-360],[-418,-360]],stop:[-568.5,z],side:1,existingWall:true,existingSurface:true,startFromRoad:true,dumpsterPosition:{x:-564.15,z,angle:-Math.PI/2},roads:['hospital side access','rear hospital turnaround']}))
 ,...REAL_ESTATE_ALLEYS, STORE_PICKUP
];
