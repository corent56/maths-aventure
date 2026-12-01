/* =====================================================================
   CÉLÉBRATIONS — séries de bonnes réponses et danses de victoire.
   - Celebrate.combo(n)        : compteur 🔥 ×n + effets à 2, 5, 10 d'affilée
   - Celebrate.comboBreak()    : la série s'éteint (doucement, sans gronder)
   - Celebrate.dance(fig, cid) : un compagnon danse sa danse à lui
   - Celebrate.party(opts)     : grande fête « Monde terminé ! » avec tous les compagnons
   Chaque compagnon a sa danse, ses particules et sa petite musique.
   ===================================================================== */
window.Celebrate = (function () {
  const Snd = window.GameAudio;
  const reduced = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const pick = (a) => a[Math.floor(Math.random() * a.length)];
  const scr = () => document.querySelector("#app .screen");

  /* ---------- danses ---------- */
  // Notes : [fréquence, début, durée, forme, volume] (fréquence négative = « pschitt »)
  const N = { C4: 262, D4: 294, E4: 330, F4: 349, G4: 392, A4: 440, B4: 494, C5: 523, D5: 587, E5: 659, F5: 698, Fs5: 740, G5: 784, A5: 880, B5: 988, C6: 1047, D6: 1175, E6: 1319, G6: 1568 };
  const seq = (notes, step, type, vol, start) => notes.map((f, i) => (f ? [f, (start || 0) + i * step, step * 1.4, type, vol] : null)).filter(Boolean);
  const DANCES = {
    flammeche: {
      name: "la danse du feu", particles: ["🔥", "✨", "🔥", "💛"],
      // fanfare joyeuse
      tune: () => seq([N.C5, N.E5, N.G5, N.C6, 0, N.G5, N.C6, 0, N.A5, N.F5, N.A5, N.C6, N.G5, N.E5, N.G5, N.C6], 0.13, "square", 0.045)
        .concat(seq([N.C4, 0, N.G4, 0, N.F4, 0, N.G4, 0], 0.26, "triangle", 0.09))
    },
    chouette: {
      name: "le ballet des étoiles", particles: ["⭐", "🌙", "✨", "💫"],
      // carillon magique
      tune: () => seq([N.E6, N.B5, N.G5, N.E6, N.D6, N.B5, N.G5, N.D6, N.C6, N.A5, N.E5, N.C6, N.B5, N.G5, N.B5, N.E6], 0.14, "sine", 0.07)
        .concat(seq([N.E4, 0, 0, 0, N.G4, 0, 0, 0, N.A4, 0, 0, 0, N.B4], 0.14, "triangle", 0.06))
    },
    loutre: {
      name: "la danse des vagues", particles: ["💧", "🫧", "🐟", "💦"],
      // mélodie qui fait des bulles
      tune: () => seq([N.G4, N.C5, N.E5, N.C5, N.G4, N.C5, N.E5, N.G5, N.F5, N.D5, N.B4, N.D5, N.G5, N.E5, N.C5, N.C6], 0.15, "triangle", 0.09)
        .concat([0.3, 0.9, 1.5, 2.1].map((t) => [-900, t, 0.12, null, 0.04]))
    },
    renard: {
      name: "la gigue d'automne", particles: ["🍂", "🍁", "🌰", "🍂"],
      // petite gigue sautillante
      tune: () => seq([N.D5, N.Fs5, N.A5, N.Fs5, N.D5, N.A4, N.D5, N.Fs5, N.G5, N.E5, N.C5, N.E5, N.D5, N.A4, N.Fs5, N.D5], 0.12, "square", 0.04)
        .concat(seq([N.D4, 0, N.A4, 0, N.D4, 0, N.A4, 0, N.G4, 0, N.E4, 0, N.D4, 0, N.A4, 0], 0.12, "triangle", 0.08))
    }
  };
  const danceOf = (cid) => DANCES[cid] || DANCES.flammeche;

  function sprinkle(host, list, n) {
    if (!host || !host.isConnected) return;
    const r = host.getBoundingClientRect();
    for (let i = 0; i < (n || 4); i++) {
      const s = document.createElement("span");
      s.className = "dance-particle";
      s.textContent = pick(list);
      s.style.left = r.left + r.width * (0.1 + Math.random() * 0.8) + "px";
      s.style.top = r.top + r.height * (0.2 + Math.random() * 0.5) + "px";
      s.style.setProperty("--dx", (Math.random() * 120 - 60).toFixed(0) + "px");
      s.style.setProperty("--rot", (Math.random() * 120 - 60).toFixed(0) + "deg");
      s.style.animationDelay = (i * 0.08).toFixed(2) + "s";
      document.body.appendChild(s);
      setTimeout(() => s.remove(), 1800);
    }
  }

  // Fait danser une figure (svg.dragon) pendant ms millisecondes (0 = jusqu'à ce que la figure disparaisse).
  function dance(fig, cid, ms, withTune) {
    if (!fig) return;
    const d = danceOf(cid);
    fig.dataset.mood = "dance";
    fig.classList.add("dancing", "dance-" + (DANCES[cid] ? cid : "flammeche"));
    if (withTune) Snd.tune(d.tune());
    const host = fig.parentElement;
    const iv = setInterval(() => { if (!fig.isConnected) return clearInterval(iv); if (!reduced()) sprinkle(host, d.particles, 2); }, 650);
    sprinkle(host, d.particles, 5);
    if (ms) setTimeout(() => {
      clearInterval(iv);
      if (!fig.isConnected) return;
      fig.classList.remove("dancing", "dance-" + cid, "dance-flammeche");
      fig.dataset.mood = "idle";
    }, ms);
  }

  /* ---------- séries de bonnes réponses ---------- */
  const STEPS = (window.GAME_CONFIG.gameplay || {}).comboSteps || [2, 5, 10];
  const MSG = {
    1: ["Doublé ! 🔥", "Et de deux ! 🔥", "Deux d'affilée ! 🔥"],
    2: ["Super série ! 🔥🔥", "5 d'affilée ! Bravo ! 🔥🔥", "Tu es en feu ! 🔥🔥"],
    3: ["INCROYABLE ! 🌈", "10 d'affilée ! Champion ! 🌈", "Série de légende ! 🌈"]
  };
  // Palier atteint pour n réponses d'affilée : 0 (rien), 1, 2 ou 3 ; au-delà de 10, une fête tous les 5.
  function milestone(n) {
    const last = STEPS[STEPS.length - 1];
    if (n > last) return (n - last) % 5 === 0 ? 3 : 0;
    const i = STEPS.indexOf(n);
    return i < 0 ? 0 : Math.min(3, i + 1);
  }
  const tierOf = (n) => (n >= STEPS[2] ? 3 : n >= STEPS[1] ? 2 : n >= STEPS[0] ? 1 : 0);

  function meter(n) {
    const s = scr();
    if (!s) return null;
    let m = s.querySelector(".combo-meter");
    if (!m) {
      m = document.createElement("div");
      m.className = "combo-meter";
      m.setAttribute("aria-live", "polite");
      s.appendChild(m);
    }
    m.className = "combo-meter c" + tierOf(n);
    m.innerHTML = '<span class="cm-fire" aria-hidden="true">' + (n >= STEPS[2] ? "🌈" : "🔥") + '</span><b>×' + n + "</b><small>d'affilée</small>";
    void m.offsetWidth; m.classList.add("bump");
    return m;
  }

  function banner(text, level) {
    const s = scr();
    if (!s) return;
    s.querySelectorAll(".combo-banner").forEach((b) => b.remove());
    const b = document.createElement("div");
    b.className = "combo-banner l" + level;
    b.innerHTML = "<span>" + text + "</span>";
    s.appendChild(b);
    setTimeout(() => b.remove(), level >= 3 ? 2400 : 1700);
  }

  function rain(list, count) {
    const s = scr();
    if (!s || reduced()) return;
    for (let i = 0; i < count; i++) {
      const c = document.createElement("span");
      c.className = "combo-rain";
      c.textContent = pick(list);
      c.style.left = (Math.random() * 100).toFixed(1) + "%";
      c.style.animationDelay = (Math.random() * 0.7).toFixed(2) + "s";
      c.style.animationDuration = (1.6 + Math.random() * 1.2).toFixed(2) + "s";
      c.style.fontSize = (18 + Math.random() * 18).toFixed(0) + "px";
      s.appendChild(c);
      setTimeout(() => c.remove(), 3600);
    }
  }

  // Le compagnon visible à l'écran (compagnon de route ou héros de l'aventure)
  const buddyFig = () => document.querySelector(".buddy .dragon, .flame-character .dragon");
  const buddyCid = (fig) => {
    const c = fig && fig.getAttribute("class") || "";
    return /companion-owl/.test(c) ? "chouette" : /companion-otter/.test(c) ? "loutre" : /companion-fox/.test(c) ? "renard" : "flammeche";
  };

  // Appelée à chaque bonne réponse avec la longueur de la série. Renvoie le palier atteint et son message.
  function combo(n, opts) {
    opts = opts || {};
    if (n < STEPS[0]) return { level: 0 };
    const m = meter(n);
    const level = milestone(n);
    if (!level) return { level: 0 };
    const text = pick(MSG[level]);
    banner(text, level);
    Snd.sfx("combo" + level);
    const s = scr();
    if (level >= 2 && s && !reduced()) {
      s.classList.remove("combo-glow", "combo-shake"); void s.offsetWidth;
      s.classList.add(level >= 3 ? "combo-shake" : "combo-glow");
      setTimeout(() => s.classList.remove("combo-glow", "combo-shake"), 1300);
    }
    if (level === 2) rain(["🔥", "⭐", "✨"], opts.timed ? 10 : 16);
    if (level >= 3) {
      rain(["🌈", "⭐", "🎉", "💎", "✨", "🔥"], 30);
      const fig = buddyFig();
      if (fig && !opts.timed) dance(fig, buddyCid(fig), 2400, false);
    }
    if (m && level >= 2 && window.FX) window.FX.hearts(m, level >= 3 ? ["🌈", "⭐", "💎"] : ["🔥", "✨"]);
    return { level, text };
  }

  function comboBreak(n) {
    const s = scr();
    const m = s && s.querySelector(".combo-meter");
    if (!m) return;
    if (n >= STEPS[0]) Snd.sfx("fizzle");
    m.classList.add("out");
    m.innerHTML = '<span class="cm-fire" aria-hidden="true">💨</span><small>Nouvelle série !</small>';
    setTimeout(() => m.remove(), 900);
  }

  /* ---------- grande fête de fin de monde ----------
     opts : { title, sub, dancers: [{cid, html}], lead, speech, onClose } */
  function party(opts) {
    const s = scr();
    if (!s) return null;
    const ov = document.createElement("div");
    ov.className = "overlay world-party";
    const lights = Array.from({ length: 6 }, (_, i) => '<i class="wp-light" style="--i:' + i + '"></i>').join("");
    ov.innerHTML = '<div class="wp-lights" aria-hidden="true">' + lights + "</div>" +
      '<div class="wp-card"><div class="wp-trophy" aria-hidden="true">🏆</div><h2>' + opts.title + "</h2>" +
      (opts.sub ? '<p class="wp-sub">' + opts.sub + "</p>" : "") +
      '<div class="wp-floor">' + opts.dancers.map((d, i) =>
        '<div class="wp-dancer' + (i === 0 ? " lead" : "") + '" style="--i:' + i + '"><div class="wp-fig">' + d.html + '</div><b>' + d.name + "</b><small>" + danceOf(d.cid).name + "</small></div>").join("") +
      "</div>" + '<button class="big wp-close" data-act="close">Youpi ! 🎉</button></div>';
    s.appendChild(ov);
    // chaque compagnon danse sa danse ; la musique est celle du compagnon principal, jouée deux fois
    ov.querySelectorAll(".wp-dancer").forEach((el, i) => {
      const fig = el.querySelector(".dragon");
      setTimeout(() => dance(fig, opts.dancers[i].cid, 0, false), 250 + i * 180);
    });
    const lead = danceOf(opts.dancers[0] && opts.dancers[0].cid);
    Snd.tune(lead.tune());
    setTimeout(() => { if (ov.isConnected) Snd.tune(lead.tune()); }, 2300);
    if (opts.speech) setTimeout(() => { if (ov.isConnected) Snd.speak(opts.speech); }, 4700);
    rain(["🎉", "⭐", "🎊", "✨", "🏆"], 40);
    return ov;
  }

  return { combo, comboBreak, dance, party, milestone, danceOf };
})();
