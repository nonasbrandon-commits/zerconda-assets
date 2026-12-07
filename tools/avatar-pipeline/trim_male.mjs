import {NodeIO} from '@gltf-transform/core';import {ALL_EXTENSIONS} from '@gltf-transform/extensions';import {MeshoptDecoder,MeshoptEncoder} from 'meshoptimizer';import {prune} from '@gltf-transform/functions';
await MeshoptDecoder.ready;await MeshoptEncoder.ready;
const io=new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({'meshopt.decoder':MeshoptDecoder,'meshopt.encoder':MeshoptEncoder});
const d=await io.read(process.argv[2]);const drop=/^option742_(beard_|hair_(crop|curls|original|coils)$)/;
for(const n of d.getRoot().listNodes())if(drop.test(n.getName())){console.log('drop',n.getName());n.dispose();}
await d.transform(prune());await io.write(process.argv[3],d);
