import * as C from "./libs/cannon-es.js";

// Simulate in the moving globe's frame. Cabinet, tree and hearth are fixed to the island.
export function createHabitat(globe, floor, radius) {
  const world = new C.World({ gravity: new C.Vec3(0, -9.81, 0) });
  world.solver.iterations = 15;
  world.defaultContactMaterial.friction = 0.205;
  world.defaultContactMaterial.restitution = 0.055;
  const bears = [],
    barriers = [];
  const up = new C.Vec3(0, 1, 0);
  const force = new THREE.Vector3(),
    inverse = new THREE.Quaternion();
  function obstacle(x, z, w, h, d, angle = 0, walkBarrier = true) {
    if (walkBarrier)
      barriers.push({ x, z, w, d, c: Math.cos(angle), s: Math.sin(angle) });
    const body = new C.Body({
      mass: 0,
      shape: new C.Box(new C.Vec3(w / 2, h / 2, d / 2)),
      position: new C.Vec3(x, floor + h / 2, z),
    });
    body.quaternion.setFromAxisAngle(up, angle);
    world.addBody(body);
    return body;
  }
  const ground = obstacle(0, 0, 5, 0.2, 5, 0, false);
  ground.position.y = floor - 0.1;
  ground.material = new C.Material({ friction: 1 });
  for (let i = 0; i < 40; i++) {
    const a = (i * Math.PI) / 20;
    // The front wall follows the glass at chest height so Bubu can reach it;
    // thickened to 0.36 & raised to 2.4 to prevent high-speed tunneling.
    const wallRadius = radius + 0.14;
    obstacle(
      Math.sin(a) * wallRadius,
      Math.cos(a) * wallRadius,
      0.42,
      2.4,
      0.36,
      a,
      false,
    );
  }
  function add(pivot, kind, x, z, h, yaw) {
    const body = new C.Body({
      mass: kind === "bubu" ? 1.12 : 1,
      linearDamping: 0.32,
      angularDamping: 0.65,
      material: new C.Material({ friction: 0.205 }),
    });
    // Broad feet support a top-heavy head. A second contact sphere rounds the torso.
    body.addShape(
      new C.Box(new C.Vec3(0.185 * h, 0.095 * h, 0.145 * h)),
      new C.Vec3(0, -0.405 * h, 0),
    );
    body.addShape(new C.Sphere(0.226 * h), new C.Vec3(0, -0.21 * h, 0));
    body.addShape(new C.Sphere(0.317 * h), new C.Vec3(0, 0.156 * h, 0));
    const bear = {
      pivot,
      body,
      h,
      x,
      z,
      yaw,
      quiet: 0,
      up: new C.Vec3(),
      coat: { value: 0 },
      blink: { value: 0 },
      kind,
    };
    pivot.userData.bear = bear;
    bears.push(bear);
    world.addBody(body);
    reset(bear);
    return bear;
  }
  function reset(bear) {
    const { x, z, h, yaw, body, pivot } = bear;
    body.position.set(x, floor + h * 0.5, z);
    body.quaternion.setFromAxisAngle(up, yaw);
    body.velocity.setZero();
    body.angularVelocity.setZero();
    body.force.setZero();
    body.torque.setZero();
    body.aabbNeedsUpdate = true;
    body.material.friction = 0.205;
    bear.quiet = 0;
    bear.goal = null;
    bear.writingStand = null;
    bear.weatherStand = null;
    bear.planAt = 0;
    bear.up.copy(up);
    bear.coat.value = 0;
    bear.blink.value = 0;
    pivot.position.copy(body.position);
    pivot.quaternion.copy(body.quaternion);
  }
  // Search walkable space only when a bear is displaced. The other bear also occupies a cell cluster.
  function nextStep(bear) {
    const { body, x, z } = bear;
    const start = body.position;
    const friend = bears.find((b) => b !== bear)?.body.position;
    const spacing = 0.105;
    const blocked = (px, pz) => {
      if (Math.hypot(px, pz) > radius - 0.275) return true;
      if (friend && Math.hypot(px - friend.x, pz - friend.z) < 0.55)
        return true;
      return barriers.some((box) => {
        const dx = px - box.x,
          dz = pz - box.z;
        const ex = Math.max(0, Math.abs(dx * box.c - dz * box.s) - box.w / 2);
        const ez = Math.max(0, Math.abs(dz * box.c + dx * box.s) - box.d / 2);
        return ex * ex + ez * ez < 0.29 ** 2;
      });
    };
    const queue = [{ x, z, prev: null }],
      seen = new Set();
    let best = queue[0],
      nearest = Math.hypot(x - start.x, z - start.z);
    for (let i = 0; i < queue.length; i++) {
      const cur = queue[i];
      const dist = Math.hypot(cur.x - start.x, cur.z - start.z);
      if (dist < nearest) {
        best = cur;
        nearest = dist;
      }
      if (dist < 0.15) break;
      for (let j = 0; j < 8; j++) {
        const px = cur.x + spacing * Math.round(Math.cos((j * Math.PI) / 4));
        const pz = cur.z + spacing * Math.round(Math.sin((j * Math.PI) / 4));
        const key = Math.round(px / spacing) * 64 + Math.round(pz / spacing);
        if (seen.has(key)) continue;
        seen.add(key);
        if (!blocked(px, pz)) queue.push({ x: px, z: pz, prev: cur });
      }
    }
    while (best.prev && Math.hypot(best.x - start.x, best.z - start.z) < 0.24)
      best = best.prev;
    return best;
  }
  function walkable(bear, x, z, edge = false) {
    if (Math.hypot(x, z) > radius - (edge ? 0.25 : 0.28)) return false;
    const friend = bears.find((other) => other !== bear)?.body.position;
    if (friend && Math.hypot(x - friend.x, z - friend.z) < 0.48) return false;
    return !barriers.some((box) => {
      const dx = x - box.x,
        dz = z - box.z;
      const ex = Math.max(0, Math.abs(dx * box.c - dz * box.s) - box.w / 2);
      const ez = Math.max(0, Math.abs(dz * box.c + dx * box.s) - box.d / 2);
      return Math.hypot(ex, ez) < 0.215;
    });
  }
  function writingRoute(bear, target) {
    const step = 0.105;
    const { x, z } = bear.body.position;
    const key = (x, z) => Math.round(x / step) * 64 + Math.round(z / step);
    const start = { x, z, previous: null };
    const clearLine = (from, to) => {
      const steps = Math.ceil(Math.hypot(from.x - to.x, from.z - to.z) / 0.06);
      for (let j = 1; j <= steps; j++) {
        const t = j / steps;
        if (
          !walkable(
            bear,
            from.x + (to.x - from.x) * t,
            from.z + (to.z - from.z) * t,
            true,
          )
        )
          return false;
      }
      return true;
    };
    if (clearLine(start, target)) return [target];
    const queue = [start];
    const seen = new Set([key(x, z)]);
    for (let i = 0; i < queue.length; i++) {
      const cell = queue[i];
      if (
        Math.hypot(cell.x - target.x, cell.z - target.z) < 0.15 &&
        clearLine(cell, target)
      ) {
        const route = [target];
        for (let node = cell; node.previous; node = node.previous)
          route.push(node);
        route.reverse();
        const waypoints = [];
        let from = start;
        for (let i = 0; i < route.length; i++) {
          if (i + 1 < route.length && clearLine(from, route[i + 1])) continue;
          from = route[i];
          waypoints.push(from);
        }
        return waypoints;
      }
      for (const [dx, dz] of [
        [-1, 0],
        [1, 0],
        [0, -1],
        [0, 1],
        [-1, -1],
        [1, -1],
        [-1, 1],
        [1, 1],
      ]) {
        const nx = cell.x + dx * step,
          nz = cell.z + dz * step;
        const id = key(nx, nz);
        if (seen.has(id) || !walkable(bear, nx, nz, true)) continue;
        if (
          dx &&
          dz &&
          (!walkable(bear, nx, cell.z, true) ||
            !walkable(bear, cell.x, nz, true))
        )
          continue;
        seen.add(id);
        queue.push({ x: nx, z: nz, previous: cell });
      }
    }
    return [];
  }
  const goal = new C.Quaternion(),
    error = new C.Quaternion();
  // A balance reflex only engages after the ball stops moving, leaving impacts to the solver.
  function balance(bear, dt, stable) {
    const { body, x, z, yaw } = bear;
    bear.quiet = stable ? bear.quiet + dt : 0;
    body.material.friction = 0.205;
    if (bear.quiet < 0.68) {
      bear.goal = null;
      bear.planAt = 0;
      return;
    }
    const stand = bear.writingStand || bear.weatherStand;
    if (stand && bear.up.y > 0.76) {
      const dx = stand.x - body.position.x;
      const dz = stand.z - body.position.z;
      const distance = Math.hypot(dx, dz);
      const amount = 1 - Math.exp(-dt * 42);
      const speed = Math.min(
        bear.writingStand ? (stand.tracing ? 0.56 : 0.62) : 0.24,
        distance * 7.2,
      );
      const scale = distance > 0.008 ? speed / distance : 0;
      body.material.friction = 0.002;
      body.velocity.x += (dx * scale - body.velocity.x) * amount;
      body.velocity.z += (dz * scale - body.velocity.z) * amount;
      if (bear.writingStand && body.velocity.y > 0.05) {
        body.velocity.y *= Math.exp(-dt * 18);
      }
      const heading =
        distance > 0.12 && (!stand.tracing || !bear.writingStand)
          ? Math.atan2(dx, dz)
          : stand.yaw;
      goal.setFromAxisAngle(up, heading);
      body.quaternion.slerp(goal, 1 - Math.exp(-dt * 10), body.quaternion);
      body.angularVelocity.scale(Math.exp(-dt * 17), body.angularVelocity);
      body.aabbNeedsUpdate = true;
      return;
    }
    const strength = Math.min(1, (bear.quiet - 0.68) * 2.5);
    const homeDistance = Math.hypot(x - body.position.x, z - body.position.z);
    const waypoint = bear.goal || bear;
    const heading = Math.atan2(
      waypoint.x - body.position.x,
      waypoint.z - body.position.z,
    );
    const turn =
      THREE.MathUtils.smoothstep(homeDistance, 0.06, 0.3) *
      THREE.MathUtils.smoothstep(bear.up.y, 0.79, 0.97) *
      THREE.MathUtils.smoothstep(bear.quiet, 0.92, 1.3);
    const angle = Math.atan2(Math.sin(heading - yaw), Math.cos(heading - yaw));
    goal.setFromAxisAngle(up, yaw + turn * angle);
    body.quaternion.conjugate(error);
    goal.mult(error, error);
    const sign = error.w < 0 ? -1 : 1;
    for (const axis of ["x", "y", "z"]) {
      body.torque[axis] +=
        strength *
        body.inertia[axis] *
        (sign * error[axis] * 290 - body.angularVelocity[axis] * 20);
    }
    if (bear.quiet < 1.05) return;
    const distance = Math.hypot(x - body.position.x, z - body.position.z);
    if (distance < 0.025 && bear.up.y > 0.997) return;
    const other = bears.find((candidate) => candidate !== bear);
    const friend = other?.body.position;
    const homeClear = !friend || Math.hypot(x - friend.x, z - friend.z) > 0.54;
    if (distance < 0.36 && homeClear) bear.goal = { x, z };
    else if (!bear.goal || bear.quiet >= bear.planAt) {
      bear.goal = nextStep(bear);
      bear.planAt = bear.quiet + 0.2;
    }
    const dx = bear.goal.x - body.position.x,
      dz = bear.goal.z - body.position.z,
      d = Math.hypot(dx, dz);
    if (d < 0.025) return;
    // Unweight only a body that is stuck or still lying down.
    const pace = 0.42;
    const paceTick =
      Math.floor((bear.quiet - dt) / pace) !== Math.floor(bear.quiet / pace);
    const grounded = body.position.y < floor + 0.57 * bear.h;
    const stuck =
      d > 0.055 && Math.hypot(body.velocity.x, body.velocity.z) < 0.045;
    if (paceTick && grounded && (bear.up.y < 0.85 || stuck)) {
      body.velocity.y = bear.up.y < 0.85 ? 1.15 : 0.28;
      body.velocity.x += (dx / d) * 0.14;
      body.velocity.z += (dz / d) * 0.14;
    }
    body.material.friction = THREE.MathUtils.lerp(
      0.205,
      0.075,
      THREE.MathUtils.smoothstep(bear.up.y, 0.78, 0.98),
    );
    let dirX = dx / d,
      dirZ = dz / d;
    if (friend) {
      const offsetX = body.position.x - friend.x;
      const offsetZ = body.position.z - friend.z;
      const clearance = Math.hypot(offsetX, offsetZ);
      const awayX = offsetX / Math.max(clearance, 0.001);
      const awayZ = offsetZ / Math.max(clearance, 0.001);
      const inward = dirX * awayX + dirZ * awayZ;
      if (clearance < 0.65 && inward < 0) {
        const avoid = 1 - THREE.MathUtils.smoothstep(clearance, 0.55, 0.65);
        const tangent = -dirX * awayZ + dirZ * awayX;
        const around =
          Math.sign(tangent || 1) * avoid * (1 - Math.abs(tangent)) * 0.8;
        dirX += awayX * avoid * (0.25 - inward) - awayZ * around;
        dirZ += awayZ * avoid * (0.25 - inward) + awayX * around;
      }
    }
    // Steer out of a scenery contact before asking the bear to stand and walk through it.
    let wallX = 0,
      wallZ = 0;
    for (const contact of world.contacts) {
      const sign = contact.bi === body ? -1 : contact.bj === body ? 1 : 0;
      if (!sign) continue;
      const obstacleBody = sign < 0 ? contact.bj : contact.bi;
      if (obstacleBody.mass !== 0 || obstacleBody === ground) continue;
      const { x: nx, z: nz } = contact.ni;
      wallX += sign * nx;
      wallZ += sign * nz;
    }
    const wallLength = Math.hypot(wallX, wallZ);
    if (wallLength > 0.01) {
      wallX /= wallLength;
      wallZ /= wallLength;
      const inward = Math.min(0, dirX * wallX + dirZ * wallZ);
      const clearance = THREE.MathUtils.lerp(
        0.12,
        0.79,
        1 - THREE.MathUtils.smoothstep(bear.up.y, 0.65, 0.97),
      );
      dirX += wallX * (clearance - inward);
      dirZ += wallZ * (clearance - inward);
    }
    const speed = Math.min(0.52, d * 4.0);

    const steering =
      dt *
      THREE.MathUtils.lerp(
        9,
        30,
        THREE.MathUtils.smoothstep(bear.up.y, 0.59, 0.96),
      );
    body.velocity.x += (dirX * speed - body.velocity.x) * steering;
    body.velocity.z += (dirZ * speed - body.velocity.z) * steering;
  }
  let accumulator = 0;
  const step = 1 / 100;
  function update(dt, acceleration) {
    inverse.copy(globe.quaternion).invert();
    // Clamp extreme mouse-flick accelerations so bears tumble playfully without tunneling out
    const maxAcc = 24;
    const ax = THREE.MathUtils.clamp(-acceleration.x, -maxAcc, maxAcc);
    const ay = THREE.MathUtils.clamp(-9.81 - acceleration.y, -32, 16);
    const az = THREE.MathUtils.clamp(-acceleration.z, -maxAcc, maxAcc);
    force.set(ax, ay, az).applyQuaternion(inverse);
    world.gravity.copy(force);
    const stable =
      Math.hypot(force.x, force.z) < 1.35 && Math.abs(force.y + 9.81) < 2;
    accumulator += Math.min(dt, 0.15);
    while (accumulator >= step) {
      for (const bear of bears) {
        bear.body.quaternion.vmult(up, bear.up);
        balance(bear, step, stable);
      }
      world.step(step);
      // Hard spherical glass-dome & floor containment: bears can NEVER clip out of or escape the glass!
      // Exact geometry: CENTER.y = floor + 1.76, RADIUS = 2.62, FLOOR_RADIUS ≈ radius + 0.025 (1.941).
      const domeCenterY = floor + 1.76;
      const domeMaxR = 2.62;
      for (const bear of bears) {
        const p = bear.body.position;
        const v = bear.body.velocity;
        const minY = floor + bear.h * 0.34;
        if (p.y < minY) {
          p.y = minY;
          if (v.y < 0) v.y *= -0.15;
        }
        // Horizontal cylinder limit: keeps bear feet, belly & head strictly inside the lower curved glass!
        const horizR = Math.hypot(p.x, p.z);
        const maxHoriz = radius - 0.24;
        if (horizR > maxHoriz) {
          const nx = p.x / horizR;
          const nz = p.z / horizR;
          p.x = nx * maxHoriz;
          p.z = nz * maxHoriz;
          const outV = v.x * nx + v.z * nz;
          if (outV > 0) {
            v.x -= outV * nx * 1.15;
            v.z -= outV * nz * 1.15;
          }
        }
        // Upper spherical glass dome shell containment (ONLY when airborne in upper hemisphere — never lifts a walking bear!)
        const dy = p.y - domeCenterY;
        if (dy > 0) {
          const dist3D = Math.hypot(p.x, dy, p.z);
          const safeDomeR = domeMaxR - bear.h * 0.36;
          if (dist3D > safeDomeR) {
            const nx = p.x / dist3D;
            const ny = dy / dist3D;
            const nz = p.z / dist3D;
            p.x = nx * safeDomeR;
            p.y = Math.max(minY, domeCenterY + ny * safeDomeR);
            p.z = nz * safeDomeR;
            const outV = v.x * nx + v.y * ny + v.z * nz;
            if (outV > 0) {
              v.x -= outV * nx * 1.2;
              v.y -= outV * ny * 1.2;
              v.z -= outV * nz * 1.2;
            }
          }
        }
        // Velocity ceiling to prevent physics explosions on violent drags
        const spd = v.length();
        if (spd > 6.5) v.scale(6.5 / spd, v);
      }
      accumulator -= step;
    }
    for (const bear of bears) {
      bear.pivot.position.copy(bear.body.position);
      bear.pivot.quaternion.copy(bear.body.quaternion);
    }
  }
  return {
    add,
    bears,
    update,
    obstacle,
    walkable,
    writingRoute,
    reset: () => bears.forEach(reset),
  };
}

