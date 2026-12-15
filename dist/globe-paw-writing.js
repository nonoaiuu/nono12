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

  // Festive Red-and-White Candy Cane Striped Material (unlocked from gift box!)
  const caneCanvas = document.createElement("canvas");
  caneCanvas.width = 128;
  caneCanvas.height = 256;
  const cc = caneCanvas.getContext("2d");
  cc.fillStyle = "#fff9f5";
  cc.fillRect(0, 0, 128, 256);
  cc.fillStyle = "#d91e36";
  for (let y = -128; y < 384; y += 44) {
    cc.beginPath();
    cc.moveTo(0, y);
    cc.lineTo(128, y + 64);
    cc.lineTo(128, y + 84);
    cc.lineTo(0, y + 20);
    cc.closePath();
    cc.fill();
  }
  const caneTex = new THREE.CanvasTexture(caneCanvas);
  caneTex.encoding = THREE.sRGBEncoding;
  caneTex.wrapS = caneTex.wrapT = THREE.RepeatWrapping;
  caneTex.repeat.set(1, 2.2);
  const candyCaneMat = new THREE.MeshPhysicalMaterial({
    map: caneTex,
    roughness: 0.22,
    metalness: 0.04,
    clearcoat: 0.9,
    clearcoatRoughness: 0.12,
  });
  const candyNibMat = finish(0xfff4f6, 0.35);
  const candyGoldMat = finish(0xf0c264, 0.25, 0.65);

  function tube(material, radius, length, start) {
    const part = new THREE.Mesh(
      new THREE.CylinderGeometry(radius, radius, length, 20),
      material,
    );
    part.position.y = start + length / 2;
    pen.add(part);
    return part;
  }
  const handlePart = tube(wood, 0.019, 0.11, -0.024);
  const collarPart = tube(brass, 0.02, 0.008, 0.076);
  const stages = [0.015, 0.011, 0.0075].map((radius, i) => ({
    part: tube(i === 1 ? brass : steel, radius, 1, 0),
    ring: tube(brass, radius + 0.001, 0.006, 0),
    origMat: i === 1 ? brass : steel,
  }));
  const nib = new THREE.Mesh(new THREE.SphereGeometry(1, 18, 12), sponge);
  nib.scale.set(0.011, 0.015, 0.011);
  pen.add(nib);

  // Curved 3D Candy-Cane J-Hook & Golden Bow at the base of the wand (shown in candy-cane mode!)
  const caneHook = new THREE.Group();
  caneHook.visible = false;
  pen.add(caneHook);
  const hookArc = new THREE.Mesh(
    new THREE.TorusGeometry(0.036, 0.016, 12, 24, Math.PI),
    candyCaneMat,
  );
  hookArc.position.set(0.036, -0.024, 0);
  hookArc.rotation.z = Math.PI;
  caneHook.add(hookArc);
  const hookTip = new THREE.Mesh(new THREE.SphereGeometry(0.016, 12, 10), candyCaneMat);
  hookTip.position.set(0.072, -0.024, 0);
  caneHook.add(hookTip);
  const bowRing = new THREE.Mesh(new THREE.TorusGeometry(0.024, 0.006, 8, 18), candyGoldMat);
  bowRing.position.set(0, 0.055, 0);
  bowRing.rotation.x = Math.PI / 2;
  caneHook.add(bowRing);

  const axis = new THREE.Vector3();
  const up = new THREE.Vector3(0, 1, 0);
  return {
    hide() {
      pen.visible = false;
    },
    setCandyCane(enabled) {
      handlePart.material = enabled ? candyCaneMat : wood;
      collarPart.material = enabled ? candyGoldMat : brass;
      stages.forEach((s) => {
        s.part.material = enabled ? candyCaneMat : s.origMat;
        s.ring.material = enabled ? candyGoldMat : brass;
      });
      nib.material = enabled ? candyNibMat : sponge;
      caneHook.visible = !!enabled;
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

  // ✨ Glowing Starlight Nib Halo + Trailing Fairy-Dust Shimmer Particles (流光笔尖特效!)
  const nibGlowTex = (() => {
    const c = document.createElement("canvas");
    c.width = 128; c.height = 128;
    const g = c.getContext("2d");
    const rad = g.createRadialGradient(64, 64, 2, 64, 64, 62);
    rad.addColorStop(0.0, "rgba(255, 255, 248, 1.0)");
    rad.addColorStop(0.22, "rgba(255, 234, 168, 0.92)");
    rad.addColorStop(0.55, "rgba(155, 232, 255, 0.42)");
    rad.addColorStop(1.0, "rgba(140, 210, 255, 0.0)");
    g.fillStyle = rad;
    g.fillRect(0, 0, 128, 128);
    // Crisp 4-point star flare inside the nib glow!
    g.fillStyle = "rgba(255, 255, 255, 0.92)";
    g.beginPath();
    g.moveTo(64, 14); g.lineTo(68, 60); g.lineTo(114, 64); g.lineTo(68, 68);
    g.lineTo(64, 114); g.lineTo(60, 68); g.lineTo(14, 64); g.lineTo(60, 60);
    g.closePath();
    g.fill();
    return new THREE.CanvasTexture(c);
  })();
  const nibHaloMat = new THREE.SpriteMaterial({
    map: nibGlowTex,
    transparent: true,
    opacity: 0.0,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    toneMapped: false,
  });
  const nibHalo = new THREE.Sprite(nibHaloMat);
  nibHalo.scale.setScalar(0.32);
  nibHalo.renderOrder = 15;
  nibHalo.visible = false;
  globe.add(nibHalo);

  const TRAIL_MAX = 72;
  const trailPos = new Float32Array(TRAIL_MAX * 3);
  const trailVel = new Float32Array(TRAIL_MAX * 3);
  const trailLife = new Float32Array(TRAIL_MAX);
  const trailMaxLife = new Float32Array(TRAIL_MAX);
  let trailCursor = 0;
  let trailEmitAcc = 0;
  let trailClock = 0;
  const trailGeo = new THREE.BufferGeometry();
  trailGeo.setAttribute("position", new THREE.BufferAttribute(trailPos, 3));
  const trailMat = new THREE.PointsMaterial({
    map: nibGlowTex,
    color: 0xffe8a8,
    size: 0.14,
    transparent: true,
    opacity: 0.92,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    toneMapped: false,
  });
  const trailPoints = new THREE.Points(trailGeo, trailMat);
  trailPoints.frustumCulled = false;
  trailPoints.renderOrder = 15;
  trailPoints.visible = false;
  globe.add(trailPoints);

  function updateNibShimmer(dt, activeTip) {
    trailClock += dt;
    if (activeTip) {
      nibHalo.visible = true;
      nibHalo.position.copy(contact);
      const pulse = 0.85 + 0.22 * Math.sin(trailClock * 22);
      nibHalo.scale.setScalar(0.28 * pulse);
      nibHaloMat.opacity = 0.92;
      trailEmitAcc += dt * 68;
      while (trailEmitAcc >= 1) {
        trailEmitAcc -= 1;
        const idx = trailCursor++ % TRAIL_MAX;
        const i3 = idx * 3;
        trailPos[i3] = contact.x + (Math.random() - 0.5) * 0.04;
        trailPos[i3 + 1] = contact.y + (Math.random() - 0.5) * 0.04;
        trailPos[i3 + 2] = contact.z + (Math.random() - 0.5) * 0.04;
        trailVel[i3] = (Math.random() - 0.5) * 0.18;
        trailVel[i3 + 1] = 0.06 + Math.random() * 0.22;
        trailVel[i3 + 2] = (Math.random() - 0.5) * 0.18;
        trailMaxLife[idx] = 0.45 + Math.random() * 0.55;
        trailLife[idx] = trailMaxLife[idx];
      }
    } else {
      nibHaloMat.opacity *= Math.exp(-dt * 12);
      if (nibHaloMat.opacity < 0.02) nibHalo.visible = false;
    }
    let alive = 0;
    for (let i = 0; i < TRAIL_MAX; i++) {
      if (trailLife[i] <= 0) {
        trailPos[i * 3 + 1] = -99;
        continue;
      }
      alive++;
      trailLife[i] = Math.max(0, trailLife[i] - dt);
      const i3 = i * 3;
      trailPos[i3] += trailVel[i3] * dt;
      trailPos[i3 + 1] += trailVel[i3 + 1] * dt;
      trailPos[i3 + 2] += trailVel[i3 + 2] * dt;
      trailVel[i3] *= Math.exp(-dt * 2.2);
      trailVel[i3 + 1] *= Math.exp(-dt * 1.6);
      trailVel[i3 + 2] *= Math.exp(-dt * 2.2);
    }
    trailPoints.visible = alive > 0;
    if (alive > 0) trailGeo.attributes.position.needsUpdate = true;
  }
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

  function findWalkableArcSpot(targetAngle, preferClose = true) {
    const radii = preferClose
      ? [1.64, 1.58, 1.52, 1.45, 1.37]
      : [1.56, 1.62, 1.48, 1.4, 1.32];
    const offsets = [0, -0.04, 0.04, -0.09, 0.09, -0.15, 0.15];
    for (const off of offsets) {
      const a = clamp(targetAngle + off, -0.66, 0.66);
      for (const r of radii) {
        const x = r * Math.sin(a);
        const z = r * Math.cos(a);
        if (habitat.walkable(actor, x, z, true)) {
          return { x, z, angle: a, r };
        }
      }
    }
    return null;
  }

  function findStance(stroke, preferPalm) {
    const { body, h } = actor;
    const first = stroke.samples[0].point;
    const firstAngle = clamp(Math.atan2(first.x, first.z), -0.66, 0.66);
    const open = [];
    const tryStance = (x, z, angle, tool, rank) => {
      const yaw = angle + (tool === "palm" ? 1.42 : 0.78);
      const id = x.toFixed(2) + "/" + z.toFixed(2) + "/" + tool;
      if (rejected.has(id)) return;
      open.push({ x, z, yaw, tool, rank, id });
    };

    const startLow = first.y <= floor + h * 1.08;
    // Always prioritize walking right to the START of each stroke so every stroke begins with fresh footsteps!
    const offsets = [0, -0.04, 0.04, -0.09, 0.09, -0.16, 0.16, -0.24, 0.24];
    for (const off of offsets) {
      const a = clamp(firstAngle - 0.03 + off, -0.66, 0.66);
      const radii = startLow && preferPalm
        ? [1.64, 1.59, 1.53, 1.46, 1.38]
        : [1.58, 1.52, 1.63, 1.44, 1.36];
      for (const r of radii) {
        const x = r * Math.sin(a);
        const z = r * Math.cos(a);
        if (!habitat.walkable(actor, x, z, true)) continue;
        const distToStart = Math.hypot(first.x - x, first.z - z);
        const tool = startLow && preferPalm && r >= 1.56 && Math.abs(off) <= 0.1 ? "palm" : "pen";
        const rank = (tool === "palm" ? 0 : 0.65) + distToStart * 1.4 + Math.abs(off) * 1.8;
        tryStance(x, z, firstAngle, tool, rank);
        break;
      }
    }
    open.sort((a, b) => a.rank - b.rank);
    for (const candidate of open) {
      const path = habitat.writingRoute(actor, candidate);
      if (path.length) return { candidate, path };
    }

    // Fallback: stand where we are and extend pen only if completely blocked.
    const x = body.position.x,
      z = body.position.z;
    return {
      candidate: {
        x,
        z,
        yaw: Math.atan2(first.x - x, first.z - z) + 0.62,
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
      distance < (stand.tool === "palm" ? 0.065 : 0.12) &&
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
      const nextStroke = strokes[strokeIndex];
      if (nextStroke) {
        contact.lerp(nextStroke.samples[0].point, 1 - Math.exp(-dt * 8.5));
      }
      if (released >= 0.26) {
        if (strokeIndex === strokes.length) stop("done");
        else {
          // Always re-plan & walk to each new stroke's starting position!
          stand = null;
          state = "walking";
        }
      }
    } else if (active) {
      if (!stand) plan();
      if (state === "walking") travel(dt);
    }

    const liftingBridge =
      stable && state === "lifting" && strokeIndex < strokes.length;
    const writing =
      stable && (["reaching", "palm", "pen"].includes(state) || liftingBridge);
    pose.brace = lerp(pose.brace, writing ? 1 : 0, 1 - Math.exp(-dt * 6.2));
    pose.palmLean = lerp(
      pose.palmLean,
      writing && stand?.tool === "palm" ? pose.brace : 0,
      1 - Math.exp(-dt * 7.0),
    );
    pose.focus = lerp(
      pose.focus,
      writing || state === "lifting" ? 1 : 0,
      1 - Math.exp(-dt * 5.8),
    );
    retracting = !writing;
  }

  function moveHand(dt, tool) {
    normal.copy(contact).sub(center).normalize();
    const rig = actor.rig.writingHand;
    if (tool === "palm") {
      handGoal.copy(contact).addScaledVector(normal, -0.08 * (1 - armLift));
    } else {
      // Aim the entire arm dynamically toward the active stroke contact point!
      // The telescoping pen only bridges the remaining gap when out of bare-arm reach.
      globe.worldToLocal(rig.shoulder.getWorldPosition(shoulder));
      hover.copy(contact).sub(shoulder);
      const dist = hover.length();
      if (dist > 0.001) {
        const armReach = Math.min(dist - 0.09, rig.reach * 0.9);
        handGoal.copy(shoulder).addScaledVector(hover.divideScalar(dist), Math.max(0.08, armReach));
      } else {
        handGoal.copy(shoulder).addScaledVector(normal, rig.reach * 0.68);
      }
      if (handGoal.distanceTo(contact) < 0.1)
        handGoal.addScaledVector(normal, -0.05);
    }
    if (armLift < 0.12) handSmooth.copy(handGoal);
    handSmooth.lerp(
      handGoal,
      1 - Math.exp(-dt * (tool === "palm" ? 16 : 11.5)),
    );
    globe.localToWorld(worldContact.copy(handSmooth));
    worldNormal.copy(normal).transformDirection(globe.matrixWorld);
    globe.worldToLocal(
      grip.copy(rig.pose(worldContact, worldNormal, armLift, tool === "palm")),
    );
    if (tool === "pen" && extension > 0.015)
      return pen.aim(grip, contact, extension);
    pen.hide();
    return tool === "palm" && grip.distanceTo(contact) < 0.055;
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
    // Continuously walk & step legs along the curved glass arc while drawing!
    // Dynamically use bare paw when reachable; smoothly extend pen ONLY for high/out-of-reach points.
    const contactAngle = clamp(Math.atan2(contact.x, contact.z), -0.66, 0.66);
    const handRig = actor.rig.writingHand;
    globe.worldToLocal(handRig.shoulder.getWorldPosition(shoulder));
    const shoulderDist = shoulder.distanceTo(contact);
    const tooHigh = contact.y > floor + actor.h * 1.06;
    const curTool = stand?.tool || "palm";
    const needPen =
      tooHigh ||
      (curTool === "pen"
        ? shoulderDist > handRig.reach + 0.12
        : shoulderDist > handRig.reach + 0.19);
    const nextTool = needPen ? "pen" : "palm";
    if (stand) {
      stand.tool = nextTool;
      state = nextTool;
      const spot = findWalkableArcSpot(contactAngle - 0.03, nextTool === "palm");
      if (spot) {
        stand.x = spot.x;
        stand.z = spot.z;
        stand.yaw = contactAngle + (nextTool === "palm" ? 1.42 : 0.78);
        steer(spot, true);
      }
    }
    ink.wipe(currentUV, width, style, radius);
    return fraction >= 1;
  }

  function update(dt) {
    updateNibShimmer(dt, Boolean(actor && inkOpen && !retracting));
    if (!actor) return;
    const tool = stand?.tool || previousTool;
    const liftingBridge =
      state === "lifting" && strokeIndex < strokes.length;
    const targetArmLift = retracting ? 0 : liftingBridge ? 0.72 : 1;
    armLift = lerp(
      armLift,
      targetArmLift,
      1 - Math.exp(-dt * (retracting ? 6.5 : 8.2)),
    );
    const targetExt =
      !retracting && tool === "pen" ? (liftingBridge ? 0.62 : 1) : 0;
    extension = lerp(
      extension,
      targetExt,
      1 - Math.exp(-dt * (state === "pen" ? 11.5 : 8.5)),
    );
    if (armLift < 0.015 || !tool) {
      pen.hide();
      return;
    }
    if (retracting || liftingBridge) {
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
      if (tool === "palm" && !touches) {
        stand.tool = "pen";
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
    setCandyCane(enabled) {
      pen.setCandyCane(enabled);
    },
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
