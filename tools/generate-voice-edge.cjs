/* node tools/generate-voice-edge.cjs : voix des méga défis (leçons, fiches des animaux, chantiers)
   avec la synthèse Microsoft Edge, sans Python. Même résultat que `generate-voice.py --mega-edge`.
   Prérequis (une fois, dans un dossier de travail hors du jeu) :
     npm install msedge-tts@2.1.1 ffmpeg-static@5.3.0
   puis : NODE_PATH=<dossier>/node_modules node tools/generate-voice-edge.cjs
   Seules les répliques nouvelles ou modifiées sont générées. */
const fs = require("node:fs");
const os = require("node:os");
const path = require("node:path");
const { execFileSync } = require("node:child_process");
const { MsEdgeTTS, OUTPUT_FORMAT } = require("msedge-tts");
const ffmpeg = require("ffmpeg-static");

const root = path.resolve(__dirname, "..");
const audio = path.join(root, "media", "audio");
const lines = JSON.parse(fs.readFileSync(path.join(audio, "voice-lines.json"), "utf8"));
const manifestPath = path.join(audio, "generated.json");
const generated = fs.existsSync(manifestPath) ? JSON.parse(fs.readFileSync(manifestPath, "utf8")) : {};

const UNITS = { km: "kilomètres", cm: "centimètres", m: "mètres", kg: "kilogrammes", g: "grammes", mL: "millilitres", cL: "centilitres", L: "litres", h: "heures", min: "minutes", s: "secondes" };
// limite de mot Unicode : le \b de JavaScript ignore les lettres accentuées (« 5 mètres »), celui de Python non
const pronounce = (t) => t.replace(/(?<=\d)\s*(km|cm|kg|mL|cL|min|m|g|L|h|s)(?![\p{L}\p{N}_])/gu, (_, u) => " " + UNITS[u]).replace(/\+/g, " plus ").replace(/=/g, " égale ");
const xml = (t) => t.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
const signed = (n, unit) => (n >= 0 ? "+" : "") + n + unit;

const mega = lines.filter((l) => l.engine === "edge");
if (!mega.length || mega.some((l) => !/^mega_(lesson|animal|habitat)_[a-z0-9_-]+$/.test(l.key))) {
  console.error("Réexporte le catalogue des méga défis avec tools/export-voice.cjs.");
  process.exit(1);
}
const entryOf = (l) => {
  const e = { text: l.text, speaker: l.speaker, engine: l.engine, voice: l.voice, rate: l.rate, pitch: l.pitch };
  const speech = pronounce(l.text);
  if (speech !== l.text) e.pronunciation = speech;
  return e;
};
const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);
const todo = mega.filter((l) => {
  const f = path.join(audio, l.key + ".mp3");
  return !(same(generated[l.key], entryOf(l)) && fs.existsSync(f) && fs.statSync(f).size > 1000);
});
console.log(todo.length + " réplique(s) à générer sur " + mega.length + ".");

const work = fs.mkdtempSync(path.join(os.tmpdir(), "maths-aventure-voix-"));
const created = [], errors = [];
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function render(l) {
  const e = entryOf(l), target = path.join(audio, l.key + ".mp3"), raw = path.join(work, l.key + ".raw.mp3"), partial = target.replace(/\.mp3$/, ".part");
  for (let attempt = 0; attempt < 3; attempt++) {
    const tts = new MsEdgeTTS();
    try {
      await tts.setMetadata(e.voice, OUTPUT_FORMAT.AUDIO_24KHZ_48KBITRATE_MONO_MP3);
      const { audioStream } = tts.toStream(xml(e.pronunciation || e.text), { rate: signed(e.rate, "%"), pitch: signed(e.pitch, "Hz") });
      const chunks = [];
      await new Promise((ok, ko) => {
        const t = setTimeout(() => ko(new Error("délai dépassé")), 30000);
        audioStream.on("data", (c) => chunks.push(c));
        audioStream.on("end", () => { clearTimeout(t); ok(); });
        audioStream.on("error", (err) => { clearTimeout(t); ko(err); });
      });
      fs.writeFileSync(raw, Buffer.concat(chunks));
      if (fs.statSync(raw).size <= 1000) throw new Error("audio vide");
      execFileSync(ffmpeg, ["-hide_banner", "-loglevel", "error", "-nostdin", "-y", "-i", raw, "-af", "loudnorm=I=-18:TP=-2:LRA=7", "-ar", "24000", "-c:a", "libmp3lame", "-b:a", "48k", "-f", "mp3", partial]);
      if (fs.statSync(partial).size <= 1000) throw new Error("audio vide");
      fs.renameSync(partial, target);
      generated[l.key] = e;
      created.push(l.key);
      if (created.length % 16 === 0) console.log(created.length + " répliques créées.");
      return;
    } catch (err) {
      if (attempt === 2) { errors.push(l.key); console.log("Échec", l.key, err.message); }
      else await sleep(1000 * 2 ** attempt);
    } finally {
      try { tts.close(); } catch (err) {}
      fs.rmSync(partial, { force: true }); fs.rmSync(raw, { force: true });
    }
  }
}

function writeManifest() {
  // « length » (voix Piper) est un nombre à virgule côté Python : on garde son écriture (1.0)
  fs.writeFileSync(manifestPath, JSON.stringify(generated, null, 2).replace(/("length": \d+)(,?)$/gm, "$1.0$2") + "\n");
  // le jeu charge le même catalogue en script classique, y compris en file://
  const index = {};
  for (const [k, e] of Object.entries(generated)) index[k] = e && typeof e === "object" ? { text: e.text, speaker: e.speaker } : e;
  fs.writeFileSync(path.join(root, "js", "recorded-audio.js"),
    "// Voix françaises pré-générées. Généré par tools/generate-voice.py.\nwindow.GAME_CONFIG.audio.recordedManifest = " + JSON.stringify(index, null, 2) + ";\n");
}

(async () => {
  const queue = todo.slice();
  try {
    await Promise.all(Array.from({ length: 4 }, async () => { while (queue.length) await render(queue.shift()); }));
  } finally {
    writeManifest();
    fs.rmSync(work, { recursive: true, force: true });
  }
  console.log(created.length + " fichiers créés, " + Object.keys(generated).length + " fichiers disponibles.");
  if (errors.length) { console.error(errors.length + " réplique(s) à réessayer."); process.exit(1); }
})();
