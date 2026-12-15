// Four complete, distinct 3D Snowglobe Themes with synced Base, Top Cap, Snow-Knob Button, and Climate Gauge:
// 1. "wood"      - Exact original turned-wood music box & ice-crystal cloud LCD
// 2. "tech"      - Hublot-inspired Skeleton Tourbillon: clear sapphire cylinder, fine-toothed steel gears, ruby bearings & rotating red-bridge tourbillon
// 3. "cake"      - Refined Fairytale Strawberry-Buttercream Patisserie Cake with macarons & piped swirls
// 4. "christmas" - Rich Royal Christmas Crimson-Red & Burnished-Gold Octagonal Clocktower + Twin 3D Liquid Thermometers

export const THEME_ORDER = ["wood", "cake", "christmas"];
export const THEME_META = {
  wood: { label: "木质风", icon: "🪵", desc: "经典原版木质八音盒" },
  cake: { label: "蛋糕风", icon: "🎂", desc: "童话草莓奶油蛋糕" },
  christmas: { label: "圣诞风", icon: "🎄", desc: "皇家圣诞红金钟楼" },
};

export function createSnowglobeThemes({
  globe,
  crown,
  lcdFrame,
  lcdTexture,
  lcdContext,
  RADIUS,
  CENTER,
  TAU,
  mesh,
  block,
  ball,
  rod,
  torus,
  curve,
  bulb,
  instances,
  sphereGeometry,
  onGlass,
  brass,
  ivoryGlow,
  standard,
  timberMaterial,
  knobMats,
}) {
  // Fine-machined watchmaker gear builder (slim profile, high tooth count, optional ruby jewel center!)
  function makeFineGear(outerR, teeth, thickness, mat, axis = "y", rubyMat = null) {
    const g = new THREE.Group();
    const rimR = outerR * 0.87;
    const rim = mesh(
      new THREE.TorusGeometry(rimR, outerR * 0.065, 10, 40),
      mat,
      g,
    );
    rim.castShadow = false;
    const innerRing = mesh(
      new THREE.TorusGeometry(outerR * 0.34, outerR * 0.045, 8, 24),
      mat,
      g,
    );
    innerRing.castShadow = false;
    const hub = mesh(
      new THREE.CylinderGeometry(outerR * 0.22, outerR * 0.22, thickness * 1.4, 20),
      mat,
      g,
    );
    hub.rotation.x = Math.PI / 2;
    if (rubyMat) {
      const jewel = mesh(
        new THREE.CylinderGeometry(outerR * 0.11, outerR * 0.11, thickness * 1.65, 16),
        rubyMat,
        g,
      );
      jewel.rotation.x = Math.PI / 2;
    }
    // 5 slender skeletonized watch spokes
    for (let i = 0; i < 5; i++) {
      const a = (i * TAU) / 5;
      const sp = mesh(
        new THREE.BoxGeometry(outerR * 0.7, outerR * 0.065, thickness * 0.65),
        mat,
        g,
        Math.cos(a) * outerR * 0.45,
        Math.sin(a) * outerR * 0.45,
        0,
      );
      sp.rotation.z = a;
    }
    // Crisp fine-machined micro-teeth
    const toothW = (TAU * outerR) / (teeth * 2.15);
    const toothH = outerR * 0.12;
    for (let i = 0; i < teeth; i++) {
      const a = (i * TAU) / teeth;
      const tooth = mesh(
        new THREE.BoxGeometry(toothH, toothW, thickness * 0.85),
        mat,
        g,
        Math.cos(a) * (outerR - toothH * 0.3),
        Math.sin(a) * (outerR - toothH * 0.3),
        0,
      );
      tooth.rotation.z = a;
    }
    if (axis === "y") {
      g.rotation.order = "YXZ";
      g.rotation.x = Math.PI / 2;
    }
    return g;
  }

  function roundedPillShape(w, h, r) {
    const s = new THREE.Shape();
    const hw = w / 2, hh = h / 2;
    s.moveTo(-hw + r, -hh);
    s.lineTo(hw - r, -hh);
    s.quadraticCurveTo(hw, -hh, hw, -hh + r);
    s.lineTo(hw, hh - r);
    s.quadraticCurveTo(hw, hh, hw - r, hh);
    s.lineTo(-hw + r, hh);
    s.quadraticCurveTo(-hw, hh, -hw, hh - r);
    s.lineTo(-hw, -hh + r);
    s.quadraticCurveTo(-hw, -hh, -hw + r, -hh);
    return s;
  }

  function makeScallopedCapGeo(latSpan, lobes, waveAmp) {
    const geo = new THREE.SphereGeometry(RADIUS + 0.014, 112, 24, 0, TAU, 0, latSpan);
    const pos = geo.attributes.position;
    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i), y = pos.getY(i), z = pos.getZ(i);
      const phi = Math.atan2(x, z);
      const theta = Math.acos(Math.max(-1, Math.min(1, y / (RADIUS + 0.014))));
      const adj = theta * (1 + waveAmp * Math.cos(phi * lobes));
      pos.setXYZ(
        i,
        Math.sin(phi) * Math.sin(adj) * (RADIUS + 0.014),
        Math.cos(adj) * (RADIUS + 0.014),
        Math.cos(phi) * Math.sin(adj) * (RADIUS + 0.014),
      );
    }
    geo.computeVertexNormals();
    return geo;
  }

  const burnishedGold = new THREE.MeshPhysicalMaterial({
    color: 0xecc068,
    metalness: 0.9,
    roughness: 0.19,
    clearcoat: 0.65,
    clearcoatRoughness: 0.15,
  });
  const warmGlowMat = new THREE.MeshBasicMaterial({
    color: new THREE.Color(0xffdfa0).convertSRGBToLinear(),
    toneMapped: false,
  });
  const cyanGlowMat = new THREE.MeshBasicMaterial({
    color: new THREE.Color(0x52e5ff).convertSRGBToLinear(),
    toneMapped: false,
  });

  // Helper: Sculpted Meridian Arch Pillars connecting Base Shoulders -> Top Cap Rim
  // (Supports the fixed top cap, snow button & projector turret while the glass globe spins 360° inside!)
  function addMeridianArches(baseGrp, archMat, collarMat, accentMat = null) {
    for (const side of [-1, 1]) {
      const pts = [];
      for (let k = 0; k <= 36; k++) {
        const t = k / 36;
        const ang = -0.82 + t * 1.98;
        const r = RADIUS + 0.13;
        const x = side * Math.cos(ang) * r;
        const y = CENTER.y + Math.sin(ang) * r;
        if (y < 0.84) continue;
        pts.push(new THREE.Vector3(x, y, 0));
      }
      if (!pts.length) continue;
      curve(baseGrp, pts, 0.036, archMat);
      const bot = pts[0];
      const top = pts.at(-1);
      ball(baseGrp, 0.078, collarMat, bot.x, bot.y, bot.z);
      ball(baseGrp, 0.068, collarMat, top.x, top.y, top.z);
      if (accentMat) {
        for (const frac of [0.28, 0.5, 0.72]) {
          const p = pts[Math.floor(frac * (pts.length - 1))];
          ball(baseGrp, 0.052, accentMat, p.x, p.y, p.z);
        }
      }
    }
  }

  // =========================================================================
  // THEME 1: WOOD — Exact Original Turned-Wood Base & Ice-Crystal Cloud LCD!
  // =========================================================================
  const woodBase = new THREE.Group();
  const woodCap = new THREE.Group();
  const woodGauge = new THREE.Group();
  globe.add(woodBase);
  crown.add(woodCap);
  lcdFrame.add(woodGauge);

  const origBaseTimber = timberMaterial(0x794428);
  const origBaseProfile = [
    [0, 0.08], [1.76, 0.08], [2.02, 0.1], [2.15, 0.18], [2.17, 0.33],
    [2.12, 0.45], [1.98, 0.5], [2, 0.57], [2.09, 0.61], [2.08, 0.67],
    [1.98, 0.72], [1.94, 0.91], [1.9, 0.97], [0, 0.97],
  ];
  mesh(
    new THREE.LatheGeometry(origBaseProfile.map((p) => new THREE.Vector2(...p)), 128),
    origBaseTimber,
    woodBase,
  );
  torus(woodBase, 2.095, 0.025, 0.61, brass);
  torus(woodBase, 1.96, 0.025, 0.86, brass);
  torus(woodBase, 2.12, 0.022, 0.2, brass);
  torus(woodBase, 1.945, 0.028, 0.96, ivoryGlow);
  for (let i = 0; i < 36; i++) {
    const a = (i * TAU) / 36;
    bulb(woodBase, Math.sin(a) * 1.97, 0.92, Math.cos(a) * 1.97, 0.026);
  }
  // Original lower dark band + 72 vertical brass studs
  const origUnderLight = standard(0x241321, 0.33, 0.15);
  mesh(new THREE.CylinderGeometry(2.16, 2.176, 0.151, 128), origUnderLight, woodBase, 0, 0.299, 0);
  for (const h of [0.219, 0.374]) torus(woodBase, 2.15, 0.014, h, brass);
  const origStuds = [];
  for (let i = 0; i < 72; i++) {
    const a = (i * TAU) / 72;
    origStuds.push({
      x: Math.sin(a) * 2.17, y: 0.299, z: Math.cos(a) * 2.17,
      sx: 0.015, sy: i % 3 === 0 ? 0.047 : 0.014, sz: 0.015,
    });
  }
  instances(woodBase, sphereGeometry, brass, origStuds);
  addMeridianArches(woodBase, brass, brass);

  // Original Golden Scalloped Top Cap
  const origCrownMat = standard(0xf8b74c, 0.31, 0.58);
  origCrownMat.emissive.setHex(0x512008);
  mesh(makeScallopedCapGeo(0.47, 9, 0.17), origCrownMat, woodCap, 0, CENTER.y, 0);
  const origEdge = [];
  for (let i = 0; i <= 180; i++) {
    const a = (i / 180) * TAU;
    origEdge.push(onGlass(a, 0.47 * (1 + 0.17 * Math.cos(a * 9)), RADIUS + 0.025));
  }
  curve(woodCap, origEdge, 0.017, new THREE.MeshBasicMaterial({ color: 0xffbd5d, toneMapped: false }));

  // Original Ice-Crystal Cloud LCD Frame
  const crystalShape = new THREE.Shape();
  crystalShape.moveTo(-0.49, 0.02);
  crystalShape.quadraticCurveTo(-0.53, 0.08, -0.45, 0.115);
  crystalShape.bezierCurveTo(-0.3, 0.14, -0.13, 0.112, 0, 0.125);
  crystalShape.bezierCurveTo(0.18, 0.116, 0.34, 0.14, 0.46, 0.105);
  crystalShape.quadraticCurveTo(0.53, 0.08, 0.49, 0.005);
  crystalShape.quadraticCurveTo(0.5, -0.075, 0.43, -0.105);
  crystalShape.bezierCurveTo(0.25, -0.13, -0.28, -0.13, -0.44, -0.1);
  crystalShape.quadraticCurveTo(-0.52, -0.08, -0.49, 0.02);
  const woodIceGrp = new THREE.Group();
  woodIceGrp.scale.set(1.16, 1.14, 1);
  woodGauge.add(woodIceGrp);
  const woodRecess = mesh(
    new THREE.ShapeGeometry(crystalShape, 32),
    new THREE.MeshStandardMaterial({ color: 0x291a1a, roughness: 0.9 }),
    woodIceGrp, 0, -0.008, 0.001,
  );
  woodRecess.scale.set(1.1, 1.16, 1);
  mesh(
    new THREE.ExtrudeGeometry(crystalShape, {
      depth: 0.024, bevelEnabled: true, bevelThickness: 0.018, bevelSize: 0.018, bevelSegments: 3, curveSegments: 24,
    }),
    new THREE.MeshPhysicalMaterial({
      color: 0xc8e8ed, roughness: 0.26, metalness: 0.04, clearcoat: 0.9, clearcoatRoughness: 0.17, transparent: true, opacity: 0.82,
    }),
    woodIceGrp, 0, 0, 0.008,
  );

  // =========================================================================
  // THEME 2: TECH — Hublot-Inspired Skeleton Tourbillon Precision Steel Mechanics!
  // =========================================================================
  const techBase = new THREE.Group();
  const techCap = new THREE.Group();
  const techGauge = new THREE.Group();
  globe.add(techBase);
  crown.add(techCap);
  lcdFrame.add(techGauge);

  const satinSteel = new THREE.MeshPhysicalMaterial({
    color: 0xdbe4ee,
    metalness: 0.94,
    roughness: 0.22,
    clearcoat: 0.55,
    clearcoatRoughness: 0.18,
  });
  const gunmetalBridge = new THREE.MeshPhysicalMaterial({
    color: 0x334155,
    metalness: 0.88,
    roughness: 0.28,
    clearcoat: 0.35,
  });
  const darkTitanium = new THREE.MeshPhysicalMaterial({
    color: 0x161f2c,
    metalness: 0.86,
    roughness: 0.3,
  });
  const anodizedRed = new THREE.MeshPhysicalMaterial({
    color: 0xdc2626,
    metalness: 0.75,
    roughness: 0.22,
    clearcoat: 0.8,
  });
  const rubyJewel = new THREE.MeshPhysicalMaterial({
    color: 0xf43f5e,
    emissive: 0xbe123c,
    emissiveIntensity: 0.65,
    roughness: 0.08,
    metalness: 0.1,
    clearcoat: 1,
  });
  const sapphireCrystal = new THREE.MeshPhysicalMaterial({
    color: 0xe8f6ff,
    roughness: 0.04,
    metalness: 0.04,
    clearcoat: 1,
    clearcoatRoughness: 0.04,
    transparent: true,
    opacity: 0.19,
    depthWrite: false,
  });

  // Machined Satin-Steel Top & Bottom Bezel Flanges + 12 Iconic Hublot H-Screws!
  mesh(new THREE.CylinderGeometry(2.22, 2.28, 0.14, 96), darkTitanium, techBase, 0, 0.13, 0);
  mesh(new THREE.CylinderGeometry(2.02, 2.18, 0.13, 96), satinSteel, techBase, 0, 0.905, 0);
  torus(techBase, 2.24, 0.025, 0.2, satinSteel);
  torus(techBase, 2.15, 0.024, 0.85, satinSteel);
  torus(techBase, 1.98, 0.022, 0.96, gunmetalBridge);
  torus(techBase, 2.17, 0.01, 0.215, cyanGlowMat);

  // 12 Recessed Hublot-style H-Screws around the top brushed-steel bezel + 8 skeleton pillars
  for (let i = 0; i < 12; i++) {
    const a = (i * TAU) / 12;
    const sx = Math.sin(a) * 2.09, sz = Math.cos(a) * 2.09;
    const screw = new THREE.Group();
    screw.position.set(sx, 0.93, sz);
    screw.rotation.y = a;
    techBase.add(screw);
    mesh(new THREE.CylinderGeometry(0.042, 0.042, 0.025, 16), gunmetalBridge, screw);
    block(screw, 0.055, 0.028, 0.012, darkTitanium, 0, 0.004, 0);
  }
  for (let i = 0; i < 8; i++) {
    const a = (i * TAU) / 8 + Math.PI / 8;
    const cx = Math.sin(a) * 2.08, cz = Math.cos(a) * 2.08;
    mesh(new THREE.CylinderGeometry(0.032, 0.032, 0.66, 16), satinSteel, techBase, cx, 0.52, cz);
    // Horizontal skeleton bridge arm tying each pillar inward to the movement!
    const arm = block(techBase, 0.04, 0.035, 0.65, gunmetalBridge, Math.sin(a) * 1.72, 0.52, Math.cos(a) * 1.72);
    arm.rotation.y = a;
  }

  // PRECISION HOROLOGY MOVEMENT INSIDE THE TRANSPARENT SAPPHIRE CYLINDER!
  const techGears = [];
  // Central skeleton mainplate ring & bridges
  torus(techBase, 1.48, 0.028, 0.52, gunmetalBridge);
  torus(techBase, 0.85, 0.024, 0.32, gunmetalBridge);
  torus(techBase, 0.85, 0.024, 0.72, gunmetalBridge);
  for (let i = 0; i < 3; i++) {
    const a = (i * TAU) / 3;
    const br = block(techBase, 2.85, 0.032, 0.075, gunmetalBridge, 0, 0.73, 0);
    br.rotation.y = a;
  }

  // Multi-tiered ultra-fine machined steel gears with ruby jewel bearings!
  const mainBarrel = makeFineGear(0.95, 36, 0.048, satinSteel, "y", rubyJewel);
  mainBarrel.position.set(0, 0.42, 0);
  techBase.add(mainBarrel);
  techGears.push({ mesh: mainBarrel, axis: "y", speed: 0.35 });

  const escapeWheel = makeFineGear(0.68, 28, 0.042, gunmetalBridge, "y", rubyJewel);
  escapeWheel.position.set(0, 0.64, 0);
  techBase.add(escapeWheel);
  techGears.push({ mesh: escapeWheel, axis: "y", speed: -0.58 });

  // 8 Interlocking fine-toothed horology gears around the movement perimeter
  for (let i = 0; i < 8; i++) {
    const a = (i * TAU) / 8 + 0.18;
    const rDist = i % 2 === 0 ? 1.42 : 1.22;
    const gy = i % 2 === 0 ? 0.42 : 0.62;
    const gr = i % 2 === 0 ? 0.44 : 0.34;
    const teeth = i % 2 === 0 ? 28 : 22;
    const g = makeFineGear(gr, teeth, 0.044, i % 2 === 0 ? satinSteel : gunmetalBridge, "y", rubyJewel);
    g.position.set(Math.sin(a) * rDist, gy, Math.cos(a) * rDist);
    techBase.add(g);
    techGears.push({ mesh: g, axis: "y", speed: i % 2 === 0 ? -0.82 : 1.15 });
    mesh(
      new THREE.CylinderGeometry(0.02, 0.02, 0.64, 12),
      satinSteel,
      techBase,
      Math.sin(a) * rDist, 0.52, Math.cos(a) * rDist,
    );
  }

  // HERO DETAIL: 2 Horizontal Front-Deck Hublot Tourbillon Escapements mounted on vertical steel shafts!
  // (100% horizontal coplanar Swiss watch caliber — zero unnatural vertical gears!)
  for (const side of [-1, 1]) {
    const tx = side * 1.15;
    const tz = 1.18;
    const tourb = new THREE.Group();
    tourb.position.set(tx, 0.52, tz);
    techBase.add(tourb);
    // Vertical steel main axle connecting top & bottom flange plates
    mesh(new THREE.CylinderGeometry(0.024, 0.024, 0.66, 14), satinSteel, tourb);
    // Horizontal machined steel tourbillon cage ring
    torus(tourb, 0.34, 0.02, 0, satinSteel);
    torus(tourb, 0.34, 0.014, 0.12, gunmetalBridge);
    // Horizontal fine-toothed escapement gear spinning on the vertical shaft
    const innerG = makeFineGear(0.3, 28, 0.032, gunmetalBridge, "y", rubyJewel);
    innerG.position.y = -0.04;
    tourb.add(innerG);
    techGears.push({ mesh: innerG, axis: "y", speed: side * -1.45 });
    // Iconic horizontal 3-arm crimson-anodized Hublot tourbillon bridge spinning on top!
    const cage = new THREE.Group();
    cage.position.y = 0.09;
    tourb.add(cage);
    for (let k = 0; k < 3; k++) {
      const ca = (k * TAU) / 3;
      const arm = block(cage, 0.28, 0.024, 0.03, anodizedRed, Math.cos(ca) * 0.14, 0, Math.sin(ca) * 0.14);
      arm.rotation.y = -ca;
    }
    ball(cage, 0.046, rubyJewel, 0, 0.015, 0);
    techGears.push({ mesh: cage, axis: "y", speed: side * 1.0 });
  }

  // Ultra-clear Sapphire Crystal Outer Cylinder Wall
  const techGlassWall = mesh(
    new THREE.CylinderGeometry(2.08, 2.13, 0.65, 96, 1, true),
    sapphireCrystal,
    techBase,
    0, 0.525, 0,
  );
  techGlassWall.renderOrder = 6;

  // Tech Top Cap: Hublot Satin-Steel Skeleton Bezel Dome + 6 H-Screws + Cyan Ring
  mesh(new THREE.SphereGeometry(RADIUS + 0.015, 72, 18, 0, TAU, 0, 0.42), darkTitanium, techCap, 0, CENTER.y, 0);
  const techRingPts = [];
  for (let i = 0; i <= 96; i++) techRingPts.push(onGlass((i / 96) * TAU, 0.42, RADIUS + 0.028));
  curve(techCap, techRingPts, 0.024, satinSteel);
  const techCyanPts = [];
  for (let i = 0; i <= 96; i++) techCyanPts.push(onGlass((i / 96) * TAU, 0.36, RADIUS + 0.03));
  curve(techCap, techCyanPts, 0.011, cyanGlowMat);
  for (let i = 0; i < 6; i++) {
    const a = (i * TAU) / 6;
    const p = onGlass(a, 0.41, RADIUS + 0.042);
    ball(techCap, 0.045, satinSteel, p.x, p.y, p.z);
    ball(techCap, 0.022, anodizedRed, p.x, p.y + 0.015, p.z);
  }

  // Tech Gauge Housing: Brushed-Steel Skeleton Watch Bezel + 4 H-Screws + Ruby Accents
  block(techGauge, 1.06, 0.38, 0.048, darkTitanium, 0, -0.01, 0.008);
  block(techGauge, 1.1, 0.026, 0.065, satinSteel, 0, 0.19, 0.014);
  block(techGauge, 1.1, 0.026, 0.065, satinSteel, 0, -0.21, 0.014);
  block(techGauge, 0.024, 0.38, 0.065, satinSteel, -0.535, -0.01, 0.014);
  block(techGauge, 0.024, 0.38, 0.065, satinSteel, 0.535, -0.01, 0.014);
  for (const [sx, sy] of [[-0.50, 0.155], [0.50, 0.155], [-0.50, -0.175], [0.50, -0.175]]) {
    ball(techGauge, 0.022, rubyJewel, sx, sy, 0.052);
  }

  // =========================================================================
  // THEME 3: CAKE — Refined Fairytale Strawberry-Buttercream Patisserie Cake!
  // =========================================================================
  const cakeBase = new THREE.Group();
  const cakeCap = new THREE.Group();
  const cakeGauge = new THREE.Group();
  globe.add(cakeBase);
  crown.add(cakeCap);
  lcdFrame.add(cakeGauge);

  const buttercream = new THREE.MeshPhysicalMaterial({
    color: 0xfff3dc,
    roughness: 0.34,
    metalness: 0.01,
    clearcoat: 0.45,
    clearcoatRoughness: 0.24,
  });
  const blushCream = new THREE.MeshPhysicalMaterial({
    color: 0xffc6d3,
    roughness: 0.44,
    metalness: 0.01,
    clearcoat: 0.3,
  });
  const glossyBerry = new THREE.MeshPhysicalMaterial({
    color: 0xc8142b,
    roughness: 0.15,
    metalness: 0.04,
    clearcoat: 0.96,
    clearcoatRoughness: 0.08,
  });
  const mintLeaf = standard(0x2e8b47, 0.4, 0.04);
  const caramelWafer = standard(0xc8823c, 0.48, 0.06);
  const pistachioMacaron = standard(0xb5e2b5, 0.45, 0.04);
  const roseMacaron = standard(0xf59eb4, 0.42, 0.04);

  // Scalloped Cream-Porcelain & Gold Cake Stand Platter
  mesh(new THREE.CylinderGeometry(2.4, 2.16, 0.1, 96), buttercream, cakeBase, 0, 0.09, 0);
  torus(cakeBase, 2.4, 0.024, 0.135, burnishedGold);
  const platterBeads = [];
  for (let i = 0; i < 44; i++) {
    const a = (i * TAU) / 44;
    platterBeads.push({ x: Math.sin(a) * 2.38, y: 0.13, z: Math.cos(a) * 2.38, r: 0.046 });
  }
  instances(cakeBase, sphereGeometry, buttercream, platterBeads);

  // Two-tone Pastel Blush-Strawberry & Warm Vanilla Buttercream Cake Body
  mesh(new THREE.CylinderGeometry(2.06, 2.12, 0.68, 96), blushCream, cakeBase, 0, 0.48, 0);
  // Warm caramel-gold ribbon wrap around bottom + cute pastel macarons perched around the lower rim!
  mesh(new THREE.CylinderGeometry(2.13, 2.14, 0.1, 96), roseMacaron, cakeBase, 0, 0.21, 0);
  torus(cakeBase, 2.135, 0.014, 0.26, burnishedGold);
  for (let i = 0; i < 12; i++) {
    const a = (i * TAU) / 12;
    const frontAng = Math.abs(Math.atan2(Math.sin(a), Math.cos(a)));
    if (frontAng < 0.42) continue;
    const mx = Math.sin(a) * 2.24, mz = Math.cos(a) * 2.24;
    const macMat = i % 2 === 0 ? pistachioMacaron : roseMacaron;
    mesh(new THREE.CylinderGeometry(0.11, 0.11, 0.045, 18), macMat, cakeBase, mx, 0.22, mz);
    mesh(new THREE.CylinderGeometry(0.105, 0.105, 0.032, 18), buttercream, cakeBase, mx, 0.185, mz);
    mesh(new THREE.CylinderGeometry(0.11, 0.11, 0.045, 18), macMat, cakeBase, mx, 0.15, mz);
  }

  // Glossy Warm Vanilla-Cream Blanket + Organic Melting White-Chocolate Frosting Drips
  mesh(new THREE.CylinderGeometry(1.96, 2.1, 0.18, 96), buttercream, cakeBase, 0, 0.87, 0);
  for (let i = 0; i < 30; i++) {
    const a = (i * TAU) / 30;
    const frontAng = Math.abs(Math.atan2(Math.sin(a), Math.cos(a)));
    if (frontAng < 0.34) continue;
    const len = 0.13 + 0.17 * Math.abs(Math.sin(i * 1.9 + 0.4));
    const dx = Math.sin(a) * 2.09, dz = Math.cos(a) * 2.09;
    mesh(new THREE.CylinderGeometry(0.052, 0.042, len, 12), buttercream, cakeBase, dx, 0.81 - len * 0.5, dz);
    ball(cakeBase, 0.052, buttercream, dx, 0.81 - len, dz);
  }

  // 16 Plump Upright Glossy Strawberries seated on Tall Piped Buttercream Swirls!
  const uprightBerryGeo = new THREE.ConeGeometry(0.088, 0.175, 18);
  for (let i = 0; i < 16; i++) {
    const a = (i * TAU) / 16 + Math.PI / 16;
    const sx = Math.sin(a) * 2.03, sz = Math.cos(a) * 2.03;
    // Tall piped buttercream rosette underneath every piece
    ball(cakeBase, 0.105, buttercream, sx, 0.92, sz, 1.1, 0.72, 1.1);
    if (i % 2 === 0) {
      ball(cakeBase, 0.086, glossyBerry, sx, 0.99, sz);
      mesh(uprightBerryGeo, glossyBerry, cakeBase, sx, 1.07, sz);
      ball(cakeBase, 0.06, mintLeaf, sx, 0.96, sz, 1.5, 0.35, 1.5);
    } else {
      ball(cakeBase, 0.072, buttercream, sx, 0.99, sz);
      ball(cakeBase, 0.032, burnishedGold, sx, 1.06, sz);
    }
  }
  addMeridianArches(cakeBase, buttercream, roseMacaron, burnishedGold);

  // Cake Top Cap: Warm Whipped-Buttercream Scalloped Frosting + Pink Piping + Strawberries
  mesh(makeScallopedCapGeo(0.48, 12, 0.14), buttercream, cakeCap, 0, CENTER.y, 0);
  const cakeCapEdge = [];
  for (let i = 0; i <= 140; i++) {
    const a = (i / 140) * TAU;
    cakeCapEdge.push(onGlass(a, 0.48 * (1 + 0.14 * Math.cos(a * 12)), RADIUS + 0.024));
  }
  curve(cakeCap, cakeCapEdge, 0.022, roseMacaron);
  for (let i = 0; i < 8; i++) {
    const a = (i * TAU) / 8;
    const p = onGlass(a, 0.35, RADIUS + 0.052);
    ball(cakeCap, 0.068, i % 2 === 0 ? glossyBerry : buttercream, p.x, p.y, p.z);
    if (i % 2 === 0) ball(cakeCap, 0.034, mintLeaf, p.x, p.y + 0.052, p.z);
  }

  // Cake Gauge Housing: Caramel Biscuit Frame + Mini Berry Garnish
  const biscuitShape = roundedPillShape(1.04, 0.35, 0.17);
  biscuitShape.holes.push(roundedPillShape(0.92, 0.27, 0.13));
  mesh(
    new THREE.ExtrudeGeometry(biscuitShape, {
      depth: 0.034, bevelEnabled: true, bevelThickness: 0.015, bevelSize: 0.014, bevelSegments: 3, curveSegments: 28,
    }),
    caramelWafer,
    cakeGauge, 0, -0.01, 0.008,
  );
  mesh(new THREE.ShapeGeometry(roundedPillShape(0.94, 0.28, 0.135), 28), buttercream, cakeGauge, 0, -0.01, 0.016);
  ball(cakeGauge, 0.055, glossyBerry, -0.49, 0.12, 0.055);
  ball(cakeGauge, 0.055, glossyBerry, 0.49, 0.12, 0.055);

  // =========================================================================
  // THEME 4: CHRISTMAS — Royal Christmas Crimson-Red & Burnished-Gold Clocktower!
  // =========================================================================
  const xmasBase = new THREE.Group();
  const xmasCap = new THREE.Group();
  const xmasGauge = new THREE.Group();
  globe.add(xmasBase);
  crown.add(xmasCap);
  lcdFrame.add(xmasGauge);

  // Calibrated Deep Royal Christmas Crimson-Red (rich saturated ruby-red under lights, NEVER pink!)
  const royalChristmasRed = new THREE.MeshPhysicalMaterial({
    color: new THREE.Color(0x8a0918).convertSRGBToLinear(),
    emissive: new THREE.Color(0x220205).convertSRGBToLinear(),
    roughness: 0.24,
    metalness: 0.16,
    clearcoat: 0.9,
    clearcoatRoughness: 0.13,
  });
  const deepRubyPlinth = new THREE.MeshPhysicalMaterial({
    color: new THREE.Color(0x3a050c).convertSRGBToLinear(),
    roughness: 0.3,
    metalness: 0.2,
    clearcoat: 0.72,
  });
  const hollyGreen = standard(0x14532d, 0.35, 0.1);
  const hollyBerry = standard(0xdc2626, 0.2, 0.15);

  const octProfile = [
    [0, 0.06], [2.05, 0.06], [2.32, 0.11], [2.36, 0.21], [2.2, 0.28],
    [2.16, 0.78], [2.24, 0.86], [2.12, 0.93], [1.96, 0.97], [0, 0.97],
  ];
  const octGeo = new THREE.LatheGeometry(octProfile.map((p) => new THREE.Vector2(...p)), 8);
  octGeo.rotateY(Math.PI / 8);
  octGeo.computeVertexNormals();
  mesh(octGeo, royalChristmasRed, xmasBase);

  const plinthGeo = new THREE.LatheGeometry(
    [[1.95, 0.05], [2.36, 0.1], [2.4, 0.21], [2.23, 0.28]].map((p) => new THREE.Vector2(...p)),
    8,
  );
  plinthGeo.rotateY(Math.PI / 8);
  plinthGeo.computeVertexNormals();
  mesh(plinthGeo, deepRubyPlinth, xmasBase);

  function octRing(r, tube, y) {
    const g = new THREE.TorusGeometry(r, tube, 12, 8);
    g.rotateX(Math.PI / 2);
    g.rotateY(Math.PI / 8);
    return mesh(g, burnishedGold, xmasBase, 0, y, 0);
  }
  octRing(2.38, 0.028, 0.21);
  octRing(2.21, 0.022, 0.285);
  octRing(2.23, 0.026, 0.855);
  torus(xmasBase, 1.97, 0.028, 0.955, burnishedGold);

  const xmasGears = [];
  for (let i = 0; i < 8; i++) {
    const va = (i * TAU) / 8 + Math.PI / 8;
    const vx = Math.sin(va) * 2.21, vz = Math.cos(va) * 2.21;
    mesh(new THREE.CylinderGeometry(0.055, 0.072, 0.62, 12), burnishedGold, xmasBase, vx, 0.56, vz);
    ball(xmasBase, 0.075, burnishedGold, vx, 0.89, vz);
    ball(xmasBase, 0.088, deepRubyPlinth, vx * 1.03, 0.09, vz * 1.03);
    if (i === 0) continue;
    const fa = (i * TAU) / 8;
    const faceGrp = new THREE.Group();
    faceGrp.position.set(Math.sin(fa) * 2.02, 0.54, Math.cos(fa) * 2.02);
    faceGrp.rotation.y = fa;
    xmasBase.add(faceGrp);
    block(faceGrp, 0.86, 0.42, 0.04, deepRubyPlinth, 0, -0.02, 0);
    mesh(new THREE.PlaneGeometry(0.68, 0.3), warmGlowMat, faceGrp, 0, -0.02, 0.024);
    for (const mx of [-0.18, 0, 0.18])
      block(faceGrp, 0.024, 0.34, 0.03, burnishedGold, mx, -0.02, 0.032);
    block(faceGrp, 0.74, 0.026, 0.032, burnishedGold, 0, 0.14, 0.032);
    block(faceGrp, 0.74, 0.026, 0.032, burnishedGold, 0, -0.18, 0.032);
    if (i === 1 || i === 7) {
      const g1 = makeFineGear(0.145, 16, 0.028, burnishedGold, "z");
      g1.position.set(-0.14, 0.01, 0.048);
      faceGrp.add(g1);
      xmasGears.push({ mesh: g1, dir: i === 1 ? 1 : -1 });
      const g2 = makeFineGear(0.105, 14, 0.028, burnishedGold, "z");
      g2.position.set(0.12, -0.04, 0.052);
      faceGrp.add(g2);
      xmasGears.push({ mesh: g2, dir: i === 1 ? -1.4 : 1.4 });
    }
  }
  // Sculpted burnished-gold meridian arch pillars connecting octagonal base -> fixed crimson-gold top cap & projector!
  addMeridianArches(xmasBase, burnishedGold, burnishedGold, royalChristmasRed);
  for (let i = 0; i < 32; i++) {
    const a = (i * TAU) / 32;
    bulb(xmasBase, Math.sin(a) * 1.98, 0.935, Math.cos(a) * 1.98, 0.022);
  }

  // Christmas Top Cap: Royal Christmas Crimson-Red & Gold Holly Wreath Crown!
  mesh(makeScallopedCapGeo(0.46, 8, 0.18), royalChristmasRed, xmasCap, 0, CENTER.y, 0);
  const xmasEdge = [];
  for (let i = 0; i <= 128; i++) {
    const a = (i / 128) * TAU;
    xmasEdge.push(onGlass(a, 0.46 * (1 + 0.18 * Math.cos(a * 8)), RADIUS + 0.026));
  }
  curve(xmasCap, xmasEdge, 0.02, burnishedGold);
  for (let i = 0; i < 16; i++) {
    const a = (i * TAU) / 16;
    const p = onGlass(a, 0.38, RADIUS + 0.048);
    ball(xmasCap, 0.065, hollyGreen, p.x, p.y, p.z, 1.4, 0.55, 1.0);
    if (i % 2 === 0) {
      const bp = onGlass(a + 0.09, 0.36, RADIUS + 0.068);
      ball(xmasCap, 0.036, hollyBerry, bp.x, bp.y, bp.z);
    }
  }

  // Christmas Gauge Housing: Crimson-Gold Arch + Twin 3D Glowing Liquid-Tube Glass Thermometers
  block(xmasGauge, 1.04, 0.42, 0.05, deepRubyPlinth, 0, -0.01, 0);
  block(xmasGauge, 1.08, 0.032, 0.075, burnishedGold, 0, 0.21, 0.01);
  block(xmasGauge, 1.08, 0.032, 0.075, burnishedGold, 0, -0.23, 0.01);
  const glassTubeMat = new THREE.MeshPhysicalMaterial({
    color: 0xe6f8ff, roughness: 0.06, metalness: 0.05, transparent: true, opacity: 0.36, clearcoat: 1,
  });
  const insideLiquidMat = new THREE.MeshBasicMaterial({
    color: new THREE.Color(0xffb44c).convertSRGBToLinear(), toneMapped: false,
  });
  const outsideLiquidMat = new THREE.MeshBasicMaterial({
    color: new THREE.Color(0x52d4ff).convertSRGBToLinear(), toneMapped: false,
  });
  function buildTube(xPos, liqMat) {
    const g = new THREE.Group();
    g.position.set(xPos, -0.01, 0.055);
    xmasGauge.add(g);
    mesh(new THREE.CylinderGeometry(0.044, 0.044, 0.36, 18), glassTubeMat, g, 0, 0.01, 0);
    ball(g, 0.068, glassTubeMat, 0, -0.17, 0);
    ball(g, 0.048, liqMat, 0, -0.17, 0);
    mesh(new THREE.CylinderGeometry(0.052, 0.052, 0.032, 18), burnishedGold, g, 0, 0.195, 0);
    ball(g, 0.035, burnishedGold, 0, 0.225, 0);
    torus(g, 0.052, 0.01, -0.12, burnishedGold);
    const col = mesh(new THREE.CylinderGeometry(0.025, 0.025, 0.32, 14), liqMat, g, 0, -0.16, 0);
    col.geometry.translate(0, 0.16, 0);
    return col;
  }
  const insideLiquidCol = buildTube(-0.46, insideLiquidMat);
  const outsideLiquidCol = buildTube(0.46, outsideLiquidMat);
  mesh(new THREE.TorusGeometry(0.34, 0.018, 12, 36, Math.PI), burnishedGold, xmasGauge, 0, 0.02, 0.045);

  // =========================================================================
  // THEME MANAGER, SYNCED TOP SNOW-KNOB BUTTON & PER-THEME CLIMATE DIALS
  // =========================================================================
  const groups = {
    wood: { base: woodBase, cap: woodCap, gauge: woodGauge },
    cake: { base: cakeBase, cap: cakeCap, gauge: cakeGauge },
    christmas: { base: xmasBase, cap: xmasCap, gauge: xmasGauge },
  };
  techBase.visible = techCap.visible = techGauge.visible = false;

  // Sync top snow button materials for each of the 4 themes!
  const KNOB_PALETTES = {
    wood: { coin: 0xb9823f, enamel: 0x8c1524, trim: 0xffbd5d, glyph: 0xffedb5, glow: 0xffe4a8 },
    tech: { coin: 0xcbd5e1, enamel: 0x0f172a, trim: 0x52e5ff, glyph: 0xbef6ff, glow: 0x52e5ff },
    cake: { coin: 0xe6b472, enamel: 0xf46284, trim: 0xfffaf0, glyph: 0xffffff, glow: 0xffc2d4 },
    christmas: { coin: 0xecc068, enamel: 0x9e0f20, trim: 0xffe08a, glyph: 0xfff6d2, glow: 0xffd27a },
  };

  let current = "christmas";
  let lastInside = 19, lastOutside = 20;

  function drawLcdForTheme(inside, outside) {
    lastInside = inside;
    lastOutside = outside;
    const ctx = lcdContext;
    ctx.clearRect(0, 0, 1024, 384);

    if (current === "wood") {
      // Exact Original Ice-Crystal Cloud LCD Design
      const frost = ctx.createLinearGradient(0, 0, 0, 384);
      frost.addColorStop(0, "rgba(168,213,225,.88)");
      frost.addColorStop(0.52, "rgba(92,157,180,.80)");
      frost.addColorStop(1, "rgba(133,192,207,.86)");
      ctx.fillStyle = frost;
      ctx.beginPath();
      ctx.roundRect(12, 16, 1000, 352, 140);
      ctx.fill();
      ctx.textAlign = "center";
      ctx.fillStyle = "#366376";
      ctx.font = "600 28px Georgia";
      ctx.fillText("nono  ·  ICE CRYSTAL", 512, 72);
      ctx.fillStyle = "#1f4758";
      ctx.font = "700 36px sans-serif";
      ctx.fillText("球 内", 275, 140);
      ctx.fillText("球 外", 749, 140);
      ctx.shadowColor = "#ddfaff";
      ctx.shadowBlur = 18;
      ctx.fillStyle = "#ffffff";
      ctx.font = "700 112px Georgia";
      ctx.fillText(inside.toFixed(1) + "°", 275, 268);
      ctx.fillText(outside.toFixed(1) + "°", 749, 268);
      ctx.shadowBlur = 0;
      ctx.fillStyle = "#386272";
      ctx.font = "26px sans-serif";
      ctx.fillText("轻触调节", 512, 336);
    } else if (current === "tech") {
      // Hublot Skeleton Chronograph Telemetry HUD
      const g = ctx.createLinearGradient(0, 0, 0, 384);
      g.addColorStop(0, "rgba(9, 16, 28, 0.96)");
      g.addColorStop(1, "rgba(5, 10, 18, 0.98)");
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.roundRect(8, 8, 1008, 368, 22);
      ctx.fill();
      ctx.strokeStyle = "rgba(82, 229, 255, 0.14)";
      ctx.lineWidth = 2;
      for (let x = 64; x < 980; x += 64) {
        ctx.beginPath(); ctx.moveTo(x, 20); ctx.lineTo(x, 364); ctx.stroke();
      }
      ctx.strokeStyle = "rgba(148, 163, 184, 0.72)";
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.roundRect(14, 14, 996, 356, 18);
      ctx.stroke();
      const inBar = Math.max(0.1, Math.min(1, (inside + 4) / 34));
      const outBar = Math.max(0.1, Math.min(1, (outside + 2) / 26));
      ctx.fillStyle = "rgba(255,255,255,0.1)";
      ctx.fillRect(68, 294, 380, 18);
      ctx.fillRect(576, 294, 380, 18);
      ctx.fillStyle = inside > 14 ? "#ef4444" : "#38bdf8";
      ctx.fillRect(68, 294, 380 * inBar, 18);
      ctx.fillStyle = outside <= 6 ? "#22d3ee" : "#94a3b8";
      ctx.fillRect(576, 294, 380 * outBar, 18);
      ctx.textAlign = "center";
      ctx.fillStyle = "#e2e8f0";
      ctx.font = "700 24px Consolas, monospace";
      ctx.fillText("CHRONO // NONO TOURBILLON THERMAL", 512, 56);
      ctx.fillStyle = "#94a3b8";
      ctx.font = "700 28px Consolas, 'Microsoft YaHei', monospace";
      ctx.fillText("CORE · 球内", 258, 118);
      ctx.fillText("EXT · 球外", 766, 118);
      ctx.shadowColor = "rgba(82, 229, 255, 0.7)";
      ctx.shadowBlur = 16;
      ctx.fillStyle = inside > 14 ? "#fca5a5" : "#7dd3fc";
      ctx.font = "800 108px Consolas, monospace";
      ctx.fillText(inside.toFixed(1) + "°", 258, 244);
      ctx.fillStyle = outside <= 6 ? "#52e5ff" : "#f1f5f9";
      ctx.fillText(outside.toFixed(1) + "°", 766, 244);
      ctx.shadowBlur = 0;
      ctx.fillStyle = "rgba(148, 163, 184, 0.85)";
      ctx.font = "600 22px Consolas, 'Microsoft YaHei', monospace";
      ctx.fillText("[ TAP TO CALIBRATE ]", 512, 350);
    } else if (current === "cake") {
      // Refined Strawberry-Buttercream Biscuit Plaque
      const g = ctx.createLinearGradient(0, 0, 0, 384);
      g.addColorStop(0, "#fffdf8");
      g.addColorStop(1, "#ffebf0");
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.roundRect(10, 10, 1004, 364, 150);
      ctx.fill();
      ctx.strokeStyle = "#f48fb1";
      ctx.setLineDash([14, 10]);
      ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.roundRect(24, 24, 976, 336, 138);
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.textAlign = "center";
      ctx.fillStyle = "#c8284e";
      ctx.font = "700 28px Georgia, serif";
      ctx.fillText("🍓  nono · Sweet Patisserie  🍓", 512, 70);
      ctx.fillStyle = "#8c463a";
      ctx.font = "700 34px 'Microsoft YaHei', sans-serif";
      ctx.fillText("蛋糕屋", 275, 134);
      ctx.fillText("窗外雪", 749, 134);
      ctx.fillStyle = "#7a2420";
      ctx.font = "800 108px Georgia, serif";
      ctx.fillText(inside.toFixed(1) + "°", 275, 266);
      ctx.fillStyle = outside <= 6 ? "#0284c7" : "#a82e48";
      ctx.fillText(outside.toFixed(1) + "°", 749, 266);
      ctx.fillStyle = "#b5645a";
      ctx.font = "600 25px 'Microsoft YaHei', sans-serif";
      ctx.fillText("轻触调节甜点温度 ~", 512, 338);
    } else {
      // Royal Christmas Crimson-Red & Gold Clocktower + Live 3D Thermometer Tubes
      const inFrac = Math.max(0.14, Math.min(1, (inside + 4) / 34));
      const outFrac = Math.max(0.14, Math.min(1, (outside + 2) / 26));
      insideLiquidCol.scale.y = inFrac;
      outsideLiquidCol.scale.y = outFrac;
      insideLiquidMat.color.setHex(inside > 14 ? 0xffb347 : 0x7dd3fc).convertSRGBToLinear();
      outsideLiquidMat.color.setHex(outside <= 6 ? 0x38d9ff : 0xffd584).convertSRGBToLinear();

      const bg = ctx.createLinearGradient(0, 0, 0, 384);
      bg.addColorStop(0, "rgba(68, 10, 18, 0.95)");
      bg.addColorStop(0.55, "rgba(38, 6, 12, 0.97)");
      bg.addColorStop(1, "rgba(62, 9, 16, 0.95)");
      ctx.fillStyle = bg;
      ctx.beginPath();
      ctx.roundRect(10, 10, 1004, 364, 48);
      ctx.fill();
      ctx.strokeStyle = "rgba(242, 204, 122, 0.78)";
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.roundRect(16, 16, 992, 352, 42);
      ctx.stroke();
      ctx.textAlign = "center";
      ctx.fillStyle = "rgba(252, 218, 146, 0.94)";
      ctx.font = "700 28px Georgia, serif";
      ctx.fillText("✦  nono · 圣诞温控仪  ✦", 512, 64);
      ctx.fillStyle = "rgba(252, 232, 198, 0.88)";
      ctx.font = "700 34px 'Microsoft YaHei', sans-serif";
      ctx.fillText("球内", 265, 132);
      ctx.fillStyle = outside <= 6 ? "#8ee8ff" : "rgba(246, 226, 206, 0.88)";
      ctx.fillText("球外", 759, 132);
      ctx.shadowColor = inside > 14 ? "rgba(255, 192, 92, 0.78)" : "rgba(125, 211, 252, 0.78)";
      ctx.shadowBlur = 22;
      ctx.fillStyle = inside > 14 ? "#fff0c8" : "#d8f5ff";
      ctx.font = "800 108px Georgia, serif";
      ctx.fillText(inside.toFixed(1) + "°", 265, 266);
      ctx.shadowColor = outside <= 6 ? "rgba(56, 217, 255, 0.85)" : "rgba(255, 218, 142, 0.7)";
      ctx.fillStyle = outside <= 6 ? "#9cf0ff" : "#fff4dc";
      ctx.fillText(outside.toFixed(1) + "°", 759, 266);
      ctx.shadowBlur = 0;
      ctx.fillStyle = "rgba(248, 216, 156, 0.78)";
      ctx.font = "600 26px 'Microsoft YaHei', sans-serif";
      ctx.fillText("点击调节温差起雾", 512, 342);
    }
    lcdTexture.needsUpdate = true;
  }

  function setTheme(name) {
    if (!groups[name]) return;
    current = name;
    for (const [key, g] of Object.entries(groups)) {
      const vis = key === name;
      g.base.visible = vis;
      g.cap.visible = vis;
      g.gauge.visible = vis;
    }
    // Sync Top Snow-Knob Button Materials!
    const p = KNOB_PALETTES[name];
    if (knobMats && p) {
      knobMats.coinMat.color.setHex(p.coin).convertSRGBToLinear();
      knobMats.enamel.color.setHex(p.enamel).convertSRGBToLinear();
      knobMats.trim.color.setHex(p.trim);
      knobMats.glyph.color.setHex(p.glyph);
      knobMats.switchGlow.material.color.setHex(p.glow);
    }
    drawLcdForTheme(lastInside, lastOutside);
  }

  function update(dt, snowing, snowEnergy) {
    const mult = snowing || snowEnergy > 0.3 ? 2.4 : 1.0;
    if (current === "tech") {
      for (const g of techGears) {
        g.mesh.rotation[g.axis] += dt * g.speed * mult;
      }
    } else if (current === "christmas") {
      for (const g of xmasGears) {
        g.mesh.rotation.z += dt * 0.45 * mult * g.dir;
      }
    }
  }

  setTheme("christmas");

  return {
    bases: [woodBase, techBase, cakeBase, xmasBase],
    setTheme,
    get current() {
      return current;
    },
    drawLcd: drawLcdForTheme,
    update,
  };
}
