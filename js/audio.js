/* =====================================================================
   AUDIO — voix off + bruitages
   GameAudio.speak("texte")  ou  GameAudio.speak([{text, key}, ...])
   Le fournisseur se choisit dans config.js (audio.provider).
   Tout échec (fichier manquant, API hors ligne) retombe sur Web Speech.
   ===================================================================== */
window.GameAudio = (function () {
  const C = window.GAME_CONFIG.audio;
  const hasTTS = typeof window !== "undefined" && "speechSynthesis" in window;
  let voice = null, token = 0, ctx = null, effectsGain = null, cancelPlayback = null, request = null;
  const blobCache = new Map();
  const missingFiles = new Set();
  let muted = false, speaking = false;

  function mixEffects() {
    if (effectsGain) effectsGain.gain.setTargetAtTime(muted ? 0 : speaking ? 0.32 : 1, ctx.currentTime, 0.025);
  }

  function announce(active, seg) {
    speaking = active;
    mixEffects();
    window.dispatchEvent(new CustomEvent("game-voice", { detail: { active, mood: seg && seg.mood, text: seg && seg.text } }));
  }

  const isNatural = (v) => /natural|online|neural/i.test(v.name);
  function pickVoice() {
    if (!hasTTS) return;
    let vs = [];
    try { vs = speechSynthesis.getVoices() || []; } catch (e) {}
    const l2 = C.lang.slice(0, 2).toLowerCase();
    const fr = vs.filter((v) => (v.lang || "").toLowerCase().startsWith(l2) &&
      (v.localService === true || (v.localService !== false && !isNatural(v))));
    voice = null;
    for (const name of C.preferredVoices || []) {
      const v = fr.find((x) => x.name.indexOf(name) !== -1);
      if (v) { voice = v; return; }
    }
    voice = fr.find((v) => v.lang.replace("_", "-").toLowerCase() === C.lang.toLowerCase()) || fr[0] || null;
  }
  /* ---- distribution des voix : chaque personnage a la sienne ----
     Dans Microsoft Edge, le navigateur fournit des voix françaises « Natural »
     (Denise, Eloise, Henri, Sylvie, Ariane…). On donne alors une voix par personnage
     (audio.cast dans config.js). Sans ces voix, on garde les MP3 enregistrés puis Web Speech. */
  const CAST = C.cast || {};
  const MOOD_REL = { instruction: [1, 1], praise: [1.05, 1.05], gentle: [0.95, 1], suspense: [0.9, 0.96], wonder: [0.98, 1.05] };
  const KEY_SPEAKER = [[/^owl_/, "chouette"], [/^otter_/, "loutre"], [/^fox_/, "renard"]];
  let castCache = {};
  const unavailableVoices = new Set();
  const voiceKey = (v) => v.voiceURI || v.name;
  function castVoice(speaker) {
    if (!hasTTS || window.navigator?.onLine === false) return null;
    if (speaker in castCache) return castCache[speaker];
    const role = CAST[speaker] || CAST.narrateur || {};
    let vs = [];
    try { vs = speechSynthesis.getVoices() || []; } catch (e) {}
    const fr = vs.filter((v) => /^fr/i.test(v.lang || "") && isNatural(v) && !unavailableVoices.has(voiceKey(v)));
    let found = null;
    for (const name of role.voices || []) { found = fr.find((v) => v.name.toLowerCase().includes(name.toLowerCase())); if (found) break; }
    // voix demandée absente : on garde la voix de la conteuse, mais avec le débit et la hauteur du personnage
    if (!found && speaker !== "narrateur" && fr.length) { const n = castVoice("narrateur"); return (castCache[speaker] = n && { voice: n.voice, rate: role.rate || n.rate, pitch: role.pitch || n.pitch }); }
    castCache[speaker] = found ? { voice: found, rate: role.rate || 1, pitch: role.pitch || 1 } : null;
    return castCache[speaker];
  }
  // Qui parle ? seg.speaker, sinon d'après la clé (owl_… = Comète), sinon le compagnon de l'aventure en cours.
  function speakerOf(seg) {
    if (seg.speaker) return seg.speaker;
    const k = seg.key || "";
    for (const [re, who] of KEY_SPEAKER) if (re.test(k)) return who;
    if (/^flame_/.test(k)) {
      return window.FlameAdventure?.current?.()?.id || "flammeche";
    }
    return "narrateur";
  }
  // true si une voix naturelle est disponible (pour le message d'aide de l'accueil)
  const hasNaturalVoices = () => !!castVoice("narrateur");

  if (hasTTS) {
    pickVoice();
    try { speechSynthesis.onvoiceschanged = () => { pickVoice(); castCache = {}; }; } catch (e) {}
    window.addEventListener("online", () => { unavailableVoices.clear(); castCache = {}; });
  }

  /* ---- fournisseurs : chacun renvoie une Promise résolue en fin de lecture ---- */
  function sayWebSpeech(seg, my, cast) {
    return new Promise((resolve) => {
      if (!hasTTS || !seg.text || my !== token || muted) return resolve();
      let guard, started = false, settled = false;
      const finish = (retry = false) => {
        if (settled) return;
        settled = true;
        clearTimeout(guard);
        if (cancelPlayback === finish) cancelPlayback = null;
        if (retry && my === token) {
          unavailableVoices.add(voiceKey(cast.voice));
          castCache = {};
        }
        resolve(retry ? "retry" : undefined);
      };
      const timeout = () => {
        finish(!!cast && !started);
        try { speechSynthesis.cancel(); } catch (e) {}
      };
      try {
        const u = new SpeechSynthesisUtterance(seg.text);
        if (cast) {
          // voix naturelle du personnage : débit et hauteur relatifs à son caractère
          const rel = MOOD_REL[seg.mood] || MOOD_REL.instruction;
          u.voice = cast.voice; u.lang = cast.voice.lang;
          u.rate = Math.min(1.6, cast.rate * rel[0]); u.pitch = Math.min(1.6, cast.pitch * rel[1]);
        } else {
          const mood = (C.moods || {})[seg.mood] || {};
          // Sans voix naturelles (tablette Android, Chrome…) : une seule voix, mais chaque personnage
          // garde son débit et sa hauteur (audio.cast) pour qu'on les reconnaisse.
          const who = speakerOf(seg), role = !seg.rate && who !== "narrateur" ? CAST[who] || {} : {};
          u.lang = C.lang;
          u.rate = Math.max(0.5, Math.min(1.6, (seg.rate || mood.rate || C.rate || 1) * (role.rate || 1)));
          u.pitch = Math.max(0.5, Math.min(1.8, (seg.pitch || mood.pitch || C.pitch || 1) * (role.pitch || 1)));
          if (voice) u.voice = voice;
        }
        const durationLimit = 2500 + seg.text.length * 160;
        guard = setTimeout(timeout, cast ? 2400 : durationLimit);
        u.onstart = () => {
          if (settled) return;
          started = true;
          clearTimeout(guard);
          guard = setTimeout(timeout, durationLimit);
        };
        u.onend = () => finish();
        u.onerror = (ev) => finish(!!cast && ev.error !== "interrupted" && ev.error !== "canceled");
        cancelPlayback = finish;
        speechSynthesis.speak(u);
      } catch (e) { finish(!!cast); }
    });
  }

  function playUrl(url, my) {
    return new Promise((resolve, reject) => {
      if (my !== token || muted) return resolve();
      const el = new window.Audio(url);
      const done = (err) => {
        clearTimeout(guard); el.onended = el.onerror = null;
        if (cancelPlayback === cancel) cancelPlayback = null;
        err ? reject(err) : resolve();
      };
      const cancel = () => { el.pause(); done(); };
      const guard = setTimeout(() => { el.pause(); done(new Error("audio timeout")); }, 30000);
      cancelPlayback = cancel;
      el.onended = () => done();
      el.onerror = () => done(el.error || new Error("audio"));
      try {
        const pr = el.play();
        if (pr && pr.catch) pr.catch((e) => done(e));
      } catch (e) { done(e); }
    });
  }

  async function tryFile(seg, my) {
    if (!seg.key || missingFiles.has(seg.key)) return false;
    try {
      await playUrl(C.filesBasePath + seg.key + (C.filesExt || ".mp3"), my);
      return true;
    } catch (err) {
      if (err?.code === 3 || err?.code === 4 || err?.name === "NotSupportedError") missingFiles.add(seg.key);
      return false;
    }
  }

  async function sayApi(seg, my) {
    try {
      const cacheKey = (seg.mood || "") + ":" + seg.text;
      let url = blobCache.get(cacheKey);
      if (!url) {
        request = new AbortController();
        const r = await fetch(C.apiEndpoint, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ text: seg.text, lang: C.lang, mood: seg.mood || "instruction" }),
          signal: request.signal
        });
        if (!r.ok) throw new Error("tts " + r.status);
        const blob = await r.blob();
        if (my !== token) return;
        url = URL.createObjectURL(blob);
        if (blobCache.size >= 80) { const oldest = blobCache.keys().next().value; URL.revokeObjectURL(blobCache.get(oldest)); blobCache.delete(oldest); }
        blobCache.set(cacheKey, url);
      }
      await playUrl(url, my);
    } catch (e) { if (my === token) await sayWebSpeech(seg, my); }
  }

  function stop() {
    token++;
    if (request) { request.abort(); request = null; }
    if (cancelPlayback) { cancelPlayback(); cancelPlayback = null; }
    if (hasTTS) { try { speechSynthesis.cancel(); } catch (e) {} }
    announce(false);
  }

  async function speak(segments) {
    stop();
    const my = token;
    if (muted) return;
    const segs = [].concat(segments).filter(Boolean).map((s) => (typeof s === "string" ? { text: s } : s));
    const say = C.provider === "api" ? sayApi : sayWebSpeech;
    for (const s of segs) {
      if (my !== token) return;
      announce(true, s);
      const speaker = speakerOf(s);
      const recorded = (C.recordedManifest || {})[s.key];
      const exact = !!recorded && (recorded.text ?? recorded) === s.text;
      const matchingVoice = exact && (recorded.speaker || "narrateur") === speaker;
      if (matchingVoice && await tryFile(s, my)) continue;
      if (my !== token) return;
      const cast = castVoice(speaker);
      if (cast && (await sayWebSpeech(s, my, cast)) !== "retry") continue;
      if (my !== token) return;
      if (!matchingVoice && (exact || (C.provider === "files" && !recorded)) && await tryFile(s, my)) continue;
      if (my === token) await say(s, my);
    }
    if (my === token) announce(false);
  }

  /* ---- bruitages (synthèse WebAudio, remplaçables par fichiers) ---- */
  function startEffects() {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return false;
    if (!ctx) {
      ctx = new AC();
      effectsGain = ctx.createGain();
      effectsGain.gain.value = speaking ? 0.32 : 1;
      effectsGain.connect(ctx.destination);
    }
    if (ctx.state === "suspended") ctx.resume().catch(() => {});
    return true;
  }

  function tone(freq, at, dur, type, vol) {
    const o = ctx.createOscillator(), g = ctx.createGain();
    o.type = type || "sine"; o.frequency.value = freq;
    const t = ctx.currentTime + at;
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(vol || 0.15, t + 0.02);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g); g.connect(effectsGain);
    o.start(t); o.stop(t + dur + 0.05);
  }
  function sweep(f1, f2, at, dur, type, vol) {
    const o = ctx.createOscillator(), g = ctx.createGain();
    o.type = type || "sine";
    const t = ctx.currentTime + at;
    o.frequency.setValueAtTime(f1, t);
    o.frequency.exponentialRampToValueAtTime(f2, t + dur);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(vol || 0.1, t + dur * 0.8);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g); g.connect(effectsGain);
    o.start(t); o.stop(t + dur + 0.05);
  }
  // Souffle filtré (whoosh) : bruit blanc dont la fréquence glisse.
  function noise(at, dur, f1, f2, vol) {
    const len = Math.floor(ctx.sampleRate * dur), buf = ctx.createBuffer(1, len, ctx.sampleRate), d = buf.getChannelData(0);
    for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
    const src = ctx.createBufferSource(), bp = ctx.createBiquadFilter(), g = ctx.createGain();
    src.buffer = buf; bp.type = "bandpass"; bp.Q.value = 1.4;
    const t = ctx.currentTime + at;
    bp.frequency.setValueAtTime(f1, t); bp.frequency.exponentialRampToValueAtTime(f2, t + dur);
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol || 0.1, t + dur * 0.4); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    src.connect(bp); bp.connect(g); g.connect(effectsGain);
    src.start(t); src.stop(t + dur + 0.05);
  }
  const SFX = {
    rise: () => sweep(220, 1250, 0, 1.05, "triangle", 0.07),
    sparkle: () => [1568, 2093, 2637].forEach((f, i) => tone(f, i * 0.06, 0.2, "sine", 0.07)),
    coin: () => { tone(1319, 0, 0.08, "square", 0.05); tone(1976, 0.07, 0.22, "square", 0.05); },
    pop: () => sweep(380, 950, 0, 0.13, "sine", 0.12),
    tap: () => tone(520, 0, 0.08, "triangle", 0.08),
    // Bonne réponse : la mélodie monte d'un demi-ton à chaque réponse de la série (jusqu'à une octave).
    correct: (n) => { const k = Math.pow(2, Math.min(12, Math.max(0, (n || 1) - 1)) / 12); [523, 659, 784, 1047].forEach((f, i) => tone(f * k, i * 0.09, 0.22, "triangle", 0.16)); },
    // Séries : 2 d'affilée, 5 d'affilée, 10 d'affilée et plus
    combo1: () => [988, 1319].forEach((f, i) => tone(f, 0.18 + i * 0.07, 0.14, "square", 0.045)),
    combo2: () => { noise(0.1, 0.3, 400, 3000, 0.06); [784, 988, 1175, 1568].forEach((f, i) => tone(f, 0.15 + i * 0.07, 0.25, "square", 0.05)); },
    combo3: () => { noise(0.05, 0.45, 300, 4000, 0.07); [523, 659, 784, 1047, 1319, 1568, 2093].forEach((f, i) => tone(f, 0.1 + i * 0.06, 0.3, "triangle", 0.12)); [1047, 1319, 1568].forEach((f) => tone(f, 0.6, 0.7, "square", 0.04)); },
    fizzle: () => { noise(0, 0.35, 1800, 300, 0.05); sweep(600, 260, 0.05, 0.3, "sine", 0.05); },
    medal: () => { [1319, 1568, 2093, 2637].forEach((f, i) => tone(f, i * 0.08, 0.35, "sine", 0.08)); tone(2637, 0.4, 0.9, "triangle", 0.05); },
    // Erreur : un « boing » doux et rigolo plutôt qu'un son de reproche.
    wrong: () => { sweep(340, 170, 0, 0.26, "sine", 0.11); sweep(190, 250, 0.22, 0.16, "sine", 0.05); },
    boing: () => { sweep(300, 120, 0, 0.28, "sine", 0.13); sweep(160, 320, 0.2, 0.18, "sine", 0.06); },
    whoosh: () => noise(0, 0.34, 350, 2600, 0.07),
    swish: () => noise(0, 0.18, 2200, 700, 0.05),
    giggle: () => [880, 1046, 932, 1174, 1046, 1318].forEach((f, i) => tone(f, i * 0.065, 0.09, "triangle", 0.06)),
    tick: () => tone(1250, 0, 0.03, "sine", 0.035),
    blip: () => sweep(700, 1300, 0, 0.07, "sine", 0.04),
    sad: () => { sweep(520, 300, 0, 0.35, "triangle", 0.06); sweep(330, 220, 0.3, 0.35, "triangle", 0.05); },
    levelup: () => { [523, 659, 784].forEach((f, i) => tone(f, i * 0.1, 0.16, "square", 0.05)); [1047, 1319, 1568].forEach((f) => tone(f, 0.32, 0.5, "triangle", 0.07)); },
    crack: () => [900, 600, 750].forEach((f, i) => tone(f, i * 0.04, 0.05, "square", 0.05)),
    hatch: () => [523, 659, 784, 1047, 784, 1047, 1319].forEach((f, i) => tone(f, i * 0.12, 0.3, "triangle", 0.17))
  };

  // Petite mélodie : liste de [fréquence, début (s), durée (s), forme, volume].
  // Une fréquence négative joue un « pschitt » (souffle filtré) à cette hauteur.
  function tune(notes) {
    if (!C.sfx || muted) return;
    try {
      if (!startEffects()) return;
      notes.forEach((n) => (n[0] < 0 ? noise(n[1], n[2], -n[0], -n[0] * 3, n[4] || 0.05) : tone(n[0], n[1], n[2], n[3] || "triangle", n[4] || 0.08)));
    } catch (e) {}
  }

  function sfx(name, arg) {
    if (!C.sfx || muted) return;
    const file = (C.sfxFiles || {})[name];
    if (file) { try { const a = new window.Audio(file); const p = a.play(); if (p && p.catch) p.catch(() => {}); } catch (e) {} return; }
    try {
      if (SFX[name] && startEffects()) SFX[name](arg);
    } catch (e) {}
  }

  function setMuted(value) {
    if (muted === !!value) return;
    muted = !!value;
    if (muted) stop();
    else mixEffects();
    window.dispatchEvent(new CustomEvent("game-mute", { detail: muted }));
  }

  return { speak, stop, sfx, tune, isSpeaking: () => speaking, hasNaturalVoices, setMuted, isMuted: () => muted };
})();
