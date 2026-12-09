// Usage: node tools/check_glb_normals.mjs assets/*.glb  -- every new model must report "bad 0" and no primitives without normals,
// otherwise lighting produces invalid pixels that the High-quality bloom smears into black areas.
import {NodeIO} from '@gltf-transform/core';import {ALL_EXTENSIONS} from '@gltf-transform/extensions';import {MeshoptDecoder} from 'meshoptimizer';
await MeshoptDecoder.ready;const io=new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({'meshopt.decoder':MeshoptDecoder});
for(const f of process.argv.slice(2)){const d=await io.read(f);let bad=0,tot=0,noN=0;for(const m of d.getRoot().listMeshes())for(const p of m.listPrimitives()){const n=p.getAttribute('NORMAL');if(!n){noN++;continue}for(let i=0;i<n.getCount();i++){const v=n.getElement(i,[]);tot++;const L=Math.hypot(...v);if(!(L>1e-4)||!Number.isFinite(L))bad++}}console.log(f.split('/').pop(),'normals',tot,'bad',bad,'prims without normals',noN)}
