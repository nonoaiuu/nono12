// Shared low-poly bough. Short tapered shoots give the branch a needle
// silhouette when it is seen through the globe or up close.
export function firBough() {
  const points = [];
  const colors = [];
  const hues = [0x17382c, 0x2e6149, 0x477b53].map((hex) =>
    new THREE.Color(hex).convertSRGBToLinear(),
  );
  function face(a, b, c, green) {
    points.push(...a, ...b, ...c);
    for (let i = 0; i < 3; i++) hues[green].toArray(colors, colors.length);
  }
  const tip = [0, 0.055, 1.03];
  face([-0.13, 0, -0.16], [0, 0.32, 0.29], tip, 1);
  face([0, 0.32, 0.29], [0.13, 0, -0.16], tip, 2);
  face([0.13, 0, -0.16], [-0.13, 0, -0.16], tip, 0);
  for (let i = 0; i < 9; i++) {
    const z = i * 0.101;
    const y = 0.29 * (1 - z);
    const flare = 0.59 * (1 - z) ** 0.71;
    for (const side of [-1, 1]) {
      const x = side * flare;
      const end = [x, y * 0.52 + (i % 2) * 0.04, z + 0.28];
      const ridge = [x * 0.58, y + 0.085, z + 0.16];
      face([side * 0.021, y * 0.66, z - 0.075], ridge, end, i % 2 ? 2 : 1);
      face(ridge, [side * 0.067, y * 0.55, z + 0.095], end, 0);
      for (let j = 1; j <= 3; j++) {
        const f = j * 0.21;
        const point = [x * f, y * (0.91 - f * 0.24), z + f * 0.28];
        face(
          [point[0] - 0.015, point[1] - 0.015, point[2] - 0.033],
          [point[0] + 0.039 * side, point[1] + 0.036, point[2]],
          [point[0] + x * 0.3, point[1] - 0.014, point[2] + 0.19 - f * 0.09],
          (i + j) % 3,
        );
      }
    }
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute(
    "position",
    new THREE.Float32BufferAttribute(points, 3),
  );
  geometry.setAttribute("color", new THREE.Float32BufferAttribute(colors, 3));
  geometry.computeVertexNormals();
  return geometry;
}

export function detailCabin(
  house,
  { block, ball, rod, mesh, instances, standard, snow, brass, beams, box },
) {
  const cedar = [0x8b4d31, 0x6e3928, 0xae6745].map((hex) =>
    standard(hex, 0.81),
  );
  const stone = [0x726356, 0x8a796a, 0x605345].map((hex) =>
    standard(hex, 0.91),
  );
  const dark = standard(0x251813, 0.88);
  const red = standard(0x9d262b, 0.72);
  const glass = standard(0xffe4ac, 0.35);
  glass.emissive.setHex(0xffaf53).convertSRGBToLinear();
  glass.emissiveIntensity = 0.55;

  // Exposed cedar shakes meet the snow overhang at the front and back eaves.
  for (const side of [-1, 1]) {
    const slope = new THREE.Group();
    slope.position.set(side * 0.4, 1.66, 0);
    slope.rotation.z = -side * 0.72;
    house.add(slope);
    const shakes = [[], [], []];
    for (let course = 0; course < 8; course++) {
      for (const rim of [-1, 1]) {
        for (let j = 0; j < 2; j++) {
          shakes[(course * 5 + j + (rim + 1) / 2) % 3].push({
            x: -0.44 + course * 0.125,
            y: 0.052 + 0.007 * j,
            z: rim * (0.702 + j * 0.069 + 0.009 * (course % 2)),
            sx: 0.132,
            sy: 0.027,
            sz: 0.08,
          });
        }
      }
    }
    shakes.forEach((set, i) => instances(slope, box, cedar[i], set));
  }

  // Timbered gables and round attic windows are visible from both sides.
  for (const side of [-1, 1]) {
    const z = side * 0.585;
    block(house, 1.34, 0.057, 0.059, beams, 0, 1.375, z);
    block(house, 0.055, 0.24, 0.056, beams, 0, 1.856, z);
    for (const x of [-1, 1])
      rod(house, [x * 0.49, 1.41, z], [x * 0.21, 1.68, z], 0.022, cedar[1]);
    const attic = new THREE.Group();
    attic.position.set(0, 1.738, side * 0.628);
    if (side < 0) attic.rotateY(Math.PI);
    house.add(attic);
    mesh(new THREE.CircleGeometry(0.092, 24), glass, attic);
    mesh(
      new THREE.TorusGeometry(0.094, 0.018, 6, 24),
      cedar[1],
      attic,
      0,
      0,
      0.011,
    );
    block(attic, 0.159, 0.014, 0.013, cedar[0], 0, 0, 0.014);
    block(attic, 0.014, 0.159, 0.013, cedar[0], 0, 0, 0.014);
  }

  // Stone foundation, two treads, doorway hardware and red shutters.
  for (let row = 0; row < 2; row++) {
    const pavers = [[], [], []];
    for (let j = 0; j < 7; j++) {
      const x = -0.602 + j * 0.2;
      pavers[(j + row * 2) % 3].push({
        x,
        y: 0.035 + row * 0.051,
        z: -0.575,
        sx: 0.189,
        sy: 0.046,
        sz: 0.063,
      });
      if (Math.abs(x) > 0.35)
        pavers[(j + row) % 3].push({
          x,
          y: 0.035 + row * 0.051,
          z: 0.586,
          sx: 0.19,
          sy: 0.047,
          sz: 0.055,
        });
      for (const side of [-1, 1]) {
        if (j < 6)
          pavers[(j + row + 1) % 3].push({
            x: side * 0.691,
            y: 0.035 + row * 0.051,
            z: -0.48 + j * 0.194,
            sx: 0.058,
            sy: 0.047,
            sz: 0.185,
          });
      }
    }
    pavers.forEach((set, i) => instances(house, box, stone[i], set));
  }
  block(house, 0.56, 0.038, 0.225, stone[0], 0, 0.023, 0.924);
  block(house, 0.52, 0.014, 0.18, snow, 0, 0.043, 0.932);
  for (const x of [-0.326, 0.326]) {
    rod(house, [x, 0.93, 0.821], [x, 0.785, 0.623], 0.021, beams);
    block(house, 0.05, 0.033, 0.04, brass, Math.sign(x) * 0.22, 0.19, 0.707);
  }
  const shutters = [],
    slats = [];
  for (const x of [-0.44, 0.44]) {
    for (const dx of [-0.18, 0.18]) {
      shutters.push({
        x: x + dx,
        y: 1.135,
        z: 0.638,
        sx: 0.058,
        sy: 0.254,
        sz: 0.031,
      });
      for (let j = 0; j < 5; j++)
        slats.push({
          x: x + dx,
          y: 1.044 + j * 0.044,
          z: 0.658,
          sx: 0.05,
          sy: 0.009,
          sz: 0.011,
        });
    }
  }
  instances(house, box, red, shutters);
  instances(house, box, cedar[1], slats);

  // Brick chimney and an open flue alongside the illuminated clock tower.
  const chimney = new THREE.Group();
  chimney.position.set(-0.43, 1.68, -0.37);
  house.add(chimney);
  block(chimney, 0.222, 0.49, 0.226, stone[0], 0, 0.15, 0);
  const brick = [0xa65c4a, 0x8a473b, 0xb3735b].map((hex) =>
    standard(hex, 0.94),
  );
  const bricks = [[], [], []];
  for (let row = 0; row < 7; row++) {
    const y = row * 0.059 - 0.012;
    for (const side of [-1, 1]) {
      for (const j of [-1, 1]) {
        const x = j * 0.058;
        const color = (row + (j + side + 2) / 2) % 3;
        bricks[color].push({
          x,
          y,
          z: side * 0.116,
          sx: 0.106,
          sy: 0.052,
          sz: 0.018,
        });
        bricks[(color + 1) % 3].push({
          x: side * 0.115,
          y,
          z: x,
          sx: 0.02,
          sy: 0.052,
          sz: 0.106,
        });
      }
    }
  }
  bricks.forEach((set, i) => instances(chimney, box, brick[i], set));
  block(chimney, 0.286, 0.04, 0.287, stone[1], 0, 0.407, 0);
  block(chimney, 0.237, 0.031, 0.229, snow, 0, 0.44, 0);
  block(chimney, 0.148, 0.011, 0.149, dark, 0, 0.456, 0);
  mesh(
    new THREE.TorusGeometry(0.094, 0.0095, 6, 24),
    brass,
    house,
    0.34,
    2.46,
    -0.082,
  );
  const ticks = Array.from({ length: 12 }, (_, i) => {
    const angle = (i * Math.PI) / 6;
    return {
      x: 0.34 + Math.sin(angle) * 0.07,
      y: 2.46 + Math.cos(angle) * 0.07,
      z: -0.077,
      sx: 0.006,
      sy: i % 3 ? 0.009 : 0.014,
      sz: 0.005,
      rz: -angle,
    };
  });
  instances(house, box, beams, ticks);
  ball(house, 0.013, brass, 0.34, 2.46, -0.061);
}
