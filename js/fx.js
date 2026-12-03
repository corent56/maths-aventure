/* =====================================================================
   FX — vie et interactivité du jeu (chargé après engine.js).
   Ce module ne change pas les écrans : il observe ce qui s'affiche et ajoute
   - les transitions d'écran (glissé + petit « whoosh ») ;
   - le ciel animé (nuages, étincelles) de l'accueil et de « Qui es-tu ? » ;
   - les compagnons qui suivent le doigt / la souris des yeux, font des mimiques
     tout seuls et réagissent quand on les touche (rire, cœurs, petite phrase) ;
   - les bulles de dialogue (FX.say) et les récompenses qui s'envolent (FX.float) ;
   - le compteur de pièces qui défile quand on en gagne ;
   - l'inclinaison 3D des cartes, l'écrasement des boutons, le bouton son 🔊/🔇.
   Tout respecte la préférence système « réduire les animations ».
   ===================================================================== */
window.FX = (function () {
  const app = document.getElementById("app");
  const Snd = window.GameAudio;
  const reduced = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const pick = (a) => a[Math.floor(Math.random() * a.length)];

  /* ---------- bulles et récompenses qui s'envolent ---------- */
  function say(el, text, ms) {
    if (!el || !text || !el.isConnected) return;
    document.querySelectorAll(".fx-bubble").forEach((b) => { if (b._for === el) b.remove(); });
    const r = el.getBoundingClientRect();
    const b = document.createElement("div");
    b.className = "fx-bubble";
    b.textContent = text;
    b._for = el;
    b.style.left = Math.max(90, Math.min(window.innerWidth - 90, r.left + r.width / 2)) + "px";
    b.style.top = Math.max(8, r.top + 4) + "px";
    document.body.appendChild(b);
    setTimeout(() => { b.classList.add("out"); setTimeout(() => b.remove(), 300); }, ms || 2000);
  }

  function float(el, text) {
    if (!el || !el.isConnected) return;
    const r = el.getBoundingClientRect();
    const f = document.createElement("div");
    f.className = "fx-float";
    f.textContent = text;
    f.style.left = r.left + r.width / 2 + "px";
    f.style.top = r.top + r.height / 3 + "px";
    document.body.appendChild(f);
    setTimeout(() => f.remove(), 1200);
  }

  function hearts(el, list) {
    const r = el.getBoundingClientRect();
    for (let i = 0; i < 7; i++) {
      const h = document.createElement("span");
      h.className = "fx-heart";
      h.textContent = pick(list || ["💖", "✨", "💛", "⭐"]);
      h.style.left = r.left + r.width * (0.25 + Math.random() * 0.5) + "px";
      h.style.top = r.top + r.height * 0.35 + "px";
      h.style.setProperty("--dx", (Math.random() * 80 - 40).toFixed(0) + "px");
      h.style.animationDelay = (i * 0.05).toFixed(2) + "s";
      document.body.appendChild(h);
      setTimeout(() => h.remove(), 1500);
    }
  }

  /* ---------- bouton son (mémorisé) ---------- */
  const SOUND_KEY = "maths-aventure:son";
  try { if (localStorage.getItem(SOUND_KEY) === "off") Snd.setMuted(true); } catch (e) {}
  const soundBtn = document.createElement("button");
  soundBtn.className = "fx-sound";
  const paintSound = () => {
    soundBtn.textContent = Snd.isMuted() ? "🔇" : "🔊";
    soundBtn.setAttribute("aria-label", Snd.isMuted() ? "Activer le son" : "Couper le son");
  };
  window.addEventListener("game-mute", paintSound);
  soundBtn.addEventListener("click", () => {
    Snd.setMuted(!Snd.isMuted());
    try { localStorage.setItem(SOUND_KEY, Snd.isMuted() ? "off" : "on"); } catch (e) {}
    if (!Snd.isMuted()) Snd.sfx("pop");
  });
  paintSound();
  document.body.appendChild(soundBtn);

  /* ---------- à chaque nouvel écran ---------- */
  let lastKind = "";
  const kindOf = (scr) => [...scr.classList].filter((c) => c !== "screen" && c !== "fx-enter").sort().join(" ");

  function decorateSky(scr) {
    if (scr.querySelector(".fx-sky")) return;
    const sky = document.createElement("div");
    sky.className = "fx-sky";
    sky.setAttribute("aria-hidden", "true");
    let html = '<span class="fx-cloud c1"></span><span class="fx-cloud c2"></span><span class="fx-cloud c3"></span>';
    for (let i = 0; i < 14; i++) {
      html += '<i class="fx-spark" style="left:' + (Math.random() * 100).toFixed(1) + "%;top:" + (Math.random() * 90).toFixed(1) +
        "%;animation-delay:" + (Math.random() * 4).toFixed(2) + "s;font-size:" + (8 + Math.random() * 12).toFixed(0) + 'px">✦</i>';
    }
    sky.innerHTML = html;
    scr.prepend(sky);
  }

  // Le compteur de pièces défile quand on en a gagné depuis le dernier passage.
  function animateCoins() {
    const pill = app.querySelector(".coin-pill b");
    const me = window.Players && window.Players.current();
    if (!pill || !me) return;
    const key = "fx-coins-" + me.id, now = parseInt(pill.textContent, 10) || 0;
    let before = null;
    try { before = sessionStorage.getItem(key); sessionStorage.setItem(key, String(now)); } catch (e) {}
    if (before === null || +before >= now || reduced()) return;
    const from = +before, steps = Math.min(24, now - from), box = pill.closest(".coin-pill");
    box.classList.add("fx-gain");
    pill.textContent = from;
    for (let i = 1; i <= steps; i++) {
      setTimeout(() => {
        if (!pill.isConnected) return;
        pill.textContent = Math.round(from + ((now - from) * i) / steps);
        if (i % 3 === 0 || i === steps) Snd.sfx("tick");
        if (i === steps) { Snd.sfx("coin"); box.classList.remove("fx-gain"); box.classList.add("fx-gain-end"); }
      }, 300 + i * 45);
    }
  }

  function onScreen() {
    const scr = app.querySelector(".screen");
    if (!scr) return;
    const kind = kindOf(scr);
    if (kind !== lastKind) {
      if (lastKind && !reduced()) { scr.classList.add("fx-enter"); Snd.sfx("swish"); }
      lastKind = kind;
    }
    if (scr.classList.contains("home") || scr.classList.contains("login")) decorateSky(scr);
    soundBtn.hidden = scr.classList.contains("flame-game"); // l'aventure a son propre bouton son
    paintSound();
    animateCoins();
  }
  new MutationObserver(onScreen).observe(app, { childList: true });
  onScreen();

  /* ---------- les yeux suivent le doigt ou la souris ---------- */
  let px = -1, py = -1, raf = 0;
  function look() {
    raf = 0;
    if (px < 0) return;
    const figs = document.querySelectorAll(".dragon");
    for (let i = 0; i < figs.length && i < 16; i++) {
      const f = figs[i], r = f.getBoundingClientRect();
      if (!r.width) continue;
      const cx = r.left + r.width / 2, cy = r.top + r.height * 0.42;
      const dx = Math.max(-1, Math.min(1, (px - cx) / 220)), dy = Math.max(-1, Math.min(1, (py - cy) / 220));
      f.style.setProperty("--look-x", (dx * 5).toFixed(1) + "px");
      f.style.setProperty("--look-y", (dy * 3.5).toFixed(1) + "px");
    }
  }
  const track = (e) => { px = e.clientX; py = e.clientY; if (!raf) raf = requestAnimationFrame(look); };
  document.addEventListener("pointermove", track, { passive: true });
  document.addEventListener("pointerdown", track, { passive: true });

  /* ---------- mimiques spontanées ---------- */
  const IDLE = ["fx-wave", "fx-hop", "fx-look", "fx-blink", "fx-wiggle"];
  setInterval(() => {
    if (reduced() || document.hidden) return;
    const figs = [...document.querySelectorAll(".dragon")].filter((f) => {
      const m = f.dataset.mood;
      const r = f.getBoundingClientRect();
      return (!m || m === "idle") && !f.classList.contains("talking") && r.width > 40 && r.bottom > 0 && r.top < window.innerHeight;
    });
    if (!figs.length) return;
    const f = pick(figs), cls = pick(IDLE);
    f.classList.add(cls);
    setTimeout(() => f.classList.remove(cls), 1700);
  }, 3200);

  /* ---------- toucher un compagnon ---------- */
  const POKE = ["Hihi, ça chatouille !", "Coucou !", "On continue ?", "Tu es super fort !", "Je crois en toi !", "Encore un calcul ?", "Youpi !", "Tu es mon champion !"];
  document.addEventListener("click", (e) => {
    const host = e.target.closest(".buddy, .flame-character, .shop-figure, .buddy-cheer");
    if (!host) return;
    const fig = host.querySelector(".dragon");
    if (!fig) return;
    fig.dataset.mood = "celebrate";
    setTimeout(() => { if (fig.isConnected && fig.dataset.mood === "celebrate") fig.dataset.mood = "idle"; }, 1500);
    Snd.sfx("giggle");
    hearts(host);
    // chaque compagnon a ses blagues (config texts.quips) et sa voix ; il ne coupe pas une consigne en cours
    const c = fig.getAttribute("class") || "";
    const cid = /companion-owl/.test(c) ? "chouette" : /companion-otter/.test(c) ? "loutre" : /companion-fox/.test(c) ? "renard" : "flammeche";
    const own = (((window.GAME_CONFIG.texts || {}).quips || {})[cid] || {}).poke || [];
    const i = own.length && Math.random() < 0.6 ? Math.floor(Math.random() * own.length) : -1;
    const line = i < 0 ? pick(POKE) : own[i];
    const key = i < 0 ? undefined : "quip_" + cid + "_poke_" + i;
    say(host, line, 1600);
    if (!Snd.isSpeaking()) setTimeout(() => { if (host.isConnected && !Snd.isSpeaking()) Snd.speak({ text: line, key, mood: "praise", speaker: cid }); }, 350);
  });

  /* ---------- boutons : petit écrasement ; cartes : inclinaison 3D ---------- */
  document.addEventListener("pointerdown", (e) => {
    const b = e.target.closest("button");
    if (!b || b.disabled || reduced()) return;
    b.classList.remove("fx-press"); void b.offsetWidth; b.classList.add("fx-press");
  });
  document.addEventListener("animationend", (e) => { if (e.animationName === "fx-press") e.target.classList.remove("fx-press"); });

  const TILT = ".world-card, .pl-card, .shop-item";
  let hovered = null;
  document.addEventListener("pointermove", (e) => {
    if (e.pointerType !== "mouse" || reduced()) return;
    const c = e.target.closest(TILT);
    if (c !== hovered) {
      if (hovered) { hovered.style.removeProperty("--rx"); hovered.style.removeProperty("--ry"); hovered.classList.remove("fx-tilt"); }
      hovered = c;
      if (c) { c.style.animation = "none"; c.classList.add("fx-tilt"); if (c.matches(".world-card, .pl-card")) Snd.sfx("blip"); }
    }
    if (!c) return;
    const r = c.getBoundingClientRect();
    c.style.setProperty("--ry", (((e.clientX - r.left) / r.width - 0.5) * 12).toFixed(1) + "deg");
    c.style.setProperty("--rx", ((0.5 - (e.clientY - r.top) / r.height) * 10).toFixed(1) + "deg");
  }, { passive: true });

  return { say, float, hearts };
})();
