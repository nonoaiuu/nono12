import { prepareBearSurface } from "./bear-surface.js";

const { clamp, lerp, smoothstep } = THREE.MathUtils;
const tau = Math.PI * 2;
export const walkStance = 0.58;
export const walkStride = (height) => height * 0.075;

// Match the stance speed at both ends of the swing, so the ankles don't jerk
// when a paw changes from planted to airborne.
function sampleStep(phase, out) {
  const cycle = phase % 1;
  if (cycle < walkStance) {
    out.travel = 0.5 - cycle / walkStance;
    out.lift = out.toe = 0;
    return;
  }
  const u = (cycle - walkStance) / (1 - walkStance);
  const edge = (1 - walkStance) / walkStance;
  out.travel = ease(u) - 0.5 - edge * u * (1 - u) * (1 - 2 * u);
  out.lift = Math.sin(Math.PI * u) ** 2;
  out.toe = (1 - 2 * u) * out.lift;
}
const ease = (value) => smoothstep(value, 0, 1);
export const cue = (t, start, rise, end, fall) =>
  ease((t - start) / rise) * (1 - ease((t - end) / fall));

const gestureChannels = [
  "wave",
  "catchSnow",
  "present",
  "listen",
  "bow",
  "wonder",
  "warm",
];

export function sampleGesture(name, t) {
  switch (name) {
    case "wave":
      return { wave: cue(t, 0.07, 0.37, 1.42, 0.52) };
    case "catch":
      return {
        catchSnow: cue(t, 0.02, 0.78, 1.49, 0.67),
        wonder: cue(t, 0.05, 0.43, 0.86, 0.62),
      };
    case "present":
      return {
        present: cue(t, 0.13, 0.5, 1.64, 0.58),
        bow: 0.22 * cue(t, 0.36, 0.53, 0.98, 0.6),
      };
    case "listen":
      return { listen: cue(t, 0.09, 0.48, 1.46, 0.74) };
    case "bow":
      return { bow: cue(t, 0.18, 0.51, 0.98, 0.69) };
    case "wonder":
      return { wonder: cue(t, 0.03, 0.68, 1.66, 0.75) };
    case "warm":
      return { warm: cue(t, 0.14, 0.53, 1.7, 0.69) };
    default:
      return {};
  }
}

export function fitBear(model, height, centered = false) {
  model.rotation.y = -Math.PI / 2;
  model.updateMatrixWorld(true);
  const bounds = new THREE.Box3().setFromObject(model);
  model.scale.multiplyScalar(height / (bounds.max.y - bounds.min.y));
  model.updateMatrixWorld(true);
  bounds.setFromObject(model);
  const center = bounds.getCenter(new THREE.Vector3());
  model.position.set(
    -center.x,
    -bounds.min.y - (centered ? height / 2 : 0),
    -center.z,
  );
  return model;
}

