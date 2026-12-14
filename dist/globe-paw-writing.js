const { clamp, lerp, smoothstep } = THREE.MathUtils;
const TAU = Math.PI * 2;

function createPen(globe) {
  const pen = new THREE.Group();
  pen.name = "Telescoping writing pen";
  pen.visible = false;
  globe.add(pen);
  const finish = (color, roughness, metalness = 0) =>
    new THREE.MeshStandardMaterial({
      color: new THREE.Color(color).convertSRGBToLinear(),
      roughness,
      metalness,
    });
  const wood = finish(0x8c543d, 0.52);
  const brass = finish(0xd5a04f, 0.36, 0.28);
  const steel = finish(0xe4cfa6, 0.33, 0.35);
  const sponge = finish(0xc3ecf7, 0.8);
  function tube(material, radius, length, start) {
    const part = new THREE.Mesh(
      new THREE.CylinderGeometry(radius, radius, length, 20),
      material,
    );
    part.position.y = start + length / 2;
    pen.add(part);
    return part;
  }
  tube(wood, 0.019, 0.11, -0.024);
  tube(brass, 0.02, 0.008, 0.076);
  const stages = [0.015, 0.011, 0.0075].map((radius, i) => ({
    part: tube(i === 1 ? brass : steel, radius, 1, 0),
    ring: tube(brass, radius + 0.001, 0.006, 0),
  }));
  const nib = new THREE.Mesh(new THREE.SphereGeometry(1, 18, 12), sponge);
  nib.scale.set(0.011, 0.015, 0.011);
  pen.add(nib);
  const axis = new THREE.Vector3();
  const up = new THREE.Vector3(0, 1, 0);
  return {
    hide() {
      pen.visible = false;
    },
    aim(grip, surface, extension) {
      pen.visible = true;
      pen.position.copy(grip);
      axis.copy(surface).sub(grip);
      const distance = axis.length();
      const length = lerp(Math.min(0.128, distance), distance, extension);
      const compact = Math.min(1, length / 0.128);
      pen.scale.setScalar(compact);
      const barrelLength = length / Math.max(compact, 0.001);
      pen.quaternion.setFromUnitVectors(up, axis.normalize());
      const step = (barrelLength - 0.084 - 0.015) / stages.length;
      stages.forEach(({ part, ring }, i) => {
        part.position.y = 0.084 + (i + 0.5) * step;
        part.scale.y = step + 0.003;
        ring.position.y = 0.084 + (i + 1) * step - 0.003;
      });
      nib.position.y = barrelLength - 0.015;
      return Math.abs(length - distance) < 0.004;
    },
  };
}

