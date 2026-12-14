// A window on each side keeps the room continuous when the camera moves inside the globe.
export function winterRoom({
  room,
  mesh,
  block,
  ball,
  rod,
  curve,
  instances,
  bulb,
  halo,
  brass,
  red,
  beams,
  pineDark,
  sphereGeometry,
  range,
  standard,
}) {
  const tau = 2 * Math.PI;
  const basic = (color) =>
    new THREE.MeshBasicMaterial({
      color: new THREE.Color(color).convertSRGBToLinear(),
      toneMapped: false,
    });
  const frame = standard(0x48221d),
    sill = standard(0x86402a),
    wall = basic(0x361f21);
  const wire = standard(0x2a3026),
    wax = standard(0xffd797),
    ivory = standard(0xf9ebcc);
  const bright = basic(0xfff7cb),
    scarlet = standard(0xa10f26),
    teal = standard(0x144e4e);
  const sky = new THREE.ShaderMaterial({
    vertexShader:
      "varying vec2 uvp;void main(){uvp=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}",
    fragmentShader: `varying vec2 uvp;
      void main(){vec2 p=uvp;float d=length((p-vec2(.66,.64))*vec2(2.,1.));
      vec3 night=mix(vec3(.43,.64,.81),vec3(.034,.10,.25),smoothstep(.0,1.,p.y));
      night+=vec3(.17,.25,.30)*exp(-d*6.);
      gl_FragColor=vec4(night,1.);}`,
  });
  const moonMat = basic(0xffedc7),
    forest = [basic(0x3c6690), basic(0x203e63), basic(0x132743)];
  const roof = basic(0x301b1b);
  block(room, 32, 0.18, 32, roof, 0, 11.7, 0);
  const cone = new THREE.ConeGeometry(1, 1, 9);
  for (let side = 0; side < 4; side++) {
    const bay = new THREE.Group();
    room.add(bay);
    bay.rotation.y = (side * Math.PI) / 2;
    const pane = new THREE.Group();
    pane.position.set(side === 0 ? -2.2 : 0, 0, -11);
    bay.add(pane);
    block(bay, 29, 17, 0.15, wall, 0, 4, -11.4);
    mesh(new THREE.PlaneGeometry(16, 9), sky, pane, 0, 4.55, -0.31);
    const moonX = side === 0 ? -5.55 : 2.64;
    if (side % 2 === 0)
      ball(pane, 0.67, moonMat, moonX, 5.56, -0.25, 1, 1, 0.04);
    const glow = halo(pane, moonX, 5.56, -0.17, 4, side % 2 === 0 ? 0.68 : 0);
    glow.material.color.setHex(0xffe6b9);
    const stars = [];
    for (let i = 0; i < 190; i++)
      stars.push({
        x: range(-7.9, 7.9),
        y: range(0.4, 8.9),
        z: -0.21,
        r: range(0.009, 0.039),
      });
    instances(pane, sphereGeometry, bright, stars);
    for (let layer = 0; layer < 3; layer++) {
      const trees = [];
      for (let i = 0; i < 22; i++) {
        const x = -7.7 + i * 0.73 + range(-0.24, 0.24),
          h = range(1.95, 4.7) - layer * 0.8;
        for (let k = 0; k < 5; k++)
          trees.push({
            x,
            y: h * (0.23 + 0.145 * k),
            z: -0.15 + 0.048 * layer,
            sy: h * 0.38,
            sx: h * (0.21 - k * 0.031),
            sz: 0.021,
          });
      }
      instances(pane, cone, forest[layer], trees);
    }
    for (const x of [-8, -4, 4, 8])
      block(pane, 0.23, 9.3, 0.27, frame, x, 4.58, 0.08);
    for (const y of [0.08, 3.12, 7.6, 9])
      block(pane, 16.6, 0.2, 0.25, frame, 0, y, 0.08);
    block(pane, 16.65, 0.25, 0.77, sill, 0, 0.32, 0.23);
    for (const x of [-9, 9])
      for (let i = 0; i < 10; i++)
        block(pane, 1.78, 0.72, 0.41, frame, x, 0.45 + i * 0.81, 0);
    const cable = [];
    for (let i = 0; i <= 56; i++) {
      const x = -12 + (i * 24) / 56,
        y = 6.66 + 0.91 * Math.cos(x * 0.69 + 1);
      cable.push(new THREE.Vector3(x, y, -9.85));
      if (i % 2 === 0) {
        const drop = range(0.16, 0.54);
        rod(bay, [x, y, -9.85], [x, y - drop, -9.85], 0.018, wire);
        bulb(bay, x, y - drop, -9.85, 0.097);
        halo(bay, x, y - drop, -9.81, 1.23, 0.8);
      }
    }
    curve(bay, cable, 0.028, wire);
  }
  // Tabletop objects are much larger than the inhabitants. Keep the axial view open.
  function candle(parent, x, z, h, r) {
    mesh(new THREE.CylinderGeometry(r, r, h, 36), wax, parent, x, h * 0.5, z);
    mesh(
      new THREE.CylinderGeometry(r * 1.15, r * 1.25, 0.13, 36),
      brass,
      parent,
      x,
      0.085,
      z,
    );
    rod(parent, [x, h, z], [x, h + 0.18, z], 0.026, beams);
    ball(parent, 0.113, bright, x, h + 0.245, z, 0.85, 2.14, 0.85);
    halo(parent, x, h + 0.26, z, 2.1, 0.96);
    halo(parent, x, h + 0.26, z, 0.72, 1);
  }
  function parcel(x, z, w, h, mat) {
    const gift = new THREE.Group();
    gift.userData.front = z > 3;
    room.add(gift);
    gift.position.set(x, 0, z);
    gift.rotation.y = range(-0.33, 0.33);
    block(gift, w, h, w, mat, 0, h * 0.5, 0);
    block(gift, w * 1.025, h * 0.15, w * 1.025, mat, 0, h * 0.93, 0);
    for (const angle of [0, Math.PI * 0.5]) {
      const ribbon = new THREE.Group();
      ribbon.rotation.y = angle;
      gift.add(ribbon);
      block(ribbon, w * 0.156, h * 1.03, w * 1.035, brass, 0, h * 0.515, 0);
      for (const s of [-1, 1]) {
        const loop = mesh(
          new THREE.TorusGeometry(w * 0.15, w * 0.032, 8, 28),
          brass,
          ribbon,
          w * 0.145 * s,
          h * 1.11,
          0,
        );
        loop.scale.y = 0.46;
        loop.rotation.z = s * 0.4;
      }
    }
  }
  function mug(x, z, r, h) {
    const cup = new THREE.Group();
    cup.userData.front = z > 3;
    room.add(cup);
    cup.position.set(x, 0, z);
    const shape = [
      [0, 0.03],
      [0.78, 0.03],
      [0.91, 0.09],
      [0.97, 0.24],
      [1, 0.93],
      [0.982, 1],
      [0.89, 1],
      [0.88, 0.86],
      [0, 0.86],
    ];
    mesh(
      new THREE.LatheGeometry(
        shape.map(([x, y]) => new THREE.Vector2(x * r, y * h)),
        64,
      ),
      scarlet,
      cup,
    );
    const grip = mesh(
      new THREE.TorusGeometry(0.38 * h, 0.091 * h, 12, 48),
      scarlet,
      cup,
      r,
      0.59 * h,
      0,
    );
    grip.scale.x = 0.93;
    for (const y of [0.16, 0.87, 0.99])
      mesh(
        new THREE.TorusGeometry(r * (y === 0.16 ? 0.945 : 0.98), 0.025, 8, 64),
        ivory,
        cup,
        0,
        y * h,
        0,
      ).rotation.x = Math.PI / 2;
    mesh(
      new THREE.CylinderGeometry(0.89 * r, 0.89 * r, 0.04, 48),
      beams,
      cup,
      0,
      h * 0.89,
      0,
    );
    for (let i = 0; i < 5; i++)
      ball(
        cup,
        r * 0.16,
        ivory,
        Math.cos(i * 2.5) * 0.55 * r,
        h * 0.91,
        Math.sin(i * 2.5) * 0.55 * r,
        1,
        0.73,
        1,
      );
    for (let i = 0; i < 10; i++) {
      const flake = new THREE.Group();
      cup.add(flake);
      flake.rotation.y = (i * tau) / 10;
      for (let k = 0; k < 3; k++) {
        const a = (k * Math.PI) / 3,
          dx = Math.cos(a) * 0.185 * r,
          dy = Math.sin(a) * 0.185 * r;
        rod(
          flake,
          [-dx, h * 0.54 - dy, r],
          [dx, h * 0.54 + dy, r],
          0.023,
          ivory,
        );
      }
    }
    const cane = [];
    for (let i = 0; i < 18; i++)
      cane.push(
        new THREE.Vector3(-0.28 * r - i * 0.027, h * 0.86 + i * 0.071, 0),
      );
    for (let i = 1; i <= 18; i++)
      cane.push(
        new THREE.Vector3(
          -0.28 * r - 0.459 - 0.34 * (1 - Math.cos((i * Math.PI) / 18)),
          h * 0.86 + 1.207 + 0.34 * Math.sin((i * Math.PI) / 18),
          0,
        ),
      );
    for (let i = 1; i < cane.length; i++)
      rod(
        cup,
        cane[i - 1].toArray(),
        cane[i].toArray(),
        0.085,
        i % 5 < 2 ? red : ivory,
      );
  }
  mug(-4.74, -2.4, 1.01, 1.88);
  mug(2.97, 5.63, 1.26, 2.1);
  parcel(4.45, -3.45, 2.24, 1.57, scarlet);
  parcel(5.1, -1.83, 1.44, 1.11, teal);
  parcel(-3.65, 6.45, 2.61, 1.96, teal);
  parcel(-1.92, 5.48, 1.43, 1.19, scarlet);
  candle(room, -3.85, -0.44, 1.01, 0.34);
  candle(room, -4.54, 0.06, 0.69, 0.26);
  candle(room, 3.86, -1.46, 2.02, 0.34);
  candle(room, 3.57, -0.82, 1.19, 0.31);
  const centreCandles = new THREE.Group();
  centreCandles.userData.front = true;
  room.add(centreCandles);
  candle(centreCandles, 0.41, 5.9, 1.64, 0.31);
  candle(centreCandles, -0.28, 5.97, 1.22, 0.25);
  const pineNeedles = [],
    berries = [];
  for (const side of [-1, 1]) {
    for (let i = 0; i < 12; i++) {
      const x = side * range(2.85, 5.77),
        z = range(0.65, 2.23),
        y = range(0.08, 0.24);
      for (let k = 0; k < 36; k++) {
        const a = k * 2.4;
        pineNeedles.push({
          x: x + Math.cos(a) * 0.26,
          y: y + 0.04 * Math.sin(a * 4),
          z: z + Math.sin(a) * 0.26,
          sx: 0.053,
          sy: 0.055,
          sz: range(0.22, 0.47),
          ry: Math.PI / 2 - a,
          rx: range(-0.29, 0.29),
        });
      }
      berries.push({ x, y: y + 0.105, z, r: range(0.075, 0.147) });
    }
    for (let i = 0; i < 4; i++) {
      const r = range(0.185, 0.384),
        x = side * (3.22 + i * 0.63),
        z = range(0.18, 1.7);
      ball(room, r, i % 2 ? brass : scarlet, x, r + 0.11, z);
      mesh(
        new THREE.CylinderGeometry(0.073, 0.086, 0.085, 10),
        brass,
        room,
        x,
        r * 2 + 0.11,
        z,
      );
    }
  }
  instances(room, sphereGeometry, pineDark, pineNeedles);
  instances(room, sphereGeometry, red, berries);
  const string = [];
  for (let i = 0; i < 77; i++) {
    const x = -7 + i * 0.181,
      z = -1.65 + 0.84 * Math.sin(x * 2.4),
      y = 0.18 + 0.13 * Math.cos(x * 3);
    string.push(new THREE.Vector3(x, y, z));
    if (i % 3 === 0) bulb(room, x, y, z, 0.066);
  }
  curve(room, string, 0.013, wire);
}