export function createBearMotion(model, height, kind, centered = false) {
  // The rig is calibrated before its pivot is attached to the scene.
  const pivot = new THREE.Group();
  const suspension = new THREE.Group();
  pivot.add(suspension);
  suspension.add(model);
  pivot.updateMatrixWorld(true);
  const floor = centered ? -height / 2 : 0;
  let mesh;
  model.traverse((object) => {
    if (object.isSkinnedMesh) mesh = object;
  });
  if (mesh) prepareBearSurface(mesh, model, height, floor);

  const rotation = new THREE.Quaternion();
  const correction = new THREE.Quaternion();
  const parentQ = new THREE.Quaternion();
  const pivotQ = new THREE.Quaternion();
  const worldPosition = new THREE.Vector3();
  const direction = new THREE.Vector3();
  const pose = new THREE.Euler(0, 0, 0, "XYZ");
  const joint = (name) => {
    const object = model.getObjectByName(name);
    return {
      object,
      rest: object.quaternion.clone(),
      axes: object.parent.getWorldQuaternion(new THREE.Quaternion()),
      inverseAxes: object.parent
        .getWorldQuaternion(new THREE.Quaternion())
        .invert(),
    };
  };
  function rotate(j, x = 0, y = 0, z = 0) {
    rotation.setFromEuler(pose.set(x, y, z));
    j.object.quaternion
      .copy(j.inverseAxes)
      .multiply(rotation)
      .multiply(j.axes)
      .multiply(j.rest);
  }
  function aim(j, child, target) {
    const origin = j.object.getWorldPosition(worldPosition);
    child.getWorldPosition(direction).sub(origin).normalize();
    desiredDirection.copy(target).sub(origin).normalize();
    rotation.setFromUnitVectors(direction, desiredDirection);
    j.object.parent.getWorldQuaternion(parentQ);
    correction.copy(parentQ).invert().multiply(rotation).multiply(parentQ);
    j.object.quaternion.premultiply(correction);
    j.object.updateWorldMatrix(false, true);
  }
  const desiredDirection = new THREE.Vector3();
  const hipJoint = joint("Hip");
  const hip = hipJoint.object;
  const hipRest = hip.position.clone();
  const hipUnits = hip.parent.getWorldScale(new THREE.Vector3()).y;
  const hipAxes = hip.parent
    .getWorldQuaternion(new THREE.Quaternion())
    .invert();
  const hipUp = new THREE.Vector3(0, 1, 0).applyQuaternion(hipAxes);
  const hipForward = new THREE.Vector3(0, 0, 1).applyQuaternion(hipAxes);
  const hipSide = new THREE.Vector3(-1, 0, 0).applyQuaternion(hipAxes);
  const waist = joint("Waist"),
    chest = joint("Spine02"),
    head = joint("Head");
  const legs = ["L_", "R_"].map((prefix, i) => {
    const thigh = joint(prefix + "Thigh"),
      shin = joint(prefix + "Calf");
    const foot = joint(prefix + "Foot");
    const a = thigh.object.getWorldPosition(new THREE.Vector3());
    const b = shin.object.getWorldPosition(new THREE.Vector3());
    const c = foot.object.getWorldPosition(new THREE.Vector3());
    const axis = c.clone().sub(a).normalize();
    const bend = b.clone().sub(a);
    bend.addScaledVector(axis, -bend.dot(axis)).normalize();
    return {
      thigh,
      shin,
      foot,
      ankleRest: c,
      footRest: foot.object.getWorldQuaternion(new THREE.Quaternion()),
      upperLength: a.distanceTo(b),
      lowerLength: b.distanceTo(c),
      upperOffset: b.clone().sub(a),
      lowerOffset: c.clone().sub(b),
      step: { travel: 0, lift: 0, toe: 0 },
      walkRotations: [
        new THREE.Quaternion(),
        new THREE.Quaternion(),
        new THREE.Quaternion(),
      ],
      bend,
      side: i ? -1 : 1,
    };
  });
  const arms = ["L_", "R_"].map((prefix, i) => ({
    arm: joint(prefix + "Upperarm"),
    elbow: joint(prefix + "Forearm"),
    paw: joint(prefix + "Hand"),
    side: i ? -1 : 1,
  }));

  // Calibrate the right paw from the GLB's weighted surface, without cropping the mesh.
  const { arm: writeShoulder, elbow: writeElbow, paw: writeWrist } = arms[1];
  const shoulderPoint = new THREE.Vector3();
  const elbowPoint = new THREE.Vector3();
  const wristPoint = new THREE.Vector3();
  const writeAxis = new THREE.Vector3();
  const writeBend = new THREE.Vector3();
  const writeNormal = new THREE.Vector3();
  const wristAim = new THREE.Quaternion();
  const wristTurn = new THREE.Quaternion();
  const writeJoints = [writeShoulder, writeElbow, writeWrist];
  const originalArm = writeJoints.map(() => new THREE.Quaternion());
  const upperReach = writeShoulder.object
    .getWorldPosition(shoulderPoint)
    .distanceTo(writeElbow.object.getWorldPosition(elbowPoint));
  const lowerReach = elbowPoint.distanceTo(
    writeWrist.object.getWorldPosition(wristPoint),
  );
  let padLength = 0;
  const padDirection = new THREE.Vector3();
  if (mesh) {
    const { position, skinIndex, skinWeight } = mesh.geometry.attributes;
    const wristIndex = mesh.skeleton.bones.indexOf(writeWrist.object);
    const samples = [];
    const sample = new THREE.Vector3();
    for (let i = 0; i < position.count; i++) {
      let weight = 0;
      for (let j = 0; j < 4; j++) {
        const k = i * 4 + j;
        if (skinIndex.array[k] === wristIndex) weight += skinWeight.array[k];
      }
      if (weight < 0.42) continue;
      mesh
        .boneTransform(i, sample.fromBufferAttribute(position, i))
        .applyMatrix4(mesh.matrixWorld);
      sample.sub(wristPoint);
      if (sample.length() < height * 0.09) samples.push(sample.clone());
    }
    padDirection.copy(wristPoint).sub(elbowPoint).normalize();
    samples.sort((a, b) => b.dot(padDirection) - a.dot(padDirection));
    const front = samples[Math.floor(samples.length * 0.05)];
    if (front) {
      padDirection.copy(front).normalize();
      padLength = front.length();
    } else padLength = height * 0.039;
    writeWrist.object.getWorldQuaternion(wristAim);
    padDirection.applyQuaternion(wristAim.invert());
  }

  function poseWritingHand(target, outward, weight, palm) {
    writeJoints.forEach((joint, i) =>
      originalArm[i].copy(joint.object.quaternion),
    );
    writeShoulder.object.getWorldPosition(shoulderPoint);
    writeWrist.object.getWorldQuaternion(wristAim);
    if (palm) {
      writeAxis.copy(padDirection).applyQuaternion(wristAim);
      wristTurn.setFromUnitVectors(writeAxis, outward);
      wristAim.premultiply(wristTurn);
    }
    writeNormal.copy(padDirection).applyQuaternion(wristAim);
    wristPoint.copy(target).addScaledVector(writeNormal, -padLength);
    writeAxis.copy(wristPoint).sub(shoulderPoint);
    const length = clamp(
      writeAxis.length(),
      Math.abs(upperReach - lowerReach) + 0.002,
      upperReach + lowerReach - 0.002,
    );
    writeAxis.normalize();
    pivot.getWorldQuaternion(pivotQ);
    writeBend.set(-0.1, -0.9, 0.42).applyQuaternion(pivotQ);
    writeBend.addScaledVector(writeAxis, -writeBend.dot(writeAxis)).normalize();
    const along =
      (upperReach ** 2 + length ** 2 - lowerReach ** 2) / (2 * length);
    elbowPoint
      .copy(shoulderPoint)
      .addScaledVector(writeAxis, along)
      .addScaledVector(
        writeBend,
        Math.sqrt(Math.max(0, upperReach ** 2 - along ** 2)),
      );
    wristPoint.copy(shoulderPoint).addScaledVector(writeAxis, length);
    aim(writeShoulder, writeElbow.object, elbowPoint);
    aim(writeElbow, writeWrist.object, wristPoint);
    writeWrist.object.parent.getWorldQuaternion(wristTurn);
    writeWrist.object.quaternion.copy(wristTurn.invert().multiply(wristAim));
    writeJoints.forEach((joint, i) =>
      joint.object.quaternion.slerp(originalArm[i], 1 - weight),
    );
    writeWrist.object.getWorldQuaternion(wristAim);
    return writeWrist.object
      .getWorldPosition(wristPoint)
      .addScaledVector(
        writeNormal.copy(padDirection).applyQuaternion(wristAim),
        padLength,
      );
  }

  const ankle = new THREE.Vector3(),
    knee = new THREE.Vector3(),
    line = new THREE.Vector3();
  const contact = new THREE.Vector3(),
    reachTarget = new THREE.Vector3();
  const bendDirection = new THREE.Vector3(),
    origin = new THREE.Vector3();
  function placeLeg(leg, stride, lift, bendForward, pitch) {
    const {
      thigh,
      shin,
      foot,
      ankleRest,
      upperLength,
      lowerLength,
      bend,
      footRest,
    } = leg;
    thigh.object.getWorldPosition(origin);
    ankle.copy(ankleRest);
    ankle.y += lift;
    ankle.z += stride;
    pivot.localToWorld(ankle);
    line.copy(ankle).sub(origin);
    const length = clamp(
      line.length(),
      Math.abs(upperLength - lowerLength) + 0.0001,
      upperLength + lowerLength - 0.0001,
    );
    line.normalize();
    ankle.copy(origin).addScaledVector(line, length);
    bendDirection.copy(bend).multiplyScalar(1 - bendForward);
    bendDirection.z += bendForward;
    bendDirection
      .applyQuaternion(pivotQ)
      .addScaledVector(line, -bendDirection.dot(line))
      .normalize();
    const along =
      (upperLength ** 2 + length ** 2 - lowerLength ** 2) / (2 * length);
    knee
      .copy(origin)
      .addScaledVector(line, along)
      .addScaledVector(
        bendDirection,
        Math.sqrt(Math.max(0, upperLength ** 2 - along ** 2)),
      );
    aim(thigh, shin.object, knee);
    aim(shin, foot.object, ankle);
    orientFoot(foot, footRest, pitch);
  }

  function orientFoot(foot, footRest, pitch) {
    foot.object.parent.getWorldQuaternion(parentQ);
    rotation.setFromEuler(pose.set(pitch, 0, 0));
    foot.object.quaternion
      .copy(parentQ)
      .invert()
      .multiply(pivotQ)
      .multiply(rotation)
      .multiply(footRest);
  }

  function poseLeg(leg, travel, lift, toe, sit) {
    const { thigh, shin, foot, footRest, upperOffset, lowerOffset } = leg;
    // Both joints bend only in the character's sagittal plane. The bind pose
    // supplies the shape of the leg, including each model's different knee axis.
    const flex = lift * 0.34;
    const cos = Math.cos(flex),
      sin = Math.sin(flex);
    const y = upperOffset.y + lowerOffset.y * cos - lowerOffset.z * sin;
    const z = upperOffset.z + lowerOffset.y * sin + lowerOffset.z * cos;
    const targetZ = upperOffset.z + lowerOffset.z + travel;
    const length = Math.hypot(y, z);
    const pitch = clamp(
      Math.atan2(z, -y) - Math.asin(clamp(targetZ / length, -0.65, 0.65)),
      -0.51,
      0.51,
    );
    const seatedThigh = kind === "yier" ? 0.46 : 0.52;
    rotate(thigh, pitch - seatedThigh * sit, 0, leg.side * 0.105 * sit);
    rotate(shin, flex + 0.17 * sit);
    orientFoot(foot, footRest, 0.16 * toe - 0.58 * sit);
  }

  // Use the real skinned sole rather than an ankle point to catch ground penetration.
  const sole = [[], []];
  const point = new THREE.Vector3();
  if (mesh) {
    const points = mesh.geometry.attributes.position.count;
    for (let i = 0; i < points; i += 3) {
      mesh.boneTransform(i, point).applyMatrix4(mesh.matrixWorld);
      if (point.y < floor + height * 0.045) sole[point.x < 0 ? 1 : 0].push(i);
    }
  }
  const bodySamples = [];
  if (mesh) {
    const extrema = new Map();
    for (let i = 0; i < mesh.geometry.attributes.position.count; i += 3) {
      mesh.boneTransform(i, point).applyMatrix4(mesh.matrixWorld);
      if (point.y < floor + height * 0.2) bodySamples.push(i);
      if (i % 9 !== 0) continue;
      const y = Math.floor((point.y - floor) / (height * 0.055));
      const a = Math.floor(Math.atan2(point.z, point.x) * 3.82);
      const radius = Math.hypot(point.x, point.z);
      const key = y * 32 + a;
      if (!extrema.has(key) || extrema.get(key).radius < radius)
        extrema.set(key, { i, radius });
    }
    for (const { i } of extrema.values()) bodySamples.push(i);
  }
  function groundHeight(inverse) {
    if (pivot.parent) pivot.parent.updateWorldMatrix(true, false);
    pivot.updateMatrixWorld(true);
    let min = Infinity;
    for (const index of bodySamples) {
      mesh.boneTransform(index, point).applyMatrix4(mesh.matrixWorld);
      if (inverse) point.applyMatrix4(inverse);
      min = Math.min(min, point.y);
    }
    return min;
  }
  const footSamples = sole.map((indices) =>
    indices.filter(
      (_, i) => i % Math.max(1, Math.floor(indices.length / 96)) === 0,
    ),
  );
  const inversePivot = new THREE.Matrix4();
  function footHeights() {
    if (pivot.parent) pivot.parent.updateWorldMatrix(true, false);
    pivot.updateMatrixWorld(true);
    const inverse = inversePivot.copy(pivot.matrixWorld).invert();
    return footSamples.map((indices) => {
      let min = Infinity;
      for (const index of indices) {
        mesh
          .boneTransform(index, point)
          .applyMatrix4(mesh.matrixWorld)
          .applyMatrix4(inverse);
        min = Math.min(min, point.y - floor);
      }
      return min;
    });
  }

  const face = new THREE.Vector3(0, floor + height * 0.65, height * 0.29);
  const headFrame = head.object
    .getWorldQuaternion(new THREE.Quaternion())
    .invert();
  head.object.worldToLocal(face);
  const headBind = headFrame.clone().invert();
  const headRest = head.object.position.clone();
  const skullPoints = [];
  const skullPoint = new THREE.Vector3();
  const skullOutside = new THREE.Vector3();
  const headToRoom = new THREE.Matrix4();
  if (mesh) {
    const { position, skinIndex, skinWeight } = mesh.geometry.attributes;
    const headIndex = mesh.skeleton.bones.indexOf(head.object);
    for (let i = 0; i < position.count; i += 13) {
      let weight = 0;
      for (let j = 0; j < 4; j++) {
        const k = i * 4 + j;
        if (skinIndex.array[k] === headIndex) weight += skinWeight.array[k];
      }
      if (weight < 0.85) continue;
      mesh
        .boneTransform(i, skullPoint.fromBufferAttribute(position, i))
        .applyMatrix4(mesh.matrixWorld);
      skullPoints.push(head.object.worldToLocal(skullPoint).clone());
    }
  }
  const headLevel = new THREE.Quaternion();
  const headParent = new THREE.Quaternion();
  const headLook = new THREE.Vector3();
  const headForward = new THREE.Vector3();
  const writingOrientation = new THREE.Euler(0, 0, 0, "YXZ");
  const offset = kind === "bubu" ? 0 : 1.37;
  function sample(
    t,
    {
      phase = 0,
      walk = 0,
      stepLength = walkStride(height),
      strideDirection = 1,
      sit = 0,
      reaction = 0,
      tucked = 0,
      wave = 0,
      greeting = 0,
      catchSnow = 0,
      present = 0,
      listen = 0,
      bow = 0,
      wonder = 0,
      warm = 0,
      lookYaw = 0,
      lookPitch = 0,
      reach = 0,
      reachSide = 1,
      lean = 0,
      stretch = 0,
      heat = 0,
      writeBrace = 0,
      palmLean = 0,
      writingFocus = null,
      weather = null,
    } = {},
  ) {
    const breath = Math.sin(t * 2.6 + offset);
    const idle = (1 - reaction) * (1 - walk) * (1 - writeBrace * 0.8);
    const step = Math.cos(phase * tau);
    const warmingPaws = warm * Math.sin(t * 7.4 + offset);
    const cold = weather?.cold || 0;
    const huddle = weather?.huddle || 0;
    const peer = weather?.peer || 0;
    const tremble = cold * 0.012 * Math.sin(t * 9.2 + offset);
    const listeningSide = kind === "bubu" ? -1 : 1;
    sampleStep(phase, legs[0].step);
    sampleStep(phase + 0.5, legs[1].step);
    const weightShift = (legs[0].step.lift - legs[1].step.lift) * walk;
    suspension.position.y = 0;
    const lowering =
      height *
      (0.064 * sit + 0.005 * walk + 0.021 * reaction + 0.016 * writeBrace);
    hip.position
      .copy(hipRest)
      .addScaledVector(
        hipUp,
        (-lowering + height * 0.039 * palmLean) / hipUnits,
      )
      .addScaledVector(hipForward, (height * 0.018 * writeBrace) / hipUnits)
      .addScaledVector(hipSide, (height * 0.075 * palmLean) / hipUnits);
    rotate(
      hipJoint,
      -0.84 * sit + 0.03 * writeBrace + 0.035 * cold,
      0,
      0.039 * weightShift + 0.15 * palmLean,
    );
    rotate(
      waist,
      0.031 * walk +
        0.43 * sit +
        0.13 * tucked +
        0.13 * bow +
        0.065 * writeBrace,
      0.035 * walk * step,
      lean * 0.1 -
        0.032 * weightShift +
        0.18 * palmLean -
        peer * 0.055 * huddle +
        tremble,
    );
    rotate(
      chest,
      -0.025 * breath * idle +
        0.13 * greeting -
        0.1 * stretch +
        0.09 * bow +
        0.055 * warm +
        0.04 * writeBrace +
        0.045 * cold,
      -0.05 * walk * step,
      lean * 0.08 + 0.045 * palmLean,
    );
    rotate(
      head,
      lookPitch -
        0.3 * (weather?.up || 0) -
        0.1 * (weather?.catch || 0) +
        0.07 * cold +
        0.025 * (weather?.dust || 0) * Math.sin(t * 7 + offset) +
        0.16 * bow -
        0.22 * wonder +
        0.06 * warm +
        0.027 * breath +
        0.25 * sit +
        0.17 * tucked -
        0.12 * stretch +
        0.05 * heat -
        0.12 * writeBrace,
      lookYaw +
        (weather?.scan || 0) * 0.09 +
        peer * 0.09 * huddle +
        0.13 * idle * Math.sin(t * 0.86 + offset) * (1 - 0.48 * listen) +
        lean * 0.12,
      lean * 0.22 +
        0.16 * listeningSide * listen +
        idle * 0.08 * Math.sin(t * 1.15 + offset) -
        0.035 * step * walk,
    );
    head.object.position.copy(headRest);
    if (writingFocus?.focus > 0.001 && pivot.parent) {
      const room = pivot.parent;
      room.worldToLocal(head.object.getWorldPosition(headLook));
      headLook.sub(writingFocus.target).negate();
      headForward.set(0, 0, 1).applyQuaternion(pivot.quaternion);
      const baseYaw = Math.atan2(headForward.x, headForward.z);
      const delta = Math.atan2(headLook.x, headLook.z) - baseYaw;
      const yaw =
        baseYaw +
        clamp(Math.atan2(Math.sin(delta), Math.cos(delta)), -0.79, 0.79);
      const pitch = clamp(
        -Math.atan2(headLook.y, Math.hypot(headLook.x, headLook.z)),
        -0.33,
        0.37,
      );
      room
        .getWorldQuaternion(headLevel)
        .multiply(rotation.setFromEuler(writingOrientation.set(pitch, yaw, 0)))
        .multiply(headBind);
      head.object.parent.getWorldQuaternion(headParent);
      head.object.quaternion.slerp(
        headParent.invert().multiply(headLevel),
        writingFocus.focus,
      );
      // The writing lean shifts the cheek toward the curved pane. Keep the
      // head level and let the neck yield slightly inward near the glass.
      if (writingFocus.palmLean > 0.05) {
        head.object.updateWorldMatrix(true, false);
        headToRoom
          .copy(room.matrixWorld)
          .invert()
          .multiply(head.object.matrixWorld);
        let outside = 0;
        for (const vertex of skullPoints) {
          skullPoint
            .copy(vertex)
            .applyMatrix4(headToRoom)
            .sub(writingFocus.glassCenter);
          const excess = skullPoint.length() - writingFocus.glassRadius + 0.007;
          if (excess <= outside) continue;
          outside = excess;
          skullOutside.copy(skullPoint);
        }
        if (outside > 0) {
          const correction = Math.min(outside, 0.058);
          // Transform a displacement using two points to account for model scale.
          skullOutside.setLength(-correction).add(writingFocus.glassCenter);
          const parent = head.object.parent;
          parent.worldToLocal(room.localToWorld(skullOutside));
          parent.worldToLocal(
            room.localToWorld(worldPosition.copy(writingFocus.glassCenter)),
          );
          head.object.position.add(skullOutside.sub(worldPosition));
        }
      }
    }
    for (const { arm, elbow, paw, side } of arms) {
      const swing = side * step * walk;
      const waving = side === -1 ? wave : 0;
      const reaching = side === reachSide ? reach : 0;
      const listeningPaw = side === listeningSide ? listen : 0;
      rotate(
        arm,
        -0.14 -
          0.39 * greeting -
          0.31 * sit -
          0.42 * reaction -
          0.37 * waving -
          (side === -1 ? 0.55 * writeBrace : 0) -
          0.33 * reaching -
          0.42 * stretch -
          0.53 * catchSnow -
          0.36 * present -
          0.29 * warm -
          0.26 * cold -
          0.27 * (weather?.catch || 0) -
          0.22 * (weather?.nearFire || 0) -
          (side === -1
            ? 0.18 *
              (weather?.dust || 0) *
              (0.65 + 0.35 * Math.sin(t * 8 + offset))
            : 0) -
          0.13 * listeningPaw -
          0.17 * swing,
        side *
          (0.02 +
            0.12 * reaction +
            0.12 * reaching +
            0.11 * present +
            0.1 * warm +
            0.08 * cold),
        side *
          (-0.83 +
            0.84 * waving +
            0.39 * reaction +
            0.26 * reaching +
            0.82 * stretch +
            0.31 * catchSnow +
            0.23 * present +
            0.24 * listeningPaw +
            0.24 * cold +
            0.19 * (weather?.catch || 0) +
            0.023 * breath * idle),
      );
      rotate(
        elbow,
        -0.17 * sit -
          0.17 * greeting -
          0.24 * present -
          0.12 * warm -
          0.2 * cold -
          0.12 * (weather?.nearFire || 0) +
          0.085 * side * warmingPaws,
        side * (0.14 + 0.18 * reaction + 0.2 * reaching),
        side *
          (0.15 +
            waving * (1.02 + 0.23 * Math.sin(t * 18 + offset)) +
            0.27 * tucked +
            0.5 * reaching +
            0.37 * stretch +
            0.18 * catchSnow +
            0.2 * listeningPaw +
            0.14 * warm),
      );
      rotate(
        paw,
        0.13 * waving * Math.sin(t * 18 + offset - 0.5) -
          0.11 * catchSnow +
          0.1 * warmingPaws,
        side * -0.07 * reaching,
        side * 0.06 * waving,
      );
    }

    if (pivot.parent) pivot.parent.updateWorldMatrix(true, false);
    pivot.updateMatrixWorld(true);
    pivot.getWorldQuaternion(pivotQ);
    const posture = Math.max(sit, tucked);
    const tuckBlend = 1 - smoothstep(Math.max(walk, sit), 0.04, 0.32);
    for (const leg of legs) {
      const { thigh, shin, foot, step, walkRotations } = leg;
      const pace = walk * (1 - smoothstep(posture, 0.04, 0.64));
      poseLeg(
        leg,
        step.travel * stepLength * strideDirection * pace,
        step.lift * pace,
        step.toe * pace,
        sit,
      );
      const legLock = Math.max(
        writeBrace * (1 - smoothstep(walk, 0.03, 0.2)),
        tucked > 0.001 ? tuckBlend : 0,
      );
      if (!legLock) continue;
      const joints = [thigh, shin, foot];
      joints.forEach((joint, index) => {
        walkRotations[index].copy(joint.object.quaternion);
        rotate(joint);
      });
      placeLeg(leg, 0, height * 0.042 * tucked, tucked * 0.52, 0);
      joints.forEach((joint, index) => {
        joint.object.quaternion.slerp(walkRotations[index], 1 - legLock);
      });
    }
    if (reach > 0.001) {
      const { arm, elbow, paw } = arms[reachSide === 1 ? 0 : 1];
      reachTarget.set(
        reachSide * height * 0.366,
        floor + height * 0.346,
        height * 0.111,
      );
      pivot.localToWorld(reachTarget);
      elbow.object.getWorldPosition(contact).lerp(reachTarget, reach * 0.84);
      aim(arm, elbow.object, contact);
      paw.object.getWorldPosition(contact).lerp(reachTarget, reach);
      aim(elbow, paw.object, contact);
    }
    const planted =
      1 -
      Math.max(
        smoothstep(reaction, 0.025, 0.32),
        smoothstep(tucked, 0.02, 0.22),
      );
    if (planted > 0) {
      const soleHeight = Math.min(...footHeights());
      if (Number.isFinite(soleHeight))
        suspension.position.y =
          planted * clamp(-soleHeight, -0.048 * height, 0.032 * height);
    }
    if (sit > 0.001) {
      const ground = groundHeight(
        inversePivot.copy(pivot.matrixWorld).invert(),
      );
      if (Number.isFinite(ground)) {
        suspension.position.y += (floor - ground) * smoothstep(sit, 0, 0.15);
      }
    }
  }

  function eye(target, orientation) {
    target.copy(face);
    head.object.localToWorld(target);
    head.object.getWorldQuaternion(orientation).multiply(headFrame);
  }

  return {
    pivot,
    suspension,
    sample,
    eye,
    footHeights,
    groundHeight,
    head: head.object,
    chest: chest.object,
    writingHand: mesh
      ? {
          pose: poseWritingHand,
          reach: upperReach + lowerReach + padLength,
          armLength: upperReach + lowerReach,
          padLength,
          shoulder: writeShoulder.object,
        }
      : null,
  };
}

