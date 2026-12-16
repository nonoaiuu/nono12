// Crystal Snowglobe Vintage Filmstrip Projector System:
// 1. Sculpted miniature brass & crystal projector turret on the globe's upper crown.
// 2. Front base film-feed slot with a live 3D scrolling celluloid photo filmstrip feeding in like a movie tape!
// 3. Volumetric Tyndall light-beam cone (GLSL shader) shooting upward from the globe onto the North Wall.
// 4. Giant glowing North-Wall PPT/carousel photo projection above the Christmas Fireplace (supports default Yier & Bubu photos + custom user uploads!).
export function createGlobeProjector({
  globe,
  cabinRoot,
  center,
  radius,
  roomHalf,
  cabinScale,
}) {
  const defaultUrls = [
    { url: "./assets/photos/p05.jpg", name: "烧烤野餐" },
    { url: "./assets/photos/p02.jpg", name: "暖冬合影" },
    { url: "./assets/photos/p04.jpg", name: "冬日甜梦" },
    { url: "./assets/photos/p08.jpg", name: "圣诞约会" },
    { url: "./assets/photos/p09.jpg", name: "雪地散步" },
    { url: "./assets/photos/p01.jpg", name: "相伴时光" },
    { url: "./assets/photos/p03.jpg", name: "萌熊日常" },
    { url: "./assets/photos/p06.jpg", name: "星光夜晚" },
    { url: "./assets/photos/p07.jpg", name: "温暖壁炉" },
    { url: "./assets/photos/p10.jpg", name: "幸福瞬间" },
  ];

  const allSlides = [];
  let nextSlideId = 1;
  let slidesChangeCb = null;
  let playMode = "shard_shatter"; // 6 Blockbuster VFX modes: "shard_shatter"|"vortex_flash"|"portal_dive"|"cube_flip"|"film_burn"|"cyber_glitch"
  let speedMult = 1.0;

  // Pre-compute 64 irregular jagged glass-crystal triangular shards radiating from an off-center spiderweb impact point!
  const IRREGULAR_SHARDS = (() => {
    const cx = 0.46, cy = 0.48; // Natural off-center impact point
    const rings = [0.0, 0.19, 0.42, 0.72, 1.32];
    const spokes = 16;
    // Deterministic seeded PRNG so shards look razor-sharp & consistent
    let seed = 1337;
    const rnd = () => {
      seed = (seed * 16807) % 2147483647;
      return (seed - 1) / 2147483646;
    };
    const ringPts = [];
    for (let r = 0; r < rings.length; r++) {
      const pts = [];
      for (let s = 0; s < spokes; s++) {
        if (r === 0) {
          pts.push([cx, cy]);
        } else {
          const baseA = (s / spokes) * Math.PI * 2;
          const jitterA = (rnd() - 0.5) * (Math.PI * 2 / spokes) * 0.56;
          const jitterR = rings[r] * (0.76 + rnd() * 0.48);
          pts.push([
            cx + Math.cos(baseA + jitterA) * jitterR * 0.72,
            cy + Math.sin(baseA + jitterA) * jitterR * 0.85,
          ]);
        }
      }
      ringPts.push(pts);
    }
    const shards = [];
    for (let r = 0; r < rings.length - 1; r++) {
      for (let s = 0; s < spokes; s++) {
        const sn = (s + 1) % spokes;
        const p00 = ringPts[r][s];
        const p01 = ringPts[r][sn];
        const p10 = ringPts[r + 1][s];
        const p11 = ringPts[r + 1][sn];
        const tris = r === 0
          ? [[p00, p10, p11]]
          : [[p00, p10, p11], [p00, p11, p01]];
        for (const poly of tris) {
          const mx = (poly[0][0] + poly[1][0] + poly[2][0]) / 3;
          const my = (poly[0][1] + poly[1][1] + poly[2][1]) / 3;
          const dx = mx - cx;
          const dy = my - cy;
          const dist = Math.hypot(dx, dy) + 0.001;
          shards.push({
            poly,
            mx,
            my,
            vx: (dx / dist) * (0.55 + rnd() * 1.15) + (rnd() - 0.5) * 0.35,
            vy: (dy / dist) * (0.55 + rnd() * 1.15) + (rnd() - 0.5) * 0.35,
            spin: (rnd() < 0.5 ? -1 : 1) * (1.2 + rnd() * 2.8),
            zPop: (rnd() - 0.36) * 1.35, // Positive = flies TOWARD lens (big!), Negative = tumbles deep away!
            delay: Math.min(0.28, r * 0.055 + rnd() * 0.08),
            glint: rnd(),
          });
        }
      }
    }
    return { cx, cy, shards };
  })();

  function activeSlides() {
    const list = allSlides.filter((s) => s.enabled && s.loaded);
    return list.length ? list : allSlides.filter((s) => s.loaded);
  }

  function notifySlidesChange() {
    if (typeof slidesChangeCb === "function") slidesChangeCb(allSlides);
  }

  function loadImageUrl(url, { prepend = false, name = "照片", custom = false } = {}) {
    const entry = {
      id: nextSlideId++,
      url,
      name,
      img: new Image(),
      enabled: true,
      loaded: false,
      custom,
    };
    entry.img.crossOrigin = "anonymous";
    if (prepend) allSlides.unshift(entry);
    else allSlides.push(entry);
    entry.img.onload = () => {
      entry.loaded = true;
      drawFilmstripTape();
      drawWallScreen(scrollPos);
      notifySlidesChange();
    };
    entry.img.src = url;
    notifySlidesChange();
    return entry;
  }
  defaultUrls.forEach((d) => loadImageUrl(d.url, { prepend: false, name: d.name, custom: false }));

  // =========================================================================
  // 1. Dynamic Wall Projection Screen Canvas (1024 x 540, 5 Cinema Modes!)
  // =========================================================================
  const wallCanvas = document.createElement("canvas");
  wallCanvas.width = 1024;
  wallCanvas.height = 540;
  const wCtx = wallCanvas.getContext("2d");
  const wallTex = new THREE.CanvasTexture(wallCanvas);
  wallTex.encoding = THREE.sRGBEncoding;

  function drawCoverPhoto(ctx, img, dx, dy, dw, dh, zoom = 1.0, panX = 0, panY = 0) {
    const iw = img.naturalWidth || img.width || 1;
    const ih = img.naturalHeight || img.height || 1;
    const scale = Math.max(dw / iw, dh / ih) * zoom;
    const sw = dw / scale;
    const sh = dh / scale;
    const sx = (iw - sw) * 0.5 + panX * (iw - sw) * 0.4;
    const sy = (ih - sh) * 0.5 + panY * (ih - sh) * 0.4;
    ctx.drawImage(img, sx, sy, sw, sh, dx, dy, dw, dh);
  }

  function drawSlideCard(img, ox, oy, padX, padY, cardW, cardH, zoom = 1.0, panX = 0, panY = 0, alpha = 1.0) {
    wCtx.save();
    wCtx.globalAlpha = alpha;
    wCtx.beginPath();
    wCtx.rect(ox + padX, oy + padY, cardW, cardH);
    wCtx.clip();
    drawCoverPhoto(wCtx, img, ox + padX, oy + padY, cardW, cardH, zoom, panX, panY);
    wCtx.restore();

    wCtx.save();
    wCtx.globalAlpha = alpha;
    wCtx.strokeStyle = "rgba(255, 240, 206, 0.38)";
    wCtx.lineWidth = 4;
    wCtx.strokeRect(ox + padX + 2, oy + padY + 2, cardW - 4, cardH - 4);
    wCtx.restore();
  }

  function drawWallScreen(pos) {
    const W = wallCanvas.width;
    const H = wallCanvas.height;
    wCtx.fillStyle = "#120c0a";
    wCtx.fillRect(0, 0, W, H);
    const list = activeSlides();
    if (!list.length) return;

    const n = list.length;
    const idxA = ((Math.floor(pos) % n) + n) % n;
    const idxB = (idxA + 1) % n;
    const frac = pos - Math.floor(pos);
    const imgA = list[idxA].img;
    const imgB = list[idxB].img;

    const padX = 24;
    const padY = 20;
    const cardW = W - padX * 2;
    const cardH = H - padY * 2;

    // Helper: Draw rotated & scaled cover photo around canvas center (for whip-spin & velocity zoom!)
    function drawTransformedSlide(img, zoom, rotRad, alpha = 1.0, ox = 0, oy = 0) {
      wCtx.save();
      wCtx.globalAlpha = clamp(alpha, 0, 1);
      wCtx.beginPath();
      wCtx.rect(padX, padY, cardW, cardH);
      wCtx.clip();
      wCtx.translate(W * 0.5 + ox, H * 0.5 + oy);
      if (rotRad) wCtx.rotate(rotRad);
      // Oversize draw rect slightly when rotating so corners never show black gaps
      const rotBoost = rotRad ? 1.0 + Math.abs(Math.sin(rotRad * 2)) * 0.42 : 1.0;
      const effZoom = zoom * rotBoost;
      drawCoverPhoto(wCtx, img, -cardW * 0.5, -cardH * 0.5, cardW, cardH, effZoom, 0, 0);
      wCtx.restore();
    }

    // Helper: Warm cinema film light-leak & bokeh flare overlay
    function drawLightLeak(strength, phase = 0) {
      if (strength <= 0.01) return;
      wCtx.save();
      wCtx.globalCompositeOperation = "lighter";
      const gx = W * (0.25 + 0.5 * Math.sin(phase * 2.1));
      const gy = H * (0.3 + 0.4 * Math.cos(phase * 1.7));
      const leak = wCtx.createRadialGradient(gx, gy, 20, gx, gy, W * 0.65);
      leak.addColorStop(0, `rgba(255, 240, 198, ${strength * 0.72})`);
      leak.addColorStop(0.35, `rgba(255, 168, 86, ${strength * 0.45})`);
      leak.addColorStop(0.7, `rgba(218, 64, 96, ${strength * 0.22})`);
      leak.addColorStop(1, "rgba(0,0,0,0)");
      wCtx.fillStyle = leak;
      wCtx.fillRect(padX, padY, cardW, cardH);
      wCtx.restore();
    }

    // Subtle stylish cinematic Dutch-angle tilt per photo (±3.2° alternating!)
    const baseTiltA = (idxA % 2 === 0 ? 1 : -1) * 0.055;
    const baseTiltB = (idxB % 2 === 0 ? 1 : -1) * 0.055;

    // Restrained cinema optical exposure breath (replaces harsh flat bars & cartoon speed-lines!)
    function drawCinemaExposure(strength) {
      if (strength <= 0.01) return;
      wCtx.save();
      wCtx.globalCompositeOperation = "lighter";
      const eg = wCtx.createRadialGradient(W * 0.5, H * 0.5, 10, W * 0.5, H * 0.5, W * 0.62);
      eg.addColorStop(0.0, `rgba(255, 248, 234, ${strength * 0.42})`);
      eg.addColorStop(0.45, `rgba(255, 214, 152, ${strength * 0.18})`);
      eg.addColorStop(1.0, "rgba(0, 0, 0, 0)");
      wCtx.fillStyle = eg;
      wCtx.fillRect(padX, padY, cardW, cardH);
      wCtx.restore();
    }

    if (playMode === "vortex_flash") {
      // 1.「漩涡时空」: Clean 7-Ring Counter-Spinning Luxury Vortex + Soft Optical Exposure Breath + Elastic Settle
      const dir = idxA % 2 === 0 ? 1 : -1;
      if (frac < 0.60) {
        const settleT = clamp(frac / 0.22, 0, 1);
        const damp = Math.pow(1 - settleT, 3);
        const shakeX = Math.sin(frac * 95) * damp * 12;
        const shakeY = Math.cos(frac * 82) * damp * 8;
        const zoomIn = 1.06 + damp * 0.3 + frac * 0.07;
        const tilt = baseTiltA - dir * damp * 0.36;
        drawTransformedSlide(imgA, zoomIn, tilt, 1.0, shakeX, shakeY);
        if (damp > 0.04) drawCinemaExposure(damp * 0.45);
      } else {
        const t = (frac - 0.60) / 0.40;
        const showNext = t >= 0.5;
        const activeImg = showNext ? imgB : imgA;
        const localK = showNext ? (1 - (t - 0.5) / 0.5) : (t / 0.5);
        const power = Math.pow(localK, 1.85);
        const maxR = Math.hypot(cardW, cardH) * 0.58;
        const rings = 7;
        for (let r = rings - 1; r >= 0; r--) {
          const outerR = maxR * ((r + 1) / rings);
          const ringSign = (r % 2 === 0 ? 1 : -1) * dir * (showNext ? -1 : 1);
          const ringRot = (showNext ? baseTiltB : baseTiltA) + ringSign * power * (0.48 + (rings - r) * 0.28);
          const ringZoom = 1.08 + power * (0.26 + (rings - r) * 0.14);
          wCtx.save();
          wCtx.beginPath();
          wCtx.rect(padX, padY, cardW, cardH);
          wCtx.clip();
          wCtx.beginPath();
          wCtx.arc(W * 0.5, H * 0.5, outerR, 0, Math.PI * 2);
          wCtx.clip();
          wCtx.translate(W * 0.5, H * 0.5);
          wCtx.rotate(ringRot);
          const boost = 1.0 + Math.abs(Math.sin(ringRot * 2)) * 0.48;
          drawCoverPhoto(wCtx, activeImg, -cardW * 0.5, -cardH * 0.5, cardW, cardH, ringZoom * boost, 0, 0);
          wCtx.strokeStyle = `rgba(255, 236, 192, ${power * 0.35})`;
          wCtx.lineWidth = 1.8;
          wCtx.beginPath();
          wCtx.arc(0, 0, outerR - 1, 0, Math.PI * 2);
          wCtx.stroke();
          wCtx.restore();
        }
        const peak = Math.pow(Math.sin(t * Math.PI), 2.2);
        drawLightLeak(peak * 0.72, pos * 2.2);
        drawCinemaExposure(peak * 0.95);
      }
      wCtx.strokeStyle = "rgba(255, 240, 206, 0.42)";
      wCtx.lineWidth = 4;
      wCtx.strokeRect(padX + 2, padY + 2, cardW - 4, cardH - 4);
    } else if (playMode === "portal_dive") {
      // 2.「镜头穿心」: Clean Editorial Tilted Infinite Zoom Portal Dive (nested hairline gold frames, zero cheap lines!)
      if (frac < 0.50) {
        const settle = Math.pow(1 - clamp(frac / 0.18, 0, 1), 3);
        const tilt = baseTiltA + settle * (idxA % 2 === 0 ? 0.22 : -0.22);
        drawTransformedSlide(imgA, 1.05 + settle * 0.24 + frac * 0.08, tilt, 1.0);
        if (settle > 0.05) drawCinemaExposure(settle * 0.35);
      } else {
        const t = (frac - 0.50) / 0.50;
        const dive = Math.pow(t, 2.25);
        const twistDir = idxB % 2 === 0 ? 1 : -1;
        drawTransformedSlide(imgA, 1.08 + dive * 2.4, baseTiltA - twistDir * dive * 0.32, 1 - dive * 0.72);

        wCtx.save();
        wCtx.beginPath();
        wCtx.rect(padX, padY, cardW, cardH);
        wCtx.clip();
        for (let echo = 3; echo >= 0; echo--) {
          const et = clamp(dive * 1.22 - echo * 0.09, 0, 1);
          if (et <= 0.01) continue;
          const sc = 0.07 + et * 0.96;
          const pw = cardW * sc;
          const ph = cardH * sc;
          const portalRot = lerp(twistDir * 0.4, baseTiltB, Math.pow(et, 0.75));
          wCtx.save();
          wCtx.translate(W * 0.5, H * 0.5);
          wCtx.rotate(portalRot);
          if (echo === 0) {
            wCtx.shadowColor = "rgba(0, 0, 0, 0.55)";
            wCtx.shadowBlur = 28;
            wCtx.save();
            wCtx.beginPath();
            wCtx.rect(-pw * 0.5, -ph * 0.5, pw, ph);
            wCtx.clip();
            drawCoverPhoto(wCtx, imgB, -pw * 0.5, -ph * 0.5, pw, ph, 1.08 + (1 - et) * 0.22);
            wCtx.restore();
            wCtx.shadowColor = "transparent";
          }
          wCtx.strokeStyle = echo === 0
            ? `rgba(255, 240, 198, ${0.88 * (1 - et * 0.45)})`
            : `rgba(255, 232, 184, ${0.32 * (1 - et)})`;
          wCtx.lineWidth = echo === 0 ? 4 : 1.6;
          wCtx.strokeRect(-pw * 0.5, -ph * 0.5, pw, ph);
          wCtx.restore();
        }
        wCtx.restore();
        drawCinemaExposure(Math.pow(Math.sin(t * Math.PI), 2) * 0.55);
      }
      wCtx.strokeStyle = "rgba(255, 240, 206, 0.42)";
      wCtx.lineWidth = 4;
      wCtx.strokeRect(padX + 2, padY + 2, cardW - 4, cardH - 4);
    } else if (playMode === "shard_shatter") {
      // 3.「碎片重组」: Luxury 64 Irregular Glass-Crystal Shards — Pure Cracks -> 3D Depth Explosion -> Magnetic Snap (Zero Cheap Bars/Lines!)
      const { cx, cy, shards } = IRREGULAR_SHARDS;
      if (frac < 0.46) {
        const settleT = clamp(frac / 0.2, 0, 1);
        const damp = Math.pow(1 - settleT, 3);
        const shakeX = Math.sin(frac * 125) * damp * 16;
        const shakeY = Math.cos(frac * 108) * damp * 10;
        const tilt = baseTiltA * (0.78 + 0.22 * Math.sin(frac * 3.1));
        drawTransformedSlide(imgA, 1.06 + damp * 0.2 + frac * 0.07, tilt, 1.0, shakeX, shakeY);
        if (damp > 0.04) drawCinemaExposure(damp * 0.5);
      } else if (frac < 0.56) {
        // Stage 1: Delicate razor-sharp spiderweb glass fracture cracks
        const crackT = (frac - 0.46) / 0.10;
        const tensionShake = Math.sin(crackT * 95) * crackT * 8;
        drawTransformedSlide(imgA, 1.09 + crackT * 0.05, baseTiltA, 1.0, tensionShake, tensionShake * 0.5);
        wCtx.save();
        wCtx.beginPath();
        wCtx.rect(padX, padY, cardW, cardH);
        wCtx.clip();
        wCtx.translate(W * 0.5 + tensionShake, H * 0.5);
        wCtx.rotate(baseTiltA);
        wCtx.translate(-W * 0.5, -H * 0.5);
        wCtx.strokeStyle = `rgba(255, 250, 236, ${0.4 + crackT * 0.55})`;
        wCtx.lineWidth = 1.4 + crackT * 1.1;
        const drawCount = Math.floor(shards.length * crackT);
        for (let i = 0; i < drawCount; i++) {
          const p = shards[i].poly;
          wCtx.beginPath();
          wCtx.moveTo(padX + p[0][0] * cardW, padY + p[0][1] * cardH);
          wCtx.lineTo(padX + p[1][0] * cardW, padY + p[1][1] * cardH);
          wCtx.lineTo(padX + p[2][0] * cardW, padY + p[2][1] * cardH);
          wCtx.closePath();
          wCtx.stroke();
        }
        wCtx.restore();
      } else {
        // Stage 2 & 3: Pure 3D Irregular Crystal Shard Explosion -> Magnetic Reassembly
        const t = (frac - 0.56) / 0.44;
        const showNext = t >= 0.48;
        const activeImg = showNext ? imgB : imgA;
        const activeTilt = showNext ? baseTiltB : baseTiltA;
        const rawP = showNext ? (1 - (t - 0.48) / 0.52) : (t / 0.48);

        const voidGrad = wCtx.createRadialGradient(
          padX + cx * cardW, padY + cy * cardH, 20,
          W * 0.5, H * 0.5, cardW * 0.72,
        );
        voidGrad.addColorStop(0, "#241315");
        voidGrad.addColorStop(1, "#080406");
        wCtx.fillStyle = voidGrad;
        wCtx.fillRect(padX, padY, cardW, cardH);

        wCtx.save();
        wCtx.beginPath();
        wCtx.rect(padX, padY, cardW, cardH);
        wCtx.clip();

        for (let i = 0; i < shards.length; i++) {
          const sh = shards[i];
          const localP = clamp((rawP - sh.delay * 0.55) / (1 - sh.delay * 0.55), 0, 1);
          const burst = Math.pow(localP, 1.55);
          const px = padX + sh.mx * cardW;
          const py = padY + sh.my * cardH;
          const tx = px + sh.vx * burst * cardW * 0.56;
          const ty = py + sh.vy * burst * cardH * 0.62;
          const rot = activeTilt + sh.spin * burst * (showNext ? -1 : 1);
          const sc = clamp(1.0 + sh.zPop * burst * 0.85, 0.22, 1.85);
          const alpha = clamp(1.0 - Math.max(0, burst - 0.7) * 1.4, 0.15, 1.0);

          wCtx.save();
          wCtx.globalAlpha = alpha;
          wCtx.translate(tx, ty);
          wCtx.rotate(rot);
          wCtx.scale(sc, sc);
          wCtx.beginPath();
          const p0 = sh.poly[0], p1 = sh.poly[1], p2 = sh.poly[2];
          wCtx.moveTo((p0[0] - sh.mx) * cardW, (p0[1] - sh.my) * cardH);
          wCtx.lineTo((p1[0] - sh.mx) * cardW, (p1[1] - sh.my) * cardH);
          wCtx.lineTo((p2[0] - sh.mx) * cardW, (p2[1] - sh.my) * cardH);
          wCtx.closePath();
          wCtx.clip();

          drawCoverPhoto(wCtx, activeImg, -sh.mx * cardW, -sh.my * cardH, cardW, cardH, 1.08);

          // Subtle natural glass-facet glint on turning shards
          if (burst > 0.05) {
            const flash = (0.18 + 0.42 * Math.abs(Math.sin(burst * 6 + sh.glint * 6))) * burst;
            wCtx.fillStyle = `rgba(255, 246, 224, ${flash * 0.3})`;
            wCtx.fillRect(-cardW * 0.5, -cardH * 0.5, cardW, cardH);
          }
          wCtx.strokeStyle = `rgba(255, 244, 218, ${0.38 + burst * 0.45})`;
          wCtx.lineWidth = 1.8;
          wCtx.stroke();
          wCtx.restore();
        }
        wCtx.restore();

        const peak = Math.pow(Math.sin(t * Math.PI), 2.2);
        drawCinemaExposure(peak * 0.75);
      }
      wCtx.strokeStyle = "rgba(255, 240, 206, 0.42)";
      wCtx.lineWidth = 4;
      wCtx.strokeRect(padX + 2, padY + 2, cardW - 4, cardH - 4);
    } else if (playMode === "cube_flip") {
      // 4.「3D魔方翻」: Pure Tilted 3D Perspective Cube Whip with Natural Lighting (Zero Flat Bars!)
      const t = frac < 0.54 ? 0 : (frac - 0.54) / 0.46;
      if (t <= 0.002) {
        const settle = Math.pow(1 - clamp(frac / 0.16, 0, 1), 3);
        drawTransformedSlide(imgA, 1.05 + settle * 0.16 + frac * 0.06, baseTiltA, 1.0);
      } else {
        const ease = t < 0.84
          ? (t / 0.84) * (t / 0.84) * (3 - 2 * (t / 0.84)) * 1.05
          : 1.05 - ((t - 0.84) / 0.16) * 0.05;
        const theta = clamp(ease, 0, 1.06) * (Math.PI * 0.5);
        const slices = 30;
        const dynTilt = lerp(baseTiltA, baseTiltB, clamp(t, 0, 1)) + Math.sin(t * Math.PI) * 0.11;

        wCtx.save();
        wCtx.beginPath();
        wCtx.rect(padX, padY, cardW, cardH);
        wCtx.clip();
        wCtx.translate(W * 0.5, H * 0.5);
        wCtx.rotate(dynTilt);
        wCtx.scale(1.12, 1.12);
        wCtx.translate(-W * 0.5, -H * 0.5);

        const splitX = padX + cardW * Math.cos(theta);
        function drawPerspectiveFace(img, xStart, xEnd, zLeft, zRight, shade) {
          const span = xEnd - xStart;
          if (span <= 2) return;
          const sw = span / slices;
          for (let s = 0; s < slices; s++) {
            const u0 = s / slices;
            const z = lerp(zLeft, zRight, u0);
            const persp = 1.0 / (1.0 + z * 0.42);
            const sliceH = cardH * persp;
            const sy = padY + (cardH - sliceH) * 0.5;
            const sx = xStart + s * sw;
            wCtx.save();
            wCtx.beginPath();
            wCtx.rect(sx, sy, sw + 1.4, sliceH);
            wCtx.clip();
            drawCoverPhoto(wCtx, img, xStart, sy, span, sliceH);
            if (shade > 0.01) {
              wCtx.fillStyle = `rgba(12, 6, 8, ${shade * 0.58})`;
              wCtx.fillRect(sx, sy, sw + 1.4, sliceH);
            }
            wCtx.restore();
          }
        }
        const depthEdge = Math.sin(theta);
        drawPerspectiveFace(imgA, padX, splitX, depthEdge * 0.78, 0, depthEdge * 0.68);
        drawPerspectiveFace(imgB, splitX, padX + cardW, 0, (1 - depthEdge) * 0.78, (1 - depthEdge) * 0.68);

        // Subtle physical metallic bevel catchlight on the cube corner edge
        const creaseGrad = wCtx.createLinearGradient(splitX - 24, 0, splitX + 24, 0);
        creaseGrad.addColorStop(0, "rgba(255, 240, 195, 0)");
        creaseGrad.addColorStop(0.5, `rgba(255, 248, 224, ${Math.sin(theta * 2) * 0.55})`);
        creaseGrad.addColorStop(1, "rgba(255, 240, 195, 0)");
        wCtx.fillStyle = creaseGrad;
        wCtx.fillRect(splitX - 24, padY, 48, cardH);
        wCtx.restore();
      }
      wCtx.strokeStyle = "rgba(255, 240, 206, 0.42)";
      wCtx.lineWidth = 4;
      wCtx.strokeRect(padX + 2, padY + 2, cardW - 4, cardH - 4);
    } else if (playMode === "film_burn") {
      // 5.「胶片烧灼」: Tilted 35mm Analog Film Burn-Through with Molten Amber Glow & Rising Ember Sparks!
      const t = frac < 0.52 ? 0 : (frac - 0.52) / 0.48;
      if (t <= 0.002) {
        const jitY = Math.sin(pos * 48) * 2.0;
        drawTransformedSlide(imgA, 1.05 + frac * 0.07, baseTiltA, 1.0, 0, jitY);
      } else {
        const ease = t * t * (3 - 2 * t);
        const jitY = Math.sin(pos * 64) * 4 * Math.sin(t * Math.PI);
        drawTransformedSlide(imgA, 1.08, baseTiltA, 1.0, 0, jitY);

        const blobs = [
          [0.5, 0.5, 1.05],
          [0.24, 0.3, 0.88],
          [0.78, 0.68, 0.92],
          [0.74, 0.24, 0.78],
          [0.26, 0.76, 0.84],
        ];
        wCtx.save();
        wCtx.beginPath();
        wCtx.rect(padX, padY, cardW, cardH);
        wCtx.clip();

        wCtx.save();
        wCtx.globalCompositeOperation = "lighter";
        for (const [bx, by, mult] of blobs) {
          const r = ease * W * 0.64 * mult;
          if (r <= 4) continue;
          const gx = padX + bx * cardW;
          const gy = padY + by * cardH;
          const burnG = wCtx.createRadialGradient(gx, gy, Math.max(1, r * 0.62), gx, gy, r * 1.28);
          burnG.addColorStop(0, "rgba(255, 250, 210, 0)");
          burnG.addColorStop(0.45, `rgba(255, 215, 92, ${(1 - ease * 0.6) * 0.92})`);
          burnG.addColorStop(0.76, `rgba(238, 52, 16, ${(1 - ease * 0.6) * 0.85})`);
          burnG.addColorStop(1, "rgba(0,0,0,0)");
          wCtx.fillStyle = burnG;
          wCtx.beginPath();
          wCtx.arc(gx, gy, r * 1.28, 0, Math.PI * 2);
          wCtx.fill();
        }
        for (let sp = 0; sp < 26; sp++) {
          const sx = padX + ((Math.sin(sp * 5.1 + pos * 2.2) * 0.5 + 0.5) * cardW);
          const sy = padY + cardH - (((t * 1.4 + sp * 0.13) % 1) * cardH);
          wCtx.fillStyle = `rgba(255, 224, 130, ${Math.sin(t * Math.PI) * 0.85})`;
          wCtx.beginPath();
          wCtx.arc(sx, sy, 2.0 + (sp % 3) * 1.5, 0, Math.PI * 2);
          wCtx.fill();
        }
        wCtx.restore();

        wCtx.beginPath();
        for (const [bx, by, mult] of blobs) {
          const r = ease * W * 0.56 * mult;
          if (r <= 2) continue;
          const gx = padX + bx * cardW;
          const gy = padY + by * cardH;
          wCtx.moveTo(gx + r, gy);
          wCtx.arc(gx, gy, r, 0, Math.PI * 2);
        }
        wCtx.clip();
        drawTransformedSlide(imgB, 1.06 + (1 - ease) * 0.12, baseTiltB, 1.0);
        wCtx.restore();

        drawLightLeak(Math.sin(t * Math.PI) * 0.85, pos * 2.5);
      }
      wCtx.strokeStyle = "rgba(255, 240, 206, 0.42)";
      wCtx.lineWidth = 4;
      wCtx.strokeRect(padX + 2, padY + 2, cardW - 4, cardH - 4);
    } else if (playMode === "cyber_glitch") {
      // 6.「霓虹故障」: Clean Tilted Beat-Drop Glitch — RGB Chromatic Split + Slice Tears + Bass-Drop Shake (Zero Cheap Bars!)
      if (frac < 0.64) {
        const settle = Math.pow(1 - clamp(frac / 0.18, 0, 1), 3);
        const sx = Math.sin(frac * 135) * settle * 18;
        const sy = Math.cos(frac * 115) * settle * 10;
        drawTransformedSlide(imgA, 1.06 + settle * 0.24 + frac * 0.06, baseTiltA + settle * 0.12, 1.0, sx, sy);
      } else {
        const t = (frac - 0.64) / 0.36;
        const intensity = Math.sin(t * Math.PI);
        const activeImg = t > 0.5 ? imgB : imgA;
        const activeTilt = (t > 0.5 ? baseTiltB : baseTiltA) + Math.sin(t * 26) * intensity * 0.12;
        const zoom = 1.08 + intensity * 0.24;

        drawTransformedSlide(activeImg, zoom, activeTilt, 1.0);
        wCtx.save();
        wCtx.globalCompositeOperation = "lighter";
        drawTransformedSlide(activeImg, zoom + 0.035, activeTilt - 0.018, intensity * 0.48, -intensity * 26, -intensity * 4);
        drawTransformedSlide(activeImg, zoom - 0.025, activeTilt + 0.018, intensity * 0.44, intensity * 26, intensity * 4);
        wCtx.restore();

        wCtx.save();
        wCtx.beginPath();
        wCtx.rect(padX, padY, cardW, cardH);
        wCtx.clip();
        for (let g = 0; g < 9; g++) {
          const sy = padY + ((Math.sin(pos * 31 + g * 5.7) * 0.5 + 0.5) * (cardH - 50));
          const sh = 12 + (g % 4) * 18;
          const shift = Math.sin(pos * 73 + g * 9.1) * 105 * intensity;
          wCtx.save();
          wCtx.beginPath();
          wCtx.rect(padX, sy, cardW, sh);
          wCtx.clip();
          drawCoverPhoto(wCtx, g % 2 === 0 ? imgB : imgA, padX + shift, padY, cardW, cardH, zoom);
          wCtx.restore();
        }
        wCtx.fillStyle = `rgba(10, 14, 24, ${intensity * 0.22})`;
        for (let y = padY; y < padY + cardH; y += 7) {
          wCtx.fillRect(padX, y, cardW, 2);
        }
        wCtx.restore();
      }
      wCtx.strokeStyle = "rgba(255, 240, 206, 0.42)";
      wCtx.lineWidth = 4;
      wCtx.strokeRect(padX + 2, padY + 2, cardW - 4, cardH - 4);
    }

    // Soft projector lens vignette & warm cozy highlight bloom
    const vig = wCtx.createRadialGradient(W * 0.5, H * 0.5, H * 0.3, W * 0.5, H * 0.5, W * 0.62);
    vig.addColorStop(0, "rgba(255, 246, 224, 0.04)");
    vig.addColorStop(0.75, "rgba(18, 10, 6, 0.12)");
    vig.addColorStop(1, "rgba(10, 5, 3, 0.58)");
    wCtx.fillStyle = vig;
    wCtx.fillRect(0, 0, W, H);

    wallTex.needsUpdate = true;
  }

  // =========================================================================
  // 2. 3D Continuous Celluloid Photo Filmstrip Texture (feeds into the front base slot!)
  // =========================================================================
  const stripCanvas = document.createElement("canvas");
  stripCanvas.width = 1024;
  stripCanvas.height = 192;
  const sCtx = stripCanvas.getContext("2d");
  const stripTex = new THREE.CanvasTexture(stripCanvas);
  stripTex.encoding = THREE.sRGBEncoding;
  stripTex.wrapS = THREE.RepeatWrapping;
  stripTex.wrapT = THREE.ClampToEdgeWrapping;

  function drawFilmstripTape() {
    const W = stripCanvas.width;
    const H = stripCanvas.height;
    // Classic dark sepia-black celluloid film stock
    sCtx.fillStyle = "#1b1412";
    sCtx.fillRect(0, 0, W, H);
    // Warm golden film edge markings
    sCtx.fillStyle = "#d9b468";
    for (let x = 10; x < W; x += 28) {
      sCtx.fillRect(x, 10, 14, 16);
      sCtx.fillRect(x, H - 26, 14, 16);
    }
    const frames = 5;
    const cellW = W / frames;
    const list = activeSlides();
    for (let i = 0; i < frames; i++) {
      const fx = i * cellW + 10;
      const fy = 34;
      const fw = cellW - 20;
      const fh = H - 68;
      sCtx.fillStyle = "#2e2420";
      sCtx.fillRect(fx, fy, fw, fh);
      if (list.length) {
        const img = list[i % list.length].img;
        sCtx.save();
        sCtx.beginPath();
        sCtx.rect(fx, fy, fw, fh);
        sCtx.clip();
        drawCoverPhoto(sCtx, img, fx, fy, fw, fh);
        sCtx.restore();
      }
      sCtx.strokeStyle = "rgba(255, 232, 184, 0.45)";
      sCtx.lineWidth = 2;
      sCtx.strokeRect(fx, fy, fw, fh);
    }
    stripTex.needsUpdate = true;
  }
  drawFilmstripTape();

  // =========================================================================
  // 3. 3D Hardware on the Crystal Snowglobe:
  //    (A) Top Crown Vintage Brass Projector Lens Turret
  //    (B) Front-Right Base Photo Filmstrip Feed Slot + Rolling 3D Filmstrip Tape
  // =========================================================================
  const brassMat = new THREE.MeshStandardMaterial({
    color: 0xe3b963,
    roughness: 0.24,
    metalness: 0.84,
  });
  const darkHousingMat = new THREE.MeshStandardMaterial({
    color: 0x3b181c,
    roughness: 0.42,
    metalness: 0.28,
  });
  const lensGlowMat = new THREE.MeshBasicMaterial({
    color: new THREE.Color(0x9ee8ff).convertSRGBToLinear(),
    transparent: true,
    opacity: 0.22,
    toneMapped: false,
  });

  // (A) Centered Top Projector Camera Turret (dead-center at x=0, z=0 on the crown pole!)
  // 3 Bespoke Theme-Matched Designs (wood / cake / christmas) + Real Hollow Lens Aperture with Light Shooting Out!
  const turret = new THREE.Group();
  turret.name = "GlobeProjectorTurret";
  turret.position.set(0, center.y + radius + 0.055, 0);
  globe.add(turret);

  const walnutMat = new THREE.MeshStandardMaterial({ color: 0x5c331c, roughness: 0.44, metalness: 0.12 });
  const antBrassMat = new THREE.MeshStandardMaterial({ color: 0xd9a84e, roughness: 0.28, metalness: 0.85 });
  const cakeCreamMat = new THREE.MeshStandardMaterial({ color: 0xfff3e8, roughness: 0.42, metalness: 0.05 });
  const cakePinkMat = new THREE.MeshStandardMaterial({ color: 0xf47a9e, roughness: 0.34, metalness: 0.12 });
  const roseGoldMat = new THREE.MeshStandardMaterial({ color: 0xf0b8a8, roughness: 0.22, metalness: 0.82 });
  const xmasCrimsonMat = new THREE.MeshStandardMaterial({ color: 0x9c1624, roughness: 0.26, metalness: 0.24 });
  const boreDarkMat = new THREE.MeshBasicMaterial({ color: 0x090608, side: THREE.BackSide });

  // Build a real hollow open-ended lens barrel so light visibly radiates FROM INSIDE the hole!
  function buildHollowLensBarrel(outerMat, rimMat, radiusOut = 0.125, len = 0.28) {
    const lg = new THREE.Group();
    const rIn = radiusOut * 0.72;
    // Outer metallic barrel wall (open-ended)
    const outerWall = new THREE.Mesh(
      new THREE.CylinderGeometry(radiusOut * 0.94, radiusOut, len, 28, 1, true),
      outerMat,
    );
    outerWall.rotation.x = Math.PI / 2;
    outerWall.position.z = -len * 0.5;
    // Inner dark recessed bore cavity (open-ended BackSide)
    const innerBore = new THREE.Mesh(
      new THREE.CylinderGeometry(rIn, rIn * 0.92, len * 0.98, 24, 1, true),
      boreDarkMat,
    );
    innerBore.rotation.x = Math.PI / 2;
    innerBore.position.z = -len * 0.5;
    // Front chamfered metallic aperture lip (thick ring framing the hollow opening!)
    const frontRim = new THREE.Mesh(
      new THREE.TorusGeometry((radiusOut * 0.94 + rIn) * 0.5, (radiusOut * 0.94 - rIn) * 0.58, 12, 32),
      rimMat,
    );
    frontRim.position.z = -len;
    // Mid focusing grip ring
    const gripRing = new THREE.Mesh(
      new THREE.TorusGeometry(radiusOut * 1.01, 0.016, 10, 28),
      rimMat,
    );
    gripRing.position.z = -len * 0.42;
    lg.add(outerWall, innerBore, frontRim, gripRing);
    return lg;
  }

  // Shared Optical Core & Inner Aperture Light Flare (recessed INSIDE the hollow barrel!)
  const lensPivot = new THREE.Group();
  lensPivot.position.set(0, 0.21, 0);
  lensPivot.rotation.x = 0.14; // Aimed cleanly up toward the North Wall screen
  turret.add(lensPivot);

  const lensCoreMat = new THREE.MeshBasicMaterial({
    color: new THREE.Color(0xd8f4ff).convertSRGBToLinear(),
    transparent: true,
    opacity: 0.25,
    toneMapped: false,
  });
  // Recessed glowing curved optical glass element deep inside the lens hole
  const lensGlass = new THREE.Mesh(new THREE.SphereGeometry(0.088, 20, 14), lensCoreMat);
  lensGlass.scale.set(1, 1, 0.42);
  lensGlass.position.set(0, 0, -0.13);
  lensPivot.add(lensGlass);

  // Soft radial light-flare sprite right at the hollow lens mouth so light visibly bursts out of the hole!
  const flareCanvas = document.createElement("canvas");
  flareCanvas.width = 128; flareCanvas.height = 128;
  const fg = flareCanvas.getContext("2d");
  const fgrad = fg.createRadialGradient(64, 64, 4, 64, 64, 62);
  fgrad.addColorStop(0.0, "rgba(255, 252, 238, 1.0)");
  fgrad.addColorStop(0.28, "rgba(186, 238, 255, 0.85)");
  fgrad.addColorStop(0.62, "rgba(255, 224, 152, 0.32)");
  fgrad.addColorStop(1.0, "rgba(255, 210, 130, 0.0)");
  fg.fillStyle = fgrad;
  fg.fillRect(0, 0, 128, 128);
  const flareTex = new THREE.CanvasTexture(flareCanvas);
  const lensFlareMat = new THREE.SpriteMaterial({
    map: flareTex,
    transparent: true,
    opacity: 0.0,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    toneMapped: false,
  });
  const lensFlare = new THREE.Sprite(lensFlareMat);
  lensFlare.position.set(0, 0, -0.34);
  lensFlare.scale.set(0.55, 0.55, 1);
  lensPivot.add(lensFlare);

  // Short intense inner light-jet cone shooting right out of the hollow barrel opening!
  const innerJetMat = new THREE.MeshBasicMaterial({
    color: 0xdbf4ff,
    transparent: true,
    opacity: 0.0,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    side: THREE.DoubleSide,
    toneMapped: false,
  });
  const innerJetGeo = new THREE.CylinderGeometry(0.24, 0.068, 0.72, 24, 1, true);
  innerJetGeo.rotateX(-Math.PI / 2);
  innerJetGeo.translate(0, 0, -0.5);
  const innerJet = new THREE.Mesh(innerJetGeo, innerJetMat);
  lensPivot.add(innerJet);

  // --- Theme Turret 1: WOOD (Vintage Brass & Walnut Dual-Reel Cinema Projector) ---
  const turretWood = new THREE.Group();
  turret.add(turretWood);
  {
    const ped = new THREE.Mesh(new THREE.CylinderGeometry(0.23, 0.29, 0.09, 28), antBrassMat);
    ped.position.y = 0.045;
    const drum = new THREE.Mesh(new THREE.CylinderGeometry(0.175, 0.175, 0.34, 24), walnutMat);
    drum.rotation.x = Math.PI / 2;
    drum.position.set(0, 0.21, 0.03);
    const backCap = new THREE.Mesh(new THREE.SphereGeometry(0.175, 20, 14, 0, Math.PI * 2, 0, Math.PI * 0.5), antBrassMat);
    backCap.rotation.x = Math.PI / 2;
    backCap.position.set(0, 0.21, 0.2);
    // Twin miniature vintage 35mm brass film reels on top!
    for (const rz of [-0.08, 0.14]) {
      const reel = new THREE.Group();
      reel.position.set(0, 0.44, rz);
      const rimA = new THREE.Mesh(new THREE.TorusGeometry(0.105, 0.014, 8, 22), antBrassMat);
      rimA.rotation.y = Math.PI / 2;
      const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 0.045, 14), walnutMat);
      hub.rotation.z = Math.PI / 2;
      reel.add(rimA, hub);
      turretWood.add(reel);
    }
    const hood = buildHollowLensBarrel(antBrassMat, brassMat, 0.125, 0.26);
    hood.position.set(0, 0.21, -0.1);
    hood.rotation.x = 0.14;
    turretWood.add(ped, drum, backCap, hood);
  }

  // --- Theme Turret 2: CAKE (Strawberry-Cream & Rose-Gold Patisserie Projector) ---
  const turretCake = new THREE.Group();
  turret.add(turretCake);
  {
    const collar = new THREE.Mesh(new THREE.CylinderGeometry(0.25, 0.31, 0.09, 28), cakeCreamMat);
    collar.position.y = 0.045;
    // Scalloped cream pearls around base
    for (let i = 0; i < 10; i++) {
      const a = (i / 10) * Math.PI * 2;
      const pearl = new THREE.Mesh(new THREE.SphereGeometry(0.046, 10, 8), cakeCreamMat);
      pearl.position.set(Math.cos(a) * 0.25, 0.09, Math.sin(a) * 0.25);
      turretCake.add(pearl);
    }
    const dome = new THREE.Mesh(new THREE.SphereGeometry(0.21, 24, 18), cakePinkMat);
    dome.scale.set(1.05, 0.88, 1.18);
    dome.position.set(0, 0.21, 0.04);
    const cherry = new THREE.Mesh(new THREE.SphereGeometry(0.068, 14, 12), xmasCrimsonMat);
    cherry.position.set(0, 0.42, 0.04);
    const goldBand = new THREE.Mesh(new THREE.TorusGeometry(0.215, 0.016, 10, 28), roseGoldMat);
    goldBand.rotation.x = Math.PI / 2;
    goldBand.position.set(0, 0.2, 0.04);
    const hood = buildHollowLensBarrel(roseGoldMat, cakeCreamMat, 0.122, 0.25);
    hood.position.set(0, 0.21, -0.12);
    hood.rotation.x = 0.14;
    turretCake.add(collar, dome, cherry, goldBand, hood);
  }

  // --- Theme Turret 3: CHRISTMAS (Royal Crimson-Enamel & Burnished-Gold Lantern Projector) ---
  const turretChristmas = new THREE.Group();
  turret.add(turretChristmas);
  {
    const baseRing = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.31, 0.1, 32), brassMat);
    baseRing.position.y = 0.05;
    const body = new THREE.Mesh(new THREE.CylinderGeometry(0.185, 0.185, 0.34, 28), xmasCrimsonMat);
    body.rotation.x = Math.PI / 2;
    body.position.set(0, 0.21, 0.04);
    const rearDome = new THREE.Mesh(new THREE.SphereGeometry(0.185, 22, 14, 0, Math.PI * 2, 0, Math.PI * 0.5), xmasCrimsonMat);
    rearDome.rotation.x = Math.PI / 2;
    rearDome.position.set(0, 0.21, 0.21);
    const bandA = new THREE.Mesh(new THREE.TorusGeometry(0.19, 0.016, 10, 28), brassMat);
    bandA.position.set(0, 0.21, 0.12);
    const bandB = new THREE.Mesh(new THREE.TorusGeometry(0.19, 0.016, 10, 28), brassMat);
    bandB.position.set(0, 0.21, -0.04);
    // Decorative top golden lantern finial & holly jewel
    const finial = new THREE.Mesh(new THREE.SphereGeometry(0.055, 14, 12), brassMat);
    finial.position.set(0, 0.42, 0.04);
    const finialCollar = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.11, 0.045, 16), brassMat);
    finialCollar.position.set(0, 0.38, 0.04);
    const hood = buildHollowLensBarrel(brassMat, antBrassMat, 0.128, 0.27);
    hood.position.set(0, 0.21, -0.11);
    hood.rotation.x = 0.14;
    turretChristmas.add(baseRing, body, rearDome, bandA, bandB, finial, finialCollar, hood);
  }

  const themeTurrets = {
    wood: turretWood,
    cake: turretCake,
    christmas: turretChristmas,
  };
  let currentThemeKey = "christmas";
  function applyTurretTheme(key) {
    currentThemeKey = themeTurrets[key] ? key : "christmas";
    for (const [k, grp] of Object.entries(themeTurrets)) {
      grp.visible = k === currentThemeKey;
    }
  }
  applyTurretTheme("christmas");

  // (B) Left & Right Vertical Diameter Brass Filmstrip Slots (x = ±2.18, y = 0.56, z = 0)
  // Left slot = INTAKE (照片进入), Right slot = EXIT (照片吐出，可用手拖回左侧入口循环!)
  const ledInMat = new THREE.MeshBasicMaterial({ color: 0x554433, toneMapped: false });
  const ledOutMat = new THREE.MeshBasicMaterial({ color: 0x554433, toneMapped: false });
  const slitDarkMat = new THREE.MeshBasicMaterial({ color: 0x100709 });

  function buildVerticalDiameterSlot(sideSign, name, ledMat) {
    const grp = new THREE.Group();
    grp.name = name;
    // Mounted symmetrically on the exact left/right diameter edges of the base pedestal
    grp.position.set(sideSign * 2.18, 0.56, 0);
    globe.add(grp);
    // Vertical brass architectural housing frame
    const bezel = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.72, 0.34), brassMat);
    grp.add(bezel);
    const innerTrim = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.62, 0.22), darkHousingMat);
    grp.add(innerTrim);
    // Crisp vertical filmstrip slit opening
    const mouth = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.54, 0.068), slitDarkMat);
    grp.add(mouth);
    // Top & bottom miniature brass guide rollers flanking the vertical slit
    for (const ry of [-0.3, 0.3]) {
      const roller = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.032, 0.24, 12), brassMat);
      roller.rotation.x = Math.PI / 2;
      roller.position.set(sideSign * 0.06, ry, 0);
      grp.add(roller);
    }
    // Glowing status jewel LED on top of slot housing
    const led = new THREE.Mesh(new THREE.SphereGeometry(0.032, 12, 10), ledMat);
    led.position.set(sideSign * 0.06, 0.39, 0);
    grp.add(led);
    return grp;
  }

  const inSlotGroup = buildVerticalDiameterSlot(-1, "PhotoFilmInSlot", ledInMat);
  const outSlotGroup = buildVerticalDiameterSlot(1, "PhotoFilmOutSlot", ledOutMat);

  // Helper: Build a standing vertical 3D celluloid filmstrip ribbon along any 3D curve!
  function buildVerticalRibbonGeo(pts, halfH = 0.24, segs = 28, uvScale = 1.35) {
    const curve = new THREE.CatmullRomCurve3(pts);
    const positions = [];
    const uvs = [];
    const indices = [];
    for (let i = 0; i <= segs; i++) {
      const u = i / segs;
      const p = curve.getPoint(u);
      positions.push(p.x, p.y - halfH, p.z);
      positions.push(p.x, p.y + halfH, p.z);
      uvs.push(u * uvScale, 0);
      uvs.push(u * uvScale, 1);
      if (i < segs) {
        const a = i * 2;
        indices.push(a, a + 1, a + 2, a + 1, a + 3, a + 2);
      }
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute("position", new THREE.Float32BufferAttribute(positions, 3));
    geo.setAttribute("uv", new THREE.Float32BufferAttribute(uvs, 2));
    geo.setIndex(indices);
    geo.computeVertexNormals();
    return geo;
  }

  const inTapeTex = stripTex;
  const outTapeTex = stripTex.clone();
  outTapeTex.needsUpdate = true;
  outTapeTex.wrapS = THREE.RepeatWrapping;
  outTapeTex.wrapT = THREE.ClampToEdgeWrapping;

  const makeTapeMat = (tex) =>
    new THREE.MeshStandardMaterial({
      map: tex,
      roughness: 0.3,
      metalness: 0.08,
      side: THREE.DoubleSide,
      transparent: true,
      opacity: 0.0,
    });

  // Left INTAKE vertical filmstrip curving gracefully into the left vertical slot (-X -> 0)
  const inTapeMat = makeTapeMat(inTapeTex);
  const inTapeMesh = new THREE.Mesh(
    buildVerticalRibbonGeo([
      new THREE.Vector3(-1.85, 0.34, 0.55),
      new THREE.Vector3(-1.32, 0.38, 0.42),
      new THREE.Vector3(-0.76, 0.48, 0.22),
      new THREE.Vector3(-0.32, 0.55, 0.07),
      new THREE.Vector3(-0.02, 0.56, 0.0),
    ]),
    inTapeMat,
  );
  inTapeMesh.position.set(-2.18, 0, 0);
  inTapeMesh.visible = false;
  globe.add(inTapeMesh);

  // Right EXIT vertical filmstrip gracefully emerging from the right vertical slot (0 -> +X, draggable!)
  const outTapeMat = makeTapeMat(outTapeTex);
  const restOutPts = [
    new THREE.Vector3(2.2, 0.56, 0.0),
    new THREE.Vector3(2.58, 0.55, 0.12),
    new THREE.Vector3(3.04, 0.48, 0.34),
    new THREE.Vector3(3.52, 0.38, 0.54),
    new THREE.Vector3(3.96, 0.34, 0.62),
  ];
  const outTapeMesh = new THREE.Mesh(buildVerticalRibbonGeo(restOutPts, 0.24, 32, 1.45), outTapeMat);
  outTapeMesh.name = "DraggableExitFilmstrip";
  outTapeMesh.visible = false;
  globe.add(outTapeMesh);

  // Update the right exit filmstrip geometry dynamically when the user drags it around the front toward the left entry!
  const dragTip = restOutPts[4].clone();
  const dragGoal = restOutPts[4].clone();
  let isDraggingTape = false;
  let nearEntryHighlight = false;

  function updateDynamicExitRibbon(tipPt) {
    // Route smoothly from right exit slot (2.2, 0.56, 0) around the front of the snowglobe (z > 0) to tipPt!
    const pullFrac = clamp((3.8 - tipPt.x) / 6.0, 0, 1);
    const frontArcZ = 0.35 + pullFrac * 2.55;
    const midX = lerp(2.9, tipPt.x * 0.5 + 1.0, 0.55);
    const pts = [
      new THREE.Vector3(2.2, 0.56, 0.0),
      new THREE.Vector3(2.58 + (1 - pullFrac) * 0.12, 0.56, 0.22 + pullFrac * 0.72),
      new THREE.Vector3(midX, 0.54 + pullFrac * 0.12, Math.max(frontArcZ, tipPt.z + 0.35)),
      new THREE.Vector3(lerp(midX, tipPt.x, 0.58), lerp(0.56, tipPt.y, 0.6), lerp(Math.max(frontArcZ, tipPt.z + 0.35), tipPt.z, 0.62)),
      tipPt.clone(),
    ];
    const curve = new THREE.CatmullRomCurve3(pts);
    const posAttr = outTapeMesh.geometry.attributes.position;
    const segs = 32;
    const halfH = 0.24;
    for (let i = 0; i <= segs; i++) {
      const p = curve.getPoint(i / segs);
      posAttr.setXYZ(i * 2, p.x, p.y - halfH, p.z);
      posAttr.setXYZ(i * 2 + 1, p.x, p.y + halfH, p.z);
    }
    posAttr.needsUpdate = true;
    outTapeMesh.geometry.computeVertexNormals();
    outTapeMesh.geometry.computeBoundingSphere();
  }

  // =========================================================================
  // 4. North Wall Giant Cinema Projection Screen (framed cleanly above walnut mantel so ENTIRE screen fits in viewport!)
  // =========================================================================
  const wallScreenGroup = new THREE.Group();
  wallScreenGroup.position.set(0, 6.9, -roomHalf + 0.18);
  cabinRoot.add(wallScreenGroup);

  const wallScreenMat = new THREE.MeshBasicMaterial({
    map: wallTex,
    transparent: true,
    opacity: 0.0,
    blending: THREE.NormalBlending,
    toneMapped: false,
  });
  const wallScreenMesh = new THREE.Mesh(new THREE.PlaneGeometry(10.8, 5.4), wallScreenMat);
  wallScreenMesh.visible = false;
  wallScreenGroup.add(wallScreenMesh);

  // Soft additive cinema glow halo around the projected wall image
  const wallGlowMat = new THREE.MeshBasicMaterial({
    color: 0xffe6ba,
    transparent: true,
    opacity: 0.0,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    toneMapped: false,
  });
  const wallGlowMesh = new THREE.Mesh(new THREE.PlaneGeometry(11.5, 5.95), wallGlowMat);
  wallGlowMesh.position.z = -0.02;
  wallGlowMesh.visible = false;
  wallScreenGroup.add(wallGlowMesh);

  // =========================================================================
  // 5. Volumetric Tyndall Projector Light Beam Cone (shoots from globe top lens → North Wall!)
  // =========================================================================
  const beamUniforms = {
    uTime: { value: 0 },
    uPower: { value: 0 },
  };
  const beamMat = new THREE.ShaderMaterial({
    uniforms: beamUniforms,
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    side: THREE.DoubleSide,
    vertexShader: `
      varying vec2 vUv;
      varying vec3 vNorm;
      varying vec3 vView;
      void main() {
        vUv = uv;
        vec4 mv = modelViewMatrix * vec4(position, 1.0);
        vNorm = normalize(normalMatrix * normal);
        vView = normalize(-mv.xyz);
        gl_Position = projectionMatrix * mv;
      }
    `,
    fragmentShader: `
      uniform float uTime;
      uniform float uPower;
      varying vec2 vUv;
      varying vec3 vNorm;
      varying vec3 vView;
      void main() {
        if (uPower < 0.01) discard;
        // Soft edge fade + volumetric Tyndall light rays along the projection cone!
        float edge = pow(abs(dot(vNorm, vView)), 0.75);
        float along = smoothstep(0.0, 0.14, vUv.y) * (1.0 - smoothstep(0.55, 1.0, vUv.y));
        float rays = 0.65 + 0.35 * sin(vUv.x * 37.7 + uTime * 0.9) * cos(vUv.x * 19.0 - uTime * 0.6);
        float dust = 0.85 + 0.15 * sin(vUv.y * 28.0 - uTime * 2.4 + vUv.x * 12.0);
        vec3 col = mix(vec3(0.72, 0.92, 1.0), vec3(1.0, 0.92, 0.76), vUv.y * 0.65);
        float alpha = edge * along * rays * dust * 0.44 * uPower;
        gl_FragColor = vec4(col, alpha);
      }
    `,
  });
  // Open-ended Tyndall light cone shooting straight FROM INSIDE the centered hollow lens aperture onto the North Wall screen!
  const beamLen = 29.8;
  const beamGeo = new THREE.CylinderGeometry(7.2, 0.085, beamLen, 36, 1, true);
  beamGeo.translate(0, beamLen * 0.5, 0);
  const beamMesh = new THREE.Mesh(beamGeo, beamMat);
  beamMesh.position.set(0, center.y + radius + 0.26, -0.34);
  beamMesh.rotation.x = -1.27;
  beamMesh.visible = false;
  globe.add(beamMesh);

  let enabled = false;
  let power = 0;
  let scrollPos = 0;
  let lastDrawTick = -1;
  const { clamp, lerp } = THREE.MathUtils;

  return {
    inSlotGroup,
    outSlotGroup,
    inTapeMesh,
    outTapeMesh,
    turret,
    beamMesh,
    wallScreenGroup,
    get enabled() {
      return enabled;
    },
    get mode() {
      return playMode;
    },
    get speed() {
      return speedMult;
    },
    setMode(m) {
      playMode = m || "slide_x";
      drawWallScreen(scrollPos);
      return playMode;
    },
    triggerTransition() {
      scrollPos = Math.floor(scrollPos) + 0.64;
      drawWallScreen(scrollPos);
    },
    setSpeed(s) {
      speedMult = clamp(Number(s) || 1.0, 0.25, 3.0);
      return speedMult;
    },
    setTheme(key) {
      applyTurretTheme(key);
    },
    getSlides() {
      return allSlides;
    },
    onSlidesChange(cb) {
      slidesChangeCb = cb;
    },
    toggleSlide(id) {
      const target = allSlides.find((s) => s.id === id);
      if (!target) return;
      // Always keep at least 1 photo enabled
      const enabledCount = allSlides.filter((s) => s.enabled).length;
      if (target.enabled && enabledCount <= 1) return;
      target.enabled = !target.enabled;
      drawFilmstripTape();
      drawWallScreen(scrollPos);
      notifySlidesChange();
    },
    removeSlide(id) {
      const idx = allSlides.findIndex((s) => s.id === id && s.custom);
      if (idx === -1) return;
      allSlides.splice(idx, 1);
      drawFilmstripTape();
      drawWallScreen(scrollPos);
      notifySlidesChange();
    },
    jumpToSlide(id) {
      const list = activeSlides();
      const idx = list.findIndex((s) => s.id === id);
      if (idx >= 0) {
        scrollPos = idx;
        drawWallScreen(scrollPos);
      }
    },
    setEnabled(next) {
      enabled = !!next;
      if (enabled) {
        drawFilmstripTape();
        outTapeTex.needsUpdate = true;
        drawWallScreen(scrollPos);
      }
      return enabled;
    },
    addPhotos(fileList) {
      if (!fileList?.length) return;
      for (const file of fileList) {
        if (!file.type.startsWith("image/")) continue;
        const url = URL.createObjectURL(file);
        const cleanName = (file.name || "自定义照片").replace(/\.[^.]+$/, "").slice(0, 10);
        loadImageUrl(url, { prepend: true, name: cleanName, custom: true });
      }
      scrollPos = 0;
      if (!enabled) enabled = true;
    },
    loadSharedPhotos(dataUrls) {
      if (!Array.isArray(dataUrls) || !dataUrls.length) return;
      // Disable default slides so recipient sees the sender's custom album exclusively
      for (const s of allSlides) s.enabled = false;
      dataUrls.forEach((url, i) => {
        if (typeof url === "string" && url.startsWith("data:image/")) {
          loadImageUrl(url, { prepend: false, name: `专属照片 ${i + 1}`, custom: true });
        }
      });
      scrollPos = 0;
      drawFilmstripTape();
      drawWallScreen(0);
      notifySlidesChange();
    },
    beginTapeDrag() {
      isDraggingTape = true;
      nearEntryHighlight = false;
    },
    moveTapeDrag(localPt) {
      if (!isDraggingTape) return { nearEntry: false };
      // Keep the dragged tape gracefully curving around the front of the snowglobe!
      const clampedX = clamp(localPt.x, -2.55, 4.2);
      const clampedZ = clamp(localPt.z, -0.35, 3.6);
      const clampedY = clamp(localPt.y, 0.38, 1.05);
      dragGoal.set(clampedX, clampedY, clampedZ);
      const distToEntry = Math.hypot(clampedX - -2.18, clampedZ - 0);
      nearEntryHighlight = distToEntry < 1.35;
      // Gently scrub wall slides as user pulls the filmstrip across!
      scrollPos += 0.008;
      return { nearEntry: nearEntryHighlight };
    },
    endTapeDrag() {
      isDraggingTape = false;
      const looped = nearEntryHighlight;
      nearEntryHighlight = false;
      dragGoal.copy(restOutPts[4]);
      if (looped) {
        // Re-threaded into the left intake slot! Advance cleanly to the next photo loop!
        scrollPos = Math.floor(scrollPos) + 1;
        drawWallScreen(scrollPos);
      }
      return { looped };
    },
    update(dt, elapsed) {
      const target = enabled ? 1 : 0;
      const prevPower = power;
      power += (target - power) * (1 - Math.exp(-dt * 4.2));
      if (Math.abs(power - target) < 0.002) power = target;

      const active = power > 0.01;
      beamMesh.visible = active;
      wallScreenMesh.visible = active;
      wallGlowMesh.visible = active;
      inTapeMesh.visible = active;
      outTapeMesh.visible = active;

      // Glowing recessed optical lens core, inner aperture light jet & flare shooting out of the hollow hole!
      const pulse = 0.92 + 0.08 * Math.sin(elapsed * 5.2);
      lensCoreMat.opacity = 0.18 + power * 0.82;
      lensFlareMat.opacity = power * 0.92 * pulse;
      lensFlare.scale.setScalar(0.32 + power * 0.42 * pulse);
      innerJetMat.opacity = power * 0.48 * pulse;
      innerJet.visible = active;
      ledInMat.color.setHex(nearEntryHighlight ? 0x54ffaa : enabled ? 0x7ef2ff : 0x554433);
      ledOutMat.color.setHex(isDraggingTape ? 0xffe484 : enabled ? 0xffcf74 : 0x554433);
      beamUniforms.uTime.value = elapsed;
      beamUniforms.uPower.value = power;

      // Wall cinema opacity + both vertical 3D filmstrips
      wallScreenMat.opacity = power * 0.94;
      wallGlowMat.opacity = power * 0.14;
      inTapeMat.opacity = power * 0.96;
      outTapeMat.opacity = power * 0.96;

      // Smoothly animate the draggable exit filmstrip tip toward dragGoal (or spring back to rest!)
      if (active) {
        dragTip.lerp(dragGoal, 1 - Math.exp(-dt * (isDraggingTape ? 18 : 9)));
        updateDynamicExitRibbon(dragTip);
      }

      let dirtyWall = Math.abs(power - prevPower) > 0.0008;
      if (active) {
        if (!isDraggingTape) scrollPos += dt * 0.24 * speedMult;
        // Left tape scrolls INWARD into left slot; right tape scrolls OUTWARD out of right slot!
        inTapeTex.offset.x = (1 - ((elapsed * 0.34 * speedMult) % 1)) % 1;
        outTapeTex.offset.x = (1 - ((elapsed * 0.34 * speedMult) % 1)) % 1;
        const tick = Math.floor(elapsed * 30);
        if (tick !== lastDrawTick) {
          lastDrawTick = tick;
          drawWallScreen(scrollPos);
          dirtyWall = true;
        }
      }
      return { power, dirtyWall };
    },
  };
}
