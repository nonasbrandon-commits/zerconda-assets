import {NodeIO} from '@gltf-transform/core';
import {ALL_EXTENSIONS} from '@gltf-transform/extensions';
import {MeshoptDecoder} from 'meshoptimizer';
import {dequantize} from '@gltf-transform/functions';
import fs from 'fs';
await MeshoptDecoder.ready;
const io=new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({'meshopt.decoder':MeshoptDecoder});
const d=await io.read(process.argv[2]);await d.transform(dequantize());
const out={};
for(const node of d.getRoot().listNodes()){const m=node.getMesh();if(!m)continue;const p=m.listPrimitives()[0];
 if(node.getName()==='Body'){out.pos=Array.from(p.getAttribute('POSITION').getArray());out.uv=Array.from(p.getAttribute('TEXCOORD_0').getArray());out.index=Array.from(p.getIndices().getArray());}
 if(node.getName().startsWith('zm_strands_')){out[node.getName()]=[...new Set(p.getAttribute('_ROOT').getArray())];}
}
fs.writeFileSync(process.argv[3],JSON.stringify(out));
