const { lerp, smoothstep } = THREE.MathUtils;
const normalOutside = 20;
const coldOutside = 2;
const normalInside = 19;
const visibleMist = 0.012;

// 6 creative brush styles encoded via orthogonal RGB combinations in one UV mask:
const brushProfiles = {
  clear:  { rgb: "255,0,0",   core: 0.62 }, // 💧 清透水痕
  frost:  { rgb: "0,0,255",   core: 0.68 }, // ❄️ 冰晶雪霜
  gold:   { rgb: "0,255,0",   core: 0.66 }, // ✨ 香槟星光
  sakura: { rgb: "255,0,255", core: 0.66 }, // 🌸 樱粉霓虹
  aurora: { rgb: "0,255,255", core: 0.68 }, // 🌌 极光流彩
  candy:  { rgb: "255,255,0", core: 0.68 }, // 🍬 圣诞红金
};

// Saturation temperature in Celsius for the simulated air on each side.
function dewPoint(temperature, humidity) {
  const a = 17.62,
    b = 243.12;
  const saturation = Math.log(humidity) + (a * temperature) / (b + temperature);
  return (b * saturation) / (a - saturation);
}

// Keep the mask in glass UV space so handwriting stays on the moving shell.
function createWritingMask(thetaLength, undoLimit = 32) {
  const canvas = document.createElement("canvas");
  const width = (canvas.width = 2048);
  const height = (canvas.height = 1024);
  const ctx = canvas.getContext("2d");
  const texture = new THREE.CanvasTexture(canvas);
  texture.wrapS = THREE.RepeatWrapping;
  texture.minFilter = texture.magFilter = THREE.LinearFilter;
  texture.generateMipmaps = false;
  const strength = { value: 1 };
  const history = [];
  const holdTime = 12;
  let base,
    stroke,
    last,
    editing = false,
    displayTime = 0;

  function stamp(target, u, v, { radius, rgb, core }) {
    const x = u * width,
      y = (1 - v) * height;
    const ry = (radius / thetaLength) * height;
    const rx =
      (radius /
        (2 * Math.PI * Math.max(0.076, Math.sin((1 - v) * thetaLength)))) *
      width;
    const first = x - rx < 0 ? -1 : 0;
    const last = x + rx > width ? 1 : 0;
    for (let offset = first; offset <= last; offset++) {
      target.save();
      target.translate(x - offset * width, y);
      target.scale(rx, ry);
      const edge = target.createRadialGradient(0, 0, core, 0, 0, 1);
      edge.addColorStop(0, "rgb(" + rgb + ")");
      edge.addColorStop(1, "rgba(" + rgb + ",0)");
      target.fillStyle = edge;
      target.fillRect(-1, -1, 2, 2);
      target.restore();
    }
  }

  function segment(target, from, to, brush) {
    if (!from) return stamp(target, to.x, to.y, brush);
    // Interpolate across the longitude seam using the short way round.
    const du = to.x - from.x - Math.round(to.x - from.x);
    const dv = to.y - from.y;
    const span = Math.sin((1 - (to.y + from.y) * 0.5) * thetaLength);
    const radians = Math.hypot(du * 2 * Math.PI * span, dv * thetaLength);
    const count = Math.max(1, Math.ceil(radians / (brush.radius * 0.46)));
    for (let i = 1; i <= count; i++) {
      stamp(
        target,
        (from.x + du * (i / count) + 1) % 1,
        from.y + dv * (i / count),
        brush,
      );
    }
  }

  function drawStroke(target, { points, brush }) {
    let previous;
    for (const point of points) {
      if (point) segment(target, previous, point, brush);
      previous = point;
    }
  }

  function clear() {
    base = stroke = last = undefined;
    history.length = 0;
    displayTime = 0;
    strength.value = 1;
    ctx.clearRect(0, 0, width, height);
    texture.needsUpdate = true;
  }
  function end() {
    last = undefined;
    if (!stroke) return;
    history.push(stroke);
    stroke = undefined;
    if (history.length <= undoLimit) return;
    if (!base) {
      base = document.createElement("canvas");
      base.width = width;
      base.height = height;
    }
    drawStroke(base.getContext("2d"), history.shift());
  }

  return {
    texture,
    strength,
    get hasMarks() {
      return Boolean(stroke || history.length || base);
    },
    get canUndo() {
      return history.length > 0;
    },
    setEditing(value) {
      if (editing === value) return;
      editing = value;
      if (value && this.hasMarks && strength.value < 0.88) {
        // Once previous marks have started fading, starting a fresh message clears them cleanly
        // so faded strokes never resurrect AND never turn muddy dark grey!
        clear();
      }
      displayTime = 0;
      strength.value = 1;
    },
    end,
    breakStroke() {
      if (last) stroke.points.push(null);
      last = undefined;
    },
    clear,
    undo() {
      end();
      if (!history.length) return;
      history.pop();
      ctx.clearRect(0, 0, width, height);
      if (base) ctx.drawImage(base, 0, 0);
      for (const entry of history) drawStroke(ctx, entry);
      texture.needsUpdate = true;
    },
    wipe(uv, width, style, radius = 0.006 + (width - 1) * 0.0048) {
      if (last && last.distanceToSquared(uv) < 1e-8) return;
      stroke ??= {
        points: [],
        brush: {
          ...brushProfiles[style],
          radius,
        },
      };
      const point = uv.clone();
      segment(ctx, last, point, stroke.brush);
      stroke.points.push(point);
      last = point;
      texture.needsUpdate = true;
    },
    update(dt) {
      if (editing || !this.hasMarks) return;
      displayTime += dt;
      if (displayTime >= 60) {
        clear();
        return;
      }
      strength.value = Math.exp(-Math.max(0, displayTime - holdTime) / 14);
    },
  };
}

