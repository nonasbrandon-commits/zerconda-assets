import {MathUtils, Vector3} from 'three';

const jointsPerVertex = 4;
const centerStations = [.040, .185, .34, .49, .65, .82, .96, 1.025];

function percentile(sortedValues, fraction) {
 return sortedValues[Math.floor((sortedValues.length - 1) * fraction)];
}

function axisProfile(samples) {
 let previous = { center: 0, radius: .045 };
 return samples.map(values => {
  if (values.length) {
   values.sort((a, b) => a - b);
   const low = percentile(values, .06);
   const high = percentile(values, .94);
   previous = { center: (low + high) * .5, radius: (high - low) * .5 };
  }
  return previous;
 });
}

function sampleAt(stations, fraction, key) {
 const end = centerStations.findIndex(value => value > fraction);
 if (end === 0) return stations[0][key];
 if (end < 0) return stations.at(-1)[key];
 const begin = end - 1;
 const blend = MathUtils.smoothstep(fraction, centerStations[begin], centerStations[end]);
 return MathUtils.lerp(stations[begin][key], stations[end][key], blend);
}

function garmentScale(stations, along, ankleRatio, roomyCalf, roomyAnkle, length) {
 const reference = Math.max(stations[2].radius, stations[3].radius);
 const radius = sampleAt(stations, along, 'radius');
 const taper = MathUtils.smoothstep(along, .30, 1.005);
 const sourceLimit = reference * MathUtils.lerp(.94, ankleRatio, taper);
 // Compare with the reference calf proportions, including denim ease. The
 // visible shoe shaft supplies its own additional allowance below.
 const kneeEase = MathUtils.lerp(.92, 1, MathUtils.smoothstep(along, -.02, .30));
 const referenceLimit = length * kneeEase * MathUtils.lerp(roomyCalf, roomyAnkle, MathUtils.smoothstep(along, .25, .93));
 const limit = Math.min(sourceLimit, referenceLimit);
 const scale = MathUtils.clamp(limit / Math.max(.025, radius), .66, 1);
 return MathUtils.lerp(1, scale, MathUtils.smoothstep(along, -.08, .145));
}

function collectShoeCollars(body, target, sides) {
 const bodyBindFromRoot = body.bindMatrix.clone().invert();
 const boneByName = new Map(body.skeleton.bones.map((bone,index)=>[bone.name,index]));
 const point = new Vector3(), weighted = new Vector3(), offset = new Vector3();
 const channels = ['getX', 'getY', 'getZ', 'getW'];
 body.parent?.traverse(shoe => {
  if (!shoe.visible || !shoe.isSkinnedMesh || !/^(option742_shoes|Uploaded Wardrobe shoes)$/i.test(shoe.name)) return;
  const { position, skinIndex, skinWeight } = shoe.geometry.attributes;
  if (!position || !skinIndex || !skinWeight) return;
  const matches = shoe.skeleton.bones.map((bone,index) => {
   const targetIndex = boneByName.get(bone.name);
   if (targetIndex === undefined) return null;
   const role = target.boneRoles[targetIndex];
   const bind = bodyBindFromRoot.clone().multiply(body.skeleton.boneInverses[targetIndex].clone().invert())
    .multiply(shoe.skeleton.boneInverses[index]).multiply(shoe.bindMatrix);
   return { role, bind };
  });
  for (let vertex = 0; vertex < position.count; vertex++) {
   let total = 0, strongest = 0, sourceSide = '';
   point.set(0,0,0);
   for (const channel of channels) {
    const match = matches[skinIndex[channel](vertex)];
    const weight = skinWeight[channel](vertex);
    if (!match || weight <= 0) continue;
    weighted.fromBufferAttribute(position, vertex).applyMatrix4(match.bind);
    point.addScaledVector(weighted, weight);
    total += weight;
    if (weight > strongest) {
     strongest = weight;
     sourceSide = match.role[0];
    }
   }
   if (total < .5) continue;
   const side = sides.find(candidate => candidate.key === sourceSide);
   if (!side) continue;
   const { segment } = side;
   offset.copy(point).divideScalar(total).sub(segment.first);
   const along = offset.dot(segment.axis) / segment.length;
   // Below the ankle the toe belongs outside the trouser opening.
   if (along < .54 || along > 1.010) continue;
   side.shoes.push({ along, front: offset.dot(segment.front), lateral: offset.dot(segment.other) });
  }
 });
}

