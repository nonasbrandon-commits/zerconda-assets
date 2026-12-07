import { NodeIO } from '@gltf-transform/core';
import { ALL_EXTENSIONS } from '@gltf-transform/extensions';
import { MeshoptDecoder } from 'meshoptimizer';
import { dequantize } from '@gltf-transform/functions';
import sharp from 'sharp';
await MeshoptDecoder.ready;
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({'meshopt.decoder': MeshoptDecoder});
const doc = await io.read(process.argv[2]);
await doc.transform(dequantize());
for (const ext of doc.getRoot().listExtensionsUsed()) if (/meshopt|quantization|webp/.test(ext.extensionName)) ext.dispose();
for (const t of doc.getRoot().listTextures()) { if (t.getMimeType()==='image/webp') { t.setImage(await sharp(Buffer.from(t.getImage())).png().toBuffer()); t.setMimeType('image/png'); t.setURI((t.getURI()||t.getName()||'tex').replace(/\.webp$/,'')+'.png'); } }
await io.write(process.argv[3], doc);
for (const n of doc.getRoot().listNodes()) console.log(n.getName(), n.getTranslation(), n.getRotation(), n.getScale(), !!n.getMesh());
