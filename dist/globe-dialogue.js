import { copy } from "./globe-copy.js";

export const lines = Object.fromEntries(
  [
    // 🐻 布布篇
    ["bubu_hello", "bubu", "wave"],
    ["bubu_hug", "bubu", "bow"],
    ["snow_on", "bubu", "catch"],
    ["snow_blizzard", "bubu", "catch"],
    ["tree_cascade", "bubu", "wave"],
    ["gift_hat", "bubu", "present"],
    ["fire_on", "bubu", "warm"],
    ["outside_warm", "bubu", "warm"],
    ["writing_bubu", "bubu", ""],
    ["outer_fog_write", "bubu", "wonder"],
    ["spin_on", "bubu", "wave"],
    ["projector_on", "bubu", "wonder"],
    ["projector_loop", "bubu", "present"],
    ["theme_wood", "bubu", "bow"],
    ["theme_xmas", "bubu", "wave"],
    ["snowball", "bubu", ""],

    // 🐼 一二篇
    ["yier_hello", "yier", "listen"],
    ["yier_wish", "yier", "present"],
    ["snow_off", "yier", "listen"],
    ["roof_slide", "yier", "wonder"],
    ["gift_cane", "yier", "present"],
    ["house_home", "yier", "listen"],
    ["fire_off", "yier", "listen"],
    ["outside_cold", "yier", "listen"],
    ["writing_start", "yier", ""],
    ["writing_yier", "yier", ""],
    ["view_bear", "yier", "wave"],
    ["projector_mode", "yier", "wonder"],
    ["projector_upload", "yier", "present"],
    ["theme_cake", "yier", "present"],
    ["tree_star", "yier", "wonder"],
    ["ending_cta", "yier", "wave"],
  ].map(([id, speaker, gesture]) => [
    id,
    { speaker, text: copy.dialogue[id], gesture },
  ]),
);

export const speakerNames = { bubu: "布布", yier: "一二" };

export function createDialoguePlayer() {
  const player = new Audio();
  player.preload = "none";
  player.volume = 0.85;
  let enabled = false;
  function stop() {
    player.pause();
    player.removeAttribute("src");
    player.load();
  }
  return {
    get isPlaying() {
      return !player.paused && !player.ended && player.currentTime > 0;
    },
    setEnabled(value) {
      enabled = value;
      if (!value) stop();
    },
    stop,
    play(id) {
      if (!enabled) return;
      try {
        player.pause();
        player.src = new URL(
          "./assets/voices/" + id + ".mp3",
          import.meta.url,
        ).href;
        const p = player.play();
        if (p && typeof p.catch === "function") {
          p.catch(() => {
            // Captions remain available if the browser blocks sound or a file is missing.
          });
        }
      } catch {
        // Ignore browser autoplay / media errors on mobile WebViews.
      }
    },
  };
}
