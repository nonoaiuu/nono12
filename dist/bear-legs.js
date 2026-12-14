const { lerp, smoothstep } = THREE.MathUtils;

function placeJoint(joint, worldPosition) {
  joint.position.copy(joint.parent.worldToLocal(worldPosition.clone()));
  joint.updateWorldMatrix(false, true);
}

export function rebindBearLegs(mesh, model, groups, height, floor) {
  const { skeleton, geometry } = mesh;
  const { skinIndex, skinWeight } = geometry.attributes;
  const torso = skeleton.bones.findIndex(({ name }) => name === "Hip");
  const positionOf = (joint) => joint.getWorldPosition(new THREE.Vector3());
  const legs = ["L_", "R_"].map((side) => {
    const joint = (name) => model.getObjectByName(side + name);
    const thigh = joint("Thigh"),
      knee = joint("Calf"),
      foot = joint("Foot");
    const oldThigh = positionOf(thigh);
    const oldKnee = positionOf(knee);
    const ankle = positionOf(foot);
    const root = oldThigh.clone().lerp(ankle, 0.28);
    root.y = floor + height * 0.098;
    const lowKnee = oldKnee.clone().lerp(ankle, 0.38);
    // Keep a usable shank below the knee even on 一二's higher ankle.
    lowKnee.y = lerp(root.y, ankle.y, 0.52);
    return { side, thigh, knee, foot, root, lowKnee, ankle, joint };
  });

  const bindPalette = skeleton.bones.map((bone, index) =>
    bone.matrixWorld.clone().multiply(skeleton.boneInverses[index]),
  );
  for (const { thigh, knee, foot, root, lowKnee, ankle, joint } of legs) {
    placeJoint(thigh, root);
    placeJoint(knee, lowKnee);
    placeJoint(foot, ankle);
    placeJoint(joint("ThighTwist02"), root.clone().lerp(lowKnee, 0.52));
    placeJoint(joint("CalfTwist02"), lowKnee.clone().lerp(ankle, 0.43));
  }
  for (const [index, bone] of skeleton.bones.entries()) {
    // Rebase each inverse bind matrix so relocating a pivot does not move the
    // visible mesh, UV seams, or toes in the neutral pose.
    skeleton.boneInverses[index]
      .copy(bone.matrixWorld)
      .invert()
      .multiply(bindPalette[index]);
  }

  const sideByBone = skeleton.bones.map(({ name }) => {
    if (!/^(L_|R_)(Thigh|Calf|Foot|ToeBase)/.test(name)) return -1;
    return name.startsWith("L_") ? 0 : 1;
  });
  const point = new THREE.Vector3();
  const weights = new Float32Array(skeleton.bones.length);
  const strengths = [0, 0];
  for (const group of groups) {
    const index = group[0];
    const offset = index * 4;
    let hasLeg = false;
    for (let j = 0; j < 4; j++) {
      if (
        sideByBone[skinIndex.array[offset + j]] !== -1 &&
        skinWeight.array[offset + j] > 0
      ) {
        hasLeg = true;
        break;
      }
    }
    if (!hasLeg) continue;

    mesh.boneTransform(index, point).applyMatrix4(mesh.matrixWorld);
    for (const [side, { ankle }] of legs.entries()) {
      const across = (side ? -point.x : point.x) / height;
      const footHeight = (ankle.y - floor) / height;
      const y = (point.y - floor) / height;
      const foreAft = Math.abs(point.z - ankle.z) / height;
      strengths[side] =
        (1 - smoothstep(y, footHeight + 0.012, 0.147)) *
        smoothstep(across, 0.018, 0.061) *
        (1 - smoothstep(foreAft, 0.074, 0.143));
    }

    weights.fill(0);
    let transferred = 0;
    for (let j = 0; j < 4; j++) {
      const bone = skinIndex.array[offset + j],
        weight = skinWeight.array[offset + j];
      const side = sideByBone[bone];
      const local = side === -1 ? weight : weight * strengths[side];
      weights[bone] += local;
      transferred += weight - local;
    }
    if (transferred < 1e-6) continue;
    weights[torso] += transferred;
    const best = Array.from(weights, (weight, bone) => [bone, weight])
      .sort((a, b) => b[1] - a[1])
      .slice(0, 4);
    const total = best.reduce((sum, [, weight]) => sum + weight, 0);
    const bones = best.map(([bone]) => bone);
    const normalized = best.map(([, weight]) => weight / total);
    for (const vertex of group) {
      skinIndex.setXYZW(vertex, ...bones);
      skinWeight.setXYZW(vertex, ...normalized);
    }
  }
}
