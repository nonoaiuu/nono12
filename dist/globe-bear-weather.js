const { smoothstep } = THREE.MathUtils;

// Small movements use the same grounded steering as the writing walk.
export function createBearWeather(floor) {
  let snowAge = Infinity;
  let dustAge = Infinity;
  let cluster = "";
  let coldFor = 0;
  const dusted = new Set();
  const huddleStands = [
    { x: -0.3, z: 1.6, yaw: 0.31, tracing: true },
    { x: 0.3, z: 1.6, yaw: -0.31, tracing: true },
  ];
  const fireStands = [
    { x: -0.52, z: 1.1, yaw: 0.65, tracing: true },
    { x: 0.52, z: 1.1, yaw: -0.65, tracing: true },
  ];

  function reset() {
    snowAge = dustAge = Infinity;
    coldFor = 0;
    cluster = "";
    dusted.clear();
  }

  function snow(next, bears) {
    if (next) {
      snowAge = 0;
      dustAge = Infinity;
    } else {
      snowAge = Infinity;
      dustAge = 0;
      dusted.clear();
      for (const bear of bears)
        if (bear.coat.value > 0.12) dusted.add(bear.kind);
    }
  }

  function update(
    dt,
    bears,
    { stable, snowing, burning, heat, temperature, writing },
  ) {
    snowAge += dt;
    dustAge += dt;
    const noticeSnow = snowing && snowAge < 3.15;
    const chilly =
      !burning && temperature < (cluster === "huddle" ? 15.5 : 14.0);
    coldFor = chilly && stable ? coldFor + dt : 0;
    const together = !writing && stable && bears.length === 2;
    if (together && burning) cluster = "fire";
    else if (together && chilly && coldFor > 0.7 && !noticeSnow)
      cluster = "huddle";
    else cluster = "";

    for (const bear of bears) {
      const i = bear.kind === "bubu" ? 0 : 1;
      const partner = bears.find((other) => other !== bear);
      const stand =
        cluster === "huddle"
          ? huddleStands[i]
          : cluster === "fire"
            ? fireStands[i]
            : null;
      bear.weatherStand = stand;
      const { position, velocity } = bear.body;
      const standing =
        smoothstep(bear.up.y, 0.9, 0.99) *
        (1 - smoothstep(Math.hypot(velocity.x, velocity.z), 0.02, 0.14));
      const close = partner
        ? Math.hypot(
            position.x - partner.body.position.x,
            position.z - partner.body.position.z,
          )
        : 1;
      const neighbors = 1 - smoothstep(close, 0.54, 0.71);
      const time = snowAge - i * 0.23;
      const brushTime = dustAge - i * 0.45;
      const pulse = (t, start, peak, end) =>
        smoothstep(t, start, peak) * (1 - smoothstep(t, peak, end));
      const state = (bear.weatherPose ??= {});
      const animate = stable && !writing ? standing : 0;
      state.up = animate * pulse(time, 0.08, 0.77, 2.18);
      state.catch = animate * pulse(time, 1.02 + i * 0.12, 1.74, 3.02);
      state.scan = state.up ? state.up * Math.sin(time * 2.4) : 0;
      state.dust = dusted.has(bear.kind)
        ? animate * pulse(brushTime, 0.18, 0.82, 1.95)
        : 0;
      state.cold = animate * (burning ? 0 : 1 - smoothstep(temperature, 9, 15));
      state.huddle = cluster === "huddle" ? state.cold * neighbors : 0;
      state.nearFire = cluster === "fire" ? animate * heat : 0;
      state.peer = i ? -1 : 1;
      // An earlier snow or warmth animation yields when the bear is lifted.
      if (position.y < floor + bear.h * 0.29) state.huddle = 0;
    }
  }

  return {
    snow,
    update,
    reset,
    get cluster() {
      return cluster;
    },
  };
}
