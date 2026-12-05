import { Matrix3, MathUtils, Vector3 } from "three";

const {smoothstep}=MathUtils;
const band=(x,start,rise,fall,end)=>smoothstep(x,start,rise)*(1-smoothstep(x,fall,end));

/** Move only the native face surface. Rest-pose makeup coordinates stay anchored to their original vertices. */
export function refitOptionTwoLikeness(mesh) {
 const geometry=mesh.geometry;
 const raw=geometry.attributes.position, surface=geometry.attributes.profileRestFace;
 if(!surface||geometry.userData.optionTwoLikeness)return false;

 const originalNormal=geometry.attributes.normal?.clone();
 const position=new Vector3(), base=new Vector3(), delta=new Vector3();
 const dX=new Vector3(), dY=new Vector3(), dZ=new Vector3(), matrix=new Matrix3();
 const changed=new Set();

 for(let vertex=0;vertex<raw.count;vertex++){
  const x=surface.getX(vertex), y=surface.getY(vertex), z=surface.getZ(vertex);
  const width=Math.abs(x);
  const cheek=band(y,1.542,1.576,1.625,1.654)
   *band(width,.021,.051,.081,.100)*smoothstep(z,.043,.092);
  const lowerJaw=band(y,1.545,1.566,1.586,1.609)
   *band(width,.036,.057,.071,.091)*band(z,.021,.051,.103,.133);
  const alar=band(y,1.630,1.640,1.651,1.665)
   *band(width,.004,.012,.026,.036)*smoothstep(z,.100,.132);
  const dorsum=band(y,1.647,1.658,1.673,1.683)
   *(1-smoothstep(width,.008,.024))*smoothstep(z,.118,.142);
  const tip=band(y,1.632,1.640,1.648,1.661)
   *(1-smoothstep(width,.009,.024))*smoothstep(z,.138,.152);
  const lip=band(y,1.596,1.604,1.610,1.619)
   *band(width,.010,.021,.028,.044)*smoothstep(z,.101,.121);
  const chin=band(y,1.555,1.568,1.578,1.592)
   *(1-smoothstep(width,.012,.039))*smoothstep(z,.100,.121);
  delta.set(Math.sign(x)*(.0048*cheek+.0017*lowerJaw+.0018*alar+.0015*lip),
   -.00065*tip+.00037*lip,.0012*cheek+.0017*dorsum-.00075*tip+.0009*chin);
  if(delta.lengthSq()<.00012**2)continue;

  // Convert a rest-world correction through the native blended bone transform.
  position.fromBufferAttribute(raw,vertex);
  mesh.applyBoneTransform(vertex,base.copy(position)).applyMatrix4(mesh.matrixWorld);
  mesh.applyBoneTransform(vertex,dX.copy(position).setX(position.x+1)).applyMatrix4(mesh.matrixWorld).sub(base);
  mesh.applyBoneTransform(vertex,dY.copy(position).setY(position.y+1)).applyMatrix4(mesh.matrixWorld).sub(base);
  mesh.applyBoneTransform(vertex,dZ.copy(position).setZ(position.z+1)).applyMatrix4(mesh.matrixWorld).sub(base);
  matrix.set(dX.x,dY.x,dZ.x,dX.y,dY.y,dZ.y,dX.z,dY.z,dZ.z);
  if(Math.abs(matrix.determinant())<1e-12)continue;
  position.add(delta.applyMatrix3(matrix.invert()));
  raw.setXYZ(vertex,position.x,position.y,position.z);
  changed.add(vertex);
 }

 if(!changed.size)return false;
 raw.needsUpdate=true;
 if(originalNormal){
  geometry.computeVertexNormals();
  const normals=geometry.attributes.normal;
  const fitted=new Vector3(), original=new Vector3();
  for(let vertex=0;vertex<normals.count;vertex++){
   original.fromBufferAttribute(originalNormal,vertex);
   if(changed.has(vertex))original.lerp(fitted.fromBufferAttribute(normals,vertex),.44).normalize();
   normals.setXYZ(vertex,original.x,original.y,original.z);
  }
  normals.needsUpdate=true;
 }
 geometry.computeBoundingBox();
 geometry.computeBoundingSphere();
 geometry.userData.optionTwoLikeness=true;
 return true;
}
