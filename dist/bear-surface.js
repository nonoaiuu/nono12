import { rebindBearLegs } from "./bear-legs.js";

function positionKey(position, index) {
  const precision = 1e6;
  return [
    Math.round(position.getX(index) * precision),
    Math.round(position.getY(index) * precision),
    Math.round(position.getZ(index) * precision),
  ].join(",");
}

function addEdge(edges, start, end, canonical, count) {
  const a = canonical[start],
    b = canonical[end];
  if (a === b) return;
  const key = Math.min(a, b) * count + Math.max(a, b);
  const existing = edges.get(key);
  if (existing) existing.count++;
  else edges.set(key, { end, a, b, count: 1 });
}

function traceHoles(edges) {
  const outgoing = new Map();
  const remaining = new Set();
  for (const edge of edges.values()) {
    if (edge.count !== 1) continue;
    const { end, a, b } = edge;
    // A cap traverses the boundary opposite to the existing triangles.
    const reversed = { vertex: end, from: b, to: a };
    if (!outgoing.has(b)) outgoing.set(b, []);
    outgoing.get(b).push(reversed);
    remaining.add(reversed);
  }
  const holes = [];
  while (remaining.size) {
    const start = remaining.values().next().value;
    const path = [];
    const reached = new Map();
    let edge = start;
    while (edge && !reached.has(edge.from)) {
      reached.set(edge.from, path.length);
      path.push(edge);
      edge = outgoing.get(edge.to)?.find((entry) => remaining.has(entry));
    }
    if (edge) {
      const loop = path.slice(reached.get(edge.from));
      if (loop.length >= 3) holes.push(loop.map(({ vertex }) => vertex));
      for (const entry of loop) remaining.delete(entry);
    } else {
      for (const entry of path) remaining.delete(entry);
    }
  }
  return holes;
}

function smoothSeamWeights(geometry, groups, canonical, edges, boneCount) {
  const { skinIndex, skinWeight } = geometry.attributes;
  const neighbors = groups.map(() => []);
  for (const { a, b } of edges.values()) {
    neighbors[a].push(b);
    neighbors[b].push(a);
  }
  let weights = new Float32Array(groups.length * boneCount);
  let work = new Float32Array(weights.length);
  for (let i = 0; i < canonical.length; i++) {
    const group = canonical[i];
    for (let j = 0; j < 4; j++) {
      weights[group * boneCount + skinIndex.array[i * 4 + j]] +=
        skinWeight.array[i * 4 + j] / groups[group].length;
    }
  }

  // Relax isolated weight jumps across adjacent triangles. Regions with
  // consistent weights, such as the eyes and muzzle, are left as authored.
  for (let pass = 0; pass < 2; pass++) {
    for (let i = 0; i < groups.length; i++) {
      const offset = i * boneCount;
      const ring = neighbors[i];
      if (!ring.length) {
        work.set(weights.subarray(offset, offset + boneCount), offset);
        continue;
      }
      let delta = 0;
      for (let bone = 0; bone < boneCount; bone++) {
        let sum = 0;
        for (const neighbor of ring)
          sum += weights[neighbor * boneCount + bone];
        const next = sum / ring.length;
        work[offset + bone] = next;
        delta += Math.abs(next - weights[offset + bone]);
      }
      const blend = THREE.MathUtils.smoothstep(delta, 0.075, 0.48) * 0.43;
      for (let bone = 0; bone < boneCount; bone++) {
        const k = offset + bone;
        work[k] = THREE.MathUtils.lerp(weights[k], work[k], blend);
      }
    }
    [weights, work] = [work, weights];
  }

  const bones = [0, 0, 0, 0],
    strongest = [0, 0, 0, 0];
  for (let i = 0; i < groups.length; i++) {
    bones.fill(0);
    strongest.fill(0);
    for (let bone = 0; bone < boneCount; bone++) {
      const weight = weights[i * boneCount + bone];
      for (let slot = 0; slot < 4; slot++) {
        if (weight <= strongest[slot]) continue;
        for (let down = 3; down > slot; down--) {
          strongest[down] = strongest[down - 1];
          bones[down] = bones[down - 1];
        }
        strongest[slot] = weight;
        bones[slot] = bone;
        break;
      }
    }
    const total = strongest[0] + strongest[1] + strongest[2] + strongest[3];
    if (!total) continue;
    for (const index of groups[i]) {
      skinIndex.setXYZW(index, ...bones);
      skinWeight.setXYZW(
        index,
        strongest[0] / total,
        strongest[1] / total,
        strongest[2] / total,
        strongest[3] / total,
      );
    }
  }
}

