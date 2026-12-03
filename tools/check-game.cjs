/* Vérifications dans un vrai Chrome, en file://. Aucun paquet npm requis.
   node tools/check-game.cjs [chemin de chrome.exe]
   Captures dans le dossier temporaire affiché en fin de contrôle. */
const fs = require("node:fs");
const os = require("node:os");
const path = require("node:path");
const { pathToFileURL } = require("node:url");
const { spawn } = require("node:child_process");
const assert = require("node:assert/strict");
const root = path.resolve(__dirname, "..");
const temp = fs.mkdtempSync(path.join(os.tmpdir(), "maths-aventure-check-"));
const chrome = process.argv[2] || "C:/Program Files/Google/Chrome/Application/chrome.exe";
const browser = spawn(chrome, ["--headless=new", "--remote-debugging-port=0", "--no-first-run", "--no-default-browser-check", "--disable-extensions", "--disable-background-networking", "--autoplay-policy=no-user-gesture-required", "--user-data-dir=" + temp, "about:blank"], { windowsHide: true, stdio: "ignore" });
const delay = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
let socket;
async function main() {
  const portFile = path.join(temp, "DevToolsActivePort");
  for (let i = 0; !fs.existsSync(portFile) && i < 100; i++) await delay(100);
  if (!fs.existsSync(portFile)) throw new Error("Chrome n'a pas ouvert son port de contrôle.");
  const port = fs.readFileSync(portFile, "utf8").split("\n")[0];
  const tabs = await (await fetch(`http://127.0.0.1:${port}/json/list`)).json();
  socket = new WebSocket(tabs.find((tab) => tab.type === "page").webSocketDebuggerUrl);
  const browserClosed = () => new Error("Chrome a fermé la connexion de contrôle.");
  await new Promise((resolve, reject) => {
    socket.onopen = resolve;
    socket.onerror = () => reject(browserClosed());
    socket.onclose = () => reject(browserClosed());
  });
  let id = 0;
  const pending = new Map(), errors = [];
  socket.onclose = () => {
    for (const task of pending.values()) task.reject(browserClosed());
    pending.clear();
  };
  socket.onmessage = (event) => {
    const message = JSON.parse(event.data);
    if (message.id) { const task = pending.get(message.id); pending.delete(message.id); message.error ? task.reject(new Error(JSON.stringify(message.error))) : task.resolve(message.result); }
    if (message.method === "Runtime.exceptionThrown") errors.push(message.params.exceptionDetails);
  };
  const cdp = (method, params = {}) => new Promise((resolve, reject) => {
    if (socket.readyState !== WebSocket.OPEN) return reject(browserClosed());
    pending.set(++id, { resolve, reject });
    socket.send(JSON.stringify({ id, method, params }));
  });
  const evaluate = async (expression) => {
    const r = await cdp("Runtime.evaluate", { expression, returnByValue: true, awaitPromise: true });
    if (r.exceptionDetails) throw new Error(JSON.stringify(r.exceptionDetails));
    return r.result.value;
  };
  const until = async (expression, timeout = 15000) => {
    const end = Date.now() + timeout;
    while (Date.now() < end) { if (await evaluate(expression)) return; await delay(70); }
    throw new Error("Délai dépassé : " + expression);
  };
  const click = (selector) => evaluate(`document.querySelector(${JSON.stringify(selector)}).click()`);
  const capture = async (name, width, height) => {
    await cdp("Emulation.setDeviceMetricsOverride", { width, height, deviceScaleFactor: 1, mobile: width < 800 });
    await delay(600);
    const r = await cdp("Page.captureScreenshot", { format: "png", captureBeyondViewport: true });
    fs.writeFileSync(path.join(temp, name + ".png"), Buffer.from(r.data, "base64"));
    assert.equal(await evaluate("document.documentElement.scrollWidth <= innerWidth"), true, "Débordement horizontal à " + width);
  };
  await cdp("Runtime.enable");
  await cdp("Page.enable");
  // Écran « Qui es-tu ? » : un joueur de test, qui reprend la sauvegarde du navigateur si elle existe.
  const login = async () => { await until('!!document.querySelector(".screen.login")'); await evaluate('Players.quickStart("Test")'); };
  await cdp("Page.navigate", { url: pathToFileURL(path.join(root, "index.html")).href });
  await login();
  await until('!!document.querySelector(".flame-demo")');
  await evaluate("GameAudio.setMuted(true)");
  await click('[data-act="flame-demo"]');
  await capture("mode-picker", 1280, 860);
  await capture("mode-picker-mobile", 390, 844);
  assert.equal(await evaluate('document.querySelectorAll("[data-flame-mode]").length'), 2);
  await click('[data-act="flame-first-steps"]');
  assert.equal(await evaluate('document.querySelectorAll(".tier-btn:not(:disabled)").length'), 3);
  await click('[data-t="0"]');
  await until('!!document.querySelector(".apple-workshop")');
  await capture("desktop", 1280, 860);
  await capture("mobile", 390, 844);
  await capture("mobile-small", 320, 740);
  await capture("tablet", 820, 1180);
  const answer = () => evaluate('document.querySelector("#prompt").textContent.match(/\\d+/g).slice(0,2).reduce((sum,n)=>sum+Number(n),0)');
  const correct = async () => {
    const n = await answer();
    if (await evaluate('!!document.querySelector("#display")')) {
      for (const digit of String(n)) await click(`[data-k="${digit}"]`);
      await click('[data-k="ok"]');
    } else await click(`[data-v="${n}"]`);
  };
  await click('[data-act="flame-help"]');
  await until('!!document.querySelector(".count-finished")');
  assert.equal(await evaluate('document.querySelector(".apple-caption").textContent'), await evaluate('document.querySelector("#prompt").textContent.replace("?",String(' + await answer() + ')) + " pommes !"'));
  console.log("OK comptage animé : chaque pomme et résultat.");
  const before = await evaluate('document.querySelector("#prompt").textContent');
  await evaluate(`Array.from(document.querySelectorAll('.choice')).find(b=>Number(b.dataset.v)!==${await answer()}).click()`);
  await until('!!document.querySelector(".apple-workshop.counting")');
  await correct();
  await until('document.querySelector("#prompt").textContent !== ' + JSON.stringify(before));
  assert.equal(await evaluate('!!document.querySelector(".counting")'), false);
  console.log("OK erreur : aide interrompue proprement par une bonne réponse.");
  for (let tier = 0; tier < 3; tier++) {
    const goal = tier === 2 ? 8 : 6;
    for (let i = tier === 0 ? 1 : 0; i < goal; i++) {
      const old = await evaluate('document.querySelector("#prompt").textContent');
      await correct();
      if (i + 1 < goal) await until('document.querySelector("#prompt").textContent !== ' + JSON.stringify(old));
    }
    await until('!!document.querySelector(".reward-card")');
    assert.equal(await evaluate('!!document.querySelector(".reward-media .form-' + tier + '")'), true);
    assert.equal(await evaluate('!!JSON.parse(localStorage.getItem(GAME_CONFIG.storageKey)||"{}").cp?.done?.["cp-additions"]'), false, "La démo ne débloque pas la progression.");
    if (tier === 2) { await delay(2200); await capture("reward-expert", 1280, 860); }
    console.log("OK difficulté " + tier + ", éclosion, transformation, sauvegarde intacte.");
    if (tier < 2) {
      await click('[data-act="harder"]');
      if (tier === 1) {
        assert.equal(await evaluate('!!document.querySelector(".apple-workshop")'), false, "Expert : pas d'aide visible avant demande.");
        await click('[data-act="flame-help"]');
        await until('!!document.querySelector(".counting")');
        await click('[data-act="map"]');
        await click('[data-act="home"]');
        await click('[data-act="flame-demo"]');
        await click('[data-act="flame-first-steps"]');
        await click('[data-t="2"]');
        await delay(800);
        assert.equal(await evaluate('!!document.querySelector(".counting")'), false);
        console.log("OK navigation pendant l'aide : aucune ancienne séquence ne reprend.");
      }
    }
  }
  // Le parcours normal enregistre le niveau, la démo conserve les anciennes sauvegardes.
  await evaluate('localStorage.setItem(GAME_CONFIG.storageKey, JSON.stringify({cp:{done:{"cp-compter":true,"cp-comparer":true,"cp-droite":true},tiers:{}}}))');
  await cdp("Page.reload");
  await login();
  await until('!!document.querySelector(".world-card")');
  await evaluate("GameAudio.setMuted(true)");
  await click('[data-p="cp"]');
  const additions = await evaluate('GAME_CONFIG.profiles.find(p => p.id === "cp").levels.findIndex(l => l.id === "cp-additions")');
  await click('[data-l="' + additions + '"]');
  await click('[data-t="0"]');
  for (let i = 0; i < 6; i++) {
    const old = await evaluate('document.querySelector("#prompt").textContent');
    await correct();
    if (i < 5) await until('document.querySelector("#prompt").textContent !== ' + JSON.stringify(old));
  }
  await until('!!document.querySelector(".reward-card")');
  assert.equal(await evaluate('JSON.parse(localStorage.getItem(GAME_CONFIG.storageKey)).cp.tiers["cp-additions"]'), 1);
  await click('[data-act="album"]');
  assert.equal(await evaluate('!!document.querySelector(".card-rw .dragon")'), true);
  console.log("OK parcours normal, ancienne sauvegarde, album et étoile enregistrée.");
  // Une étape inchangée garde son interface et ses exercices.
  await click('[data-act="map"]');
  await click('[data-l="0"]');
  await click('[data-t="0"]');
  assert.equal(await evaluate('!!document.querySelector(".count-grid") && !document.querySelector(".flame-scene")'), true);
  assert.equal(errors.length, 0, JSON.stringify(errors));
  console.log("OK autre niveau : aucune régression ni exception JavaScript.");
  // Tous les fichiers doivent être lisibles ; on mesure une vraie lecture et son arrêt.
  const media = await evaluate(`(async()=>{
    const keys=Object.keys(GAME_CONFIG.audio.recordedManifest), failures=[];
    for(let i=0;i<keys.length;i+=8) await Promise.all(keys.slice(i,i+8).map(key=>new Promise(resolve=>{
      const a=new Audio('media/audio/'+key+'.mp3');
      const done=ok=>{clearTimeout(timer);if(!ok)failures.push(key);a.removeAttribute('src');a.load();resolve();};
      const timer=setTimeout(()=>done(false),5000);
      a.onloadedmetadata=()=>{a.onloadedmetadata=a.onerror=null;done(a.duration>0);};
      a.onerror=()=>{a.onloadedmetadata=a.onerror=null;done(false);};a.load();
    })));
    return {count:keys.length,failures};
  })()`);
  assert.equal(media.count, JSON.parse(fs.readFileSync(path.join(root, "media/audio/voice-lines.json"), "utf8")).length);
  assert.deepEqual(media.failures, []);
  await evaluate(`window.played=[];window.NativeAudio=window.Audio;window.Audio=function(url){played.push(url);return new NativeAudio(url)};GameAudio.setMuted(false);`);
  const duration = await evaluate(`(async()=>{const t=performance.now();await GameAudio.speak(FlameAdventure.lines.intro);return performance.now()-t})()`);
  assert.ok(duration > 1000, "La réplique a été lue jusqu'au bout.");
  assert.equal(await evaluate('played[0]'), 'media/audio/flame_intro.mp3');
  const cancel = await evaluate(`(async()=>{played.length=0;const t=performance.now();const p=GameAudio.speak([FlameAdventure.lines.intro,FlameAdventure.lines.peek]);setTimeout(()=>GameAudio.stop(),120);await p;return {elapsed:performance.now()-t,files:played.slice()}})()`);
  assert.ok(cancel.elapsed < 1000);
  assert.deepEqual(cancel.files, ['media/audio/flame_intro.mp3']);
  console.log("OK " + media.count + " MP3 lisibles, lecture complète et annulation sans réplique fantôme.");
  await cdp("Emulation.setEmulatedMedia", { features: [{ name: "prefers-reduced-motion", value: "reduce" }] });
  await evaluate("GameAudio.setMuted(true)");
  await click('[data-act="map"]');
  await click('[data-act="home"]');
  await click('[data-act="flame-demo"]');
  await click('[data-act="flame-first-steps"]');
  await click('[data-t="0"]');
  assert.ok(await evaluate('parseFloat(getComputedStyle(document.querySelector(".dragon-body")).animationDuration) <= .01'));
  await capture("reduced-motion", 390, 844);
  assert.equal(errors.length, 0, JSON.stringify(errors));
  console.log("OK préférence de réduction des animations.");
  await click('[data-act="map"]');
  await click('[data-act="home"]');
  await click('[data-act="flame-demo"]');
  const initialCP = await evaluate('localStorage.getItem(GAME_CONFIG.storageKey)');
  for (const mode of ["cpplus", "ce2"]) {
    await click('[data-flame-mode="' + mode + '"]');
    await click('[data-l="0"]');
    assert.equal(await evaluate('document.querySelectorAll(".tier-btn:not(:disabled)").length'), 1, "Progression indépendante du nouveau mode.");
    await click('[data-t="0"]');
    const seen = new Set();
    for (let tier = 0; tier < 3; tier++) {
      const goal = tier === 2 ? 8 : 6;
      for (let i = 0; i < goal; i++) {
        const prompt = await evaluate('document.querySelector("#prompt").textContent');
        const exercise = await evaluate(`FlameAdventure.modeBanks.${mode}[${tier}].find(ex=>ex.prompt===${JSON.stringify(prompt)})`);
        assert.ok(exercise, prompt);
        seen.add(exercise.kind);
        if (i === 0) {
          await click('[data-act="flame-help"]');
          await until('!!document.querySelector(".calculation-workshop.explained")');
          assert.equal(await evaluate('document.querySelectorAll(".math-apple").length'), 0);
          if (tier === 2) await capture(mode + "-expert-help", 390, 844);
          else if (tier === 0) await capture(mode + "-desktop-help", 1280, 860);
        }
        if (await evaluate('!!document.querySelector("#display")')) {
          for (const digit of String(exercise.answer)) await click('[data-k="' + digit + '"]');
          await click('[data-k="ok"]');
        } else await click('[data-v="' + exercise.answer + '"]');
        if (i + 1 < goal) await until('document.querySelector("#prompt").textContent !== ' + JSON.stringify(prompt));
      }
      await until('!!document.querySelector(".reward-card")');
      assert.equal(await evaluate(`JSON.parse(localStorage.getItem(GAME_CONFIG.storageKey))['flame-${mode}'].tiers['flame-${mode}-calculs']`), tier + 1);
      if (tier < 2) await click('[data-act="harder"]');
    }
    assert.ok(seen.has("addition") && seen.has("subtraction"));
    if (mode === "cpplus") assert.ok(seen.has("complement"));
    else assert.ok(seen.has("multiplication") && seen.has("division") && seen.has("twoSteps"));
    const state = await evaluate('JSON.parse(localStorage.getItem(GAME_CONFIG.storageKey))');
    assert.deepEqual(state.cp, JSON.parse(initialCP).cp, "La progression CP historique reste identique.");
    await click('[data-act="map"]');
    await click('[data-act="home"]');
    await click('[data-act="flame-demo"]');
    const stars = await evaluate(`document.querySelector('[data-flame-mode="${mode}"] small').textContent`);
    const maxStars = await evaluate(`GAME_CONFIG.flameModes.find(p => p.mode === ${JSON.stringify(mode)}).levels.reduce((sum, level) => sum + level.tiers.length, 0)`);
    assert.ok(stars.includes("3 / " + maxStars));
    console.log("OK mode " + mode + " : trois difficultés, familles variées, aide adaptée et sauvegarde indépendante.");
  }
  await cdp("Page.reload");
  await login();
  await until('!!document.querySelector(".flame-demo")');
  await evaluate("GameAudio.setMuted(true)");
  await click('[data-act="flame-demo"]');
  await click('[data-flame-mode="ce2"]');
  await click('[data-l="0"]');
  assert.equal(await evaluate('document.querySelectorAll(".tier-btn:not(:disabled)").length'), 3);
  assert.equal(errors.length, 0, JSON.stringify(errors));
  console.log("OK les modes et leurs étoiles sont conservés après rechargement.");

  await click('[data-act="home"]');
  await click('[data-act="songs"]');
  await evaluate("GameAudio.setMuted(false)");
  const firstSong = '.song-card[data-singer="flammeche"]';
  const secondSong = '.song-card[data-singer="loutre"]';
  const songAudio = (card) => 'document.querySelector(' + JSON.stringify(card + " audio") + ')';
  assert.equal(await evaluate('[...document.querySelectorAll(".song-card audio")].every(a => a.paused)'), true);
  await click(firstSong + " .song-play");
  await until(songAudio(firstSong) + ".currentTime > .1");
  await evaluate(songAudio(firstSong) + ".currentTime = MATH_SONGS[0].cues[3][0] + .1");
  await until('document.querySelector(".song-playing .song-cue strong").textContent === "1 + 9 = 10"');
  await capture("chansons-desktop", 1280, 860);
  await capture("chansons-mobile", 320, 740);
  await click(secondSong + " .song-play");
  await until(songAudio(secondSong) + ".currentTime > .1");
  assert.equal(await evaluate(songAudio(firstSong) + ".paused"), true);
  await evaluate("GameAudio.setMuted(true)");
  assert.equal(await evaluate(songAudio(secondSong) + ".paused"), true);
  await click(secondSong + " .song-play");
  assert.equal(await evaluate(songAudio(secondSong) + ".paused"), true);
  await evaluate("GameAudio.setMuted(false)");
  await click(secondSong + " .song-play");
  await until("!" + songAudio(secondSong) + ".paused");
  await evaluate("window.lastSong = " + songAudio(secondSong));
  await click('[data-act="home"]');
  assert.equal(await evaluate("lastSong.paused"), true);
  assert.equal(errors.length, 0, JSON.stringify(errors));
  console.log("OK chansons : lecture à la demande, paroles synchronisées, pause, sourdine et retour à l’accueil.");
  console.log("CAPTURES " + temp);
}
main().catch((error) => { console.error(error); process.exitCode = 1; }).finally(() => { if (socket) socket.close(); browser.kill(); });