export function createPawWriting(
  globe,
  center,
  radius,
  floor,
  thetaLength,
  habitat,
  ink,
) {
  const sheet = {
    left: -0.61,
    right: 0.61,
    bottom: floor + 0.21,
    top: floor + 1.62,
  };
  const shellRadius = radius * 0.9988;
  const pen = createPen(globe);
  const guide = new THREE.LineLoop(
    new THREE.BufferGeometry(),
    new THREE.LineDashedMaterial({
      color: 0xd3edff,
      transparent: true,
      opacity: 0.78,
      dashSize: 0.04,
      gapSize: 0.032,
      depthWrite: false,
    }),
  );
  const outline = [];
  function glassPoint(angle, y, r) {
    const reach = Math.sqrt(r * r - (y - center.y) ** 2);
    return new THREE.Vector3(
      Math.sin(angle) * reach,
      y,
      Math.cos(angle) * reach,
    );
  }
  for (let edge = 0; edge < 4; edge++) {
    for (let i = 0; i < 32; i++) {
      const t = i / 32;
      const a =
        edge === 0
          ? lerp(sheet.left, sheet.right, t)
          : edge === 1
            ? sheet.right
            : edge === 2
              ? lerp(sheet.right, sheet.left, t)
              : sheet.left;
      const y =
        edge === 0
          ? sheet.bottom
          : edge === 1
            ? lerp(sheet.bottom, sheet.top, t)
            : edge === 2
              ? sheet.top
              : lerp(sheet.top, sheet.bottom, t);
      outline.push(glassPoint(a, y, radius + 0.003));
    }
  }
  guide.geometry.setFromPoints(outline);
  guide.computeLineDistances();
  guide.renderOrder = 12;
  guide.visible = false;
  globe.add(guide);

  const contact = new THREE.Vector3();
  const normal = new THREE.Vector3();
  const worldContact = new THREE.Vector3();
  const worldNormal = new THREE.Vector3();
  const grip = new THREE.Vector3();
  const shoulder = new THREE.Vector3();
  const handGoal = new THREE.Vector3();
  const handSmooth = new THREE.Vector3();
  const hover = new THREE.Vector3();
  const currentUV = new THREE.Vector2();
  const pose = {
    brace: 0,
    palmLean: 0,
    target: contact,
    focus: 0,
    glassCenter: center,
    glassRadius: shellRadius,
  };
  const walkingTarget = { x: 0, z: 0, yaw: 0, tracing: false };
  let actor,
    strokes = [],
    route = [],
    stand = null,
    state = "idle";
  let strokeIndex = 0,
    sampleIndex = 0,
    clock = 0,
    duration = 0;
  let armLift = 0,
    extension = 0,
    released = 0,
    stalled = 0;
  let previousDistance = Infinity,
    inkOpen = false,
    retracting = false;
  const rejected = new Set();

  function toSurface(uv, out) {
    const theta = (1 - uv.y) * thetaLength;
    const phi = uv.x * TAU;
    return out
      .set(
        -Math.cos(phi) * Math.sin(theta),
        Math.cos(theta),
        Math.sin(phi) * Math.sin(theta),
      )
      .multiplyScalar(shellRadius)
      .add(center);
  }

  function accepts(point) {
    const p = globe.worldToLocal(hover.copy(point));
    const a = Math.atan2(p.x, p.z);
    return (
      a >= sheet.left &&
      a <= sheet.right &&
      p.y >= sheet.bottom &&
      p.y <= sheet.top
    );
  }

  function prepareStrokes(draft) {
    const result = [];
    for (const { points, width, style, radius } of draft) {
      let samples = [],
        length = 0;
      function endSegment() {
        if (samples.length)
          result.push({ samples, length, width, style, radius });
        samples = [];
        length = 0;
      }
      for (const uv of points) {
        if (!uv) {
          endSegment();
          continue;
        }
        const point = toSurface(uv, new THREE.Vector3());
        const previous = samples.at(-1);
        if (previous) {
          // The texture and the animated tip use the same UV interpolation.
          const distance = previous.point.distanceTo(point);
          if (distance < 0.0001) continue;
          const steps = Math.ceil(distance / 0.045);
          for (let i = 1; i < steps; i++) {
            const intermediate = previous.uv.clone().lerp(uv, i / steps);
            samples.push({
              uv: intermediate,
              point: toSurface(intermediate, new THREE.Vector3()),
              at: length + (distance * i) / steps,
            });
          }
          length += distance;
        }
        samples.push({ uv, point, at: length });
      }
      endSegment();
    }
    return result;
  }

  function findStance(stroke, preferPalm) {
    const { body, h, rig } = actor;
    const first = stroke.samples[0].point;
    const middle = stroke.samples[Math.floor(stroke.samples.length / 2)].point;
    let left = sheet.right,
      right = sheet.left;
    for (const { point } of stroke.samples) {
      const angle = Math.atan2(point.x, point.z);
      left = Math.min(left, angle);
      right = Math.max(right, angle);
    }
    const midpoint = (left + right) * 0.5;
    const chest = floor + h * 0.36;
    const open = [];
    const tryStance = (x, z, angle, tool, rank) => {
      const yaw = angle + (tool === "palm" ? 1.48 : 0.81);
      const id = x.toFixed(2) + "/" + z.toFixed(2) + "/" + tool;
      if (rejected.has(id)) return;
      open.push({ x, z, yaw, tool, rank, id });
    };

    if (preferPalm && stroke.length < 0.36) {
      const stanceAngle = midpoint - 0.035;
      for (const r of [1.827, 1.815, 1.795]) {
        const x = r * Math.sin(stanceAngle),
          z = r * Math.cos(stanceAngle);
        const shoulderR = r + h * 0.33;
        const sx = Math.sin(midpoint) * shoulderR,
          sz = Math.cos(midpoint) * shoulderR;
        const reach = rig.writingHand.reach + 0.019;
        if (
          habitat.walkable(actor, x, z, true) &&
          stroke.samples.every(
            ({ point }) =>
              Math.hypot(point.x - sx, point.y - chest, point.z - sz) <= reach,
          )
        )
          tryStance(x, z, midpoint, "palm", 2 - r);
      }
    }

    for (const angle of [
      midpoint,
      Math.atan2(first.x, first.z),
      midpoint - 0.15,
      midpoint + 0.15,
      -0.66,
      -0.47,
      -0.26,
      0,
      0.26,
      0.47,
      0.66,
    ]) {
      for (const r of [1.78, 1.69, 1.58, 1.45]) {
        const x = r * Math.sin(angle),
          z = r * Math.cos(angle);
        if (!habitat.walkable(actor, x, z, true)) continue;
        let span = 0;
        for (const { point } of stroke.samples)
          span = Math.max(
            span,
            Math.hypot(point.x - x, point.y - chest, point.z - z),
          );
        const steps = Math.hypot(x - body.position.x, z - body.position.z);
        tryStance(x, z, angle, "pen", 2 + span + steps * 0.48);
      }
    }
    open.sort((a, b) => a.rank - b.rank);
    for (const candidate of open) {
      const path = habitat.writingRoute(actor, candidate);
      if (path.length) return { candidate, path };
    }

    // If a temporary obstruction closes the walking lane, the pen can
    // span the distance from Bubu's current footing.
    const x = body.position.x,
      z = body.position.z;
    return {
      candidate: {
        x,
        z,
        yaw: Math.atan2(middle.x - x, middle.z - z) + 0.62,
        tool: "pen",
        id: "current",
      },
      path: [],
    };
  }

  function stop(next = "idle") {
    if (actor) {
      actor.writingStand = null;
      actor.goal = null;
    }
    if (inkOpen) ink.end();
    ink.setEditing(false);
    state = next;
    stand = null;
    inkOpen = false;
    if (next === "idle") {
      pen.hide();
      actor = null;
      strokes = [];
      armLift = extension = pose.brace = pose.palmLean = pose.focus = 0;
    }
  }

  function start(bear, draft) {
    if (!bear?.rig.writingHand) return false;
    const paths = prepareStrokes(draft);
    if (!paths.length) return false;
    actor = bear;
    strokes = paths;
    strokeIndex = sampleIndex = 0;
    ink.clear();
    ink.setEditing(true);
    state = "walking";
    stand = null;
    route = [];
    contact.copy(paths[0].samples[0].point);
    clock = duration = armLift = extension = released = 0;
    inkOpen = retracting = preferPen = false;
    previousTool = "";
    rejected.clear();
    return true;
  }

  function steer(goal, tracing) {
    walkingTarget.x = goal.x;
    walkingTarget.z = goal.z;
    walkingTarget.yaw = stand.yaw;
    walkingTarget.tracing = tracing;
    actor.writingStand = walkingTarget;
  }

  function isTracing() {
    return !["idle", "done", "stopped"].includes(state);
  }

  function plan() {
    const stroke = strokes[strokeIndex];
    const choice = findStance(stroke, !inkOpen && !preferPen);
    stand = choice.candidate;
    route = choice.path;
    if (!inkOpen) contact.copy(stroke.samples[0].point);
    if (!inkOpen) clock = 0;
    duration = clamp(0.19 + stroke.length / 0.32, 0.16, 24);
    previousDistance = Infinity;
    stalled = released = 0;
    state = "walking";
  }

  function travel(dt) {
    const body = actor.body;
    const distanceTo = (p) =>
      Math.hypot(body.position.x - p.x, body.position.z - p.z);
    if (route.length > 1 && distanceTo(route[0]) < 0.073) {
      route.shift();
      previousDistance = Infinity;
      stalled = 0;
    }
    const goal = route[0] || stand;
    const distance = distanceTo(goal);
    steer(goal, route.length <= 1);
    const yaw = Math.atan2(
      2 * body.quaternion.w * body.quaternion.y,
      1 - 2 * body.quaternion.y ** 2,
    );
    const delta = stand.yaw - yaw;
    const facing =
      Math.abs(Math.atan2(Math.sin(delta), Math.cos(delta))) < 0.22;
    const planted =
      actor.up.y > 0.96 && Math.hypot(body.velocity.x, body.velocity.z) < 0.1;
    if (
      route.length <= 1 &&
      distance < (stand.tool === "palm" ? 0.022 : 0.11) &&
      facing &&
      planted
    ) {
      state = "reaching";
      return;
    }
    if (distance < previousDistance - 0.014) {
      previousDistance = distance;
      stalled = 0;
    }
    stalled += dt;
    if (stalled > 1.8 && stand.id !== "current") {
      rejected.add(stand.id);
      // Prefer a station in actual reach over asking the bear to
      // continue pushing into a solid obstacle.
      if (rejected.size >= 3) {
        stand = {
          ...stand,
          x: body.position.x,
          z: body.position.z,
          tool: "pen",
          id: "current",
        };
        route = [];
        stalled = 0;
      } else stand = null;
    }
    if (stand?.id === "current" && stalled > 1.15 && actor.up.y > 0.94)
      state = "reaching";
  }

  function prepare(dt, stable) {
    if (!actor) return;
    const active = isTracing();
    if (active && !ink.hasMarks && (strokeIndex > 0 || inkOpen)) {
      strokeIndex = sampleIndex = clock = 0;
      inkOpen = preferPen = false;
      stand = null;
      rejected.clear();
      state = "paused";
    }
    if (active && !stable) {
      actor.writingStand = null;
      if (state !== "lifting") {
        stand = null;
        state = "paused";
      }
    } else if (active && state === "lifting") {
      released += dt;
      if (released >= 0.26) {
        if (strokeIndex === strokes.length) stop("done");
        else {
          stand = null;
          state = "walking";
        }
      }
    } else if (active) {
      if (!stand) plan();
      if (state === "walking") travel(dt);
    }

    const writing = stable && ["reaching", "palm", "pen"].includes(state);
    pose.brace = lerp(pose.brace, writing ? 1 : 0, 1 - Math.exp(-dt * 9));
    pose.palmLean = lerp(
      pose.palmLean,
      writing && stand.tool === "palm" ? pose.brace : 0,
      1 - Math.exp(-dt * 11),
    );
    pose.focus = lerp(
      pose.focus,
      writing || state === "lifting" ? 1 : 0,
      1 - Math.exp(-dt * 8),
    );
    retracting = !writing;
  }

  function moveHand(dt, tool) {
    normal.copy(contact).sub(center).normalize();
    const rig = actor.rig.writingHand;
    if (tool === "palm") {
      handGoal.copy(contact).addScaledVector(normal, -0.08 * (1 - armLift));
    } else {
      globe.worldToLocal(rig.shoulder.getWorldPosition(shoulder));
      handGoal.copy(shoulder).addScaledVector(normal, rig.reach * 0.68);
      handGoal.y += clamp((contact.y - shoulder.y) * 0.24, -0.054, 0.096);
      if (handGoal.distanceTo(contact) < 0.115)
        handGoal.addScaledVector(normal, -0.055);
    }
    if (armLift < 0.18) handSmooth.copy(handGoal);
    handSmooth.lerp(handGoal, tool === "palm" ? 1 : 1 - Math.exp(-dt * 20));
    globe.localToWorld(worldContact.copy(handSmooth));
    worldNormal.copy(normal).transformDirection(globe.matrixWorld);
    globe.worldToLocal(
      grip.copy(rig.pose(worldContact, worldNormal, armLift, tool === "palm")),
    );
    if (tool === "pen" && extension > 0.015)
      return pen.aim(grip, contact, extension);
    pen.hide();
    return tool === "palm" && grip.distanceTo(contact) < 0.027;
  }

  function canPalm(stroke) {
    const hand = actor.rig.writingHand;
    globe.worldToLocal(hand.shoulder.getWorldPosition(shoulder));
    // Check the posed shoulder against the whole stroke before making a mark.
    return stroke.samples.every(({ point }) => {
      normal.copy(point).sub(center).normalize();
      hover.copy(point).addScaledVector(normal, -hand.padLength);
      return hover.distanceTo(shoulder) < hand.armLength + 0.018;
    });
  }

  function drawStroke(stroke) {
    const { samples, length, width, style, radius } = stroke;
    const fraction = clamp(clock / duration, 0, 1);
    // Ramp the speed in and out, then track by arc length so dense
    // pointer input cannot slow one part of a handwritten stroke.
    const rampIn = 0.12;
    const rampOut = 1 - rampIn;
    const distance =
      (length *
        (fraction < rampIn
          ? fraction ** 2 / (2 * rampIn)
          : fraction > rampOut
            ? rampOut - (1 - fraction) ** 2 / (2 * rampIn)
            : fraction - rampIn / 2)) /
      rampOut;
    while (
      sampleIndex + 1 < samples.length &&
      samples[sampleIndex + 1].at <= distance
    ) {
      sampleIndex++;
      ink.wipe(samples[sampleIndex].uv, width, style, radius);
    }
    const from = samples[sampleIndex];
    const to = samples[sampleIndex + 1];
    currentUV.copy(from.uv);
    if (to) currentUV.lerp(to.uv, (distance - from.at) / (to.at - from.at));
    toSurface(currentUV, contact);
    // Shift around the pane while keeping the pen tip on the original stroke.
    if (stand.tool === "pen" && length > 0.28 && stand.id !== "current") {
      const first = samples[0].point;
      const startAngle = Math.atan2(first.x, first.z);
      const contactAngle = Math.atan2(contact.x, contact.z);
      const shift = clamp(contactAngle - startAngle, -0.32, 0.32);
      const radius = Math.hypot(stand.x, stand.z);
      const angle = Math.atan2(stand.x, stand.z) + shift;
      const target = {
        x: radius * Math.sin(angle),
        z: radius * Math.cos(angle),
      };
      if (habitat.walkable(actor, target.x, target.z, true)) {
        steer(target, true);
        walkingTarget.yaw = stand.yaw + shift * 0.4;
      }
    }
    ink.wipe(currentUV, width, style, radius);
    return fraction >= 1;
  }

  function update(dt) {
    if (!actor) return;
    const tool = stand?.tool || previousTool;
    armLift = lerp(armLift, retracting ? 0 : 1, 1 - Math.exp(-dt * 15));
    extension =
      state === "pen"
        ? 1
        : lerp(
            extension,
            !retracting && tool === "pen" ? 1 : 0,
            1 - Math.exp(-dt * 16),
          );
    if (armLift < 0.015 || !tool) {
      pen.hide();
      return;
    }
    if (retracting) {
      moveHand(dt, previousTool || tool);
      return;
    }
    previousTool = tool;
    const stroke = strokes[strokeIndex];

    if (state === "reaching") {
      const touches = moveHand(dt, tool);
      if (
        pose.brace < 0.97 ||
        armLift < 0.97 ||
        (tool === "palm" && pose.palmLean < 0.94)
      )
        return;
      if (tool === "palm" && (!touches || !canPalm(stroke))) {
        rejected.add(stand.id);
        // Keep the complete stroke for the pen if this stance cannot
        // reach each point with the real forearm.
        preferPen = true;
        stand = null;
        state = "walking";
        return;
      }
      if (!touches && tool === "pen") return;
      state = tool;
      if (!inkOpen) {
        ink.wipe(
          stroke.samples[0].uv,
          stroke.width,
          stroke.style,
          stroke.radius,
        );
        inkOpen = true;
      }
      return;
    }

    clock = Math.min(duration, clock + dt);
    const finished = drawStroke(stroke);
    moveHand(dt, tool);
    if (!finished) return;
    ink.end();
    inkOpen = false;
    sampleIndex = 0;
    clock = 0;
    strokeIndex++;
    rejected.clear();
    preferPen = false;
    released = 0;
    state = "lifting";
  }

  let previousTool = "";
  let preferPen = false;

  return {
    pose,
    start,
    stop,
    prepare,
    update,
    accepts,
    showGuide(visible) {
      guide.visible = visible;
    },
    get active() {
      return isTracing();
    },
    get actor() {
      return actor;
    },
    get state() {
      return state;
    },
    get progress() {
      if (!strokes.length) return 0;
      return Math.min(
        1,
        (strokeIndex + (duration ? clock / duration : 0)) / strokes.length,
      );
    },
  };
}
