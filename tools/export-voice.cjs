/* node tools/export-voice.cjs : catalogue exact des répliques enregistrées. */
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");
const root = path.resolve(__dirname, "..");
const sandbox = { window: { EXERCISE_TYPES: {}, addEventListener() {} } };
vm.createContext(sandbox);
for (const file of ["config.js", "adventure.js", "flame-modes.js", "companions.js"]) vm.runInContext(fs.readFileSync(path.join(root, "js", file), "utf8"), sandbox);
const { FlameAdventure: A, GAME_CONFIG: config } = sandbox.window;
const forSpeaker = (line, speaker) => ({ key: line.key, text: line.text, mood: line.mood, speaker });
const lines = Object.values(A.lines).flat().map((line) => forSpeaker(line, "flammeche"));
for (let a = 1; a < 20; a++) for (let b = 1; a + b <= 20; b++) {
  if (a + b > 10 && (a < 2 || b < 2)) continue;
  lines.push({ key: `add_${a}_${b}`, text: `Combien font ${a} plus ${b} ?`, mood: "instruction" });
}
for (let n = 1; n <= 20; n++) lines.push(forSpeaker({ key: `flame_number_${n}`, text: String(n), mood: "gentle" }, "flammeche"));
lines.push({ key: "name_dragon", text: "Flammèche le dragon", mood: "wonder" });
lines.push({ key: "tiers_cp-additions", text: "Petites additions. Choisis ta difficulté !", mood: "wonder" });
lines.push(...Object.values(A.modeLines).flat().map((line) => forSpeaker(line, "flammeche")));
// Les autres compagnons (Comète, Plouf, Brindille…) : répliques, présentations et noms.
for (const c of Object.values(A.companions)) {
  const dialogue = c.greeting ? [c.greeting] : [];
  if (c.id !== "flammeche") {
    dialogue.push(...Object.values(c.lines).flat(), ...Object.values(c.modeLines || {}).flat());
    lines.push({ key: "name_" + c.rewardId, text: c.fullName, mood: "wonder" });
  }
  lines.push(...dialogue.map((line) => forSpeaker(line, c.id)));
  for (const [kind, quips] of Object.entries(config.texts.quips?.[c.id] || {})) {
    quips.forEach((text, i) => lines.push(forSpeaker({
      key: "quip_" + c.id + "_" + kind + "_" + i, text, mood: kind === "retry" ? "gentle" : "praise"
    }, c.id)));
  }
}
for (const p of config.flameModes) {
  lines.push({ key: "tiers_" + p.levels[0].id, text: p.levels[0].title + ". Choisis ta difficulté !", mood: "wonder" });
}
for (const bank of Object.values(A.modeBanks).flat()) for (const ex of bank) {
  lines.push({ key: ex.audioKey, text: ex.speech, mood: "instruction" });
  lines.push({ key: ex.helpAudioKey, text: ex.hint, mood: "gentle" });
}
const audioDir = path.join(root, "media", "audio");
fs.mkdirSync(audioDir, { recursive: true });
fs.writeFileSync(path.join(audioDir, "voice-lines.json"), JSON.stringify(lines, null, 2) + "\n");
console.log(`${lines.length} répliques exportées.`);
