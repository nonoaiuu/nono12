// New Custom Interior Layout inside the "一二布布 · 圣诞树小屋" 3D Cabin:
// - North Wall Center: Christmas Fireplace (christmas_fireplace.glb)
// - North-West Wall: Bookshelf (new_bookshelf.glb) | North-East Wall: Wood Cabinet (wood_cabinet.glb)
// - Center Axis (facing Fireplace): Marble Round Coffee Table (marble_table.glb) with Crystal Snowglobe on top!
// - Directly Opposite Fireplace (behind Coffee Table): Cloud Sofa (cloud_sofa.glb)
// - West Wall (flush against wall): Study Desk (study_desk.glb)
// - Plus original cabin architecture, wood floor, baroque Yier & Bubu frames, chandeliers & floor lamp!
export function winterRoom({
  room,
  halo,
}) {
  const ROOM_HALF = 12.2;
  const ROOM_SIZE = ROOM_HALF * 2;
  const ROOM_H = 13.8;
  const CABIN_SCALE = 2.05;

  // Black-Walnut Round Coffee Table positioned close to the South Wall Sofa (z=10.25),
  // opening a wide cinema view toward the North Wall Fireplace & Giant Projection Wall!
  const TABLE_X = 0;
  const TABLE_Z = 1.6;

  const TABLE_TOP_Y = 1.38;
  const cabinRoot = new THREE.Group();
  cabinRoot.name = "YierBubuCabinRoom";
  cabinRoot.scale.setScalar(CABIN_SCALE);
  cabinRoot.position.set(-TABLE_X * CABIN_SCALE, -TABLE_TOP_Y * CABIN_SCALE + 0.02, -TABLE_Z * CABIN_SCALE);
  room.add(cabinRoot);

  // Cozy Christmas Eve evening lighting (subtle warm fill so the snowglobe & fireplace pop!)
  const cabinFill = new THREE.HemisphereLight(0xffddb0, 0x3a2012, 0.34);
  cabinRoot.add(cabinFill);
  const centerWarm = new THREE.PointLight(0xffcf84, 0.5, 85);
  centerWarm.position.set(0, 9.5, -1.5);
  cabinRoot.add(centerWarm);
  const hearthGlow = new THREE.PointLight(0xff8430, 1.05, 58);
  hearthGlow.position.set(0, 2.4, -ROOM_HALF + 2.8);
  cabinRoot.add(hearthGlow);

  const texLoader = new THREE.TextureLoader();
  const refreshBackdrop = () => window.dispatchEvent(new Event("resize"));

  // Procedural Warm Linen Plaster Wallpaper + Walnut Wood Grain (from index.html)
  function buildLuxuryWallMaps() {
    const w = 1024, h = 512;
    const c = document.createElement("canvas");
    c.width = w; c.height = h;
    const g = c.getContext("2d");
    const grad = g.createLinearGradient(0, 0, 0, h);
    grad.addColorStop(0.0, "#d8bd9c");
    grad.addColorStop(0.18, "#efe0ca");
    grad.addColorStop(0.65, "#e6d2b6");
    grad.addColorStop(0.88, "#cfb08e");
    grad.addColorStop(1.0, "#a67f5e");
    g.fillStyle = grad;
    g.fillRect(0, 0, w, h);
    for (let x = 0; x < w; x += 64) {
      g.fillStyle = "rgba(255, 248, 236, 0.085)";
      g.fillRect(x, 0, 28, h);
      g.fillStyle = "rgba(92, 52, 24, 0.045)";
      g.fillRect(x + 28, 0, 4, h);
    }
    for (let i = 0; i < 360; i++) {
      const rx = Math.random() * w;
      const ry = Math.random() * h;
      const rr = 18 + Math.random() * 55;
      const rg = g.createRadialGradient(rx, ry, 2, rx, ry, rr);
      rg.addColorStop(0, Math.random() < 0.55 ? "rgba(255,248,238,0.055)" : "rgba(96,56,28,0.045)");
      rg.addColorStop(1, "rgba(0,0,0,0)");
      g.fillStyle = rg;
      g.beginPath();
      g.arc(rx, ry, rr, 0, Math.PI * 2);
      g.fill();
    }
    const leftAO = g.createLinearGradient(0, 0, 140, 0);
    leftAO.addColorStop(0, "rgba(42, 20, 8, 0.42)");
    leftAO.addColorStop(1, "rgba(42, 20, 8, 0)");
    g.fillStyle = leftAO; g.fillRect(0, 0, 140, h);
    const rightAO = g.createLinearGradient(w - 140, 0, w, 0);
    rightAO.addColorStop(0, "rgba(42, 20, 8, 0)");
    rightAO.addColorStop(1, "rgba(42, 20, 8, 0.42)");
    g.fillStyle = rightAO; g.fillRect(w - 140, 0, 140, h);
    const topAO = g.createLinearGradient(0, 0, 0, 130);
    topAO.addColorStop(0, "rgba(35, 16, 6, 0.46)");
    topAO.addColorStop(1, "rgba(35, 16, 6, 0)");
    g.fillStyle = topAO; g.fillRect(0, 0, w, 130);
    const albedo = new THREE.CanvasTexture(c);
    albedo.encoding = THREE.sRGBEncoding;
    return { albedo };
  }

  function buildLuxuryWalnutMaps(tintHex = "#6e4226", darkHex = "#3c2010", repeatX = 1, repeatY = 1) {
    const w = 512, h = 512;
    const c = document.createElement("canvas");
    c.width = w; c.height = h;
    const g = c.getContext("2d");
    g.fillStyle = tintHex;
    g.fillRect(0, 0, w, h);
    for (let i = 0; i < 200; i++) {
      const x = Math.random() * w;
      g.strokeStyle = Math.random() < 0.65 ? darkHex : "rgba(210, 155, 105, 0.22)";
      g.globalAlpha = 0.14 + Math.random() * 0.22;
      g.lineWidth = 1 + Math.random() * 3.5;
      g.beginPath();
      g.moveTo(x, 0);
      const sway = (Math.random() - 0.5) * 18;
      g.bezierCurveTo(x + sway, h * 0.33, x - sway, h * 0.66, x + (Math.random() - 0.5) * 8, h);
      g.stroke();
    }
    g.globalAlpha = 1.0;
    const tex = new THREE.CanvasTexture(c);
    tex.encoding = THREE.sRGBEncoding;
    tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(repeatX, repeatY);
    return tex;
  }

  const wallMaps = buildLuxuryWallMaps();
  const walnutMedTex = buildLuxuryWalnutMaps("#734629", "#3d200f", 2, 1);
  const walnutDarkTex = buildLuxuryWalnutMaps("#4a2916", "#241108", 2, 1);
  const doorWalnutTex = buildLuxuryWalnutMaps("#6b3f23", "#361c0d", 1, 1);
  const ceilingTex = buildLuxuryWalnutMaps("#52301b", "#2b160a", 5, 5);

  const roomWallMat = new THREE.MeshStandardMaterial({ map: wallMaps.albedo, color: 0xf7e8d6, roughness: 0.84, metalness: 0.02 });
  const wainscotWoodMat = new THREE.MeshStandardMaterial({ map: walnutMedTex, color: 0xdab99c, roughness: 0.52, metalness: 0.06 });
  const pillarWoodMat = new THREE.MeshStandardMaterial({ map: walnutDarkTex, color: 0xc9a587, roughness: 0.46, metalness: 0.08 });
  const darkBeamMat = new THREE.MeshStandardMaterial({ map: walnutDarkTex, color: 0xa68265, roughness: 0.56, metalness: 0.07 });
  const doorLeafMat = new THREE.MeshStandardMaterial({ map: doorWalnutTex, color: 0xe2c3a6, roughness: 0.38, metalness: 0.08 });
  const brassMat = new THREE.MeshStandardMaterial({ color: 0xdfb155, roughness: 0.24, metalness: 0.82 });
  const redVelvetMat = new THREE.MeshStandardMaterial({ color: 0x9e1a2b, roughness: 0.84, metalness: 0.04 });
  const pineNeedleMat = new THREE.MeshStandardMaterial({ color: 0x1a5936, roughness: 0.78 });

  // 1. Enclosed 4 Georgian Wainscoted Walls
  const wallDefs = [
    { pos: [0, 0, -ROOM_HALF], rotY: 0 },
    { pos: [0, 0, ROOM_HALF], rotY: Math.PI },
    { pos: [-ROOM_HALF, 0, 0], rotY: Math.PI / 2 },
    { pos: [ROOM_HALF, 0, 0], rotY: -Math.PI / 2 },
  ];
  const wallPlaneGeo = new THREE.PlaneGeometry(ROOM_SIZE, ROOM_H);
  const wainscotGeo = new THREE.BoxGeometry(ROOM_SIZE, 3.05, 0.14);
  const chairRailA = new THREE.BoxGeometry(ROOM_SIZE, 0.16, 0.3);
  const chairRailB = new THREE.BoxGeometry(ROOM_SIZE, 0.1, 0.22);
  const baseMoldingA = new THREE.BoxGeometry(ROOM_SIZE, 0.44, 0.24);
  const baseMoldingB = new THREE.BoxGeometry(ROOM_SIZE, 0.16, 0.32);
  const crownMoldingA = new THREE.BoxGeometry(ROOM_SIZE, 0.42, 0.34);
  const crownMoldingB = new THREE.BoxGeometry(ROOM_SIZE, 0.22, 0.48);

  wallDefs.forEach((wd) => {
    const wg = new THREE.Group();
    wg.position.set(wd.pos[0], 0, wd.pos[2]);
    wg.rotation.y = wd.rotY;
    const wallMesh = new THREE.Mesh(wallPlaneGeo, roomWallMat);
    wallMesh.position.y = ROOM_H * 0.5;
    wg.add(wallMesh);
    const wainscot = new THREE.Mesh(wainscotGeo, wainscotWoodMat);
    wainscot.position.set(0, 1.525, 0.07);
    wg.add(wainscot);
    for (let px = -9.6; px <= 9.6; px += 2.4) {
      const panelInset = new THREE.Mesh(new THREE.BoxGeometry(1.92, 1.85, 0.08), darkBeamMat);
      panelInset.position.set(px, 1.66, 0.14);
      const panelCenter = new THREE.Mesh(new THREE.BoxGeometry(1.66, 1.55, 0.12), wainscotWoodMat);
      panelCenter.position.set(px, 1.66, 0.16);
      wg.add(panelInset, panelCenter);
    }
    const crA = new THREE.Mesh(chairRailA, pillarWoodMat); crA.position.set(0, 3.08, 0.15);
    const crB = new THREE.Mesh(chairRailB, darkBeamMat); crB.position.set(0, 2.94, 0.12);
    const bmA = new THREE.Mesh(baseMoldingA, darkBeamMat); bmA.position.set(0, 0.22, 0.12);
    const bmB = new THREE.Mesh(baseMoldingB, pillarWoodMat); bmB.position.set(0, 0.08, 0.16);
    const cmA = new THREE.Mesh(crownMoldingA, pillarWoodMat); cmA.position.set(0, ROOM_H - 0.24, 0.17);
    const cmB = new THREE.Mesh(crownMoldingB, darkBeamMat); cmB.position.set(0, ROOM_H - 0.11, 0.24);
    wg.add(crA, crB, bmA, bmB, cmA, cmB);
    cabinRoot.add(wg);
  });

  // 2. Corner Timber Pilasters + Warm Golden Fairy Bulbs
  [
    [-ROOM_HALF + 0.34, -ROOM_HALF + 0.34],
    [ROOM_HALF - 0.34, -ROOM_HALF + 0.34],
    [-ROOM_HALF + 0.34, ROOM_HALF - 0.34],
    [ROOM_HALF - 0.34, ROOM_HALF - 0.34],
  ].forEach(([cx, cz]) => {
    const col = new THREE.Mesh(new THREE.BoxGeometry(0.76, ROOM_H, 0.76), darkBeamMat);
    col.position.set(cx, ROOM_H * 0.5, cz);
    const cap = new THREE.Mesh(new THREE.BoxGeometry(0.96, 0.42, 0.96), pillarWoodMat);
    cap.position.set(cx, ROOM_H - 0.55, cz);
    const plinth = new THREE.Mesh(new THREE.BoxGeometry(0.96, 0.56, 0.96), pillarWoodMat);
    plinth.position.set(cx, 0.28, cz);
    cabinRoot.add(col, cap, plinth);
    const inwardX = cx > 0 ? -0.46 : 0.46;
    const inwardZ = cz > 0 ? -0.46 : 0.46;
    for (let b = 0; b < 9; b++) {
      const sp = halo(cabinRoot, cx + inwardX, 1.65 + b * 1.25, cz + inwardZ, 0.65, 0.72);
      sp.material.color.setHex(0xffdf8c);
    }
  });

  // 3. Ceiling Beams + Wood Floor
  const ceilingMesh = new THREE.Mesh(
    new THREE.PlaneGeometry(ROOM_SIZE, ROOM_SIZE),
    new THREE.MeshStandardMaterial({ map: ceilingTex, color: 0xc29e7e, roughness: 0.72 }),
  );
  ceilingMesh.rotation.x = Math.PI / 2;
  ceilingMesh.position.y = ROOM_H;
  cabinRoot.add(ceilingMesh);
  [-6.1, 0, 6.1].forEach((offset) => {
    const beamX = new THREE.Mesh(new THREE.BoxGeometry(ROOM_SIZE, 0.56, 0.48), darkBeamMat);
    beamX.position.set(0, ROOM_H - 0.28, offset);
    const beamZ = new THREE.Mesh(new THREE.BoxGeometry(0.48, 0.56, ROOM_SIZE), darkBeamMat);
    beamZ.position.set(offset, ROOM_H - 0.28, 0);
    cabinRoot.add(beamX, beamZ);
  });

  const floorTex = texLoader.load("./assets/wood_floor.jpg", refreshBackdrop);
  floorTex.encoding = THREE.sRGBEncoding;
  floorTex.wrapS = floorTex.wrapT = THREE.RepeatWrapping;
  floorTex.repeat.set(4, 4);
  const floorMesh = new THREE.Mesh(
    new THREE.PlaneGeometry(ROOM_SIZE, ROOM_SIZE),
    new THREE.MeshStandardMaterial({ map: floorTex, color: 0xe6caa8, roughness: 0.62, metalness: 0.04 }),
  );
  floorMesh.rotation.x = -Math.PI / 2;
  cabinRoot.add(floorMesh);

  // 3B. Bespoke Procedural Christmas Woven Jacquard Rug (covers full Marble Coffee Table ↔ Cloud Sofa zone!)
  (() => {
    const rw = 1024, rh = 1024;
    const rc = document.createElement("canvas");
    rc.width = rw; rc.height = rh;
    const g = rc.getContext("2d");

    // 1. Rich Vintage Christmas Burgundy-Velvet Base
    const bgGrad = g.createRadialGradient(rw * 0.5, rh * 0.5, 60, rw * 0.5, rh * 0.5, rw * 0.62);
    bgGrad.addColorStop(0, "#8c1d2c");
    bgGrad.addColorStop(0.65, "#741522");
    bgGrad.addColorStop(1, "#5c101b");
    g.fillStyle = bgGrad;
    g.fillRect(0, 0, rw, rh);

    // 2. Outer Forest-Green Border & Champagne-Gold Trim Frames
    g.strokeStyle = "#184732";
    g.lineWidth = 68;
    g.strokeRect(34, 34, rw - 68, rh - 68);

    const drawGoldRect = (inset, lw, alpha = 0.92) => {
      g.strokeStyle = `rgba(232, 194, 114, ${alpha})`;
      g.lineWidth = lw;
      g.strokeRect(inset, inset, rw - inset * 2, rh - inset * 2);
    };
    drawGoldRect(18, 4, 0.78);
    drawGoldRect(66, 6, 0.95);
    drawGoldRect(142, 5, 0.9);
    drawGoldRect(156, 2.5, 0.65);

    // 3. Cream Fair-Isle Band between inset 68 and 142
    g.fillStyle = "#5f121d";
    g.fillRect(72, 72, rw - 144, 66);
    g.fillRect(72, rh - 138, rw - 144, 66);
    g.fillRect(72, 72, 66, rh - 144);
    g.fillRect(rw - 138, 72, 66, rh - 144);

    // Helper: Draw Crisp 6-Point Snowflake
    function drawSnowflake(cx, cy, r, color, lw = 2.6) {
      g.save();
      g.translate(cx, cy);
      g.strokeStyle = color;
      g.lineWidth = lw;
      g.lineCap = "round";
      for (let i = 0; i < 6; i++) {
        g.rotate(Math.PI / 3);
        g.beginPath();
        g.moveTo(0, 0);
        g.lineTo(0, -r);
        g.moveTo(0, -r * 0.56);
        g.lineTo(-r * 0.24, -r * 0.78);
        g.moveTo(0, -r * 0.56);
        g.lineTo(r * 0.24, -r * 0.78);
        g.stroke();
      }
      g.restore();
    }

    // Helper: Draw Nordic Pine Tree Motif
    function drawMiniTree(cx, cy, s, color) {
      g.save();
      g.translate(cx, cy);
      g.fillStyle = color;
      for (let lv = 0; lv < 3; lv++) {
        const y0 = -s * 0.95 + lv * s * 0.45;
        const w = s * (0.42 + lv * 0.26);
        g.beginPath();
        g.moveTo(0, y0);
        g.lineTo(-w, y0 + s * 0.58);
        g.lineTo(w, y0 + s * 0.58);
        g.closePath();
        g.fill();
      }
      g.fillStyle = "#e8c272";
      g.fillRect(-s * 0.12, s * 0.52, s * 0.24, s * 0.34);
      g.restore();
    }

    // Populate Top, Bottom, Left, Right Fair-Isle Borders with alternating Snowflakes, Diamonds & Pine Trees!
    const step = 62;
    for (let p = 175; p <= rw - 175; p += step) {
      const idx = Math.round((p - 175) / step);
      const isFlake = idx % 2 === 0;
      if (isFlake) {
        drawSnowflake(p, 105, 19, "#f7ecd6", 2.4);
        drawSnowflake(p, rh - 105, 19, "#f7ecd6", 2.4);
        drawSnowflake(105, p, 19, "#f7ecd6", 2.4);
        drawSnowflake(rw - 105, p, 19, "#f7ecd6", 2.4);
      } else {
        drawMiniTree(p, 106, 20, "#246b49");
        drawMiniTree(p, rh - 106, 20, "#246b49");
        drawMiniTree(105, p, 20, "#246b49");
        drawMiniTree(rw - 105, p, 20, "#246b49");
      }
      // Tiny golden diamond stitches between motifs
      const mid = p + step * 0.5;
      if (mid < rw - 165) {
        g.fillStyle = "#e6be6c";
        for (const [dx, dy] of [[mid, 105], [mid, rh - 105], [105, mid], [rw - 105, mid]]) {
          g.beginPath();
          g.moveTo(dx, dy - 6); g.lineTo(dx + 6, dy); g.lineTo(dx, dy + 6); g.lineTo(dx - 6, dy);
          g.closePath(); g.fill();
        }
      }
    }

    // 4 Corner Medallions (Gold Rings + Cream Snowflakes)
    for (const [cx, cy] of [[105, 105], [rw - 105, 105], [105, rh - 105], [rw - 105, rh - 105]]) {
      g.fillStyle = "#184732";
      g.beginPath(); g.arc(cx, cy, 30, 0, Math.PI * 2); g.fill();
      g.strokeStyle = "#e8c272"; g.lineWidth = 3;
      g.beginPath(); g.arc(cx, cy, 27, 0, Math.PI * 2); g.stroke();
      drawSnowflake(cx, cy, 17, "#fff4dd", 2.2);
    }

    // 4. Inner Field Subtle Diamond Lattice + Scattered Delicate Gold Snowflakes
    g.strokeStyle = "rgba(232, 194, 114, 0.13)";
    g.lineWidth = 2;
    for (let x = 180; x <= rw - 180; x += 82) {
      for (let y = 180; y <= rh - 180; y += 82) {
        g.beginPath();
        g.moveTo(x, y - 34); g.lineTo(x + 34, y); g.lineTo(x, y + 34); g.lineTo(x - 34, y);
        g.closePath(); g.stroke();
        if (((x + y) / 82) % 2 === 0) {
          drawSnowflake(x, y, 12, "rgba(248, 232, 196, 0.28)", 1.6);
        }
      }
    }

    // 5. Center Festive Rosette Medallion (between Coffee Table and Cloud Sofa)
    const cx0 = rw * 0.5, cy0 = rh * 0.5;
    g.fillStyle = "rgba(24, 71, 50, 0.65)";
    g.beginPath(); g.arc(cx0, cy0, 148, 0, Math.PI * 2); g.fill();
    g.strokeStyle = "#e8c272"; g.lineWidth = 5;
    g.beginPath(); g.arc(cx0, cy0, 148, 0, Math.PI * 2); g.stroke();
    g.lineWidth = 2.5;
    g.beginPath(); g.arc(cx0, cy0, 134, 0, Math.PI * 2); g.stroke();
    drawSnowflake(cx0, cy0, 96, "rgba(248, 234, 200, 0.85)", 4.2);
    drawSnowflake(cx0, cy0, 52, "#e8c272", 3.0);

    // 6. Fine Woven Plush Fabric Micro-Grain Texture Overlay
    for (let y = 0; y < rh; y += 3) {
      g.fillStyle = y % 6 === 0 ? "rgba(255, 245, 228, 0.035)" : "rgba(24, 6, 8, 0.045)";
      g.fillRect(0, y, rw, 1);
    }
    for (let x = 0; x < rw; x += 4) {
      g.fillStyle = x % 8 === 0 ? "rgba(255, 245, 228, 0.025)" : "rgba(24, 6, 8, 0.035)";
      g.fillRect(x, 0, 1, rh);
    }

    const rugTex = new THREE.CanvasTexture(rc);
    rugTex.encoding = THREE.sRGBEncoding;

    const rugW = 11.8, rugD = 12.4;
    const rugGrp = new THREE.Group();
    rugGrp.position.set(0, 0.022, 5.85);
    cabinRoot.add(rugGrp);

    const rugTopMat = new THREE.MeshStandardMaterial({
      map: rugTex,
      roughness: 0.92,
      metalness: 0.02,
    });
    const rugSideMat = new THREE.MeshStandardMaterial({
      color: 0x184732,
      roughness: 0.94,
    });
    const rugMesh = new THREE.Mesh(
      new THREE.BoxGeometry(rugW, 0.042, rugD),
      [rugSideMat, rugSideMat, rugTopMat, rugSideMat, rugSideMat, rugSideMat],
    );
    rugGrp.add(rugMesh);

    // 3D Warm-Cream Woven Fringe Tassels along the North & South edges!
    const tasselMat = new THREE.MeshStandardMaterial({ color: 0xf1e3c6, roughness: 0.9 });
    const tasselGeo = new THREE.BoxGeometry(0.065, 0.018, 0.42);
    const tasselCount = 54;
    const tasselInst = new THREE.InstancedMesh(tasselGeo, tasselMat, tasselCount * 2);
    const dummy = new THREE.Object3D();
    let ti = 0;
    for (const sideZ of [-1, 1]) {
      for (let i = 0; i < tasselCount; i++) {
        const tx = -rugW * 0.48 + (i / (tasselCount - 1)) * rugW * 0.96;
        dummy.position.set(tx, -0.006, sideZ * (rugD * 0.5 + 0.19));
        dummy.rotation.set(0, ((i % 3) - 1) * 0.06, 0);
        dummy.updateMatrix();
        tasselInst.setMatrixAt(ti++, dummy.matrix);
      }
    }
    tasselInst.instanceMatrix.needsUpdate = true;
    rugGrp.add(tasselInst);
  })();

  // 3C. Bespoke Procedural Sculpted Black-Walnut Round Tray Coffee Table (1:1 from reference!)
  // Replaces marble_table.glb with a razor-smooth LatheGeometry tray + cathedral walnut grain!
  (() => {
    // High-resolution North American Black Walnut cathedral woodgrain + matching bump map
    const w = 1024, h = 1024;
    const c = document.createElement("canvas");
    c.width = w; c.height = h;
    const g = c.getContext("2d");
    const bc = document.createElement("canvas");
    bc.width = 512; bc.height = 512;
    const bg = bc.getContext("2d");

    g.fillStyle = "#5c3b27";
    g.fillRect(0, 0, w, h);
    bg.fillStyle = "#808080";
    bg.fillRect(0, 0, 512, 512);

    // Subtle organic wood planks & warm tonal variation
    const grad = g.createLinearGradient(0, 0, 0, h);
    grad.addColorStop(0.0, "#543421");
    grad.addColorStop(0.32, "#67432d");
    grad.addColorStop(0.65, "#593824");
    grad.addColorStop(1.0, "#4c2e1d");
    g.fillStyle = grad;
    g.fillRect(0, 0, w, h);

    // Flowing cathedral arch black-walnut grain lines (100% horizontally periodic so LatheGeometry has ZERO seam!)
    for (let i = 0; i < 340; i++) {
      const y0 = (i / 340) * h + (Math.random() - 0.5) * 6;
      const dark = Math.random() < 0.68;
      g.strokeStyle = dark
        ? `rgba(38, 20, 11, ${0.16 + Math.random() * 0.28})`
        : `rgba(136, 94, 64, ${0.12 + Math.random() * 0.18})`;
      g.lineWidth = 1.0 + Math.random() * 3.8;
      g.beginPath();
      const phase1 = Math.random() * Math.PI * 2;
      const phase2 = Math.random() * Math.PI * 2;
      const amp1 = (Math.sin(i * 0.085) * 18 + (Math.random() - 0.5) * 10);
      const amp2 = 4.5 + Math.random() * 4.0;
      for (let x = 0; x <= w; x += 16) {
        const theta = (x / w) * Math.PI * 2;
        const wave = Math.sin(theta + phase1) * amp1 + Math.sin(theta * 2 + phase2) * amp2;
        const yy = y0 + wave;
        if (x === 0) g.moveTo(x, yy);
        else g.lineTo(x, yy);
      }
      g.stroke();

      // Mirror fine pores into bump map
      if (i % 2 === 0) {
        bg.strokeStyle = dark ? "rgba(95,95,95,0.28)" : "rgba(155,155,155,0.22)";
        bg.lineWidth = 1.2;
        bg.beginPath();
        bg.moveTo(0, (y0 / h) * 512);
        bg.lineTo(512, (y0 / h) * 512);
        bg.stroke();
      }
    }

    // Fine wood pores & soft satin sheen (wrapped seamlessly across x = 0 / x = w)
    for (let i = 0; i < 1800; i++) {
      const px = Math.random() * w;
      const py = Math.random() * h;
      const plen = 6 + Math.random() * 14;
      g.fillStyle = "rgba(30, 14, 7, 0.16)";
      g.fillRect(px, py, Math.min(plen, w - px), 1);
      if (px + plen > w) g.fillRect(0, py, px + plen - w, 1);
    }

    const walnutTex = new THREE.CanvasTexture(c);
    walnutTex.encoding = THREE.sRGBEncoding;
    walnutTex.wrapS = walnutTex.wrapT = THREE.RepeatWrapping;
    const walnutBump = new THREE.CanvasTexture(bc);
    walnutBump.wrapS = walnutBump.wrapT = THREE.RepeatWrapping;

    const walnutMat = new THREE.MeshStandardMaterial({
      map: walnutTex,
      bumpMap: walnutBump,
      bumpScale: 0.012,
      color: 0xe6d4c4,
      roughness: 0.44,
      metalness: 0.04,
    });
    const walnutBandTex = walnutTex.clone();
    walnutBandTex.needsUpdate = true;
    walnutBandTex.wrapS = walnutBandTex.wrapT = THREE.RepeatWrapping;
    walnutBandTex.repeat.set(3, 1);
    const walnutBandMat = new THREE.MeshStandardMaterial({
      map: walnutBandTex,
      bumpMap: walnutBump,
      bumpScale: 0.014,
      color: 0xd8c2b0,
      roughness: 0.48,
      metalness: 0.04,
    });

    const tableGrp = new THREE.Group();
    tableGrp.name = "WalnutRoundTrayTable";
    tableGrp.position.set(TABLE_X, 0.042, TABLE_Z);
    cabinRoot.add(tableGrp);
    room.userData.tableGrp = tableGrp;

    // 1. Sculpted Lathe Profile: Taller Recessed Cylindrical Plinth + Smooth Sweeping Underside + Raised Rounded Tray Lip!
    const R = 2.68; // Outer tray radius (~5.36 wide, generously frames the Snowglobe with elegant rim!)
    const baseR = R * 0.57; // Recessed solid drum pedestal
    const topY = TABLE_TOP_Y - 0.042; // Raised inner tray deck height (~1.338 relative to tableGrp -> 1.38 world!)
    const lipH = 0.165; // Signature gently raised rounded tray rim

    const profile = [
      new THREE.Vector2(0.001, 0.0),
      new THREE.Vector2(baseR - 0.04, 0.0),
      new THREE.Vector2(baseR, 0.03),
      new THREE.Vector2(baseR, topY * 0.56),
      // Smooth recessed shadow groove & sweeping turned underside out to the tray rim
      new THREE.Vector2(baseR + 0.08, topY * 0.62),
      new THREE.Vector2(R * 0.72, topY * 0.72),
      new THREE.Vector2(R * 0.87, topY * 0.82),
      new THREE.Vector2(R * 0.965, topY * 0.91),
      new THREE.Vector2(R, topY * 0.985),
      // Outer vertical/tapered tray wall rising to the rounded lip
      new THREE.Vector2(R + 0.015, topY + lipH - 0.045),
      new THREE.Vector2(R + 0.005, topY + lipH - 0.012),
      new THREE.Vector2(R - 0.028, topY + lipH),
      new THREE.Vector2(R - 0.068, topY + lipH - 0.012),
      // Graceful curved inner cove fillet descending seamlessly to the flat tabletop deck
      new THREE.Vector2(R - 0.11, topY + lipH * 0.56),
      new THREE.Vector2(R - 0.17, topY + lipH * 0.18),
      new THREE.Vector2(R - 0.25, topY + 0.015),
      new THREE.Vector2(R - 0.32, topY - 0.004),
    ];
    const latheGeo = new THREE.LatheGeometry(profile, 128);
    latheGeo.computeVertexNormals();
    const tableBody = new THREE.Mesh(latheGeo, walnutBandMat);
    tableBody.rotation.y = Math.PI; // Keep seam angle at back + periodic texture = 100% seamless 360°!
    tableGrp.add(tableBody);

    // 2. Flat Top Inner Deck Disc with Clean Planar-Mapped Parallel Black Walnut Grain (zero polar pinching!)
    const deckR = R - 0.24;
    const deckGeo = new THREE.CircleGeometry(deckR, 128);
    deckGeo.rotateX(-Math.PI / 2);
    const deckMesh = new THREE.Mesh(deckGeo, walnutMat);
    deckMesh.position.y = topY;
    tableGrp.add(deckMesh);

    // 3. Soft Grounded Contact Shadow beneath the cylindrical drum base on the Christmas rug
    const sc = document.createElement("canvas");
    sc.width = 128; sc.height = 128;
    const sg = sc.getContext("2d");
    const srad = sg.createRadialGradient(64, 64, 16, 64, 64, 62);
    srad.addColorStop(0, "rgba(18, 8, 5, 0.62)");
    srad.addColorStop(0.58, "rgba(18, 8, 5, 0.28)");
    srad.addColorStop(1, "rgba(18, 8, 5, 0)");
    sg.fillStyle = srad; sg.fillRect(0, 0, 128, 128);
    const shTex = new THREE.CanvasTexture(sc);
    const shPlane = new THREE.Mesh(
      new THREE.PlaneGeometry(R * 2.15, R * 2.15),
      new THREE.MeshBasicMaterial({ map: shTex, transparent: true, depthWrite: false }),
    );
    shPlane.rotation.x = -Math.PI / 2;
    shPlane.position.y = 0.005;
    tableGrp.add(shPlane);
  })();

  // 4. Sculpted South Main Entrance Door with Christmas Wreath
  function createLuxuryWoodenDoor({ withWreath = false } = {}) {
    const dg = new THREE.Group();
    const doorW = 4.2, doorH = 7.8;
    const jambL = new THREE.Mesh(new THREE.BoxGeometry(0.46, doorH + 0.3, 0.42), darkBeamMat);
    jambL.position.set(-doorW * 0.5 - 0.22, doorH * 0.5 + 0.15, 0.21);
    const jambR = new THREE.Mesh(new THREE.BoxGeometry(0.46, doorH + 0.3, 0.42), darkBeamMat);
    jambR.position.set(doorW * 0.5 + 0.22, doorH * 0.5 + 0.15, 0.21);
    const header = new THREE.Mesh(new THREE.BoxGeometry(doorW + 1.0, 0.48, 0.48), darkBeamMat);
    header.position.set(0, doorH + 0.24, 0.24);
    const pediment = new THREE.Mesh(new THREE.BoxGeometry(doorW + 1.48, 0.28, 0.64), pillarWoodMat);
    pediment.position.set(0, doorH + 0.58, 0.32);
    const leaf = new THREE.Mesh(new THREE.BoxGeometry(doorW, doorH, 0.22), doorLeafMat);
    leaf.position.set(0, doorH * 0.5, 0.18);
    dg.add(jambL, jambR, header, pediment, leaf);
    for (const px of [-1.02, 1.02]) {
      for (const py of [1.6, 4.1, 6.4]) {
        const p = new THREE.Mesh(new THREE.BoxGeometry(1.42, 1.85, 0.08), darkBeamMat);
        p.position.set(px, py, 0.3);
        dg.add(p);
      }
    }
    const handle = new THREE.Mesh(new THREE.SphereGeometry(0.14, 12, 10), brassMat);
    handle.position.set(1.65, 3.8, 0.38);
    dg.add(handle);
    if (withWreath) {
      const wreath = new THREE.Mesh(new THREE.TorusGeometry(0.88, 0.22, 10, 22), pineNeedleMat);
      wreath.position.set(0, 5.6, 0.38);
      const bow = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.32, 0.22), redVelvetMat);
      bow.position.set(0, 4.72, 0.44);
      dg.add(wreath, bow);
    }
    return dg;
  }
  // Sculpted 6-Panel Walnut Door placed on East Wall South-Side (no green wreath!)
  const mainDoor = createLuxuryWoodenDoor({ withWreath: false });
  mainDoor.position.set(ROOM_HALF - 0.06, 0, 5.4);
  mainDoor.rotation.y = -Math.PI / 2;
  cabinRoot.add(mainDoor);

  // 4B. Exact Original West-Wall Nordic Aurora Snowy Window + Dual-Layer Crimson Velvet Curtains (ported 1:1 from index.html!)
  const windowGroup = new THREE.Group();
  windowGroup.position.set(-ROOM_HALF + 0.08, 0, -1.6);
  windowGroup.rotation.y = Math.PI / 2;
  cabinRoot.add(windowGroup);

  const windowAuroraUniforms = { uTime: { value: 0 }, uTheme: { value: 0 } };
  const windowNightPane = new THREE.Mesh(
    new THREE.PlaneGeometry(8.2, 6.4),
    new THREE.ShaderMaterial({
      uniforms: windowAuroraUniforms,
      vertexShader: `
        varying vec2 vUv;
        void main() {
          vUv = uv;
          gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
        }
      `,
      fragmentShader: `
        uniform float uTime;
        uniform float uTheme;
        varying vec2 vUv;
        float hash21(vec2 p) {
          p = fract(p * vec2(234.34, 435.345));
          p += dot(p, p + 34.23);
          return fract(p.x * p.y);
        }
        float vnoise(vec2 p) {
          vec2 i = floor(p);
          vec2 f = fract(p);
          f = f * f * (3.0 - 2.0 * f);
          float a = hash21(i);
          float b = hash21(i + vec2(1.0, 0.0));
          float c = hash21(i + vec2(0.0, 1.0));
          float d = hash21(i + vec2(1.0, 1.0));
          return mix(mix(a, b, f.x), mix(c, d, f.x), f.y);
        }
        float starLayer(vec2 uv, float scale, float density, float t) {
          vec2 gv = fract(uv * scale) - 0.5;
          vec2 id = floor(uv * scale);
          float rnd = hash21(id);
          if (rnd < density) return 0.0;
          vec2 offs = vec2(hash21(id + 11.7) - 0.5, hash21(id + 27.3) - 0.5) * 0.65;
          float d = length(gv - offs);
          float tw = 0.55 + 0.45 * sin(t * (1.8 + rnd * 3.5) + rnd * 62.8);
          return (exp(-d * d * 180.0) + exp(-d * d * 24.0) * 0.25) * tw;
        }
        float shootingStar(vec2 uv, float cycleSec, float phaseOff, vec2 startPt, vec2 dirVec, float speed) {
          float localT = mod(uTime + phaseOff, cycleSec);
          if (localT > 3.6) return 0.0;
          float prog = localT / 3.6;
          float env = smoothstep(0.0, 0.14, prog) * (1.0 - smoothstep(0.75, 1.0, prog));
          vec2 head = startPt + dirVec * (prog * speed);
          vec2 rel = uv - head;
          float along = dot(rel, -dirVec);
          float perp = length(rel - (-dirVec) * along);
          float tailLen = 0.26;
          float inTail = smoothstep(0.0, 0.012, along) * (1.0 - smoothstep(0.0, tailLen, along));
          float tailWidth = mix(0.0045, 0.0008, clamp(along / tailLen, 0.0, 1.0));
          float tail = exp(-(perp * perp) / max(0.000001, tailWidth * tailWidth)) * inTail * (1.0 - along / tailLen);
          float headGlow = exp(-dot(rel, rel) * 4200.0) * 1.4 + exp(-dot(rel, rel) * 450.0) * 0.35;
          return (tail * 0.9 + headGlow) * env;
        }
        void main() {
          vec2 uv = vUv;
          vec2 aspectUv = vec2(uv.x * 1.28, uv.y);
          vec3 col = mix(vec3(0.04, 0.09, 0.20), vec3(0.018, 0.042, 0.12), smoothstep(0.0, 0.5, uv.y));
          col = mix(col, vec3(0.006, 0.014, 0.055), smoothstep(0.45, 1.0, uv.y));
          float stars = starLayer(aspectUv, 22.0, 0.86, uTime) * 0.95
                      + starLayer(aspectUv + vec2(3.1, 1.7), 44.0, 0.89, uTime * 1.2) * 0.55
                      + starLayer(aspectUv + vec2(7.4, 5.2), 75.0, 0.92, uTime * 0.8) * 0.30;
          col += vec3(0.88, 0.94, 1.0) * stars * smoothstep(0.08, 0.38, uv.y);
          float t = uTime * 0.22;
          float ridge1 = 0.48 + 0.11 * sin(uv.x * 3.8 + t * 1.4) + 0.06 * cos(uv.x * 7.2 - t * 0.9);
          float dy1 = uv.y - ridge1;
          float curtain1 = smoothstep(-0.07, 0.02, dy1) * exp(-max(0.0, dy1) * 5.2);
          float rays1 = 0.55 + 0.45 * vnoise(vec2(uv.x * 18.0 + t * 1.5, uv.y * 2.2 - t * 0.4));
          float shimmer1 = 0.6 + 0.4 * vnoise(vec2(uv.x * 6.0 - t, t * 0.8));
          vec3 aurCol1 = mix(vec3(0.08, 0.92, 0.62), vec3(0.18, 0.62, 0.98), smoothstep(0.0, 0.32, dy1));
          float ridge2 = 0.62 + 0.09 * cos(uv.x * 4.5 - t * 1.1) + 0.05 * sin(uv.x * 9.0 + t * 1.3);
          float dy2 = uv.y - ridge2;
          float curtain2 = smoothstep(-0.06, 0.02, dy2) * exp(-max(0.0, dy2) * 6.0);
          float rays2 = 0.5 + 0.5 * vnoise(vec2(uv.x * 22.0 - t * 1.8, uv.y * 2.6 + t * 0.5));
          vec3 aurCol2 = mix(vec3(0.16, 0.78, 0.86), vec3(0.56, 0.32, 0.95), smoothstep(0.0, 0.28, dy2));
          col += aurCol1 * curtain1 * rays1 * shimmer1 * 0.72 + aurCol2 * curtain2 * rays2 * 0.52;
          float m1 = shootingStar(aspectUv, 7.5, 0.8, vec2(1.18, 0.92), normalize(vec2(-0.84, -0.54)), 0.95);
          float m2 = shootingStar(aspectUv, 10.5, 4.9, vec2(0.86, 0.96), normalize(vec2(-0.78, -0.62)), 0.88);
          col += vec3(0.95, 0.97, 1.0) * m1 * 1.25 + vec3(1.0, 0.93, 0.78) * m2 * 1.15;
          col += vec3(0.28, 0.48, 0.68) * exp(-uv.y * uv.y * 22.0) * 0.24;
          vec2 edge = abs(uv - vec2(0.5)) * 2.0;
          col *= 1.0 - smoothstep(0.75, 1.08, max(edge.x, edge.y)) * 0.32;
          gl_FragColor = vec4(col, 1.0);
        }
      `,
    }),
  );
  windowNightPane.position.set(0, 6.5, 0.08);
  windowGroup.add(windowNightPane);

  // Subtle Reflective Glass + 3D Exterior Snow Drift on Sill
  const winGlassMesh = new THREE.Mesh(
    new THREE.PlaneGeometry(8.1, 6.3),
    new THREE.MeshStandardMaterial({ color: 0xdbeeff, roughness: 0.08, metalness: 0.15, transparent: true, opacity: 0.1 }),
  );
  winGlassMesh.position.set(0, 6.5, 0.26);
  windowGroup.add(winGlassMesh);
  const snowDriftMat = new THREE.MeshStandardMaterial({ color: 0xeaf2ff, roughness: 0.92 });
  for (let sx = -3.5; sx <= 3.5; sx += 0.88) {
    const puff = new THREE.Mesh(new THREE.SphereGeometry(0.36 + (Math.abs(sx) % 0.28), 12, 10), snowDriftMat);
    puff.scale.set(1.5, 0.36, 0.55);
    puff.position.set(sx, 3.38, 0.22);
    windowGroup.add(puff);
  }

  // Sculpted Walnut Window Casing, Pediment Crown, Deep Sill & Mullions
  const winTop = new THREE.Mesh(new THREE.BoxGeometry(9.0, 0.48, 0.54), darkBeamMat); winTop.position.set(0, 9.85, 0.27);
  const winCrown = new THREE.Mesh(new THREE.BoxGeometry(9.55, 0.28, 0.72), pillarWoodMat); winCrown.position.set(0, 10.22, 0.36);
  const winSill = new THREE.Mesh(new THREE.BoxGeometry(9.4, 0.38, 1.12), darkBeamMat); winSill.position.set(0, 3.22, 0.54);
  const winApron = new THREE.Mesh(new THREE.BoxGeometry(8.9, 0.28, 0.38), pillarWoodMat); winApron.position.set(0, 2.92, 0.22);
  const winL = new THREE.Mesh(new THREE.BoxGeometry(0.48, 6.8, 0.52), darkBeamMat); winL.position.set(-4.25, 6.5, 0.26);
  const winR = new THREE.Mesh(new THREE.BoxGeometry(0.48, 6.8, 0.52), darkBeamMat); winR.position.set(4.25, 6.5, 0.26);
  windowGroup.add(winTop, winCrown, winSill, winApron, winL, winR);
  [-1.38, 1.38].forEach((mx) => {
    const bar = new THREE.Mesh(new THREE.BoxGeometry(0.18, 6.4, 0.28), pillarWoodMat);
    bar.position.set(mx, 6.5, 0.3);
    windowGroup.add(bar);
  });
  const hBar = new THREE.Mesh(new THREE.BoxGeometry(8.2, 0.18, 0.28), pillarWoodMat);
  hBar.position.set(0, 6.5, 0.3);
  windowGroup.add(hBar);

  // Designer Dual-Layer Crimson Velvet Curtains + Sheer Cream Lace + Gold Trim + Pine Garland + Sill Candles
  const velvetCanvas = document.createElement("canvas");
  velvetCanvas.width = 512; velvetCanvas.height = 512;
  const vg = velvetCanvas.getContext("2d");
  const vGrad = vg.createLinearGradient(0, 0, 512, 0);
  vGrad.addColorStop(0.0, "#3a060d"); vGrad.addColorStop(0.25, "#5e0b17");
  vGrad.addColorStop(0.5, "#6e0e1c"); vGrad.addColorStop(0.75, "#540914"); vGrad.addColorStop(1.0, "#36050b");
  vg.fillStyle = vGrad; vg.fillRect(0, 0, 512, 512);
  vg.strokeStyle = "rgba(218, 178, 92, 0.16)"; vg.lineWidth = 1.6;
  for (let y = 0; y < 512; y += 64) {
    for (let x = 0; x < 512; x += 64) {
      vg.beginPath(); vg.moveTo(x + 32, y + 6); vg.lineTo(x + 58, y + 32); vg.lineTo(x + 32, y + 58); vg.lineTo(x + 6, y + 32); vg.closePath(); vg.stroke();
      vg.fillStyle = "rgba(24, 92, 54, 0.36)"; vg.beginPath(); vg.arc(x + 32, y + 32, 6, 0, Math.PI * 2); vg.fill();
    }
  }
  [14, 454].forEach((bx) => {
    vg.fillStyle = "#c99b44"; vg.fillRect(bx, 0, 44, 512);
    vg.fillStyle = "#134028"; vg.fillRect(bx + 6, 0, 32, 512);
    vg.fillStyle = "#f0cf80";
    for (let y = 10; y < 512; y += 22) { vg.beginPath(); vg.arc(bx + 22, y, 2.6, 0, Math.PI * 2); vg.fill(); }
  });
  const velvetTex = new THREE.CanvasTexture(velvetCanvas);
  velvetTex.encoding = THREE.sRGBEncoding;
  velvetTex.wrapS = velvetTex.wrapT = THREE.RepeatWrapping;
  const curtainVelvetMat = new THREE.MeshStandardMaterial({ map: velvetTex, roughness: 0.94, metalness: 0, side: THREE.DoubleSide });
  const sheerLaceMat = new THREE.MeshStandardMaterial({ color: 0xfff8eb, roughness: 0.95, transparent: true, opacity: 0.24, side: THREE.DoubleSide, depthWrite: false });

  const curtainRod = new THREE.Mesh(new THREE.CylinderGeometry(0.085, 0.085, 11.8, 16), brassMat);
  curtainRod.rotation.z = Math.PI / 2; curtainRod.position.set(0, 10.72, 0.8);
  windowGroup.add(curtainRod);
  [-5.95, 5.95].forEach((fx) => {
    const finial = new THREE.Mesh(new THREE.SphereGeometry(0.24, 14, 12), brassMat);
    finial.position.set(fx, 10.72, 0.8);
    windowGroup.add(finial);
  });

  function createFlowingCurtainPanel(sideSign, isSheer = false) {
    const panelW = isSheer ? 2.15 : 2.65, panelH = isSheer ? 9.85 : 10.25;
    const geo = new THREE.PlaneGeometry(panelW, panelH, 28, 36);
    const pos = geo.attributes.position;
    for (let i = 0; i < pos.count; i++) {
      const ux = pos.getX(i) / panelW + 0.5, uy = pos.getY(i) / panelH + 0.5;
      const dw = (uy - 0.44) * 3.2, pinch = Math.exp(-dw * dw);
      const widthScale = isSheer ? (1 - pinch * 0.26 + (1 - uy) * 0.08) : (1 - pinch * 0.52 + (1 - uy) * 0.16);
      const sweepOut = sideSign * (pinch * (isSheer ? 0.35 : 0.66) + (1 - uy) * 0.14);
      const xCentered = (ux - 0.5) * panelW * widthScale + sweepOut;
      const foldAmp = (isSheer ? 0.09 : 0.19) + (1 - pinch) * (isSheer ? 0.05 : 0.14);
      const foldZ = Math.sin(ux * Math.PI * 10) * foldAmp + Math.cos(ux * Math.PI * 5) * 0.06;
      const billowZ = Math.sin(uy * Math.PI) * 0.14 + (1 - uy) * 0.16;
      pos.setXYZ(i, xCentered, (uy - 0.5) * panelH, foldZ + billowZ);
    }
    geo.computeVertexNormals();
    const m = new THREE.Mesh(geo, isSheer ? sheerLaceMat : curtainVelvetMat);
    m.position.set(sideSign * (isSheer ? 3.55 : 4.55), 5.55, isSheer ? 0.56 : 0.82);
    return m;
  }
  windowGroup.add(
    createFlowingCurtainPanel(-1, true), createFlowingCurtainPanel(1, true),
    createFlowingCurtainPanel(-1, false), createFlowingCurtainPanel(1, false),
  );

  // Top 3-Swag Velvet Valance + Braided Gold Tiebacks + Pine Garland + Windowsill Pillar Candles
  const swagGeo = new THREE.PlaneGeometry(9.0, 1.28, 36, 10);
  const swPos = swagGeo.attributes.position;
  for (let i = 0; i < swPos.count; i++) {
    const ux = swPos.getX(i) / 9.0 + 0.5, uy = swPos.getY(i) / 1.28 + 0.5;
    const scallop = Math.abs(Math.sin(ux * Math.PI * 3)) * 0.34 * (1 - uy);
    const pleatZ = Math.sin(ux * Math.PI * 18) * 0.055 + (1 - uy) * 0.14;
    swPos.setXYZ(i, swPos.getX(i), swPos.getY(i) - scallop, pleatZ);
  }
  swagGeo.computeVertexNormals();
  const swagMesh = new THREE.Mesh(swagGeo, curtainVelvetMat);
  swagMesh.position.set(0, 10.14, 0.96);
  windowGroup.add(swagMesh);

  [-1, 1].forEach((sideSign) => {
    const tieCord = new THREE.Mesh(new THREE.TorusGeometry(0.64, 0.06, 10, 22), brassMat);
    tieCord.rotation.x = Math.PI / 2; tieCord.rotation.y = sideSign * 0.28;
    tieCord.position.set(sideSign * 5.08, 4.95, 0.9);
    windowGroup.add(tieCord);
  });

  // Botanical Hand-Painted Matte Pine-Needle Branch Texture (Rich Deep Christmas Emerald, ZERO Plastic Sheen!)
  const pineBranchTex = (() => {
    const pw = 256, ph = 256;
    const pc = document.createElement("canvas");
    pc.width = pw; pc.height = ph;
    const pg = pc.getContext("2d");
    pg.clearRect(0, 0, pw, ph);

    // Central woody pine twig stem
    pg.strokeStyle = "#3b2416";
    pg.lineWidth = 5;
    pg.lineCap = "round";
    pg.beginPath();
    pg.moveTo(pw * 0.5, ph * 0.94);
    pg.quadraticCurveTo(pw * 0.48, ph * 0.5, pw * 0.5, ph * 0.1);
    pg.stroke();

    // Dense layered pine needles radiating upward along the twig (rich deep forest greens!)
    const greens = ["#09361b", "#0f4c27", "#166334", "#1f7840", "#2a8c4e"];
    for (let i = 0; i < 210; i++) {
      const t = i / 210;
      const sy = ph * (0.9 - t * 0.78);
      const sx = pw * 0.5 + (Math.random() - 0.5) * 6;
      const side = i % 2 === 0 ? -1 : 1;
      const spread = (0.36 + (1 - t * 0.55) * 0.58) * (0.75 + Math.random() * 0.45);
      const len = (32 + (1 - t * 0.45) * 44) * (0.7 + Math.random() * 0.45);
      const ang = -Math.PI / 2 + side * spread;
      pg.strokeStyle = greens[Math.floor(Math.random() * greens.length)];
      pg.lineWidth = 2.0 + Math.random() * 1.8;
      pg.beginPath();
      pg.moveTo(sx, sy);
      pg.lineTo(sx + Math.cos(ang) * len, sy + Math.sin(ang) * len);
      pg.stroke();
    }
    const t = new THREE.CanvasTexture(pc);
    t.encoding = THREE.sRGBEncoding;
    return t;
  })();
  const botanicalPineMat = new THREE.MeshStandardMaterial({
    map: pineBranchTex,
    alphaTest: 0.32,
    roughness: 0.95,
    metalness: 0.0,
    side: THREE.DoubleSide,
  });

  const rodGarlandPts = [];
  for (let i = 0; i <= 16; i++) {
    const u = i / 16;
    rodGarlandPts.push(new THREE.Vector3((u - 0.5) * 10.6, 10.86 - Math.abs(Math.sin(u * Math.PI * 3)) * 0.16, 0.92));
  }
  const rodGarlandCurve = new THREE.CatmullRomCurve3(rodGarlandPts);
  // Lush matte botanical pine boughs along the curtain rod (replaces plastic green tube!)
  const rodSprigGeo = new THREE.PlaneGeometry(0.68, 0.72);
  const rodSprigs = new THREE.InstancedMesh(rodSprigGeo, botanicalPineMat, 56);
  const _rodDum = new THREE.Object3D();
  for (let i = 0; i < 56; i++) {
    const pt = rodGarlandCurve.getPoint(i / 55);
    _rodDum.position.set(pt.x, pt.y + (i % 2 ? 0.05 : -0.05), pt.z + (i % 3) * 0.04);
    _rodDum.rotation.set(0.25 + (i % 3) * 0.18, ((i % 2 ? 1 : -1) * 0.45), (i % 2 ? 1 : -1) * 1.15 + Math.sin(i) * 0.25);
    _rodDum.scale.setScalar(0.82 + (i % 3) * 0.16);
    _rodDum.updateMatrix();
    rodSprigs.setMatrixAt(i, _rodDum.matrix);
  }
  rodSprigs.instanceMatrix.needsUpdate = true;
  windowGroup.add(rodSprigs);
  for (let k = 1; k <= 11; k++) {
    const pt = rodGarlandCurve.getPoint(k / 12);
    const sp = halo(windowGroup, pt.x, pt.y - 0.04, pt.z + 0.18, 0.44, 0.8);
    sp.material.color.setHex(k % 3 === 0 ? 0xff5a6a : 0xffdf8c);
  }
  [[-2.6, 0.55, 0.11], [-2.22, 0.36, 0.095], [2.25, 0.58, 0.11]].forEach(([cx, ch, cr]) => {
    const holder = new THREE.Mesh(new THREE.CylinderGeometry(cr * 1.45, cr * 1.65, 0.08, 12), brassMat);
    holder.position.set(cx, 3.45, 0.68);
    const body = new THREE.Mesh(new THREE.CylinderGeometry(cr, cr * 1.04, ch, 12), new THREE.MeshStandardMaterial({ color: 0xfaebd0, roughness: 0.55 }));
    body.position.set(cx, 3.49 + ch * 0.5, 0.68);
    windowGroup.add(holder, body);
    const fl = halo(windowGroup, cx, 3.49 + ch + 0.14, 0.68, 0.45, 0.88);
    fl.material.color.setHex(0xffdf82);
  });

  // 5. Refined Fairy-Light Christmas Festoons, Layered Pine Boughs & Hanging Ornaments (Bows, Stars, Snowflakes, Baubles!)
  (() => {
    const wireMat = new THREE.MeshStandardMaterial({ color: 0x1d1613, roughness: 0.78, metalness: 0.2 });
    const ledMat = new THREE.MeshBasicMaterial({ color: 0xffe8a6, toneMapped: false });
    const berryMat = new THREE.MeshStandardMaterial({ color: 0xc81c28, roughness: 0.26, metalness: 0.12 });
    const baubleRedMat = new THREE.MeshStandardMaterial({ color: 0xb81424, roughness: 0.18, metalness: 0.42 });
    const baubleGoldMat = new THREE.MeshStandardMaterial({ color: 0xe6bc62, roughness: 0.2, metalness: 0.78 });
    const starGlowMat = new THREE.MeshStandardMaterial({
      color: 0xffe49e,
      emissive: 0xffb84a,
      emissiveIntensity: 0.75,
      roughness: 0.25,
      metalness: 0.5,
    });
    const flakeGlowMat = new THREE.MeshStandardMaterial({
      color: 0xfff8ea,
      emissive: 0xffdf9e,
      emissiveIntensity: 0.42,
      roughness: 0.22,
    });
    const pineDeepMat = new THREE.MeshStandardMaterial({ color: 0x164228, roughness: 0.82 });
    const pineLushMat = new THREE.MeshStandardMaterial({ color: 0x225a37, roughness: 0.78 });

    // Sculpted 5-Point Christmas Star Geometry
    const starShape = new THREE.Shape();
    for (let i = 0; i < 10; i++) {
      const a = (i / 10) * Math.PI * 2 - Math.PI / 2;
      const r = i % 2 === 0 ? 0.34 : 0.14;
      if (i === 0) starShape.moveTo(Math.cos(a) * r, Math.sin(a) * r);
      else starShape.lineTo(Math.cos(a) * r, Math.sin(a) * r);
    }
    starShape.closePath();
    const starGeo = new THREE.ExtrudeGeometry(starShape, { depth: 0.05, bevelEnabled: true, bevelThickness: 0.015, bevelSize: 0.015, bevelSegments: 2 });
    starGeo.center();

    function buildVelvetBow(scale = 1) {
      const bg = new THREE.Group();
      for (const s of [-1, 1]) {
        const loop = new THREE.Mesh(new THREE.TorusGeometry(0.16 * scale, 0.048 * scale, 8, 16), redVelvetMat);
        loop.scale.set(1.25, 0.76, 0.52);
        loop.position.set(s * 0.17 * scale, 0.03 * scale, 0);
        loop.rotation.z = s * 0.24;
        const tail = new THREE.Mesh(new THREE.BoxGeometry(0.095 * scale, 0.34 * scale, 0.028 * scale), redVelvetMat);
        tail.position.set(s * 0.12 * scale, -0.2 * scale, -0.01);
        tail.rotation.z = s * 0.34;
        bg.add(loop, tail);
      }
      const knot = new THREE.Mesh(new THREE.SphereGeometry(0.068 * scale, 10, 8), redVelvetMat);
      knot.scale.set(1.1, 0.9, 0.8);
      bg.add(knot);
      return bg;
    }

    function buildCrystalSnowflake(scale = 1) {
      const fg = new THREE.Group();
      const armGeo = new THREE.BoxGeometry(0.028 * scale, 0.54 * scale, 0.022 * scale);
      const barbGeo = new THREE.BoxGeometry(0.02 * scale, 0.15 * scale, 0.018 * scale);
      for (let i = 0; i < 3; i++) {
        const arm = new THREE.Mesh(armGeo, flakeGlowMat);
        arm.rotation.z = (i * Math.PI) / 3;
        fg.add(arm);
        for (const dir of [-1, 1]) {
          for (const side of [-1, 1]) {
            const barb = new THREE.Mesh(barbGeo, flakeGlowMat);
            const a = (i * Math.PI) / 3;
            const d = dir * 0.17 * scale;
            barb.position.set(-Math.sin(a) * d, Math.cos(a) * d, 0);
            barb.rotation.z = a + side * 0.72;
            fg.add(barb);
          }
        }
      }
      return fg;
    }

    const sprigCardGeo = new THREE.PlaneGeometry(0.76, 0.82);
    const ledGeo = new THREE.SphereGeometry(0.038, 6, 6);
    const berryGeo = new THREE.SphereGeometry(0.048, 6, 6);
    const baubleGeo = new THREE.SphereGeometry(0.2, 14, 12);
    const stringGeo = new THREE.CylinderGeometry(0.008, 0.008, 1, 5);

    [
      { pos: [0, 0, -ROOM_HALF + 0.28], rotY: 0, isProjectionWall: true },
      { pos: [0, 0, ROOM_HALF - 0.28], rotY: Math.PI, isProjectionWall: false },
      { pos: [-ROOM_HALF + 0.28, 0, 0], rotY: Math.PI / 2, isProjectionWall: false },
      { pos: [ROOM_HALF - 0.28, 0, 0], rotY: -Math.PI / 2, isProjectionWall: false },
    ].forEach((gw) => {
      const gg = new THREE.Group();
      gg.position.set(gw.pos[0], 0, gw.pos[2]);
      gg.rotation.y = gw.rotY;

      // 1. Lush Matte Botanical Pine-Needle Cornice Boughs + Glossy Red Holly Berries (deep rich emerald, zero plastic look!)
      const tuftCount = 140;
      const tuftInst = new THREE.InstancedMesh(sprigCardGeo, botanicalPineMat, tuftCount);
      const berryInst = new THREE.InstancedMesh(berryGeo, berryMat, 56);
      const dum = new THREE.Object3D();
      for (let i = 0; i < tuftCount; i++) {
        const x = -11.4 + (i / (tuftCount - 1)) * 22.8;
        const y = ROOM_H - 0.56 + Math.sin(i * 1.9) * 0.08 - (i % 2) * 0.08;
        dum.position.set(x, y, 0.14 + (i % 4) * 0.045);
        dum.rotation.set(
          0.22 + (i % 4) * 0.16,
          ((i % 2 ? 1 : -1) * 0.42) + Math.sin(i * 1.3) * 0.25,
          ((i % 2 ? 1 : -1) * 1.12) + Math.cos(i * 0.9) * 0.32,
        );
        dum.scale.setScalar(0.84 + (i % 3) * 0.18);
        dum.updateMatrix();
        tuftInst.setMatrixAt(i, dum.matrix);
      }
      for (let i = 0; i < 56; i++) {
        const x = -11.0 + (i / 55) * 22.0 + Math.sin(i * 3.1) * 0.1;
        dum.position.set(x, ROOM_H - 0.62 - (i % 2) * 0.1, 0.3);
        dum.rotation.set(0, 0, 0);
        dum.scale.setScalar(0.92 + (i % 3) * 0.18);
        dum.updateMatrix();
        berryInst.setMatrixAt(i, dum.matrix);
      }
      tuftInst.instanceMatrix.needsUpdate = true;
      berryInst.instanceMatrix.needsUpdate = true;
      gg.add(tuftInst, berryInst);

      // 2. Delicate Warm Fairy-Light Catenary Strands + Hanging Crimson Bows, Stars, Snowflakes & Glossy Baubles!
      const sag = gw.isProjectionWall ? 0.78 : 1.38; // Keep projection wall screen 100% clear!
      const ledPositions = [];
      for (let seg = -2; seg < 2; seg++) {
        const x0 = seg * 5.6, x1 = (seg + 1) * 5.6;
        const crv = new THREE.QuadraticBezierCurve3(
          new THREE.Vector3(x0, ROOM_H - 0.62, 0.24),
          new THREE.Vector3((x0 + x1) * 0.5, ROOM_H - 0.62 - sag, 0.36),
          new THREE.Vector3(x1, ROOM_H - 0.62, 0.24),
        );
        gg.add(new THREE.Mesh(new THREE.TubeGeometry(crv, 18, 0.022, 5, false), wireMat));

        // Sculpted crimson velvet bow at each swag pin point
        const bow = buildVelvetBow(1.15);
        bow.position.set(x0, ROOM_H - 0.66, 0.34);
        gg.add(bow);

        // Warm twinkling fairy LED beads along the strand
        for (let b = 1; b <= 9; b++) {
          const pt = crv.getPoint(b / 10);
          ledPositions.push(pt);
          if (b % 2 === 1) {
            const sp = halo(gg, pt.x, pt.y - 0.02, pt.z + 0.06, 0.42, 0.74);
            sp.material.color.setHex(0xffdf8c);
          }
        }

        // Hanging ornaments suspended beneath the fairy-light arc!
        const ornSlots = gw.isProjectionWall ? [0.25, 0.5, 0.75] : [0.22, 0.5, 0.78];
        ornSlots.forEach((u, oi) => {
          const anchor = crv.getPoint(u);
          const drop = gw.isProjectionWall ? 0.34 + (oi === 1 ? 0.16 : 0) : 0.52 + (oi === 1 ? 0.35 : 0);
          const cord = new THREE.Mesh(stringGeo, brassMat);
          cord.scale.set(1, drop, 1);
          cord.position.set(anchor.x, anchor.y - drop * 0.5, anchor.z);
          gg.add(cord);

          const oy = anchor.y - drop;
          const kind = (seg + 4 + oi) % 4;
          if (kind === 0) {
            const b = new THREE.Mesh(baubleGeo, baubleRedMat);
            b.position.set(anchor.x, oy - 0.16, anchor.z);
            gg.add(b);
          } else if (kind === 1) {
            const st = new THREE.Mesh(starGeo, starGlowMat);
            st.position.set(anchor.x, oy - 0.22, anchor.z);
            gg.add(st);
            const sp = halo(gg, anchor.x, oy - 0.22, anchor.z + 0.08, 0.85, 0.55);
            sp.material.color.setHex(0xffe08a);
          } else if (kind === 2) {
            const fl = buildCrystalSnowflake(0.95);
            fl.position.set(anchor.x, oy - 0.22, anchor.z);
            gg.add(fl);
          } else {
            const b = new THREE.Mesh(baubleGeo, baubleGoldMat);
            b.position.set(anchor.x, oy - 0.16, anchor.z);
            gg.add(b);
          }
        });
      }
      const ledInst = new THREE.InstancedMesh(ledGeo, ledMat, ledPositions.length);
      ledPositions.forEach((pt, idx) => {
        dum.position.set(pt.x, pt.y - 0.03, pt.z + 0.02);
        dum.rotation.set(0, 0, 0);
        dum.scale.setScalar(1);
        dum.updateMatrix();
        ledInst.setMatrixAt(idx, dum.matrix);
      });
      ledInst.instanceMatrix.needsUpdate = true;
      gg.add(ledInst);
      cabinRoot.add(gg);
    });

    // 5A. Curated Christmas Wall Hangings: Vintage Brass Candle Wall Lantern Sconces + Botanical Wreaths + Fireplace Stockings!
    const darkBronzeMat = new THREE.MeshStandardMaterial({ color: 0x2b2019, roughness: 0.44, metalness: 0.72 });
    const lanternGlassMat = new THREE.MeshStandardMaterial({
      color: 0xfff0cc,
      emissive: 0xffb852,
      emissiveIntensity: 0.65,
      transparent: true,
      opacity: 0.55,
      roughness: 0.15,
    });
    const creamFurMat = new THREE.MeshStandardMaterial({ color: 0xfaf2e4, roughness: 0.94 });
    const emeraldVelvetMat = new THREE.MeshStandardMaterial({ color: 0x125432, roughness: 0.86 });

    function buildWallLanternSconce() {
      const sg = new THREE.Group();
      // Wall mounting plate & scrolled bracket arm
      const plate = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.92, 0.08), darkBronzeMat);
      const arm = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.08, 0.62), darkBronzeMat);
      arm.position.set(0, 0.34, 0.3);
      // Hexagonal vintage brass & glass lantern body
      const cap = new THREE.Mesh(new THREE.ConeGeometry(0.32, 0.28, 6), darkBronzeMat);
      cap.position.set(0, 0.12, 0.54);
      const glass = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.2, 0.56, 6), lanternGlassMat);
      glass.position.set(0, -0.26, 0.54);
      const bot = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.14, 0.12, 6), darkBronzeMat);
      bot.position.set(0, -0.58, 0.54);
      // Glowing candle inside + warm aura
      const candle = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.075, 0.28, 10), creamFurMat);
      candle.position.set(0, -0.36, 0.54);
      const glow = halo(sg, 0, -0.18, 0.58, 1.85, 0.72);
      glow.material.color.setHex(0xffd27a);
      // Crimson velvet ribbon bow beneath the lantern
      const bow = buildVelvetBow(0.95);
      bow.position.set(0, -0.78, 0.42);
      sg.add(plate, arm, cap, glass, bot, candle, bow);
      return sg;
    }

    function buildBotanicalWallWreath(radius = 0.92) {
      const wg = new THREE.Group();
      const sprigGeo = new THREE.PlaneGeometry(0.72, 0.78);
      for (let i = 0; i < 22; i++) {
        const a = (i / 22) * Math.PI * 2;
        const m = new THREE.Mesh(sprigGeo, botanicalPineMat);
        m.position.set(Math.cos(a) * radius, Math.sin(a) * radius, 0.06 + (i % 3) * 0.025);
        m.rotation.set(0.18, (i % 2 ? 0.22 : -0.22), a + Math.PI * 0.08);
        wg.add(m);
        if (i % 2 === 0) {
          const b = new THREE.Mesh(berryGeo, berryMat);
          b.scale.setScalar(1.15);
          b.position.set(Math.cos(a) * (radius + 0.04), Math.sin(a) * (radius + 0.04), 0.16);
          wg.add(b);
        }
        if (i % 4 === 1) {
          const orb = new THREE.Mesh(new THREE.SphereGeometry(0.09, 10, 8), i % 8 === 1 ? baubleGoldMat : baubleRedMat);
          orb.position.set(Math.cos(a) * (radius - 0.04), Math.sin(a) * (radius - 0.04), 0.18);
          wg.add(orb);
        }
      }
      // Golden sleigh bell at center + crimson velvet bow at top
      const bell = new THREE.Mesh(new THREE.SphereGeometry(0.15, 14, 12), baubleGoldMat);
      bell.position.set(0, radius * 0.42, 0.18);
      const bow = buildVelvetBow(1.28);
      bow.position.set(0, radius + 0.14, 0.2);
      const ribbon = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.9, 0.02), redVelvetMat);
      ribbon.position.set(0, radius + 0.56, 0.04);
      wg.add(bell, bow, ribbon);
      return wg;
    }

    function buildChristmasStocking(mat) {
      const stg = new THREE.Group();
      const cuff = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.23, 0.22, 14), creamFurMat);
      cuff.position.y = -0.11;
      const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.19, 0.17, 0.64, 14), mat);
      leg.position.y = -0.52;
      const foot = new THREE.Mesh(new THREE.SphereGeometry(0.2, 14, 12), mat);
      foot.scale.set(1.45, 0.85, 0.85);
      foot.position.set(0.14, -0.84, 0);
      const toe = new THREE.Mesh(new THREE.SphereGeometry(0.14, 12, 10), creamFurMat);
      toe.position.set(0.32, -0.84, 0);
      const hook = new THREE.Mesh(new THREE.TorusGeometry(0.06, 0.014, 8, 16), baubleGoldMat);
      hook.position.set(0, 0.04, 0);
      stg.add(cuff, leg, foot, toe, hook);
      return stg;
    }

    // Mount Vintage Wall Lantern Sconces flanking the North Wall fireplace/screen (visible & cozy!)
    for (const sx of [-6.35, 6.35]) {
      const sc = buildWallLanternSconce();
      sc.position.set(sx, 5.15, -ROOM_HALF + 0.16);
      cabinRoot.add(sc);
    }
    // Mount Botanical Pine Wreaths on East Wall & West Wall
    const eastWreath = buildBotanicalWallWreath(0.95);
    eastWreath.position.set(ROOM_HALF - 0.18, 6.8, 1.85);
    eastWreath.rotation.y = -Math.PI / 2;
    cabinRoot.add(eastWreath);

    const westWreath = buildBotanicalWallWreath(0.92);
    westWreath.position.set(-ROOM_HALF + 0.18, 6.8, 5.2);
    westWreath.rotation.y = Math.PI / 2;
    cabinRoot.add(westWreath);

    // Mount 2 Plush Christmas Stockings hanging cleanly below the left/right edges of the walnut fireplace mantel
    const sockL = buildChristmasStocking(redVelvetMat);
    sockL.position.set(-2.65, 3.68, -ROOM_HALF + 1.62);
    sockL.rotation.z = 0.08;
    const sockR = buildChristmasStocking(emeraldVelvetMat);
    sockR.position.set(2.65, 3.68, -ROOM_HALF + 1.62);
    sockR.rotation.z = -0.08;
    sockR.scale.x = -1;
    cabinRoot.add(sockL, sockR);
  })();

  // =========================================================================
  // 5B. Bespoke Procedural French Cream-Ivory & Rustic Walnut Fireplace (1:1 from reference!)
  // Flat clean walnut mantel top (y=3.88) leaves the ENTIRE North Wall above it 100% open for cinema projection!
  // Inside: real 3D recessed terracotta firebrick box + cast-iron grate + 5 crossed logs + GLSL living fire!
  // =========================================================================
  const hearthFireGroup = new THREE.Group();
  hearthFireGroup.name = "ProceduralFrenchFireplace";
  hearthFireGroup.position.set(0, 0, -ROOM_HALF + 0.85);
  cabinRoot.add(hearthFireGroup);

  // 1. Procedural Warm Cream-Beige Marble Hearth Slab Texture
  const marbleTex = (() => {
    const mc = document.createElement("canvas");
    mc.width = 512; mc.height = 256;
    const mg = mc.getContext("2d");
    mg.fillStyle = "#e8d7c0";
    mg.fillRect(0, 0, 512, 256);
    for (let i = 0; i < 36; i++) {
      mg.strokeStyle = i % 2 === 0 ? "rgba(182, 148, 114, 0.22)" : "rgba(255, 248, 236, 0.28)";
      mg.lineWidth = 1.5 + Math.random() * 5;
      mg.beginPath();
      const y0 = Math.random() * 256;
      mg.moveTo(0, y0);
      mg.bezierCurveTo(170, y0 + (Math.random() - 0.5) * 80, 340, y0 + (Math.random() - 0.5) * 80, 512, y0 + (Math.random() - 0.5) * 60);
      mg.stroke();
    }
    const t = new THREE.CanvasTexture(mc);
    t.encoding = THREE.sRGBEncoding;
    return t;
  })();

  // 2. Procedural Warm Terracotta-Brown Firebrick Masonry Texture (for real 3D recessed firebox walls!)
  const brickTex = (() => {
    const bc = document.createElement("canvas");
    bc.width = 512; bc.height = 512;
    const bg = bc.getContext("2d");
    bg.fillStyle = "#3a1e10"; // dark soot mortar
    bg.fillRect(0, 0, 512, 512);
    const rows = 12, cols = 6;
    const rh = 512 / rows, cw = 512 / cols;
    for (let r = 0; r < rows; r++) {
      const off = (r % 2) * (cw * 0.5);
      for (let col = -1; col <= cols; col++) {
        const bx = col * cw + off + 3;
        const by = r * rh + 3;
        const bw = cw - 6, bh = rh - 6;
        const v = Math.random();
        const cr = Math.round(122 + v * 36);
        const cg = Math.round(62 + v * 22);
        const cb = Math.round(32 + v * 14);
        bg.fillStyle = `rgb(${cr},${cg},${cb})`;
        bg.fillRect(bx, by, bw, bh);
        // Subtle soot shading on top edge of each brick
        bg.fillStyle = "rgba(32, 12, 5, 0.22)";
        bg.fillRect(bx, by, bw, 5);
      }
    }
    // Natural center-hearth soot gradient
    const soot = bg.createRadialGradient(256, 200, 30, 256, 220, 280);
    soot.addColorStop(0, "rgba(25, 10, 4, 0.35)");
    soot.addColorStop(1, "rgba(18, 8, 4, 0.05)");
    bg.fillStyle = soot;
    bg.fillRect(0, 0, 512, 512);
    const t = new THREE.CanvasTexture(bc);
    t.encoding = THREE.sRGBEncoding;
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    return t;
  })();

  const creamIvoryMat = new THREE.MeshStandardMaterial({ color: 0xf1e1c8, roughness: 0.54, metalness: 0.03 });
  const creamInsetMat = new THREE.MeshStandardMaterial({ color: 0xe4d1b4, roughness: 0.58, metalness: 0.03 });
  const marbleHearthMat = new THREE.MeshStandardMaterial({ map: marbleTex, color: 0xf6ead8, roughness: 0.24, metalness: 0.06 });
  const matteBlackIronMat = new THREE.MeshStandardMaterial({ color: 0x1e1a18, roughness: 0.52, metalness: 0.58 });
  const firebrickMat = new THREE.MeshStandardMaterial({ map: brickTex, color: 0xd9a886, roughness: 0.88, metalness: 0.02 });
  const mantelBeamMat = new THREE.MeshStandardMaterial({ map: walnutDarkTex, color: 0x9c7250, roughness: 0.44, metalness: 0.06 });

  // Polished Cream Marble Hearth Slab at Floor
  const hearthSlab = new THREE.Mesh(new THREE.BoxGeometry(7.2, 0.28, 2.05), marbleHearthMat);
  hearthSlab.position.set(0, 0.14, 0.22);
  hearthFireGroup.add(hearthSlab);

  // Left & Right Sculpted Georgian Cream-Ivory Pilasters (with plinth, recessed lower panel, neck rail, upper square panel & capital!)
  for (const side of [-1, 1]) {
    const px = side * 2.48;
    const pil = new THREE.Group();
    pil.position.set(px, 0.28, 0.05);
    hearthFireGroup.add(pil);
    // Stepped base plinth
    const plinthA = new THREE.Mesh(new THREE.BoxGeometry(1.32, 0.22, 1.18), creamIvoryMat); plinthA.position.set(0, 0.11, 0);
    const plinthB = new THREE.Mesh(new THREE.BoxGeometry(1.22, 0.14, 1.1), creamIvoryMat); plinthB.position.set(0, 0.28, 0);
    // Main pilaster shaft
    const shaft = new THREE.Mesh(new THREE.BoxGeometry(1.12, 2.86, 1.02), creamIvoryMat); shaft.position.set(0, 1.78, 0);
    // Tall lower recessed molding frame
    const lowFrame = new THREE.Mesh(new THREE.BoxGeometry(0.76, 1.88, 0.08), creamInsetMat); lowFrame.position.set(0, 1.48, 0.52);
    const lowInner = new THREE.Mesh(new THREE.BoxGeometry(0.60, 1.72, 0.09), creamIvoryMat); lowInner.position.set(0, 1.48, 0.53);
    // Mid neck molding band
    const neckBand = new THREE.Mesh(new THREE.BoxGeometry(1.24, 0.12, 1.12), creamIvoryMat); neckBand.position.set(0, 2.66, 0);
    // Upper square capital panel
    const topFrame = new THREE.Mesh(new THREE.BoxGeometry(0.76, 0.44, 0.08), creamInsetMat); topFrame.position.set(0, 3.0, 0.52);
    const topInner = new THREE.Mesh(new THREE.BoxGeometry(0.60, 0.30, 0.09), creamIvoryMat); topInner.position.set(0, 3.0, 0.53);
    // Crown under-corbel
    const crown = new THREE.Mesh(new THREE.BoxGeometry(1.28, 0.16, 1.16), creamIvoryMat); crown.position.set(0, 3.30, 0);
    pil.add(plinthA, plinthB, shaft, lowFrame, lowInner, neckBand, topFrame, topInner, crown);
  }

  // Central Cream-Ivory Header Apron between Pilasters
  const headerMain = new THREE.Mesh(new THREE.BoxGeometry(3.86, 0.92, 0.94), creamIvoryMat);
  headerMain.position.set(0, 3.2, 0.02);
  const headerFrame = new THREE.Mesh(new THREE.BoxGeometry(3.46, 0.44, 0.08), creamInsetMat);
  headerFrame.position.set(0, 3.24, 0.49);
  const headerInner = new THREE.Mesh(new THREE.BoxGeometry(3.30, 0.30, 0.09), creamIvoryMat);
  headerInner.position.set(0, 3.24, 0.5);
  const headerMold = new THREE.Mesh(new THREE.BoxGeometry(3.92, 0.12, 1.04), creamIvoryMat);
  headerMold.position.set(0, 2.74, 0.04);
  hearthFireGroup.add(headerMain, headerFrame, headerInner, headerMold);

  // Thick Rustic Dark Walnut Top Mantel Beam (flat, clean & unobstructed at y=3.86!)
  const mantelBeam = new THREE.Mesh(new THREE.BoxGeometry(6.75, 0.38, 1.48), mantelBeamMat);
  mantelBeam.position.set(0, 3.85, 0.12);
  hearthFireGroup.add(mantelBeam);

  // Matte Black Cast-Iron Surround Trim framing the Recessed Brick Firebox
  const ironTop = new THREE.Mesh(new THREE.BoxGeometry(3.84, 0.34, 0.16), matteBlackIronMat); ironTop.position.set(0, 2.52, 0.44);
  const ironL = new THREE.Mesh(new THREE.BoxGeometry(0.42, 2.42, 0.16), matteBlackIronMat); ironL.position.set(-1.71, 1.48, 0.44);
  const ironR = new THREE.Mesh(new THREE.BoxGeometry(0.42, 2.42, 0.16), matteBlackIronMat); ironR.position.set(1.71, 1.48, 0.44);
  const ironBot = new THREE.Mesh(new THREE.BoxGeometry(3.84, 0.12, 0.18), matteBlackIronMat); ironBot.position.set(0, 0.34, 0.44);
  hearthFireGroup.add(ironTop, ironL, ironR, ironBot);

  // Real 3D Recessed Terracotta Firebrick Chamber (back, left, right, floor & ceiling!)
  const fbBack = new THREE.Mesh(new THREE.PlaneGeometry(3.02, 2.08), firebrickMat); fbBack.position.set(0, 1.38, -0.44);
  const fbLeft = new THREE.Mesh(new THREE.PlaneGeometry(0.92, 2.08), firebrickMat); fbLeft.rotation.y = Math.PI / 2; fbLeft.position.set(-1.5, 1.38, 0.02);
  const fbRight = new THREE.Mesh(new THREE.PlaneGeometry(0.92, 2.08), firebrickMat); fbRight.rotation.y = -Math.PI / 2; fbRight.position.set(1.5, 1.38, 0.02);
  const fbFloor = new THREE.Mesh(new THREE.PlaneGeometry(3.02, 0.92), firebrickMat); fbFloor.rotation.x = -Math.PI / 2; fbFloor.position.set(0, 0.36, 0.02);
  const fbCeil = new THREE.Mesh(new THREE.PlaneGeometry(3.02, 0.92), firebrickMat); fbCeil.rotation.x = Math.PI / 2; fbCeil.position.set(0, 2.38, 0.02);
  hearthFireGroup.add(fbBack, fbLeft, fbRight, fbFloor, fbCeil);

  // Subtle dark cool-down veil inside firebox when extinguished at 2°C
  const coldMaskMat = new THREE.MeshBasicMaterial({
    color: 0x100b0c,
    transparent: true,
    opacity: 0.0,
    depthWrite: false,
  });
  const coldMask = new THREE.Mesh(new THREE.PlaneGeometry(3.0, 2.04), coldMaskMat);
  coldMask.position.set(0, 1.38, 0.36);
  hearthFireGroup.add(coldMask);

  // Cast-iron fireplace grate bars + front fender rail neatly INSIDE the recessed brick chamber!
  const castIronMat = new THREE.MeshStandardMaterial({ color: 0x1d1b1d, roughness: 0.58, metalness: 0.65 });
  for (let gi = -2; gi <= 2; gi++) {
    const bar = new THREE.Mesh(new THREE.BoxGeometry(0.065, 0.065, 0.64), castIronMat);
    bar.position.set(gi * 0.38, 0.44, 0.02);
    hearthFireGroup.add(bar);
  }
  const frontRail = new THREE.Mesh(new THREE.BoxGeometry(1.92, 0.075, 0.06), castIronMat);
  frontRail.position.set(0, 0.48, 0.32);
  hearthFireGroup.add(frontRail);

  // 5 Realistic Stacked & Crossed Charred Firewood Logs nestled inside the brick firebox!
  const barkMat = new THREE.MeshStandardMaterial({ color: 0x3b2212, roughness: 0.94, metalness: 0.02 });
  const splitWoodMat = new THREE.MeshStandardMaterial({ color: 0x8b5a34, roughness: 0.86 });
  const logSpecs = [
    [-0.48, 0.58,  0.02,  0.16, 0.15, 1.48],
    [ 0.45, 0.58,  0.06, -0.22, 0.14, 1.42],
    [ 0.02, 0.76,  0.00,  0.08, 0.135, 1.54],
    [-0.28, 0.86,  0.04,  0.42, 0.115, 1.16],
    [ 0.30, 0.82,  0.03, -0.38, 0.115, 1.14],
  ];
  logSpecs.forEach(([lx, ly, lz, rz, r, len]) => {
    const logGeo = new THREE.CylinderGeometry(r * 0.88, r, len, 10);
    const log = new THREE.Mesh(logGeo, [barkMat, splitWoodMat, splitWoodMat]);
    log.rotation.z = Math.PI / 2 + rz;
    log.rotation.y = rz * 0.55;
    log.position.set(lx, ly, lz);
    hearthFireGroup.add(log);
  });

  // Pulsing Red-Hot Glowing Ember Bed tucked beneath the crossed logs
  const emberMat = new THREE.MeshBasicMaterial({
    color: 0xff5a18,
    transparent: true,
    opacity: 0.9,
    toneMapped: false,
  });
  const emberBed = new THREE.Mesh(new THREE.SphereGeometry(0.98, 16, 10), emberMat);
  emberBed.scale.set(1.16, 0.22, 0.44);
  emberBed.position.set(0, 0.5, 0.04);
  hearthFireGroup.add(emberBed);

  // Volumetric 3-Plane Crossed Custom GLSL Living Fire Shader (exact cinema fire from index.html!)
  const fireShaderUniforms = {
    uTime: { value: 0 },
    uIntensity: { value: 1.0 },
  };
  const fireShaderMat = new THREE.ShaderMaterial({
    uniforms: fireShaderUniforms,
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    side: THREE.DoubleSide,
    vertexShader: `
      varying vec2 vUv;
      void main() {
        vUv = uv;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: `
      uniform float uTime;
      uniform float uIntensity;
      varying vec2 vUv;
      float hash21(vec2 p) {
        p = fract(p * vec2(123.34, 456.21));
        p += dot(p, p + 45.32);
        return fract(p.x * p.y);
      }
      float vnoise(vec2 p) {
        vec2 i = floor(p);
        vec2 f = fract(p);
        f = f * f * (3.0 - 2.0 * f);
        float a = hash21(i);
        float b = hash21(i + vec2(1.0, 0.0));
        float c = hash21(i + vec2(0.0, 1.0));
        float d = hash21(i + vec2(1.0, 1.0));
        return mix(mix(a, b, f.x), mix(c, d, f.x), f.y);
      }
      void main() {
        if (uIntensity < 0.01) discard;
        vec2 uv = vUv;
        float sway = sin(uv.y * 5.2 - uTime * 7.2) * 0.085 * uv.y;
        float x = (uv.x - 0.5 + sway) * 2.0;
        float n = vnoise(vec2(uv.x * 4.5, uv.y * 4.2 - uTime * 4.2)) * 0.65
                + vnoise(vec2(uv.x * 9.0, uv.y * 8.0 - uTime * 7.5)) * 0.35;
        float shape = 1.0 - (x * x * 1.48 + uv.y * (1.02 / max(0.25, uIntensity)));
        float flame = smoothstep(0.08, 0.58, shape + (n - 0.42) * 0.72);
        float core  = smoothstep(0.45, 0.88, shape + (n - 0.38) * 0.45);
        vec3 colOuter = vec3(1.00, 0.30, 0.04);
        vec3 colMid   = vec3(1.00, 0.68, 0.14);
        vec3 colCore  = vec3(1.00, 0.96, 0.72);
        vec3 col = mix(colOuter, colMid, flame);
        col = mix(col, colCore, core);
        float alpha = flame * (1.0 - smoothstep(0.76, 1.0, uv.y)) * smoothstep(0.0, 0.12, uv.y) * uIntensity;
        if (alpha < 0.02) discard;
        gl_FragColor = vec4(col * 1.4, alpha * 0.98);
      }
    `,
  });
  const flamesPivot = new THREE.Group();
  flamesPivot.position.set(0, 0.56, 0.04);
  hearthFireGroup.add(flamesPivot);
  const fireGeo = new THREE.PlaneGeometry(2.4, 1.85);
  [0, Math.PI / 3, -Math.PI / 3].forEach((rotY) => {
    const fp = new THREE.Mesh(fireGeo, fireShaderMat);
    fp.position.set(0, 0.86, 0);
    fp.rotation.y = rotY;
    flamesPivot.add(fp);
  });

  const fireGlow1 = halo(hearthFireGroup, 0, 1.35, 0.48, 4.4, 0.78);
  fireGlow1.material.color.setHex(0xff8c36);
  const fireGlow2 = halo(hearthFireGroup, 0, 1.05, 0.52, 2.5, 0.86);
  fireGlow2.material.color.setHex(0xffe08a);

  // =========================================================================
  // 6. BRAND-NEW ARCHITECTURAL FURNITURE LAYOUT SLOTS
  // =========================================================================
  const SLOTS = {
    // Far North-West Corner: White Christmas Bookshelf (加大比例靠左角，主体空间仍留给壁炉和投影!)
    bookshelf:        { pos: [-9.5, 0, -ROOM_HALF + 1.55],      rotY: 0 },
    // North-East Corner: Tall Built-in Walnut Cabinet + Floating Desk Unit (通顶加大比例卡进东北角!)
    wood_cabinet:     { pos: [ROOM_HALF - 3.05, 0, -7.8],       rotY: -Math.PI / 2 },
    // West Wall: Study Desk centered cleanly beneath the Nordic Aurora Window!
    study_desk:       { pos: [-ROOM_HALF + 1.85, 0, -1.6],      rotY: Math.PI / 2 },
    // Directly Facing Fireplace & Coffee Table, flush against South Wall: Enlarged Plush Sofa!
    cloud_sofa:       { pos: [0, 0, ROOM_HALF - 2.2],           rotY: Math.PI },
    // East Wall Accent: Floor Lamp + Desktop Gramophone/CD Player on the L-Shaped Floating Walnut Desk!
    floor_lamp:       { pos: [ROOM_HALF - 2.1, 0, -2.5],        rotY: -Math.PI / 2 },
    gramophone:       { pos: [ROOM_HALF - 3.7, 2.48, -9.85],    rotY: -Math.PI * 0.28 },
    nutcracker:       { pos: [-4.5, 0, -ROOM_HALF + 1.25],      rotY: 0.18 },
    firewood_basket:  { pos: [4.6, 0, -ROOM_HALF + 1.3],        rotY: -0.2 },
    // Twin Crystal Chandeliers
    chandelier_l:     { pos: [-5.4, ROOM_H - 0.52, -2.2],       rotY: 0 },
    chandelier_r:     { pos: [5.4, ROOM_H - 0.52, -2.2],        rotY: 0 },
    // Ornate Yier & Bubu Baroque Picture Frames
    frame_north_c:    { pos: [0, 8.6, -ROOM_HALF + 0.26],       rotY: 0 },
    frame_north_l:    { pos: [-6.4, 6.8, -ROOM_HALF + 0.26],    rotY: 0 },
    frame_north_r:    { pos: [6.4, 7.6, -ROOM_HALF + 0.26],     rotY: 0 },
    frame_west_desk:  { pos: [-ROOM_HALF + 0.26, 6.4, -3.5],    rotY: Math.PI / 2 },
    frame_east:       { pos: [ROOM_HALF - 0.26, 6.4, -1.5],     rotY: -Math.PI / 2 },
    frame_south_c:    { pos: [0, 6.8, ROOM_HALF - 0.26],        rotY: Math.PI },
    frame_south_l:    { pos: [-6.4, 6.4, ROOM_HALF - 0.26],     rotY: Math.PI },
    frame_south_r:    { pos: [6.4, 6.4, ROOM_HALF - 0.26],      rotY: Math.PI },
  };
  Object.entries(SLOTS).forEach(([name, cfg]) => {
    const anchor = new THREE.Group();
    anchor.name = "slot_" + name;
    anchor.position.set(cfg.pos[0], cfg.pos[1], cfg.pos[2]);
    anchor.rotation.y = cfg.rotY;
    cabinRoot.add(anchor);
    cfg.group = anchor;
  });

  // Helper: Mount a standalone GLB model cleanly with exact tight bounding box grounding!
  function mountStandaloneModel(
    sceneObj,
    slotName,
    { targetH = null, targetW = null, rotY = -Math.PI / 2, alignTop = false, yShift = 0 } = {},
  ) {
    const slot = SLOTS[slotName];
    if (!sceneObj || !slot) return null;
    const wrapper = new THREE.Group();
    const model = sceneObj.clone(true);
    model.traverse((c) => {
      if (c.isMesh) {
        c.castShadow = false;
        c.receiveShadow = false;
        const mats = Array.isArray(c.material) ? c.material : [c.material];
        for (const m of mats) {
          if (!m) continue;
          if (m.map) m.map.encoding = THREE.sRGBEncoding;
          if (typeof m.roughness === "number") m.roughness = Math.min(0.88, Math.max(0.28, m.roughness));
          m.needsUpdate = true;
        }
      }
    });
    const orient = new THREE.Group();
    orient.rotation.y = rotY;
    orient.add(model);
    orient.updateMatrixWorld(true);
    const box = new THREE.Box3().setFromObject(orient);
    const size = box.getSize(new THREE.Vector3());
    const center = box.getCenter(new THREE.Vector3());
    orient.position.set(-center.x, alignTop ? -box.max.y : -box.min.y, -center.z);
    const sc = targetH ? targetH / Math.max(0.01, size.y) : targetW ? targetW / Math.max(0.01, size.x) : 1;
    wrapper.scale.setScalar(sc);
    wrapper.position.y = yShift;
    wrapper.add(orient);
    slot.group.add(wrapper);
    return { wrapper, worldW: size.x * sc, worldH: size.y * sc, worldD: size.z * sc };
  }

  // Keep the 4-quadrant sheet splitter for the original accent pieces (chandeliers, baroque frames, floor lamp, rugs, nutcracker)
  function splitTripoSheetInto4(meshObj) {
    const geo = meshObj.geometry;
    const posAttr = geo.attributes.position;
    const idxAttr = geo.index;
    const vCount = posAttr.count;
    const pos = posAttr.array;
    geo.computeBoundingBox();
    const midY = (geo.boundingBox.min.y + geo.boundingBox.max.y) * 0.5;
    const midZ = (geo.boundingBox.min.z + geo.boundingBox.max.z) * 0.5;
    const parent = new Int32Array(vCount);
    for (let i = 0; i < vCount; i++) parent[i] = i;
    const find = (x) => { while (parent[x] !== x) { parent[x] = parent[parent[x]]; x = parent[x]; } return x; };
    const union = (a, b) => { const ra = find(a), rb = find(b); if (ra !== rb) parent[ra] = rb; };
    const vMap = new Map();
    for (let i = 0; i < vCount; i++) {
      const k = `${Math.round(pos[i * 3] * 1000)},${Math.round(pos[i * 3 + 1] * 1000)},${Math.round(pos[i * 3 + 2] * 1000)}`;
      const prev = vMap.get(k);
      if (prev !== undefined) union(prev, i);
      else vMap.set(k, i);
    }
    const triCount = idxAttr ? idxAttr.count / 3 : vCount / 3;
    const idxArr = idxAttr ? idxAttr.array : null;
    for (let t = 0; t < triCount; t++) {
      const i0 = idxArr ? idxArr[t * 3] : t * 3;
      const i1 = idxArr ? idxArr[t * 3 + 1] : t * 3 + 1;
      const i2 = idxArr ? idxArr[t * 3 + 2] : t * 3 + 2;
      union(i0, i1); union(i1, i2);
    }
    const islandStats = new Map();
    for (let t = 0; t < triCount; t++) {
      const i0 = idxArr ? idxArr[t * 3] : t * 3;
      const i1 = idxArr ? idxArr[t * 3 + 1] : t * 3 + 1;
      const i2 = idxArr ? idxArr[t * 3 + 2] : t * 3 + 2;
      const r = find(i0);
      let st = islandStats.get(r);
      if (!st) { st = { sumY: 0, sumZ: 0, cnt: 0 }; islandStats.set(r, st); }
      st.sumY += (pos[i0 * 3 + 1] + pos[i1 * 3 + 1] + pos[i2 * 3 + 1]) / 3;
      st.sumZ += (pos[i0 * 3 + 2] + pos[i1 * 3 + 2] + pos[i2 * 3 + 2]) / 3;
      st.cnt++;
    }
    const quadIslands = { TL: [], TR: [], BL: [], BR: [] };
    islandStats.forEach((st, rootId) => {
      const cy = st.sumY / st.cnt, cz = st.sumZ / st.cnt;
      quadIslands[(cy >= midY ? "T" : "B") + (cz >= midZ ? "L" : "R")].push({ rootId, cnt: st.cnt, cy, cz });
    });
    const validRoots = new Set();
    for (const qKey of ["TL", "TR", "BL", "BR"]) {
      const list = quadIslands[qKey].sort((a, b) => b.cnt - a.cnt);
      if (!list.length) continue;
      const main = list[0];
      for (const isl of list) if (Math.hypot(isl.cy - main.cy, isl.cz - main.cz) < 0.36) validRoots.add(isl.rootId);
    }
    const buckets = { TL: [], TR: [], BL: [], BR: [] };
    for (let t = 0; t < triCount; t++) {
      const i0 = idxArr ? idxArr[t * 3] : t * 3;
      const i1 = idxArr ? idxArr[t * 3 + 1] : t * 3 + 1;
      const i2 = idxArr ? idxArr[t * 3 + 2] : t * 3 + 2;
      const r = find(i0);
      if (!validRoots.has(r)) continue;
      const st = islandStats.get(r);
      buckets[(st.sumY / st.cnt >= midY ? "T" : "B") + (st.sumZ / st.cnt >= midZ ? "L" : "R")].push(i0, i1, i2);
    }
    const sharedMat = meshObj.material;
    if (sharedMat) {
      if (sharedMat.map) sharedMat.map.encoding = THREE.sRGBEncoding;
      if (typeof sharedMat.roughness === "number") sharedMat.roughness = Math.min(0.88, Math.max(0.32, sharedMat.roughness));
      sharedMat.needsUpdate = true;
    }
    const out = {};
    const attrNames = Object.keys(geo.attributes);
    for (const qKey of ["TL", "TR", "BL", "BR"]) {
      const tris = buckets[qKey];
      if (!tris.length) continue;
      const remap = new Int32Array(vCount).fill(-1);
      const usedVerts = [];
      const newIndices = new (tris.length > 65535 ? Uint32Array : Uint16Array)(tris.length);
      for (let k = 0; k < tris.length; k++) {
        const oldVi = tris[k];
        let newVi = remap[oldVi];
        if (newVi === -1) { newVi = usedVerts.length; remap[oldVi] = newVi; usedVerts.push(oldVi); }
        newIndices[k] = newVi;
      }
      const subGeo = new THREE.BufferGeometry();
      for (const attrName of attrNames) {
        const srcAttr = geo.attributes[attrName];
        const itemSize = srcAttr.itemSize;
        const dstArr = new srcAttr.array.constructor(usedVerts.length * itemSize);
        const srcArr = srcAttr.array;
        for (let nv = 0; nv < usedVerts.length; nv++) {
          const sb = usedVerts[nv] * itemSize, db = nv * itemSize;
          for (let c = 0; c < itemSize; c++) dstArr[db + c] = srcArr[sb + c];
        }
        subGeo.setAttribute(attrName, new THREE.BufferAttribute(dstArr, itemSize, srcAttr.normalized));
      }
      subGeo.setIndex(new THREE.BufferAttribute(newIndices, 1));
      subGeo.computeBoundingBox();
      out[qKey] = { mesh: new THREE.Mesh(subGeo, sharedMat), min: subGeo.boundingBox.min.clone(), max: subGeo.boundingBox.max.clone() };
    }
    return out;
  }

  function mountSheetPiece(part, slotName, { targetH = null, targetW = null, alignTop = false, flattenY = 1.0, rotYOffset = 0, haloY = null, haloScale = 0 } = {}) {
    const slot = SLOTS[slotName];
    if (!part || !slot) return null;
    const wrapper = new THREE.Group();
    const meshClone = part.mesh.clone();
    meshClone.position.set(-(part.min.x + part.max.x) * 0.5, -(alignTop ? part.max.y : part.min.y), -(part.min.z + part.max.z) * 0.5);
    const baseTurn = new THREE.Group(); baseTurn.rotation.y = -Math.PI / 2; baseTurn.add(meshClone);
    const orient = new THREE.Group(); orient.rotation.y = rotYOffset; orient.add(baseTurn);
    orient.updateMatrixWorld(true);
    const postBox = new THREE.Box3().setFromObject(orient);
    const postSize = postBox.getSize(new THREE.Vector3());
    const postCenter = postBox.getCenter(new THREE.Vector3());
    orient.position.set(-postCenter.x, alignTop ? -postBox.max.y : -postBox.min.y, -postCenter.z);
    const sc = targetH ? targetH / Math.max(0.01, postSize.y) : targetW ? targetW / Math.max(0.01, postSize.x) : 1;
    wrapper.scale.set(sc, sc * flattenY, sc);
    wrapper.add(orient);
    slot.group.add(wrapper);
    if (haloScale > 0 && haloY !== null) {
      const sp = halo(slot.group, 0, haloY, 0.2, haloScale, 0.72);
      sp.material.color.setHex(0xffd782);
    }
    return { wrapper, worldW: postSize.x * sc, worldH: postSize.y * sc * flattenY };
  }

  // Procedural Sculpted Gallery Picture Frames (Zero Photo Clipping! Rounded Honey-Oak & Stepped Matte-Noir styles)
  const oakFrameMat = new THREE.MeshStandardMaterial({
    map: buildLuxuryWalnutMaps("#c89a64", "#9a6b3b", 1, 1),
    color: 0xf4dcbe,
    roughness: 0.42,
    metalness: 0.05,
  });
  const noirFrameMat = new THREE.MeshStandardMaterial({
    color: 0x1b191b,
    roughness: 0.32,
    metalness: 0.18,
  });
  const matBoardMat = new THREE.MeshStandardMaterial({ color: 0xf5efe4, roughness: 0.92, metalness: 0.0 });
  const frameGlassMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    roughness: 0.08,
    metalness: 0.1,
    transparent: true,
    opacity: 0.08,
    depthWrite: false,
  });

  function roundedRectPath(w, h, r) {
    const hw = w * 0.5, hh = h * 0.5;
    const rad = Math.min(r, hw * 0.45, hh * 0.45);
    const s = new THREE.Shape();
    s.moveTo(-hw + rad, -hh);
    s.lineTo(hw - rad, -hh);
    s.quadraticCurveTo(hw, -hh, hw, -hh + rad);
    s.lineTo(hw, hh - rad);
    s.quadraticCurveTo(hw, hh, hw - rad, hh);
    s.lineTo(-hw + rad, hh);
    s.quadraticCurveTo(-hw, hh, -hw, hh - rad);
    s.lineTo(-hw, -hh + rad);
    s.quadraticCurveTo(-hw, -hh, -hw + rad, -hh);
    return s;
  }

  function buildProceduralGalleryFrame(w, h, photoUrl, { style = "oak" } = {}) {
    const fg = new THREE.Group();
    const border = style === "oak" ? Math.min(w, h) * 0.095 : Math.min(w, h) * 0.085;
    const cornerR = style === "oak" ? Math.min(w, h) * 0.12 : 0.025;
    const innerW = w - border * 2;
    const innerH = h - border * 2;
    const innerR = Math.max(0.01, cornerR - border * 0.55);

    // 1. Sculpted Outer Frame Molding (ExtrudeGeometry with hole = 100% open front aperture, zero clipping!)
    const outerShape = roundedRectPath(w, h, cornerR);
    const hole = new THREE.Path(roundedRectPath(innerW, innerH, innerR).getPoints(24).reverse());
    outerShape.holes.push(hole);
    const frameGeo = new THREE.ExtrudeGeometry(outerShape, {
      depth: 0.16,
      bevelEnabled: true,
      bevelThickness: style === "oak" ? 0.032 : 0.026,
      bevelSize: style === "oak" ? 0.026 : 0.022,
      bevelSegments: 3,
    });
    const frameMesh = new THREE.Mesh(frameGeo, style === "oak" ? oakFrameMat : noirFrameMat);
    fg.add(frameMesh);

    if (style === "noir") {
      // Secondary inner stepped lip like reference #5
      const stepOuter = roundedRectPath(innerW + 0.06, innerH + 0.06, 0.02);
      const stepHole = new THREE.Path(roundedRectPath(innerW - 0.04, innerH - 0.04, 0.01).getPoints(12).reverse());
      stepOuter.holes.push(stepHole);
      const stepMesh = new THREE.Mesh(
        new THREE.ExtrudeGeometry(stepOuter, { depth: 0.11, bevelEnabled: true, bevelThickness: 0.012, bevelSize: 0.01, bevelSegments: 2 }),
        noirFrameMat,
      );
      stepMesh.position.z = 0.01;
      fg.add(stepMesh);
    }

    // 2. Solid Recessed Off-White Museum Mat Board (cleanly behind photo!)
    const matMesh = new THREE.Mesh(new THREE.PlaneGeometry(innerW + 0.04, innerH + 0.04), matBoardMat);
    matMesh.position.z = 0.045;
    fg.add(matMesh);

    // 3. Flush Photo Plane strictly inset inside the mat aperture (generous z-clearance from mat & frame!)
    const matPad = Math.min(innerW, innerH) * 0.1;
    const picW = innerW - matPad * 2;
    const picH = innerH - matPad * 2;
    const picMat = new THREE.MeshBasicMaterial({ color: 0xffffff });
    texLoader.load(photoUrl, (tex) => {
      tex.encoding = THREE.sRGBEncoding;
      picMat.map = tex;
      picMat.needsUpdate = true;
      refreshBackdrop();
    });
    const picMesh = new THREE.Mesh(new THREE.PlaneGeometry(picW, picH), picMat);
    picMesh.position.z = 0.068;
    fg.add(picMesh);

    // 4. Subtle Anti-Glare Protective Glass Glaze
    const glassMesh = new THREE.Mesh(new THREE.PlaneGeometry(innerW, innerH), frameGlassMat);
    glassMesh.position.z = 0.105;
    fg.add(glassMesh);

    return fg;
  }

  // Mount Procedural Gallery Wall on South Wall (Organic Multi-Size Rounded-Oak Cluster above Sofa!) & East Wall (Stepped Noir Frame)
  (() => {
    const southGallery = new THREE.Group();
    southGallery.position.set(0, 7.1, ROOM_HALF - 0.18);
    southGallery.rotation.y = Math.PI;
    const clusterSpecs = [
      { x: -1.15, y:  1.45, w: 2.05, h: 2.75, url: "./assets/photos/p04.jpg", style: "oak" },
      { x: -1.15, y: -1.55, w: 2.05, h: 2.65, url: "./assets/photos/p01.jpg", style: "oak" },
      { x:  1.75, y:  0.05, w: 3.15, h: 2.35, url: "./assets/photos/p05.jpg", style: "oak" },
      { x:  1.15, y:  2.05, w: 1.48, h: 1.25, url: "./assets/photos/p02.jpg", style: "oak" },
      { x:  1.15, y: -2.05, w: 1.48, h: 1.25, url: "./assets/photos/p09.jpg", style: "oak" },
      { x: -3.45, y:  0.05, w: 2.15, h: 1.55, url: "./assets/photos/p07.jpg", style: "oak" },
      { x: -3.25, y:  1.75, w: 1.35, h: 1.35, url: "./assets/photos/p03.jpg", style: "oak" },
      { x: -3.25, y: -1.65, w: 1.35, h: 1.35, url: "./assets/photos/p06.jpg", style: "oak" },
    ];
    for (const sp of clusterSpecs) {
      const fr = buildProceduralGalleryFrame(sp.w, sp.h, sp.url, { style: sp.style });
      fr.position.set(sp.x, sp.y, 0);
      southGallery.add(fr);
    }
    cabinRoot.add(southGallery);

    // Classic Stepped Matte-Noir Portrait Frame on East Wall
    const eastFrame = buildProceduralGalleryFrame(2.45, 3.25, "./assets/photos/p08.jpg", { style: "noir" });
    eastFrame.position.set(ROOM_HALF - 0.18, 6.6, -1.5);
    eastFrame.rotation.y = -Math.PI / 2;
    cabinRoot.add(eastFrame);
  })();

  // Defer heavy room furniture GLBs until Bubu & Yier are loaded so mobile opens fast!
  (async () => {
    if (typeof THREE.GLTFLoader !== "function") return;
    if (window.__bearsReadyPromise) {
      await Promise.race([
        window.__bearsReadyPromise,
        new Promise((r) => setTimeout(r, 3500)),
      ]);
    }
    const loader = new THREE.GLTFLoader();
    const loadGlb = (url) =>
      new Promise((resolve) => loader.load(url, (gltf) => resolve(gltf.scene), undefined, () => resolve(null)));
    const loadSheet = (url) =>
      new Promise((resolve) => {
        loader.load(url, (gltf) => {
          let m = null;
          gltf.scene.traverse((c) => { if (!m && c.isMesh) m = c; });
          resolve(m ? splitTripoSheetInto4(m) : null);
        }, undefined, () => resolve(null));
      });

    // Batch 1: visible front-wall bookshelves first; Batch 2: side/rear sofa, desk & sheets
    const [bookshelfGlb, cabinetGlb] = await Promise.all([
      loadGlb("./models/new_bookshelf.glb"),
      loadGlb("./models/wood_cabinet.glb"),
    ]);
    const [cloudSofaGlb, studyDeskGlb, s1, s2] = await Promise.all([
      loadGlb("./models/new_sofa.glb"),
      loadGlb("./models/study_desk.glb"),
      loadSheet("./models/sheet1.glb"),
      loadSheet("./models/sheet2.glb"),
    ]);

    // 1. Far North-West Corner: White Christmas Bookshelf (enlarged!)
    if (bookshelfGlb) {
      mountStandaloneModel(bookshelfGlb, "bookshelf", { targetH: 8.2, rotY: -Math.PI / 2 });
    }
    // 2. North-East Corner: Tall Built-in Walnut Shelf-Cabinet + Floating Desk (enlarged floor-to-ceiling!)
    if (cabinetGlb) {
      mountStandaloneModel(cabinetGlb, "wood_cabinet", { targetH: 10.4, rotY: -Math.PI / 2 });
      const cabGlow = halo(SLOTS.wood_cabinet.group, 0.9, 4.1, 1.0, 4.2, 0.55);
      cabGlow.material.color.setHex(0xffcf78);
    }
    // 4. Directly Facing Fireplace & Coffee Table: Enlarged Christmas Pillow Sofa
    if (cloudSofaGlb) {
      mountStandaloneModel(cloudSofaGlb, "cloud_sofa", { targetW: 9.4, rotY: -Math.PI / 2 });
    }
    // 6. West Wall (flush against wall): Brand-New Study Desk
    if (studyDeskGlb) {
      mountStandaloneModel(studyDeskGlb, "study_desk", { targetW: 5.4, rotY: -Math.PI / 2 });
    }

    // Accent Decor from original cabin (Chandeliers, Floor Lamp, Plush Rug, Baroque Frames, Nutcracker, Firewood, Gramophone)
    const D2R = Math.PI / 180;
    if (s1) {
      mountSheetPiece(s1.TL, "chandelier_l", { targetH: 3.1, alignTop: true, rotYOffset: 20 * D2R, haloY: -2.0, haloScale: 2.2 });
      mountSheetPiece(s1.TL, "chandelier_r", { targetH: 3.1, alignTop: true, rotYOffset: 20 * D2R, haloY: -2.0, haloScale: 2.2 });
      mountSheetPiece(s1.BL, "floor_lamp", { targetH: 4.8, haloY: 3.9, haloScale: 2.0 });
    }
    if (s2) {
      // (Firewood basket removed for a clean, airy hearth & cinema view!)
      mountSheetPiece(s2.BL, "gramophone", { targetH: 1.48, rotYOffset: 35 * D2R });
      mountSheetPiece(s2.BR, "nutcracker", { targetH: 3.1, rotYOffset: 25 * D2R });

      // Exact vertex-level Raycaster helper for the L-Shaped Floating Walnut Desk (wood_cabinet)
      if (cabinetGlb && SLOTS.wood_cabinet?.group) {
        cabinRoot.updateMatrixWorld(true);
        const cabMeshes = [];
        SLOTS.wood_cabinet.group.traverse((o) => { if (o.isMesh) cabMeshes.push(o); });
        const rc = new THREE.Raycaster();
        const down = new THREE.Vector3(0, -1, 0);
        const invRoot = new THREE.Matrix4().copy(cabinRoot.matrixWorld).invert();

        function findDeskPoint(candidates) {
          for (const [cx, cz] of candidates) {
            const worldOrigin = new THREE.Vector3(cx, 5.2, cz).applyMatrix4(cabinRoot.matrixWorld);
            rc.set(worldOrigin, down);
            const hits = rc.intersectObjects(cabMeshes, false);
            const deskHit = hits.find((h) => {
              const lp = h.point.clone().applyMatrix4(invRoot);
              return lp.y > 1.5 && lp.y < 4.4;
            });
            if (deskHit) return deskHit.point.clone().applyMatrix4(invRoot);
          }
          return null;
        }

        // 1. Snap Gramophone cleanly onto the desk
        if (SLOTS.gramophone?.group) {
          const gp = findDeskPoint([
            [ROOM_HALF - 4.2, -9.4],
            [ROOM_HALF - 3.6, -9.2],
            [ROOM_HALF - 1.5, -5.6],
            [ROOM_HALF - 1.8, -6.2],
          ]);
          if (gp) SLOTS.gramophone.group.position.set(gp.x, gp.y - 0.02, gp.z);
        }

        // 2. Craft Exquisite Boutique Christmas Tabletop Ornaments on the L-Shaped Floating Walnut Desk!
        const ceramicCreamMat = new THREE.MeshStandardMaterial({ color: 0xf7efe2, roughness: 0.28, metalness: 0.06 });
        const deskGoldMat = new THREE.MeshStandardMaterial({ color: 0xe6bc62, roughness: 0.22, metalness: 0.82 });
        const deskRedMat = new THREE.MeshStandardMaterial({ color: 0xb51828, roughness: 0.22, metalness: 0.35 });
        const deskEmeraldMat = new THREE.MeshStandardMaterial({ color: 0x135935, roughness: 0.56, metalness: 0.08 });
        const deskWaxMat = new THREE.MeshStandardMaterial({ color: 0xfbf0dc, roughness: 0.52 });
        const deskLedMat = new THREE.MeshBasicMaterial({ color: 0xffe9a8, toneMapped: false });

        // (A) Boutique Tabletop Mini Christmas Tree in Fluted Ceramic-Gold Planter
        function buildBoutiqueMiniTree() {
          const tg = new THREE.Group();
          const pot = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.24, 0.44, 24), ceramicCreamMat);
          pot.position.y = 0.22;
          const potRim = new THREE.Mesh(new THREE.TorusGeometry(0.32, 0.025, 10, 28), deskGoldMat);
          potRim.rotation.x = Math.PI / 2;
          potRim.position.y = 0.44;
          const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.07, 1.5, 10), darkBeamMat);
          trunk.position.y = 1.1;
          tg.add(pot, potRim, trunk);

          // 6 lush botanical pine-needle tiers + glossy red/gold baubles + warm micro fairy lights!
          const boughGeo = new THREE.PlaneGeometry(0.56, 0.62);
          for (let lv = 0; lv < 6; lv++) {
            const frac = lv / 5;
            const y = 0.62 + frac * 1.12;
            const r = 0.56 * (1 - frac * 0.74);
            const cnt = Math.max(5, Math.round(10 - frac * 5));
            for (let k = 0; k < cnt; k++) {
              const a = (k / cnt) * Math.PI * 2 + lv * 0.65;
              const sprig = new THREE.Mesh(boughGeo, botanicalPineMat);
              sprig.scale.setScalar(0.95 - frac * 0.45);
              sprig.position.set(Math.cos(a) * r * 0.68, y, Math.sin(a) * r * 0.68);
              sprig.rotation.set(0.45, -a + Math.PI / 2, 0.35);
              tg.add(sprig);
              if (k % 2 === 0 && lv < 5) {
                const orb = new THREE.Mesh(
                  new THREE.SphereGeometry(0.052, 10, 8),
                  (k + lv) % 3 === 0 ? deskGoldMat : deskRedMat,
                );
                orb.position.set(Math.cos(a) * (r * 0.92), y - 0.04, Math.sin(a) * (r * 0.92));
                tg.add(orb);
              }
              if (k % 3 === 1) {
                const bulbM = new THREE.Mesh(new THREE.SphereGeometry(0.024, 6, 6), deskLedMat);
                bulbM.position.set(Math.cos(a + 0.25) * (r * 0.88), y + 0.02, Math.sin(a + 0.25) * (r * 0.88));
                tg.add(bulbM);
              }
            }
          }
          // Sculpted Golden Star Topper + Warm Glow
          const star = new THREE.Mesh(new THREE.OctahedronGeometry(0.14, 0), deskGoldMat);
          star.scale.set(1, 1.35, 0.45);
          star.position.y = 1.98;
          tg.add(star);
          const sp = halo(tg, 0, 1.98, 0.06, 0.95, 0.72);
          sp.material.color.setHex(0xffe08a);
          return tg;
        }

        // (B) Sculpted Brass Pillar Candle Trio on Gold-Rimmed Tray with Fresh Pine & Berries
        function buildCandleTrayEnsemble() {
          const cg = new THREE.Group();
          const tray = new THREE.Mesh(new THREE.CylinderGeometry(0.56, 0.52, 0.055, 28), deskGoldMat);
          tray.position.y = 0.028;
          const trayIn = new THREE.Mesh(new THREE.CylinderGeometry(0.51, 0.51, 0.062, 28), darkBeamMat);
          trayIn.position.y = 0.032;
          cg.add(tray, trayIn);
          // 3 staggered ivory pillar candles with glowing flames
          const candles = [
            [-0.14, 0.52, -0.06, 0.095],
            [0.14, 0.38, 0.04, 0.085],
            [-0.02, 0.28, 0.16, 0.08],
          ];
          for (const [cx, ch, cz, cr] of candles) {
            const body = new THREE.Mesh(new THREE.CylinderGeometry(cr, cr * 1.04, ch, 14), deskWaxMat);
            body.position.set(cx, 0.06 + ch * 0.5, cz);
            const fl = halo(cg, cx, 0.06 + ch + 0.1, cz, 0.58, 0.85);
            fl.material.color.setHex(0xffda78);
            cg.add(body);
          }
          // Ring of botanical pine sprigs & red berries around the candle base
          const miniSprigGeo = new THREE.PlaneGeometry(0.32, 0.34);
          for (let i = 0; i < 8; i++) {
            const a = (i / 8) * Math.PI * 2;
            const s = new THREE.Mesh(miniSprigGeo, botanicalPineMat);
            s.position.set(Math.cos(a) * 0.34, 0.1, Math.sin(a) * 0.34);
            s.rotation.set(-Math.PI / 2 + 0.3, a, 0);
            const berry = new THREE.Mesh(new THREE.SphereGeometry(0.035, 8, 6), deskRedMat);
            berry.position.set(Math.cos(a + 0.2) * 0.38, 0.11, Math.sin(a + 0.2) * 0.38);
            cg.add(s, berry);
          }
          return cg;
        }

        // (C) Luxury Wrapped Christmas Gift Box Trio with Metallic Ribbons & Sculpted Bows
        function buildLuxuryGiftCluster() {
          const gg = new THREE.Group();
          const specs = [
            { x: 0, z: 0, w: 0.52, h: 0.44, d: 0.48, rotY: 0.22, boxMat: deskRedMat, ribMat: deskGoldMat },
            { x: 0.48, z: 0.14, w: 0.38, h: 0.32, d: 0.38, rotY: -0.35, boxMat: deskEmeraldMat, ribMat: deskGoldMat },
            { x: -0.38, z: 0.26, w: 0.34, h: 0.26, d: 0.34, rotY: 0.48, boxMat: ceramicCreamMat, ribMat: deskRedMat },
          ];
          for (const sp of specs) {
            const box = new THREE.Group();
            box.position.set(sp.x, 0, sp.z);
            box.rotation.y = sp.rotY;
            const body = new THREE.Mesh(new THREE.BoxGeometry(sp.w, sp.h, sp.d), sp.boxMat);
            body.position.y = sp.h * 0.5;
            const ribA = new THREE.Mesh(new THREE.BoxGeometry(sp.w + 0.018, sp.h + 0.016, sp.d * 0.18), sp.ribMat);
            ribA.position.y = sp.h * 0.5;
            const ribB = new THREE.Mesh(new THREE.BoxGeometry(sp.w * 0.18, sp.h + 0.016, sp.d + 0.018), sp.ribMat);
            ribB.position.y = sp.h * 0.5;
            box.add(body, ribA, ribB);
            for (const s of [-1, 1]) {
              const loop = new THREE.Mesh(new THREE.TorusGeometry(sp.w * 0.16, sp.w * 0.038, 8, 16), sp.ribMat);
              loop.scale.set(1.2, 0.72, 0.55);
              loop.position.set(s * sp.w * 0.14, sp.h + sp.w * 0.09, 0);
              loop.rotation.z = s * 0.28;
              box.add(loop);
            }
            gg.add(box);
          }
          return gg;
        }

        // Snap all 3 boutique Christmas ensembles cleanly onto the L-shaped walnut desktop!
        const treePt = findDeskPoint([
          [ROOM_HALF - 1.5, -5.2],
          [ROOM_HALF - 1.8, -5.8],
          [ROOM_HALF - 2.4, -6.4],
        ]);
        if (treePt) {
          const miniTree = buildBoutiqueMiniTree();
          miniTree.position.set(treePt.x, treePt.y - 0.01, treePt.z);
          cabinRoot.add(miniTree);
        }
        const candlePt = findDeskPoint([
          [ROOM_HALF - 2.3, -7.8],
          [ROOM_HALF - 2.0, -7.2],
          [ROOM_HALF - 3.0, -8.8],
        ]);
        if (candlePt) {
          const candles = buildCandleTrayEnsemble();
          candles.position.set(candlePt.x, candlePt.y - 0.01, candlePt.z);
          cabinRoot.add(candles);
        }
        const giftPt = findDeskPoint([
          [ROOM_HALF - 5.2, -9.6],
          [ROOM_HALF - 4.8, -9.2],
          [ROOM_HALF - 1.6, -4.4],
        ]);
        if (giftPt) {
          const gifts = buildLuxuryGiftCluster();
          gifts.position.set(giftPt.x, giftPt.y - 0.01, giftPt.z);
          cabinRoot.add(gifts);
        }
      }
    }

    cabinRoot.traverse((child) => {
      child.castShadow = false;
      child.receiveShadow = false;
    });
    // Register all major furniture pieces for AAA Camera-Occlusion Auto-Transparency!
    registerOccluders();
    refreshBackdrop();
  })();

  // =========================================================================
  // 7. AAA Camera-Occlusion Auto-Fade (相机拉远/旋转进入或被家具遮挡时，自动透明化防穿模!)
  // =========================================================================
  const occluders = [];
  function registerOccluders() {
    occluders.length = 0;
    cabinRoot.updateMatrixWorld(true);
    const slotNames = [
      "cloud_sofa",
      "bookshelf",
      "wood_cabinet",
      "study_desk",
      "floor_lamp",
      "nutcracker",
      "gramophone",
    ];
    for (const name of slotNames) {
      const grp = SLOTS[name]?.group;
      if (!grp || !grp.children.length) continue;
      const box = new THREE.Box3().setFromObject(grp);
      if (box.isEmpty()) continue;
      const mats = new Map();
      grp.traverse((o) => {
        if (!o.isMesh || !o.material) return;
        const arr = Array.isArray(o.material) ? o.material : [o.material];
        for (const m of arr) {
          if (m && !mats.has(m)) {
            mats.set(m, {
              transparent: !!m.transparent,
              opacity: typeof m.opacity === "number" ? m.opacity : 1,
              depthWrite: m.depthWrite !== false,
            });
          }
        }
      });
      occluders.push({ grp, box, expanded: box.clone().expandByScalar(1.45), mats, fade: 1.0, isTable: false });
    }
    // Also register the coffee table ONLY when camera dips underneath/inside it (e.g., low upward tilt!)
    const tbl = room.userData.tableGrp;
    if (tbl) {
      const box = new THREE.Box3().setFromObject(tbl);
      if (!box.isEmpty()) {
        const mats = new Map();
        tbl.traverse((o) => {
          if (!o.isMesh || !o.material) return;
          const arr = Array.isArray(o.material) ? o.material : [o.material];
          for (const m of arr) {
            if (m && !mats.has(m)) {
              mats.set(m, {
                transparent: !!m.transparent,
                opacity: typeof m.opacity === "number" ? m.opacity : 1,
                depthWrite: m.depthWrite !== false,
              });
            }
          }
        });
        occluders.push({ grp: tbl, box, expanded: box.clone().expandByScalar(0.65), mats, fade: 1.0, isTable: true });
      }
    }
  }

  const _occRay = new THREE.Ray();
  const _occDir = new THREE.Vector3();
  const _occHit = new THREE.Vector3();
  const _globeAim = new THREE.Vector3(0, 2.2, 0);

  // Live Fireplace Controller synced to outside room temperature (2°C = extinguished, 20°C = roaring warm fire!)
  let roomFire = 1.0;
  let lastFlickerTick = 0;
  const warmSkyCol = new THREE.Color(0xffe9c8);
  const coldSkyCol = new THREE.Color(0xaec6e8);
  const warmGroundCol = new THREE.Color(0x5c3620);
  const coldGroundCol = new THREE.Color(0x283042);

  return {
    cabinRoot,
    roomHalf: ROOM_HALF,
    cabinScale: CABIN_SCALE,
    updateOcclusion(camPos, dt) {
      if (!occluders.length) return false;
      _occDir.copy(_globeAim).sub(camPos);
      const distToGlobe = _occDir.length();
      if (distToGlobe < 0.01) return false;
      _occDir.divideScalar(distToGlobe);
      _occRay.set(camPos, _occDir);

      let changed = false;
      const step = 1 - Math.exp(-dt * 14);
      for (const item of occluders) {
        let occluded = false;
        if (item.isTable) {
          // Only fade coffee table when camera dips below tabletop deck or right inside its geometry
          occluded = camPos.y < -0.25 || item.expanded.containsPoint(camPos);
        } else {
          // Fade furniture whenever camera enters its bounding volume OR it blocks the sightline to the snowglobe!
          if (item.expanded.containsPoint(camPos)) {
            occluded = true;
          } else if (_occRay.intersectBox(item.box, _occHit)) {
            if (_occHit.distanceTo(camPos) < distToGlobe - 0.6) {
              occluded = true;
            }
          }
        }
        const target = occluded ? 0.0 : 1.0;
        const prev = item.fade;
        item.fade += (target - item.fade) * step;
        if (Math.abs(item.fade - target) < 0.008) item.fade = target;
        if (Math.abs(item.fade - prev) > 0.001) {
          changed = true;
          const vis = item.fade > 0.025;
          item.grp.visible = vis;
          if (vis) {
            for (const [m, orig] of item.mats) {
              const fading = item.fade < 0.99;
              m.transparent = fading ? true : orig.transparent;
              m.opacity = orig.opacity * item.fade;
              m.depthWrite = fading ? false : orig.depthWrite;
            }
          }
        }
      }
      return changed;
    },
    updateFire(lit, dt, elapsed, cinemaDim = 0) {
      const target = lit ? 1 : 0;
      const prev = roomFire;
      roomFire += (target - roomFire) * (1 - Math.exp(-dt * 4.5));
      if (Math.abs(roomFire - target) < 0.002) roomFire = target;

      const transitioning = Math.abs(roomFire - prev) > 0.0005;
      const flickerTick = Math.floor(elapsed * 16);
      const shouldFlicker = roomFire > 0.02 && flickerTick !== lastFlickerTick;
      if (!transitioning && !shouldFlicker && cinemaDim <= 0.005) return false;
      lastFlickerTick = flickerTick;

      const flick = 0.9 + 0.1 * Math.sin(elapsed * 13.7) + 0.06 * Math.sin(elapsed * 21.3);
      const f = roomFire;
      const dimMult = 1 - cinemaDim * 0.45;

      // Brick firebox stays warm & visible when lit, darkens smoothly when extinguished at 2°C
      coldMaskMat.opacity = (1 - f) * 0.62;
      coldMask.visible = f < 0.99;

      // Drive real volumetric GLSL living fire shader, glowing ember bed & West Window Northern Lights aurora!
      fireShaderUniforms.uTime.value = elapsed;
      fireShaderUniforms.uIntensity.value = f;
      windowAuroraUniforms.uTime.value = elapsed;
      flamesPivot.visible = f > 0.015;
      emberBed.visible = f > 0.02;
      emberMat.opacity = 0.86 * f * flick;

      // Update additive fire halos + warm/cool cabin illumination (gently dims into Home Cinema mode when projector is ON!)
      fireGlow1.visible = f > 0.01;
      fireGlow2.visible = f > 0.01;
      fireGlow1.material.opacity = 0.72 * f * flick;
      fireGlow2.material.opacity = 0.82 * f * flick;
      hearthGlow.intensity = 1.05 * f * flick;
      centerWarm.intensity = (0.24 + 0.28 * f) * dimMult;
      cabinFill.color.copy(coldSkyCol).lerp(warmSkyCol, f);
      cabinFill.groundColor.copy(coldGroundCol).lerp(warmGroundCol, f);
      cabinFill.intensity = (0.2 + 0.14 * f) * dimMult;
      return true;
    },
  };
}
