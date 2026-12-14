import { copy } from "./globe-copy.js";

export const lines = Object.fromEntries(
  [
    ["bubu_hello", "bubu", "wave"],
    ["bubu_snow", "bubu", "catch"],
    ["bubu_thanks", "bubu", "bow"],
    ["yier_hello", "yier", "listen"],
    ["yier_wish", "yier", "present"],
    ["yier_thanks", "yier", "wave"],
    ["snow_on", "bubu", "catch"],
    ["snow_off", "yier", "listen"],
    ["tree_star", "yier", "wonder"],
    ["tree_wish", "bubu", "bow"],
    ["gift_open", "bubu", "present"],
    ["gift_wish", "yier", "bow"],
    ["house_home", "yier", "listen"],
    ["fire_on", "bubu", "warm"],
    ["fire_off", "yier", "listen"],
    ["snowball", "bubu", ""],
    ["writing_start", "yier", ""],
    ["writing_bubu", "bubu", ""],
    ["writing_yier", "yier", ""],
  ].map(([id, speaker, gesture]) => [
    id,
    { speaker, text: copy.dialogue[id], gesture },
  ]),
);

export const speakerNames = { bubu: "布布", yier: "一二" };

export function createDialoguePlayer() {
  const player = new Audio();
  player.preload = "none";
  player.volume = 0.82;
  let enabled = false;
  function stop() {
    player.pause();
    player.removeAttribute("src");
    player.load();
  }
  return {
    setEnabled(value) {
      enabled = value;
      if (!value) stop();
    },
    stop,
    play(id) {
      if (!enabled) return;
      player.pause();
      player.src = new URL(
        "./assets/voices/" + id + ".wav",
        import.meta.url,
      ).href;
      player.play().catch(() => {
        // Captions remain available if the browser blocks sound or a file is missing.
      });
    },
  };
}