function capHoles(geometry, holes, groups, canonical, boneCount) {
  const { position, uv, normal, skinIndex, skinWeight } = geometry.attributes;
  if (!holes.length || !uv) return;
  const indices = Array.from(geometry.index.array);
  const vertices = [];
  const uvDistance = (a, b) =>
    (uv.getX(a) - uv.getX(b)) ** 2 + (uv.getY(a) - uv.getY(b)) ** 2;

  for (const loop of holes) {
    const choices = loop.map((vertex) => groups[canonical[vertex]]);
    let selected,
      anchor,
      best = Infinity;
    for (const candidate of choices.flat()) {
      const closest = choices.map((group) =>
        group.reduce((a, b) =>
          uvDistance(candidate, a) < uvDistance(candidate, b) ? a : b,
        ),
      );
      const spread = Math.max(
        ...closest.map((vertex) => uvDistance(candidate, vertex)),
      );
      if (spread >= best) continue;
      best = spread;
      selected = closest;
      anchor = candidate;
    }
    const splitIsland = best > 0.036 ** 2;
    const texture = new THREE.Vector2();
    const center = new THREE.Vector3(),
      shade = new THREE.Vector3(),
      temp = new THREE.Vector3();
    const influences = new Float32Array(boneCount);
    for (const vertex of selected) {
      center.add(temp.fromBufferAttribute(position, vertex));
      shade.add(temp.fromBufferAttribute(normal, vertex));
      texture.x += uv.getX(vertex);
      texture.y += uv.getY(vertex);
      for (let j = 0; j < 4; j++) {
        influences[skinIndex.array[vertex * 4 + j]] +=
          skinWeight.array[vertex * 4 + j];
      }
    }
    center.multiplyScalar(1 / selected.length);
    shade.normalize();
    texture.multiplyScalar(1 / selected.length);
    if (splitIsland) texture.set(uv.getX(anchor), uv.getY(anchor));

    const strongest = Array.from(influences, (weight, index) => [index, weight])
      .sort((a, b) => b[1] - a[1])
      .slice(0, 4);
    const total = strongest.reduce((sum, [, weight]) => sum + weight, 0);
    const hub = position.count + vertices.length;
    vertices.push({
      position: center.toArray(),
      normal: shade.toArray(),
      uv: texture.toArray(),
      skinIndex: strongest.map(([index]) => index),
      skinWeight: strongest.map(([, weight]) => weight / total),
    });
    if (splitIsland) {
      // A common nearby color avoids interpolating across separate UV islands.
      selected = selected.map((vertex) => {
        vertices.push({ source: vertex, uv: texture.toArray() });
        return position.count + vertices.length - 1;
      });
    }
    // A new hub avoids sharing a diagonal with faces already on the mesh.
    selected.forEach((vertex, i) =>
      indices.push(vertex, selected[(i + 1) % selected.length], hub),
    );
  }

  for (const [name, attribute] of Object.entries(geometry.attributes)) {
    const size = attribute.itemSize;
    const values = new attribute.array.constructor(
      attribute.array.length + vertices.length * size,
    );
    values.set(attribute.array);
    vertices.forEach((vertex, i) => {
      const source = (vertex.source ?? 0) * size;
      values.set(
        vertex[name] ?? attribute.array.subarray(source, source + size),
        attribute.array.length + i * size,
      );
    });
    geometry.setAttribute(
      name,
      new THREE.BufferAttribute(values, size, attribute.normalized),
    );
  }
  geometry.setIndex(indices);
}

export function prepareBearSurface(mesh, model, height, floor) {
  const { geometry } = mesh;
  const { position } = geometry.attributes;
  const groupByKey = new Map();
  const groups = [];
  const canonical = new Uint32Array(position.count);
  for (let i = 0; i < position.count; i++) {
    const key = positionKey(position, i);
    let group = groupByKey.get(key);
    if (group === undefined) {
      group = groups.length;
      groupByKey.set(key, group);
      groups.push([]);
    }
    canonical[i] = group;
    groups[group].push(i);
  }
  const edges = new Map();
  const indices = geometry.index.array;
  for (let i = 0; i < indices.length; i += 3) {
    const [a, b, c] = [indices[i], indices[i + 1], indices[i + 2]];
    addEdge(edges, a, b, canonical, position.count);
    addEdge(edges, b, c, canonical, position.count);
    addEdge(edges, c, a, canonical, position.count);
  }
  smoothSeamWeights(
    geometry,
    groups,
    canonical,
    edges,
    mesh.skeleton.bones.length,
  );
  rebindBearLegs(mesh, model, groups, height, floor);
  capHoles(
    geometry,
    traceHoles(edges),
    groups,
    canonical,
    mesh.skeleton.bones.length,
  );

  for (const material of Array.isArray(mesh.material)
    ? mesh.material
    : [mesh.material]) {
    material.normalScale.multiplyScalar(0.22);
    material.metalness = 0;
    material.metalnessMap = null;
    material.roughness = 0.78;
    material.roughnessMap = null;
  }
}