export function createGlassCondensation(geometry) {
  const scene = new THREE.Scene();
  const makeSurface = () => ({
    amount: 0,
    drying: false,
    get hasMist() {
      return this.amount >= visibleMist;
    },
    writing: createWritingMask(geometry.parameters.thetaLength),
  });
  const outside = makeSurface();
  const inside = makeSurface();
  const draft = createWritingMask(geometry.parameters.thetaLength, Infinity);
  let drafting = false;
  const sourceOrigin = new THREE.Vector2();
  const shellScale = new THREE.Vector3();
  const sourceSize = new THREE.Vector2(1, 1);
  let insideTemperature = normalInside;
  let outsideTemperature = normalOutside;
  let surfaceTemperature = lerp(normalOutside, normalInside, 0.55);
  let cold = false;
  let source;

  const material = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    toneMapped: false,
    uniforms: {
      uScene: { value: null },
      uWriting: { value: outside.writing.texture },
      uWritingStrength: { value: 1 },
      uSize: { value: sourceSize },
      uWater: { value: 0 },
      uWarmth: { value: 0 },
      uInterior: { value: 0 },
      uDraft: { value: 0 },
      uTime: { value: 0 },
    },
    vertexShader: `
      varying vec2 vGlassUv;
      varying vec3 vShell;
      varying vec3 vNormal;
      varying vec3 vView;
      void main() {
        vec4 view = modelViewMatrix * vec4(position, 1.0);
        vGlassUv = uv;
        vShell = normalize(position);
        vNormal = normalize(normalMatrix * normal);
        vView = -view.xyz;
        gl_Position = projectionMatrix * view;
      }`,
    fragmentShader: `
      uniform sampler2D uScene, uWriting;
      varying vec2 vGlassUv;
      uniform vec2 uSize;
      uniform float uWater, uWarmth, uWritingStrength, uInterior, uDraft, uTime;
      varying vec3 vShell, vNormal, vView;

      float hash(vec3 p) {
        p = fract(p * 0.1031);
        p += dot(p, p.yzx + 33.33);
        return fract((p.x + p.y) * p.z);
      }
      float grain(vec3 p) {
        vec3 i = floor(p), f = fract(p);
        f = f * f * (3.0 - 2.0 * f);
        return mix(
          mix(mix(hash(i), hash(i + vec3(1,0,0)), f.x),
              mix(hash(i + vec3(0,1,0)), hash(i + vec3(1,1,0)), f.x), f.y),
          mix(mix(hash(i + vec3(0,0,1)), hash(i + vec3(1,0,1)), f.x),
              mix(hash(i + vec3(0,1,1)), hash(i + vec3(1,1,1)), f.x), f.y), f.z);
      }
      void main() {
        vec4 paint = texture2D(uWriting, vGlassUv);
        float draftAlpha = paint.a * uDraft * 0.82;
        float strokeMask = paint.a * (1.0 - uDraft);

        // Decode 6 creative brushes from orthogonal RGB channels
        float maxC = max(paint.r, max(paint.g, paint.b));
        vec3 code = maxC > 0.001 ? paint.rgb / maxC : vec3(1.0, 0.0, 0.0);
        float wClear  = code.r * (1.0 - code.g) * (1.0 - code.b);
        float wFrost  = (1.0 - code.r) * (1.0 - code.g) * code.b;
        float wGold   = (1.0 - code.r) * code.g * (1.0 - code.b);
        float wSakura = code.r * (1.0 - code.g) * code.b;
        float wAurora = (1.0 - code.r) * code.g * code.b;
        float wCandy  = code.r * code.g * (1.0 - code.b);
        float coloredWeight = clamp(wFrost + wGold + wSakura + wAurora + wCandy, 0.0, 1.0);

        float wipe = smoothstep(0.08, 0.81, strokeMask) *
          uWritingStrength * mix(1.0, 0.72, wFrost);
        vec3 p = normalize(vShell);
        float face = abs(dot(normalize(vNormal), normalize(vView)));
        float low = 1.0 - smoothstep(-0.58, 0.64, p.y);
        float mottle = grain(p * 6.8 + 12.1) * 0.66 + grain(p * 21.0) * 0.34;
        float cold = 0.34 + mix(low, 0.58, uInterior) * 0.22 + mottle * 0.44;
        float warmAir = uWarmth * exp(-pow(length((p - normalize(vec3(0.02,-0.55,0.84))) * 1.6), 2.0));
        float wet = smoothstep(0.36, 0.83, cold + uWater * 0.35 - warmAir * 0.3) * uWater;
        float fogDensity = min(1.0, wet * mix(1.34, 0.94, face));
        float density = fogDensity * (1.0 - wipe);

        vec3 cells = p * 122.0 + 4.7;
        vec3 id = floor(cells);
        vec3 bead = fract(cells) - vec3(
          0.29 + 0.4 * hash(id + 3.0),
          0.29 + 0.4 * hash(id + 5.0),
          0.29 + 0.4 * hash(id + 7.0)
        );
        float beadSize = 0.13 + 0.13 * hash(id + 16.0);
        float droplets = (1.0 - smoothstep(beadSize - 0.055, beadSize + 0.045, length(bead * vec3(1.0,0.82,1.0)))) *
          smoothstep(0.52, 0.76, hash(id)) * smoothstep(0.34, 0.71, density);
        float micro = 0.86 + 0.22 * grain(p * 178.0);
        vec2 uv = gl_FragCoord.xy / uSize;
        vec2 blur = vec2(mix(1.0, 8.5, density) * smoothstep(0.02, 0.42, face)) / uSize;
        vec3 clearView = texture2D(uScene, uv).rgb;
        vec3 softened = clearView * 0.28;
        softened += 0.12 * (texture2D(uScene, uv + blur * vec2(1.,0.)).rgb +
                           texture2D(uScene, uv - blur * vec2(1.,0.)).rgb +
                           texture2D(uScene, uv + blur * vec2(0.,1.)).rgb +
                           texture2D(uScene, uv - blur * vec2(0.,1.)).rgb);
        softened += 0.06 * (texture2D(uScene, uv + blur * vec2(.71,.71)).rgb +
                           texture2D(uScene, uv - blur * vec2(.71,.71)).rgb +
                           texture2D(uScene, uv + blur * vec2(.71,-.71)).rgb +
                           texture2D(uScene, uv - blur * vec2(.71,-.71)).rgb);
        vec3 mist = mix(softened, vec3(0.86,0.91,0.96), density * 0.66 * micro);
        float sparkle = (1.0 - smoothstep(-0.08, 0.07, bead.y)) * droplets;
        mist += droplets * 0.052 + sparkle * 0.16;
        float fogAlpha = clamp(density * 0.94 + droplets * 0.22, 0.0, 0.96);

        // Procedural Voronoi crystal helper for 3D Ice Crystal Frost & Starfield
        vec3 vorP = p * 46.0;
        vec3 vorI = floor(vorP);
        vec3 vorF = fract(vorP);
        float minD1 = 8.0, minD2 = 8.0;
        float cellRand = 0.0;
        for (int xi = -1; xi <= 1; xi++) {
          for (int yi = -1; yi <= 1; yi++) {
            for (int zi = -1; zi <= 1; zi++) {
              vec3 nb = vec3(float(xi), float(yi), float(zi));
              vec3 pt = vec3(
                hash(vorI + nb + 1.1),
                hash(vorI + nb + 2.3),
                hash(vorI + nb + 3.7)
              );
              float d = length(nb + pt - vorF);
              if (d < minD1) {
                minD2 = minD1;
                minD1 = d;
                cellRand = hash(vorI + nb + 9.4);
              } else if (d < minD2) {
                minD2 = d;
              }
            }
          }
        }
        float crystalEdge = 1.0 - smoothstep(0.02, 0.14, minD2 - minD1);

        // Multi-frequency twinkling stardust field
        float starA = smoothstep(0.84, 0.98, grain(p * 135.0 + vec3(uTime * 0.4, -uTime * 0.3, 0.0)));
        float starB = smoothstep(0.80, 0.96, grain(p * 78.0 - vec3(0.0, uTime * 0.55, uTime * 0.35)));
        float twinkle = (0.55 + 0.45 * sin(uTime * 5.2 + cellRand * 18.0));

        float centerGlow = smoothstep(0.38, 0.92, paint.a);
        float edgeRing = smoothstep(0.14, 0.36, paint.a) * (1.0 - smoothstep(0.50, 0.78, paint.a));

        // 1. ❄️ 冰晶 (Ice Crystal): 3D Voronoi ice facets + crisp frost fracture veins + diamond glint
        float facetShade = 0.45 + 0.55 * cellRand;
        vec3 frostFacet = mix(vec3(0.16, 0.54, 0.88), vec3(0.76, 0.95, 1.0), facetShade);
        vec3 frostCol = mix(frostFacet, vec3(0.98, 1.0, 1.0), crystalEdge * 0.88);
        frostCol += vec3(0.7, 0.92, 1.0) * (starA * 1.1 + edgeRing * 0.45);

        // 2. ✨ 星光 (Starlight Galaxy): deep warm velvet-gold base + breathing starry sparks + sweeping golden shimmer wave
        float sweep = pow(0.5 + 0.5 * sin(p.x * 16.0 - p.y * 10.0 - uTime * 2.4), 5.0);
        vec3 goldBase = mix(vec3(0.76, 0.46, 0.14), vec3(1.0, 0.82, 0.36), centerGlow * 0.75 + sweep * 0.45);
        vec3 goldCol = goldBase + vec3(1.0, 0.97, 0.82) * (starA * 1.35 * twinkle + starB * 0.85 + edgeRing * 0.55);

        // 3. 🌸 樱粉 (Sakura Petals): layered 5-petal sakura silhouettes + pearl sheen + jelly berry rim
        vec2 sakGrid = fract(vec2(p.x * 22.0 + p.y * 5.0, p.y * 22.0 - p.x * 5.0)) - 0.5;
        float sakAng = atan(sakGrid.y, sakGrid.x) + uTime * 0.35;
        float sakRad = length(sakGrid);
        float petalShape = 0.24 + 0.11 * cos(sakAng * 5.0);
        float petalMask = 1.0 - smoothstep(petalShape - 0.05, petalShape + 0.04, sakRad);
        float stamen = 1.0 - smoothstep(0.04, 0.09, sakRad);
        vec3 sakuraBase = mix(vec3(0.95, 0.30, 0.54), vec3(1.0, 0.72, 0.84), centerGlow * 0.8);
        vec3 sakuraCol = mix(sakuraBase, vec3(1.0, 0.94, 0.97), petalMask * 0.78);
        sakuraCol = mix(sakuraCol, vec3(1.0, 0.84, 0.38), stamen * 0.85);
        sakuraCol += vec3(1.0, 0.85, 0.92) * (edgeRing * 0.55 + starB * 0.45);

        // 4. 🌌 极光 (Aurora Ribbon): domain-warped flowing silk curtain waves + iridescent prism shimmer
        float warp = sin(p.y * 12.0 + uTime * 1.2) * 0.45 + cos(p.x * 10.0 - uTime * 0.9) * 0.45;
        float curtain1 = 0.5 + 0.5 * sin(p.x * 9.0 + p.y * 6.0 + warp * 3.2 - uTime * 1.5);
        float curtain2 = 0.5 + 0.5 * cos(p.x * 13.0 - p.y * 8.0 - warp * 2.6 + uTime * 1.1);
        vec3 auRibbon = mix(vec3(0.06, 0.92, 0.72), vec3(0.20, 0.58, 1.0), curtain1);
        auRibbon = mix(auRibbon, vec3(0.84, 0.30, 1.0), curtain2 * 0.72);
        float silkWave = pow(0.5 + 0.5 * sin((p.x * 24.0 + warp * 5.0) - uTime * 2.2), 4.0);
        vec3 auroraCol = auRibbon + vec3(0.75, 0.98, 1.0) * (silkWave * 0.55 + starA * 0.95);

        // 5. 🍬 圣诞 (Christmas Candy): glossy 3D red-white-gold candy cane stripes + sugar sparkle
        float stripeWave = sin((p.x * 38.0 + p.y * 38.0) - uTime * 1.4);
        float stripe = smoothstep(-0.16, 0.16, stripeWave);
        vec3 candyBase = mix(vec3(0.94, 0.12, 0.25), vec3(1.0, 0.98, 0.93), stripe);
        float candyCyl = smoothstep(0.35, 0.85, paint.a) * 0.22;
        vec3 candyCol = mix(vec3(1.0, 0.82, 0.34), candyBase + candyCyl, smoothstep(0.18, 0.48, paint.a)) + vec3(0.6, 0.5, 0.25) * starA;

        vec3 magicColor =
          frostCol * wFrost +
          goldCol * wGold +
          sakuraCol * wSakura +
          auroraCol * wAurora +
          candyCol * wCandy;

        float luma = dot(clearView, vec3(0.2126, 0.7152, 0.0722));
        float rim = smoothstep(0.10, 0.32, strokeMask) *
                    (1.0 - smoothstep(0.57, 0.87, strokeMask));
        float sheen = smoothstep(0.49, 0.67, strokeMask) *
                      (1.0 - smoothstep(0.78, 0.97, strokeMask));
        float waterline = uWritingStrength * smoothstep(0.045, 0.34, uWater);
        float lightBg = smoothstep(0.29, 0.72, luma);
        vec3 edgeColor = mix(vec3(0.92, 0.97, 1.0), vec3(0.38, 0.50, 0.62), lightBg);
        edgeColor = mix(edgeColor, magicColor * 0.85, coloredWeight);
        float rimAlpha = rim * waterline * mix(0.68, 0.82, lightBg);
        float sheenAlpha = sheen * waterline * (0.16 + 0.18 * lightBg);

        float core = smoothstep(0.16, 0.84, strokeMask) * waterline;
        float magicAlpha = core * coloredWeight * mix(0.84, 0.92, centerGlow);

        vec4 layer = vec4(mist * fogAlpha, fogAlpha);
        layer = mix(layer, vec4(edgeColor, 1.0), rimAlpha);
        layer = mix(layer, vec4(0.92, 0.96, 1.0, 1.0), sheenAlpha * wClear);
        layer = mix(layer, vec4(magicColor, 1.0), magicAlpha);

        // Live preview draft uses the exact selected brush color!
        vec3 draftCol = mix(vec3(0.84, 0.95, 1.0), magicColor, coloredWeight);
        layer = mix(layer, vec4(draftCol, 1.0), draftAlpha);
        gl_FragColor = vec4(layer.rgb / max(layer.a, 0.0001), layer.a);
      }`,
  });
  const shell = new THREE.Mesh(geometry, material);
  shell.matrixAutoUpdate = false;
  shell.frustumCulled = false;
  scene.add(shell);

  let heatAtGlass = 0;

  function updateSurface(surface, dt, air, humidity) {
    const saturation = smoothstep(
      dewPoint(air, humidity) - surfaceTemperature,
      0,
      4.4,
    );
    surface.drying = saturation === 0;
    const duration = saturation > surface.amount ? 2.35 : 3.65;
    surface.amount = lerp(
      surface.amount,
      saturation,
      1 - Math.exp(-dt / duration),
    );
    // A dry pane starts with a clean mask the next time it fogs up.
    if (surface.drying && !surface.hasMist && surface.writing.hasMarks)
      surface.writing.clear();
    else surface.writing.update(dt);
  }

  return {
    draft,
    setDrafting(value) {
      drafting = value;
    },
    temperatures: { inside: normalInside, outside: normalOutside },
    surface(fromInside) {
      return fromInside ? inside : outside;
    },
    setCold(value) {
      cold = value;
    },
    forceInnerFog(amount = 0.94) {
      cold = true;
      outsideTemperature = coldOutside;
      insideTemperature = normalInside;
      surfaceTemperature = lerp(coldOutside, normalInside, 0.45);
      outside.amount = 0;
      outside.drying = false;
      outside.writing.clear();
      inside.amount = amount;
      inside.drying = false;
      this.temperatures.inside = insideTemperature;
      this.temperatures.outside = outsideTemperature;
    },
    reset() {
      for (const surface of [inside, outside]) {
        surface.amount = 0;
        surface.drying = false;
        surface.writing.clear();
        surface.writing.setEditing(false);
      }
      heatAtGlass = 0;
      insideTemperature = normalInside;
      outsideTemperature = normalOutside;
      surfaceTemperature = lerp(normalOutside, normalInside, 0.55);
      cold = false;
    },
    update(dt, snowPack, snowing, heat, snowAmount = 1.0) {
      const outsideTarget = cold ? coldOutside : normalOutside;
      outsideTemperature = lerp(
        outsideTemperature,
        outsideTarget,
        1 - Math.exp(-dt / 1.65),
      );
      const amt = Math.max(0.2, Math.min(2.0, Number(snowAmount) || 1.0));
      // Heavier snow lowers the minimum reachable temperature AND cools the globe air faster!
      const snowPackCooling =
        smoothstep(snowPack, 0.04, 0.8) * (15 + amt * 11);
      const activeSnowCooling = snowing ? 2.2 + amt * 9.8 : 0.0;
      const insideTarget =
        normalInside -
        snowPackCooling -
        activeSnowCooling +
        heat * 14 +
        (outsideTemperature - normalOutside) * 0.18;
      const coolTau = snowing ? Math.max(1.05, 3.4 / (0.55 + amt * 0.85)) : 3.2;
      insideTemperature = lerp(
        insideTemperature,
        insideTarget,
        1 - Math.exp(-dt / (heat > 0.1 ? 2.1 : coolTau)),
      );
      const glassTarget = lerp(outsideTemperature, insideTemperature, 0.55);
      surfaceTemperature = lerp(
        surfaceTemperature,
        glassTarget,
        1 - Math.exp(-dt / 1.85),
      );
      this.temperatures.inside = insideTemperature;
      this.temperatures.outside = outsideTemperature;
      heatAtGlass = heat;
      updateSurface(outside, dt, outsideTemperature, 0.56);
      updateSurface(inside, dt, insideTemperature, 0.84);
      material.uniforms.uTime.value += dt;
    },
    resize(width, height) {
      if (source && sourceSize.x === width && sourceSize.y === height) return;
      source?.dispose();
      sourceSize.set(width, height);
      source = new THREE.DataTexture(null, width, height, THREE.RGBAFormat);
      source.minFilter = source.magFilter = THREE.LinearFilter;
      source.needsUpdate = true;
      material.uniforms.uScene.value = source;
    },
    render(renderer, camera, glass, fromInside) {
      const side = fromInside ? THREE.BackSide : THREE.FrontSide;
      if (material.side !== side) {
        material.side = side;
        material.needsUpdate = true;
      }
      let calls = 0;
      let triangles = 0;
      // Render the far surface first so each film and its handwriting is
      // seen through the nearer glass surface.
      for (const surface of fromInside
        ? [outside, inside]
        : [inside, outside]) {
        if (!surface.hasMist) continue;
        const interior = surface === inside;
        material.uniforms.uWater.value = surface.amount;
        material.uniforms.uInterior.value = Number(interior);
        material.uniforms.uWarmth.value = interior
          ? heatAtGlass * 0.39
          : heatAtGlass;
        const showDraft = interior && drafting && !fromInside;
        const writing = showDraft ? draft : surface.writing;
        material.uniforms.uDraft.value = Number(showDraft);
        material.uniforms.uWriting.value = writing.texture;
        material.uniforms.uWritingStrength.value = writing.strength.value;
        shell.matrix
          .copy(glass.matrixWorld)
          .scale(shellScale.setScalar(interior ? 0.9988 : 1.0012));
        shell.matrixWorldNeedsUpdate = true;
        renderer.copyFramebufferToTexture(sourceOrigin, source);
        renderer.render(scene, camera);
        calls += renderer.info.render.calls;
        triangles += renderer.info.render.triangles;
      }
      return { calls, triangles };
    },
  };
}