export function createGlobeBearMotion(rig, height, kind) {
  let age = 0,
    phase = 0,
    gait = 0,
    reaction = 0,
    tucked = 0;
  let action = Infinity,
    warming = 0,
    gesture = "",
    lookTarget = null;
  const expression = Object.fromEntries(gestureChannels.map((key) => [key, 0]));
  let lookYaw = 0,
    lookPitch = 0;
  const look = new THREE.Vector3();
  const forward = new THREE.Vector3();
  let smoothLean = 0;
  const blendedWeather = { cold: 0, huddle: 0, peer: 0, up: 0, catch: 0, dust: 0, scan: 0 };
  const yawQ = new THREE.Quaternion();
  const damp = (value, target, speed, dt) =>
    lerp(value, target, 1 - Math.exp(-speed * dt));
  return {
    act(name, target = null) {
      gesture = name;
      lookTarget = target;
      action = 0;
    },
    reset() {
      age = phase = gait = reaction = tucked = warming = 0;
      action = Infinity;
      gesture = "";
      lookTarget = null;
      lookYaw = lookPitch = 0;
      for (const key of gestureChannels) expression[key] = 0;
      rig.sample(0);
    },
    update(dt, bear, heat, fireDistance, writingPose) {
      age += dt;
      action += dt;
      const { velocity, angularVelocity } = bear.body;
      const speed = Math.hypot(velocity.x, velocity.z);
      const upright = bear.up.y;
      const turning = Math.hypot(angularVelocity.x, angularVelocity.z);
      const onFeet = smoothstep(upright, 0.84, 0.97);
      const bracing =
        (1 - smoothstep(upright, 0.45, 0.98)) * 0.67 +
        smoothstep(turning, 0.4, 3.8) * 0.33;
      reaction = damp(reaction, bracing, 9, dt);
      tucked = damp(tucked, (1 - smoothstep(upright, 0.1, 0.7)) * 0.9, 8, dt);
      gait = damp(
        gait,
        smoothstep(speed, 0.026, 0.18) *
          onFeet *
          smoothstep(bear.quiet, 0.74, 1.17),
        6.2,
        dt,
      );
      // Advance in proportion to distance covered by the body.
      const stride =
        walkStride(height) * (1 + 0.13 * smoothstep(speed, 0.23, 0.42));
      const cadence = Math.min(2.65, (speed * walkStance) / stride);
      phase = (phase + dt * cadence * smoothstep(gait, 0, 0.2)) % 1;
      yawQ.copy(bear.pivot.quaternion);
      forward.set(0, 0, 1).applyQuaternion(yawQ);
      const along = velocity.x * forward.x + velocity.z * forward.z;
      const attentive =
        onFeet *
        (1 - gait) *
        (1 - reaction * 0.65) *
        (1 - (writingPose?.brace || 0));
      const pose = sampleGesture(gesture, action);
      for (const key of gestureChannels) {
        expression[key] = damp(
          expression[key],
          (pose[key] || 0) * attentive,
          6.8,
          dt,
        );
      }
      const focus = lookTarget
        ? cue(action, 0, 0.41, 1.75, 0.7) * attentive
        : 0;
      let yaw = 0,
        pitch = 0;
      if (focus) {
        look
          .set(
            lookTarget.x - bear.pivot.position.x,
            lookTarget.y - bear.pivot.position.y - height * 0.13,
            lookTarget.z - bear.pivot.position.z,
          )
          .applyQuaternion(yawQ.invert());
        yaw = clamp(Math.atan2(look.x, look.z), -0.44, 0.44) * focus;
        pitch =
          clamp(-Math.atan2(look.y, Math.hypot(look.x, look.z)), -0.24, 0.19) *
          focus;
      }
      lookYaw = damp(lookYaw, yaw, 5.8, dt);
      lookPitch = damp(lookPitch, pitch, 5.8, dt);
      const wave = expression.wave;
      const comfort = heat * (1 - smoothstep(fireDistance, 0.75, 0.99));
      warming = damp(
        warming,
        comfort *
          onFeet *
          (1 - gait) *
          (1 - wave) *
          smoothstep(bear.quiet, 0.9, 1.5),
        2.2,
        dt,
      );
      const stretching = cue(
        (age + (kind === "bubu" ? 0 : 3.6)) % 22,
        13,
        1.1,
        14.8,
        0.85,
      );
      const writeBrace = writingPose?.brace || 0;
      const weatherFade = 1 - smoothstep(writeBrace, 0, 0.45);
      const wp = bear.weatherPose;
      if (wp && weatherFade > 0.001) {
        blendedWeather.cold = (wp.cold || 0) * weatherFade;
        blendedWeather.huddle = (wp.huddle || 0) * weatherFade;
        blendedWeather.peer = (wp.peer || 0) * weatherFade;
        blendedWeather.up = (wp.up || 0) * weatherFade;
        blendedWeather.catch = (wp.catch || 0) * weatherFade;
        blendedWeather.dust = (wp.dust || 0) * weatherFade;
        blendedWeather.scan = (wp.scan || 0) * weatherFade;
      } else {
        blendedWeather.cold = blendedWeather.huddle = blendedWeather.peer =
          blendedWeather.up = blendedWeather.catch = blendedWeather.dust = blendedWeather.scan = 0;
      }
      const targetLean = clamp(
        (velocity.x * forward.z - velocity.z * forward.x) * 0.75,
        -0.5,
        0.5,
      );
      smoothLean = damp(smoothLean, targetLean, 7.2, dt);
      rig.sample(age, {
        ...expression,
        writeBrace,
        palmLean: writingPose?.palmLean || 0,
        writingFocus: writingPose,
        weather: blendedWeather,
        lookYaw,
        lookPitch,
        warm: Math.max(expression.warm, warming * 0.65) * (1 - writeBrace),
        phase,
        walk: gait,
        sit: warming * (1 - writeBrace),
        stretch:
          stretching *
          (1 - writeBrace) *
          (1 - warming) *
          onFeet *
          (1 - gait) *
          (1 -
            Math.max(
              wave,
              expression.catchSnow,
              expression.present,
              expression.listen,
              expression.bow,
              expression.wonder,
            )) *
          smoothstep(bear.quiet, 1, 1.5),
        stepLength: stride,
        reaction,
        tucked,
        heat,
        strideDirection:
          writeBrace > 0.15 && speed > 0.025
            ? (Math.abs(along) > 0.015 ? Math.sign(along) : 1) *
              Math.max(0.7, Math.abs(along) / Math.max(0.035, speed))
            : clamp(along / Math.max(0.035, speed), -1, 1),
        greeting: wave * (kind === "bubu" ? 0.24 : 0.49) + warming * 0.28,
        lean: smoothLean,
      });
    },
  };
}