function collectClassicShoeCollars(body, target, sides) {
 if (body.material?.name !== 'm025_body') return;
 const {position, skinIndex, skinWeight}=body.geometry.attributes;
 const point=new Vector3();
 const channels=['getX','getY','getZ','getW'];
 for (const side of sides) {
  side.classicHem=true;
  const {segment,key}=side;
  for (let vertex=0; vertex<position.count; vertex++) {
   let shoe=0;
   for (const channel of channels) {
    const role=target.boneRoles[skinIndex[channel](vertex)];
    if (role===key+'foot'||role===key+'toe0'||role===key+'toe') shoe+=skinWeight[channel](vertex);
   }
   if (shoe < .40) continue;
   point.fromBufferAttribute(position,vertex).sub(segment.first);
   const along=point.dot(segment.axis)/segment.length;
   const front=point.dot(segment.front);
   // The upper collar is integrated with Classic's body mesh. Keep the toe
   // box and sole clear while letting the denim fall over the rear collar.
   if (along < .83 || along > 1.076 || front > segment.length*.21) continue;
   side.shoes.push({along, front, lateral:point.dot(segment.other)});
  }
 }
}

function ankleClearance(point, side, along, centerFront, centerLateral, front, lateral) {
 if ((!side.classicHem && side.shoeTop >= .85) || along < side.shoeTop - .055 || along > 1.075) return;
 const radius = Math.hypot(front, lateral);
 if (radius < .015) return;
 const frontDirection = front / radius, lateralDirection = lateral / radius;
 let clearance = 0;
 for (const shoe of side.shoes) {
  const distance = Math.abs(along - shoe.along);
  if (distance > .095) continue;
  const depth = shoe.front - centerFront, across = shoe.lateral - centerLateral;
  const reach = depth * frontDirection + across * lateralDirection;
  const alignment = reach / Math.max(.005, Math.hypot(depth, across));
  const blend = (1 - MathUtils.smoothstep(distance, .026, .095)) * MathUtils.smoothstep(alignment, .735, .945);
  clearance = Math.max(clearance, (reach + (side.classicHem ? .008 : .016) - radius) * blend);
 }
 const expansion = Math.min(side.classicHem ? .029 : .056, clearance) * MathUtils.smoothstep(along, side.shoeTop - .055, side.shoeTop + .006);
 point.addScaledVector(side.segment.front, expansion * frontDirection)
  .addScaledVector(side.segment.other, expansion * lateralDirection);
}

function fitSeat(point, target, relative) {
 relative.copy(point).sub(target.origin);
 const height = relative.dot(target.up) / target.height;
 const depth = relative.dot(target.forward);
 const across = relative.dot(target.width);
 // Ease the seat into the upper leg while preserving the original waistband,
 // fly and pocket placement. The front rise keeps its measured depth.
 const seat = MathUtils.smoothstep(height, -.46, -.15) * (1 - MathUtils.smoothstep(height, .070, .192));
 const rear = MathUtils.smoothstep(-depth / target.height, .014, .092);
 const center = 1 - MathUtils.smoothstep(Math.abs(across) / target.height, .025, .117);
 const crotch = MathUtils.smoothstep(height, -.41, -.255) * (1 - MathUtils.smoothstep(height, -.173, -.094));
 point.addScaledVector(target.width, -across * seat * (.100 + .077 * rear));
 point.addScaledVector(target.forward, -depth * seat * rear * .24);
 point.addScaledVector(target.up, -.009 * target.height * center * rear * crotch);
 // The two reverse-facing seam layers must follow the pelvis together.
 // Independent thigh rotation would otherwise fold the stitched center.
 return .97*rear*MathUtils.smoothstep(height,-.285,-.121)
  *(1-MathUtils.smoothstep(Math.abs(across)/target.height,.063,.157));
}

function holdRearSeam(indices, weights, base, pelvis, amount) {
 if (amount < .001 || pelvis === undefined) return;
 let slot = base, smallest = Infinity;
 for (let i = base; i < base + jointsPerVertex; i++) {
  if (indices[i] === pelvis) {slot=i;break;}
  if (weights[i] < smallest) {slot=i;smallest=weights[i];}
 }
 const carry = weights[slot];
 for (let i = base; i < base + jointsPerVertex; i++) weights[i] *= 1-amount;
 indices[slot] = pelvis;
 weights[slot] = amount + carry*(1-amount);
}