// Expand the skinned silhouette radially to keep shared texture seams together,
// with powder settling on upward-facing areas before it fills in the sides.
export function snowBlink(time, coat, kind) {
  const cycle = kind === "bubu" ? 3.27 : 4.16;
  const phase = (time + (kind === "bubu" ? 0.61 : 1.87)) % cycle;
  const { smoothstep } = THREE.MathUtils;
  const shutter = (start) =>
    smoothstep(phase, start, start + 0.065) *
    (1 - smoothstep(phase, start + 0.123, start + 0.262));
  const closing = shutter(0.1) + (kind === "bubu" ? 0.84 * shutter(0.42) : 0);
  return closing * smoothstep(coat, 0.35, 0.58);
}

export function frostCoat(material, coat, blink, kind) {
  // Models face +X in bind space. Close the painted eyes on the original
  // surface so the lids move with the head and sit beneath the snow coating.
  const eye = kind === "bubu" ? [0.599, 0.152, 0.25] : [0.579, 0.131, 0.28];
  const eyelid = new THREE.Color(kind === "bubu" ? 0xf69f56 : 0xfefefe)
    .convertSRGBToLinear()
    .multiply(material.color);
  material.onBeforeCompile = (shader) => {
    shader.uniforms.coat = coat;
    shader.uniforms.blink = blink;
    shader.uniforms.eye = { value: new THREE.Vector3(...eye) };
    shader.uniforms.eyelid = { value: eyelid };
    shader.vertexShader =
      "uniform float coat; varying vec3 snowCoord; varying float powder;\n" +
      shader.vertexShader.replace(
        "#include <begin_vertex>",
        `
      #include <begin_vertex>
      snowCoord=position;
      float top=clamp(normal.y*.43+position.y*.25, -.3,.6);
      float ripple=.035*sin(position.z*42.)*cos(position.x*37.)+.014*sin(position.y*96.);
      powder=smoothstep(.0,.38,coat*1.51+top-.67+ripple);
      vec3 radial=vec3(position.x, position.y-.56,position.z);
      transformed+=radial*(powder*(.024+.063*coat+ripple*.18));
    `,
      );
    shader.fragmentShader =
      "uniform float coat, blink; uniform vec3 eye, eyelid; varying vec3 snowCoord; varying float powder;\n" +
      shader.fragmentShader.replace(
        "#include <map_fragment>",
        `
      #include <map_fragment>
      float speck=fract(sin(dot(floor(snowCoord*210.),vec3(12.9898,78.233,32.13)))*43758.545);
      float streak=sin(snowCoord.x*38.+sin(snowCoord.z*50.))*sin(snowCoord.y*31.)*.10;
      float mask=smoothstep(.04,.88,powder+streak+.15*speck)*smoothstep(0.,.12,coat);
      float face=step(.10,snowCoord.x)*smoothstep(.42,.55,snowCoord.y)*(1.-smoothstep(.72,.81,snowCoord.y));
      float ink=1.-smoothstep(.015,.10,max(diffuseColor.r,max(diffuseColor.g,diffuseColor.b)));
      vec2 lid = vec2((abs(snowCoord.z)-eye.y)/.039, (snowCoord.y-eye.x)/.041);
      float inEye = smoothstep(eye.z,eye.z+.014,snowCoord.x) *
        (1.-smoothstep(1.02,1.23,length(lid)));
      float closing = smoothstep(.08,.96,blink);
      diffuseColor.rgb = mix(diffuseColor.rgb,eyelid,closing*inEye);
      mask *= 1.-face*ink*(1.-closing*inEye);
      diffuseColor.rgb = mix(diffuseColor.rgb,vec3(.78,.91,1.)*(.88+.12*speck),mask);
      float arc = -.09 + .38*lid.x*lid.x;
      float lash = (1.-smoothstep(.052,.115,abs(lid.y-arc))) *
        (1.-smoothstep(.72,1.0,abs(lid.x)));
      diffuseColor.rgb = mix(diffuseColor.rgb,vec3(.032,.017,.014),
        lash * inEye * smoothstep(.64,.99,blink));
    `,
      );
  };
  material.customProgramCacheKey = () => "bear-powder-blink";
}