export function fitProfileDenimHems({ body, target, vertices, indices, weights, targetSegments }) {
 const point = new Vector3();
 const relative = new Vector3();
 const sides = ['l', 'r'].map(side => ({
  key: side, shoes: [],
  calf: target.indices.get(side + 'calf'), foot: target.indices.get(side + 'foot'),
  segment: targetSegments.get(side + 'calf'), vertices: [],
  front: centerStations.map(() => []), lateral: centerStations.map(() => []),
 }));
 if (sides.some(side => !side.segment)) return;
 collectShoeCollars(body, target, sides);
 collectClassicShoeCollars(body, target, sides);
 const pelvis=target.indices.get('pelvis');
 for (const side of sides) side.shoeTop = Math.min(...side.shoes.map(shoe => shoe.along));
 for (let at = 0; at < vertices.length; at += 3) {
  const base = at / 3 * jointsPerVertex;
  const sideWeights = [0,0];
  for (let slot = base; slot < base + jointsPerVertex; slot++) {
   const joint = indices[slot];
   for (let side = 0; side < sides.length; side++) {
    if (joint === sides[side].calf || joint === sides[side].foot) sideWeights[side] += weights[slot];
   }
  }
  point.fromArray(vertices, at);
  const side = sides[sideWeights[0] > sideWeights[1] ? 0 : 1];
  if (Math.max(...sideWeights) < .51) {
   const hold=fitSeat(point,target,relative);
   holdRearSeam(indices,weights,base,pelvis,hold);
   point.toArray(vertices, at);
   continue;
  }
  const {segment} = side;
  relative.copy(point).sub(segment.first);
  const along = relative.dot(segment.axis) / segment.length;
  if (along < -.08) continue;
  const front = relative.dot(segment.front);
  const across = relative.dot(segment.other);
  side.vertices.push({at, along, front, across});
  for (let row = 0; row < centerStations.length; row++) {
   if (Math.abs(along - centerStations[row]) >= .070) continue;
   side.front[row].push(front);
   side.lateral[row].push(across);
  }
 }
 for (const side of sides) {
  const frontProfile = axisProfile(side.front);
  const lateralProfile = axisProfile(side.lateral);
  const {segment} = side;
  for (const {at, along, front, across} of side.vertices) {
   const taper = MathUtils.smoothstep(along, .26, .99);
   const centerFront = sampleAt(frontProfile, along, 'center');
   const centerLateral = sampleAt(lateralProfile, along, 'center');
   const frontScale = garmentScale(frontProfile, along, .69, .184, .139, segment.length);
   const lateralScale = garmentScale(lateralProfile, along, .77, .174, .132, segment.length);
   const tailoredFront = (front - centerFront) * frontScale;
   const tailoredLateral = (across - centerLateral) * lateralScale;
   point.fromArray(vertices, at);
   point.addScaledVector(segment.front, tailoredFront - front + centerFront);
   point.addScaledVector(segment.other, tailoredLateral - across + centerLateral);
   ankleClearance(point, side, along, centerFront, centerLateral, tailoredFront, tailoredLateral);
   // Lift the lowest folds slightly. Keep a small break over the actual shoe
   // collar and allow the original folds above the ankle to drape normally.
   const hemDrop=side.classicHem ? .062 : -.011;
   point.addScaledVector(segment.axis, hemDrop * segment.length * MathUtils.smoothstep(along, .82, 1.019));
   point.toArray(vertices, at);
   const base = at / 3 * jointsPerVertex;
   let foot = -1, calf = -1;
   for (let slot = base; slot < base + jointsPerVertex; slot++) {
    if (indices[slot] === side.foot && weights[slot] > 0) foot = slot;
    if (indices[slot] === side.calf && weights[slot] > 0) calf = slot;
   }
   if (foot >= 0 && calf >= 0) {
    const hinge = weights[foot] * .70 * taper;
    weights[foot] -= hinge;
    weights[calf] += hinge;
   }
  }
 }
}
