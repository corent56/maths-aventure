/* =====================================================================
   MOTEUR — écrans, progression, difficultés, œuf mystère, album.
   Ne contient aucun contenu : tout vient de config.js / exercises.js.
   ===================================================================== */
(function () {
  const CFG = window.GAME_CONFIG;
  const TYPES = window.EXERCISE_TYPES;
  const Snd = window.GameAudio;
  const Adventure = window.FlameAdventure;
  const Songs = window.GameSongs;
  const { pick, fmt, shuffle } = window.GAME_UTILS;
  const TX = Object.assign({ albumNew: "Nouveau !", albumUp: "Plus fort !", skipLater: "On garde ce calcul pour plus tard. Essayons-en un autre !" }, CFG.texts);
  const GP = Object.assign({ maxWrongBeforeReveal: 3, nextDelayMs: 1400, crackStages: 6, streakEvery: 3, unlockAll: false }, CFG.gameplay);
  const DIFFS = CFG.difficulties || [{ label: "Facile", icon: "🌱" }, { label: "Moyen", icon: "🔥" }, { label: "Expert", icon: "🏆" }];
  const app = document.getElementById("app");
  const $ = (s, r) => (r || app).querySelector(s);
  const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
  const noEmoji = (s) => String(s).replace(/[\u{1F000}-\u{1FAFF}\u{2600}-\u{27BF}\u{FE0F}]/gu, "").trim();

  /* ---------- niveaux et paliers ---------- */
  const tiersOf = (l) => (l.tiers && l.tiers.length ? l.tiers : [{}]);
  const diff = (t) => DIFFS[t] || DIFFS[DIFFS.length - 1];
  // Un palier hérite du niveau puis des paliers précédents ; params fusionnés clé par clé.
  function resolve(l, t) {
    const r = Object.assign({}, l, { params: Object.assign({}, l.params) });
    delete r.tiers;
    tiersOf(l).slice(0, t + 1).forEach((x) => {
      const params = Object.assign(r.params, x.params);
      Object.assign(r, x, { params });
    });
    r.tier = t;
    return r;
  }

  /* ---------- sauvegarde ----------
     state[profil] = { done: {levelId: true}, tiers: {levelId: nb de difficultés réussies} }
     (done est conservé pour compatibilité avec les anciennes sauvegardes) */
  // Partie du joueur connecté. L'enregistrement (fichier sauvegardes/<prénom>.json
  // et copie dans le navigateur) est fait par js/players.js.
  let state = {};
  const persist = () => window.Players.save(state);
  const prog = (pid) => {
    const s = (state[pid] = state[pid] || {});
    s.done = s.done || {}; s.tiers = s.tiers || {};
    return s;
  };
  /* ---------- porte-monnaie et garde-robe ----------
     state.coins = pièces 🪙 ; state.wardrobe = { owned: {idObjet: true}, outfits: {idCompagnon: {head, face, neck, back}} }
     Partagés par tous les parcours : un objet acheté peut être porté par tous les compagnons. */
  const W = window.Wardrobe;
  const wallet = () => {
    state.coins = state.coins || 0;
    state.wardrobe = state.wardrobe || { owned: {}, outfits: {} };
    return state;
  };
  const coins = () => wallet().coins;
  const outfitOf = (cid) => wallet().wardrobe.outfits[cid] || null;
  Adventure.setDresser((svg, cid, forced) => W.dress(svg, cid, forced || outfitOf(cid)));
  // Compagnon de route : celui choisi dans la boutique (Flammèche par défaut), avec sa tenue.
  const buddyId = () => (Adventure.companions[wallet().wardrobe.buddy] ? wallet().wardrobe.buddy : "flammeche");
  const buddyHTML = (mood, cls) => '<div class="' + (cls || "buddy") + '" aria-hidden="true">' + Adventure.figure(buddyId(), 0, mood) + "</div>";
  function buddyMood(mood, ms) {
    const fig = document.querySelector(".buddy .dragon");
    if (!fig) return;
    fig.dataset.mood = mood;
    clearTimeout(buddyMood.t);
    buddyMood.t = setTimeout(() => { if (fig.isConnected) fig.dataset.mood = "idle"; }, ms);
  }
  const coinPill = () => '<span class="coin-pill" aria-label="' + coins() + ' pièces"><span aria-hidden="true">🪙</span> <b>' + coins() + "</b></span>";
  const tiersDone = (p, l) => Math.min(tiersOf(l).length, Math.max(prog(p.id).tiers[l.id] || 0, prog(p.id).done[l.id] ? 1 : 0));
  const isDone = (p, l) => tiersDone(p, l) >= 1;
  const isOpen = (p, i) => GP.unlockAll || p.allOpen || i === 0 || isDone(p, p.levels[i]) || isDone(p, p.levels[i - 1]);
  const tierOpen = (p, l, t) => GP.unlockAll || t <= tiersDone(p, l);
  const starsOf = (p) => p.levels.reduce((s, l) => s + tiersDone(p, l), 0);
  const maxStarsOf = (p) => p.levels.reduce((s, l) => s + tiersOf(l).length, 0);
  // Un monde est terminé quand tous ses œufs sont éclos (au moins en Facile).
  const worldDone = (p) => p.levels.every((l) => isDone(p, l));
  const allWorlds = () => CFG.profiles.concat(CFG.flameModes || []);

  /* ---------- médailles des défis chronométrés ----------
     level.medals = [bronze, argent, or, diamant] (nombre de bonnes réponses) ;
     par défaut 4 / 8 / 12 / 16 par minute de chrono. */
  const MEDALS = [
    { icon: "🥉", name: "bronze", article: "de " }, { icon: "🥈", name: "argent", article: "d'" },
    { icon: "🥇", name: "or", article: "d'" }, { icon: "💎", name: "diamant", article: "de " }
  ];
  const medalSteps = (l) => l.medals || [4, 8, 12, 16].map((x) => Math.round((x * (l.timer || 60)) / 60));
  const medalOf = (l, score) => medalSteps(l).reduce((m, x, i) => (score >= x ? i : m), -1);
  const medalLabel = (i) => "médaille " + MEDALS[i].article + MEDALS[i].name;

  /* ---------- ÉLAN : on pousse un peu au-delà à chaque fois ----------
     Pendant une partie, les questions glissent peu à peu vers la difficulté suivante
     (et après « Expert », vers level.beyond : des notions de la classe d'après).
     Chaque partie réussie avec 0 ou 1 erreur fait monter l'élan du niveau (0 à 4) :
     la partie suivante commence plus loin. Beaucoup d'erreurs le font redescendre.
     state.push["idNiveau:difficulté"] = élan */
  const ELAN_MAX = 4;
  const pushBook = () => (state.push = state.push || {});
  const elanOf = (l, t) => pushBook()[l.id + ":" + t] || 0;
  // Paramètres numériques qui glissent en douceur ; les autres basculent d'un coup (avec une probabilité).
  const LERP_KEYS = new Set(["min", "max", "maxSum", "maxStart", "minTerm", "maxResult", "maxQuotient", "minQuotient", "maxFactor", "minFactor",
    "maxLen", "cells", "maxItems", "count", "length", "shown", "maxGroups", "maxPer", "maxQ", "maxSteps", "minA", "maxA", "maxCount", "size"]);
  const NO_LERP_TYPES = new Set(["numberline", "clock", "fraction", "mix", "problem"]);
  function autoBeyond(params) {
    const out = Object.assign({}, params);
    ["max", "maxSum", "maxStart", "maxResult", "maxQuotient", "maxA", "maxQ"].forEach((k) => { if (typeof out[k] === "number") out[k] = Math.round(out[k] * 1.5); });
    if (typeof out.maxFactor === "number") out.maxFactor = Math.min(12, out.maxFactor + 2);
    return out;
  }
  function pushTarget(p, li, t) {
    const base = p.levels[li];
    if (t + 1 < tiersOf(base).length) return { params: resolve(base, t + 1).params, beyond: false };
    const cur = resolve(base, t).params;
    return { params: base.beyond ? Object.assign({}, cur, base.beyond.params) : autoBeyond(cur), beyond: true };
  }
  function stretchedParams(game) {
    const L = game.level, cur = L.params || {};
    if (L.adventure || L.timed || L.timer || game.preview) return { params: cur, changed: false };
    const goal = Math.max(1, L.goal || 5);
    const s = Math.min(1, elanOf(game.p.levels[game.li], game.t) * 0.15 + (game.ok / goal) * 0.55);
    if (s <= 0) return { params: cur, changed: false };
    const tg = pushTarget(game.p, game.li, game.t), tgt = tg.params, lerp = !NO_LERP_TYPES.has(L.type);
    const out = Object.assign({}, cur), useT = Math.random() < s;
    let changed = false;
    Object.keys(tgt).forEach((k) => {
      const a = cur[k], b = tgt[k];
      if (JSON.stringify(a) === JSON.stringify(b)) return;
      if (lerp && LERP_KEYS.has(k) && typeof a === "number" && typeof b === "number") {
        const v = Math.round(a + (b - a) * s);
        if (v !== a) { out[k] = v; changed = true; }
      } else if (useT) { out[k] = b; changed = true; }
    });
    // garde-fous : bornes cohérentes
    if (typeof out.min === "number" && typeof out.max === "number" && out.min >= out.max) out.min = Math.max(0, Math.floor(out.max / 2));
    if (typeof out.maxLen === "number" && typeof out.cells === "number") out.maxLen = Math.min(out.maxLen, out.cells);
    return { params: out, changed, beyond: tg.beyond && changed, s };
  }

  /* ---------- rendu des récompenses (extensible) ---------- */
  const REWARD_RENDERERS = {
    emoji: (r) => '<div class="rw-emoji">' + r.src + "</div>",
    dragon: (r, full, tier) => Adventure.figure("flammeche", Math.max(0, (tier || 1) - 1), full ? "celebrate" : "idle"),
    companion: (r, full, tier) => Adventure.figure(r.companion, Math.max(0, (tier || 1) - 1), full ? "celebrate" : "idle"),
    image: (r) => '<img class="rw-img" src="' + r.src + '" alt="' + esc(r.name) + '">',
    video: (r, full) => full
      ? '<video class="rw-video" src="' + r.src + '" autoplay playsinline controls></video>'
      : '<div class="rw-emoji">' + (r.thumb || "🎬") + "</div>"
  };
  window.REWARD_RENDERERS = REWARD_RENDERERS;
  // tier : nombre de difficultés réussies (1..3) -> aura argent / or
  const rewardHTML = (r, full, tier) => {
    const aura = tier ? diff(tier - 1).aura : "";
    return '<div class="rw-wrap' + (aura ? " aura-" + aura : "") + '">' +
      (REWARD_RENDERERS[r.type] || REWARD_RENDERERS.emoji)(r, full, tier) +
      (aura === "gold" ? '<span class="crown">👑</span>' : "") + "</div>";
  };
  const tierPips = (n, total) => {
    let s = "";
    for (let i = 0; i < total; i++) s += i < n ? "⭐" : '<span class="off">⭐</span>';
    return s;
  };

  /* ---------- œuf SVG ---------- */
  const EGG_PATH = "M100 10 C45 10 15 110 15 160 C15 215 55 250 100 250 C145 250 185 215 185 160 C185 110 155 10 100 10 Z";
  const CRACKS = [
    "M20 135 L45 118 L62 138",
    "M62 138 L85 116 L104 140",
    "M104 140 L128 117 L150 139 L180 126",
    "M85 116 L78 88 L92 70",
    "M128 117 L140 92 L128 72",
    "M104 140 L98 170 L112 190"
  ];
  function eggSVG(color, tier) {
    const n = GP.crackStages;
    let cracks = "";
    for (let i = 0; i < n; i++) cracks += '<path class="crack" d="' + CRACKS[i % CRACKS.length] + '"/>';
    const stars = tier > 0
      ? Array.from({ length: tier + 1 }, (_, i) => '<text class="egg-star" x="' + (100 + (i - tier / 2) * 34) + '" y="200">⭐</text>').join("") : "";
    return (
      '<svg class="egg" viewBox="0 0 200 260" aria-hidden="true"><defs>' +
      '<radialGradient id="eggG" cx="38%" cy="30%" r="80%"><stop offset="0" stop-color="#fff"/><stop offset="0.45" stop-color="' + color + '"/><stop offset="1" stop-color="' + color + '"/></radialGradient>' +
      '<clipPath id="cTop"><polygon points="0,0 200,0 200,126 180,126 150,139 128,117 104,140 85,116 62,138 45,118 20,135 0,135"/></clipPath>' +
      '<clipPath id="cBot"><polygon points="0,135 20,135 45,118 62,138 85,116 104,140 128,117 150,139 180,126 200,126 200,260 0,260"/></clipPath>' +
      "</defs>" +
      '<g class="egg-bot" clip-path="url(#cBot)"><path d="' + EGG_PATH + '" fill="url(#eggG)"/><circle cx="70" cy="200" r="11" class="spot"/><circle cx="130" cy="215" r="8" class="spot"/><circle cx="150" cy="170" r="6" class="spot"/>' + stars + "</g>" +
      '<g class="egg-top" clip-path="url(#cTop)"><path d="' + EGG_PATH + '" fill="url(#eggG)"/><circle cx="118" cy="62" r="9" class="spot"/><circle cx="72" cy="95" r="7" class="spot"/></g>' +
      '<g class="cracks">' + cracks + "</g></svg>"
    );
  }

  function burst(host, emojis, count) {
    for (let i = 0; i < count; i++) {
      const s = document.createElement("span");
      s.className = "particle";
      s.textContent = pick(emojis);
      const ang = Math.random() * Math.PI * 2, d = 70 + Math.random() * 130;
      s.style.setProperty("--dx", Math.cos(ang) * d + "px");
      s.style.setProperty("--dy", Math.sin(ang) * d - 40 + "px");
      s.style.animationDelay = Math.random() * 0.15 + "s";
      host.appendChild(s);
      setTimeout(() => s.remove(), 1500);
    }
  }

  /* éclair blanc plein écran */
  function flash(host, gold) {
    const f = document.createElement("div");
    f.className = "flash" + (gold ? " gold" : "");
    host.appendChild(f);
    setTimeout(() => f.remove(), 900);
  }

  /* pluie de confettis */
  const CONFETTI = ["#ff6b6b", "#ffd43b", "#4d96ff", "#2ecc71", "#ff8fc7", "#a66bff", "#ff9f43"];
  const CONFETTI_GOLD = ["#ffd34d", "#ffbf00", "#fff3b0", "#f5a623", "#ffffff"];
  function confetti(host, colors, count) {
    for (let i = 0; i < count; i++) {
      const c = document.createElement("i");
      c.className = "confetti" + (Math.random() < 0.3 ? " round" : "");
      c.style.left = Math.random() * 100 + "%";
      c.style.background = pick(colors);
      c.style.setProperty("--sway", (Math.random() * 120 - 60).toFixed(0) + "px");
      c.style.setProperty("--spin", (360 + Math.random() * 720).toFixed(0) + "deg");
      c.style.animationDuration = (2.2 + Math.random() * 1.6).toFixed(2) + "s";
      c.style.animationDelay = (Math.random() * 0.6).toFixed(2) + "s";
      host.appendChild(c);
      setTimeout(() => c.remove(), 4600);
    }
  }

  /* étincelles qui scintillent autour d'un élément */
  const sparkles = (n) => Array.from({ length: n }, (_, i) => {
    const a = (i / n) * Math.PI * 2, r = 38 + Math.random() * 12;
    return '<span class="sparkle" style="left:' + (50 + Math.cos(a) * r).toFixed(0) + "%;top:" + (50 + Math.sin(a) * r).toFixed(0) +
      "%;animation-delay:" + (0.8 + Math.random() * 1.6).toFixed(2) + 's">' + pick(["✨", "⭐", "💫"]) + "</span>";
  }).join("");

  function toast(text) {
    const scr = $(".screen");
    if (!scr) return;
    const t = document.createElement("div");
    t.className = "toast";
    t.textContent = text;
    scr.appendChild(t);
    setTimeout(() => t.remove(), 1800);
  }

  /* ---------- ACCUEIL ---------- */
  // Classe d'un monde : profils CP / CE2 / défis, ou mode d'aventure (CP++ = CP).
  const isDefis = (p) => /^defis/.test(p.id);
  const classOf = (p) => p.classe || (p.mode ? (p.mode === "cpplus" ? "cp" : "ce2") : p.id);
  let showAllClasses = false;

  // Les anciennes sauvegardes avaient un seul parcours « defis » : on répartit ses étoiles en CP et CE2.
  function migrateDefis(st) {
    if (!st || !st.defis) return st;
    CFG.profiles.filter(isDefis).forEach((p) => {
      const s = (st[p.id] = st[p.id] || { done: {}, tiers: {} });
      s.done = s.done || {}; s.tiers = s.tiers || {};
      p.levels.forEach((l) => {
        if (st.defis.tiers && st.defis.tiers[l.id]) s.tiers[l.id] = Math.max(s.tiers[l.id] || 0, st.defis.tiers[l.id]);
        if (st.defis.done && st.defis.done[l.id]) s.done[l.id] = true;
      });
    });
    delete st.defis;
    return st;
  }

  function showHome() {
    Songs?.stop();
    Snd.stop();
    // Tous les mondes ont la même carte. On montre ceux de la classe du joueur (CP ou CE2).
    const me = window.Players.current() || {}, cls = me.classe;
    const mine = (p) => showAllClasses || !cls || classOf(p) === cls;
    const worlds = [];
    CFG.profiles.filter((p) => !isDefis(p) && mine(p)).forEach((p) => worlds.push({ p, attr: 'data-p="' + p.id + '"', tag: "Parcours", title: "Parcours " + p.label,
      sub: "Toutes les notions du " + p.label + ", étape par étape", art: '<span class="world-emoji">' + p.avatar + "</span>" }));
    (CFG.flameModes || []).filter(mine).forEach((p) => worlds.push({ p, attr: 'data-flame-mode="' + p.mode + '"', tag: "Aventure", title: "Aventure " + p.label,
      sub: "Avec Flammèche et ses amis : " + p.description.toLowerCase(),
      art: '<span class="world-figure">' + Adventure.figure(p.mode === "ce2" ? "chouette" : "flammeche", 0, "idle") + "</span>" }));
    CFG.profiles.filter((p) => isDefis(p) && mine(p)).forEach((p) => worlds.push({ p, attr: 'data-p="' + p.id + '"', tag: "Défis", title: p.label,
      sub: "Chronos et problèmes difficiles : plus de pièces !", art: '<span class="world-emoji">' + p.avatar + "</span>" }));
    const clsName = cls === "ce2" ? "CE2" : cls === "cp" ? "CP" : "";
    app.innerHTML =
      '<div class="screen home">' + playerBar() + '<h1 class="logo">🥚 ' + TX.appTitle + "</h1>" +
      '<p class="sub">Choisis ton aventure' + (clsName ? ' <button class="class-chip" data-act="edit-avatar" title="Changer de classe">🎒 ' + clsName + "</button>" : "") + "</p>" +
      '<div class="worlds">' +
      worlds.map((w, i) => {
        const p = w.p, s = starsOf(p), m = maxStarsOf(p), eggs = p.levels.filter((l) => isDone(p, l)).length;
        return '<button class="world-card tag-' + w.tag.toLowerCase().replace("é", "e") + '" ' + w.attr + ' style="--c:' + p.color + ";--i:" + i + '">' +
          (worldDone(p) ? '<span class="world-done">🏆 Terminé !</span>' : "") +
          '<span class="world-art">' + w.art + '</span><span class="world-tag">' + w.tag + "</span>" +
          "<b>" + w.title + "</b><small>" + w.sub + "</small>" +
          '<span class="world-stats"><span>🐣 ' + eggs + "/" + p.levels.length + "</span><span>⭐ " + s + "/" + m + "</span></span>" +
          '<span class="pbar"><i style="width:' + Math.round((s / m) * 100) + '%"></i></span></button>';
      }).join("") + "</div>" +
      (cls ? '<button class="pl-link other-classes" data-act="toggle-classes">' + (showAllClasses ? "Voir seulement les mondes du " + clsName : "👀 Voir aussi les mondes des autres classes") + "</button>" : "") +
      '<div class="home-shop">' + coinPill() + '<button class="shop-btn" data-act="shop" data-from="home">🛍️ La boutique' + shopBadge() + "</button>" +
      '<button class="shop-btn friends flame-demo" data-act="flame-demo">🐲 Mes compagnons</button>' +
      (Songs ? '<button class="shop-btn songs-btn" data-act="songs">🎵 Chansons</button>' : "") +
      '<button class="shop-btn trophies-btn" data-act="trophies" data-from="home">🏆 Mes trophées</button></div>' +
      '<button class="mega-btn" data-act="megas"><span class="mega-btn-ico">🦁</span><span><b>Méga défis</b><small>Une notion de la classe du dessus, un problème difficile… et un animal à gagner !</small></span></button>' +
      '<p class="save-status">' + esc(window.Players.status()) + "</p>" +
      '<p class="voice-tip" hidden>' + (/Android/i.test(navigator.userAgent)
        ? "🗣️ Astuce : pour une voix plus douce, va dans les <b>Paramètres</b> de la tablette › <b>Synthèse vocale</b>, choisis le moteur <b>Google</b> et la langue <b>Français</b>."
        : "🗣️ Pour les phrases générées pendant le jeu, <b>Microsoft Edge</b> peut proposer des voix françaises supplémentaires.") + "</p>" +
      '<div class="home-foot"><button class="reset" data-act="reset">' + TX.reset + '</button><button class="credits-link" data-act="credits">ℹ️ Crédits</button></div></div>';
    if (pendingParty) {
      const home = $(".home");
      setTimeout(() => { if (home.isConnected && !G) playPendingParty(); }, 700);
    }
    // Sans voix naturelles (autre navigateur que Edge), un petit conseil s'affiche.
    setTimeout(() => { const tip = $(".voice-tip"); if (tip && "speechSynthesis" in window && !Snd.hasNaturalVoices()) tip.hidden = false; }, 1500);
  }

  /* Joueur connecté : avatar, prénom, changer de joueur, télécharger sa sauvegarde */
  function playerBar() {
    const p = window.Players.current();
    if (!p) return "";
    return '<div class="player-bar"><button class="pb-who" data-act="edit-avatar" title="Changer mon avatar"><span class="pb-avatar">' + window.Players.avatarHTML(p) +
      '<i class="pb-edit" aria-hidden="true">✏️</i></span><b>' + esc(p.name) + "</b></button>" +
      '<button class="pb-btn" data-act="export-save" title="Télécharger ma sauvegarde">⬇️ Ma sauvegarde</button>' +
      '<button class="pb-btn" data-act="logout">👥 Changer de joueur</button></div>';
  }

  function showFlameModes() {
    G = null; Snd.stop();
    // La bande de compagnons : on peut toucher chacun pour qu'il se présente.
    const friends = Object.values(Adventure.companions);
    app.innerHTML = '<div class="screen flame-modes"><header class="bar"><button class="btn-round" data-act="home" aria-label="Accueil">🏠</button><div class="title">🐲 Mes compagnons</div><span class="bar-right">' + coinPill() + '<button class="btn-round shop-round" data-act="shop" data-from="modes" aria-label="La boutique">🛍️</button></span></header>' +
      '<main class="flame-mode-main"><div class="companion-parade">' +
      friends.map((c, i) => '<button class="companion-pick" data-companion="' + c.id + '" style="--i:' + i + '" aria-label="' + esc(c.fullName) + '"><span class="companion-figure">' + Adventure.figure(c.id, 0, "idle") + '</span><b>' + c.name + '</b></button>').join("") +
      '</div><h1>Flammèche et ses amis</h1><p>Chaque étape des aventures cache un compagnon dans son œuf. Touche-les pour les entendre !</p><div class="flame-mode-options">' +
      CFG.flameModes.map((p) => '<button class="flame-mode-option" data-flame-mode="' + p.mode + '"><span class="flame-mode-icon">' + p.avatar + '</span><b>' + p.label + '</b><strong>' + p.description + '</strong><span>' + p.details + '</span><small>⭐ ' + starsOf(p) + ' / ' + maxStarsOf(p) + '</small><em>Partir à l’aventure →</em></button>').join("") +
      '</div><button class="shop-btn dance-btn" data-act="dance">💃 La danse de la victoire</button>' +
      '<button class="flame-first-steps" data-act="flame-first-steps">Premiers pas : les petites additions du CP</button></main></div>';
  }

  /* ---------- DANSE DE LA VICTOIRE ----------
     Tous les compagnons éclos dansent, chacun sa danse ; le compagnon de route mène la fête. */
  function companionForm(cid) {
    let best = 0;
    allWorlds().forEach((p) => p.levels.forEach((l) => {
      const r = l.reward || {};
      if ((r.type === "companion" && r.companion === cid) || (cid === "flammeche" && r.type === "dragon")) best = Math.max(best, tiersDone(p, l));
    }));
    return Math.max(0, Math.min(2, best - 1));
  }
  function showParty(title, sub, speechText) {
    const lead = buddyId();
    const ids = [lead].concat(Object.keys(Adventure.companions).filter((c) => c !== lead && companionUnlocked(c))).slice(0, 4);
    const dancers = ids.map((cid) => ({ cid, name: Adventure.companions[cid].name, html: Adventure.figure(cid, companionForm(cid), "idle") }));
    const c = Adventure.companions[lead];
    window.Celebrate.party({ title, sub, dancers, speech: speechText ? companionSays(c, speechText) : null });
  }


  /* ---------- CARTE ---------- */
  const DECOS = ["🌳", "🌼", "🍄", "🌲", "🪨", "🌻", "⛰️", "🌷", "🐌", "🦋", "🌵", "🏕️"];
  function showMap(p) {
    const L = p.levels, step = 150, H = L.length * step + 90;
    const pts = L.map((l, i) => ({ x: 50 + Math.sin(i * 1.3 + 0.6) * 27, y: H - 100 - i * step }));
    const line = pts.map((q) => q.x + "," + q.y).join(" ");
    // décor : un élément entre chaque étape, du côté opposé au chemin
    const decos = pts.map((q, i) => {
      const left = q.x > 50;
      const x = left ? 6 + ((i * 37) % 12) : 82 + ((i * 23) % 10);
      return '<span class="deco" style="left:' + x + "%;top:" + (q.y - step / 2 - 20) + 'px">' + DECOS[i % DECOS.length] + "</span>";
    }).join("");
    app.innerHTML =
      '<div class="screen map" style="--c:' + p.color + '">' +
      '<header class="bar"><button class="btn-round" data-act="home" aria-label="Accueil">🏠</button>' +
      '<div class="title">' + p.avatar + " " + p.label + ' <small class="mstars">⭐ ' + starsOf(p) + "/" + maxStarsOf(p) + "</small></div>" +
      '<button class="btn-round" data-act="album" aria-label="' + TX.albumBtn + '">📖</button></header>' +
      '<div class="map-scroll"><div class="map-area" style="height:' + H + 'px">' +
      '<svg class="map-path" viewBox="0 0 100 ' + H + '" preserveAspectRatio="none"><polyline points="' + line + '"/></svg>' +
      decos +
      '<span class="deco flag" style="left:' + pts[L.length - 1].x + "%;top:" + (pts[L.length - 1].y - 110) + 'px">🏰</span>' +
      L.map((l, i) => {
        const done = isDone(p, l), open = isOpen(p, i), nt = tiersOf(l).length, td = tiersDone(p, l);
        const cls = (done ? "done" : open ? "current" : "locked") + (td === nt && nt > 1 ? " mastered" : "") +
          (l.id === celebrate ? " celebrate" : "") + (celebrate && i > 0 && L[i - 1].id === celebrate && td === 0 ? " unlocked" : "");
        return '<button class="node ' + cls + '" data-l="' + i + '" ' + (open ? "" : "disabled") +
          ' style="left:' + pts[i].x + "%;top:" + pts[i].y + 'px">' +
          '<span class="nicon">' + (open ? l.icon : "🔒") + "</span>" +
          (done ? '<span class="nbadge">' + (l.reward.badge || (l.reward.type === "emoji" ? l.reward.src : "⭐")) + "</span>" : "") +
          (nt > 1 && open ? '<span class="ntiers">' + tierPips(td, nt) + "</span>" : "") +
          '<span class="nlabel">' + l.title + "</span></button>";
      }).join("") +
      "</div></div></div>";
    const party = $(".node.celebrate");
    const cur = party || $(".node.current") || [...app.querySelectorAll(".node.done")].pop();
    if (cur && cur.scrollIntoView) cur.scrollIntoView({ block: "center" });
    if (party) {
      // l'étape réussie saute de joie, l'étape suivante se déverrouille
      setTimeout(() => { if (party.isConnected) { burst(party, ["⭐", "✨", "🎉"], 14); Snd.sfx("sparkle"); } }, 350);
      const nxt = $(".node.unlocked");
      if (nxt) setTimeout(() => { if (nxt.isConnected) { burst(nxt, ["✨", "💫"], 10); Snd.sfx("pop"); } }, 1100);
      celebrate = null;
    }
    Snd.speak({ text: TX.mapIntro, key: "map_intro" });
    if (pendingParty) setTimeout(() => { if (!G) playPendingParty(); }, 900);
  }

  /* ---------- CHOIX DE LA DIFFICULTÉ ---------- */
  function showTierPicker(p, li, preview) {
    const l = p.levels[li], T = tiersOf(l);
    if (T.length < 2) return showGame(p, li, 0);
    const td = tiersDone(p, l);
    const old = $(".overlay"); if (old) old.remove();
    const ov = document.createElement("div");
    ov.className = "overlay";
    ov.innerHTML = '<div class="card tier-card"><button class="close" data-act="close" aria-label="Fermer">✕</button>' +
      (l.adventure && td ? '<div class="tc-figure">' + rewardHTML(l.reward, false, td) + "</div>" : '<div class="tc-icon">' + l.icon + "</div>") +
      "<h2>" + l.title + "</h2>" +
      '<p class="tc-sub">' + (p.mode ? p.label + " · " + TX.chooseTier : preview ? "Atelier Flammèche · essai libre" : TX.chooseTier) + "</p><div class=\"tier-list\">" +
      T.map((x, t) => {
        const d = diff(t), open = preview || tierOpen(p, l, t), done = t < td;
        return '<button class="tier-btn' + (done ? " done" : "") + (open ? "" : " locked") + (open && !done && t === td ? " next" : "") +
          '" data-t="' + t + '" ' + (open ? "" : 'disabled title="' + esc(TX.locked) + '"') + ">" +
          '<span class="ti">' + d.icon + '</span><span class="tl"><b>' + d.label + "</b>" + (x.desc ? "<small>" + x.desc + "</small>" : "") + "</span>" +
          '<span class="ts">' + (done ? "⭐" : open ? "▶" : "🔒") + "</span></button>";
      }).join("") + "</div>" +
      (l.beyond && l.beyond.desc && !l.adventure ? '<p class="tc-beyond">🚀 Plus tu réussis, plus les questions vont loin, jusqu’à : <b>' + l.beyond.desc + "</b></p>" : "") + "</div>";
    $(".screen").appendChild(ov);
    pickedLevel = li;
    pickedPreview = !!preview;
    Snd.speak({ text: l.title + ". " + TX.chooseTier, key: "tiers_" + l.id, mood: "wonder" });
  }

  /* ---------- ALBUM ---------- */
  function showAlbum(p) {
    Snd.stop();
    const any = p.levels.some((l) => isDone(p, l));
    const pr = prog(p.id), seen = (pr.seen = pr.seen || {});
    app.innerHTML =
      '<div class="screen album" style="--c:' + p.color + '">' +
      '<header class="bar"><button class="btn-round" data-act="map" aria-label="Retour">⬅️</button>' +
      '<div class="title">📖 ' + TX.albumTitle + "</div><span></span></header>" +
      (any ? "" : '<p class="sub">' + TX.albumEmpty + "</p>") +
      '<div class="album-grid">' +
      p.levels.map((l, i) => {
        const td = tiersDone(p, l), nt = tiersOf(l).length;
        const fresh = td > (seen[l.id] || 0);
        return td
          ? '<button class="card-rw got' + (fresh ? " new" : "") + '" data-pet="' + i + '" style="animation-delay:' + (i * 0.04).toFixed(2) + 's">' +
            (fresh ? '<em class="new-tag">' + (seen[l.id] ? TX.albumUp : TX.albumNew) + "</em>" : "") +
            rewardHTML(l.reward, false, td) + "<span>" + l.reward.name + "</span>" +
            (nt > 1 ? '<span class="cstars">' + tierPips(td, nt) + "</span>" : "") + "</button>"
          : '<div class="card-rw" style="animation-delay:' + (i * 0.04).toFixed(2) + 's"><div class="rw-emoji mystery" style="animation-delay:' + (i * 0.7 % 5).toFixed(1) + 's">🥚</div><span>???</span></div>';
      }).join("") +
      "</div></div>";
    // mémorise ce qui a été vu, pour n'afficher « Nouveau ! » qu'une fois
    p.levels.forEach((l) => { seen[l.id] = tiersDone(p, l); });
    persist();
    if (app.querySelector(".card-rw.new")) setTimeout(() => Snd.sfx("sparkle"), 300);
  }

  /* toucher une créature de l'album : elle saute et dit son nom */
  function petCreature(btn, p) {
    const l = p.levels[+btn.dataset.pet];
    btn.classList.remove("jump"); void btn.offsetWidth; btn.classList.add("jump");
    burst(btn, ["💖", "✨", "⭐"], 8);
    Snd.sfx("pop");
    Snd.speak({ text: l.reward.name, key: "name_" + l.reward.id });
  }

  /* ---------- BOUTIQUE ----------
     On choisit un compagnon, un emplacement, puis on touche un objet pour l'essayer.
     Flammèche est toujours là ; les autres compagnons s'habillent une fois éclos. */
  const shop = { cid: "flammeche", slot: "head", sel: null, from: "home" };
  const SHOP_THANKS = ["Waouh ! Je l'adore !", "Merci ! Regarde comme ça me va bien !", "Trop chouette ! On repart à l'aventure ?"];
  const companionUnlocked = (cid) => cid === "flammeche" ||
    (CFG.flameModes || []).some((m) => m.levels.some((l) => l.reward && l.reward.companion === cid && tiersDone(m, l) > 0));
  const companionSays = (c, text) => ({ text, mood: "praise", speaker: c.id, pitch: c.greeting && c.greeting.pitch, rate: c.greeting && c.greeting.rate });
  // Petites phrases du compagnon de route (config texts.quips), sinon les phrases communes
  const quipOf = (kind, list, prefix) => {
    const speaker = buddyId();
    const mood = kind === "retry" ? "gentle" : "praise";
    const q = (TX.quips?.[speaker] || {})[kind];
    if (q?.length && Math.random() < 0.5) {
      const i = Math.floor(Math.random() * q.length);
      return { text: q[i], key: "quip_" + speaker + "_" + kind + "_" + i, mood, speaker };
    }
    const i = Math.floor(Math.random() * list.length);
    return { text: list[i], key: prefix + i, mood, speaker };
  };

  /* ---------- TEMPS DE BOUTIQUE ----------
     GP.shopMinutes (15) minutes de boutique par fenêtre de GP.shopWindowMinutes (60).
     La fenêtre démarre à la première visite ; le temps ne compte que boutique ouverte à l'écran.
     state.shopClock = { start, used (ms), warn } — enregistré avec la partie du joueur. */
  const SHOP_MS = (GP.shopMinutes || 0) * 60000, SHOP_WIN = (GP.shopWindowMinutes || 60) * 60000;
  let shopTick = null;
  const clockLive = (k) => k && Date.now() >= k.start && Date.now() - k.start < SHOP_WIN;
  const shopLeft = () => (!SHOP_MS ? Infinity : clockLive(state.shopClock) ? Math.max(0, SHOP_MS - state.shopClock.used) : SHOP_MS);
  const shopReopen = () => (clockLive(state.shopClock) ? state.shopClock.start + SHOP_WIN - Date.now() : 0);
  const minutesFr = (ms) => { const m = Math.max(1, Math.ceil(ms / 60000)); return m === 1 ? "une minute" : m + " minutes"; };
  const clockTxt = (ms) => { const s = Math.max(0, Math.ceil(ms / 1000)); return Math.floor(s / 60) + ":" + String(s % 60).padStart(2, "0"); };
  const shopBadge = () => {
    if (!SHOP_MS) return "";
    if (shopLeft() <= 0) return '<small class="shop-badge closed">😴 ' + Math.ceil(shopReopen() / 60000) + " min</small>";
    return clockLive(state.shopClock) && state.shopClock.used > 0 ? '<small class="shop-badge">⏳ ' + Math.ceil(shopLeft() / 60000) + " min</small>" : "";
  };
  const shopTimerPill = () => {
    if (!SHOP_MS) return "";
    const left = shopLeft();
    return '<span class="shop-timer' + (left <= 60000 ? " last" : left <= 300000 ? " low" : "") + '" title="Temps de boutique qui reste">⏳ <b>' + clockTxt(left) + "</b></span>";
  };
  const shopVoice = (text) => Snd.speak(companionSays(Adventure.companions[shop.cid] || Adventure.companions.flammeche, text));
  // à l'entrée : ouvre une nouvelle fenêtre si besoin et l'explique
  function enterShop() {
    if (!SHOP_MS || shopLeft() <= 0) return false;
    if (!clockLive(state.shopClock)) { state.shopClock = { start: Date.now(), used: 0, warn: 0 }; persist(); return true; }
    return false;
  }
  function startShopTick() {
    if (!SHOP_MS || shopTick) return;
    let last = Date.now(), saved = 0;
    shopTick = setInterval(() => {
      const now = Date.now(), dt = Math.min(2000, now - last);
      last = now;
      const open = app.querySelector(".screen.shop"), closed = app.querySelector(".screen.shop-closed");
      if (!open && !closed) { clearInterval(shopTick); shopTick = null; return persist(); }
      if (closed) {
        const r = shopReopen(), el = closed.querySelector(".closed-count b");
        if (el) el.textContent = clockTxt(r);
        if (r <= 0) { clearInterval(shopTick); shopTick = null; enterShop(); showShop(); shopVoice("Ding ding ! La boutique est de nouveau ouverte ! Tu as " + minutesFr(SHOP_MS) + " pour faire tes achats."); }
        return;
      }
      if (document.hidden) return;
      let k = state.shopClock;
      if (!clockLive(k)) k = state.shopClock = { start: now, used: 0, warn: 0 };
      k.used += dt;
      const left = shopLeft(), pill = open.querySelector(".shop-timer");
      if (pill) { pill.querySelector("b").textContent = clockTxt(left); pill.classList.toggle("low", left <= 300000 && left > 60000); pill.classList.toggle("last", left <= 60000); }
      if (left <= 300000 && (k.warn || 0) < 1 && SHOP_MS > 300000) {
        k.warn = 1; Snd.sfx("tap");
        shopVoice(pick(["Psst ! Plus que cinq minutes de boutique. Choisis bien tes trésors !", "Attention, il reste cinq minutes ! Après, la boutique fait une pause."]));
      } else if (left <= 60000 && (k.warn || 0) < 2) {
        k.warn = 2; Snd.sfx("tap");
        shopVoice(pick(["Vite vite ! Encore une minute et la boutique ferme !", "Dernière minute ! Dépêche-toi de finir ta tenue !"]));
      }
      if (left <= 0) { clearInterval(shopTick); shopTick = null; persist(); return showShopClosed(true); }
      if (now - saved > 10000) { saved = now; persist(); }
    }, 1000);
  }
  // Boutique fermée : la vitrine dort, un compte à rebours, et une voix qui explique pourquoi
  function showShopClosed(justNow) {
    G = null;
    const c = Adventure.companions[shop.cid] || Adventure.companions.flammeche;
    app.innerHTML = '<div class="screen shop-closed">' +
      '<header class="bar"><button class="btn-round" data-act="shop-back" aria-label="Retour">⬅️</button><div class="title">🛍️ La boutique</div>' + coinPill() + "</header>" +
      '<main class="closed-main"><div class="closed-sign">😴 FERMÉ</div>' +
      '<div class="closed-figure">' + Adventure.figure(c.id, 0, "idle") + '<span class="zzz">💤</span></div>' +
      "<h2>" + (justNow ? "C'est l'heure de la pause !" : "La boutique fait la sieste") + "</h2>" +
      "<p>On peut faire " + GP.shopMinutes + " minutes de boutique par heure. Le reste du temps, on joue et on gagne des pièces !</p>" +
      '<p class="closed-count">Elle rouvre dans <b>' + clockTxt(shopReopen()) + "</b></p>" +
      '<button class="big" data-act="shop-back">🗺️ Allons gagner des pièces !</button></main></div>';
    startShopTick();
    if (justNow) {
      Snd.sfx("fizzle");
      shopVoice("Ding dong ! La boutique ferme ses portes. Tu as fait " + minutesFr(SHOP_MS) + " de shopping, c'est le maximum pour cette heure. Elle rouvrira dans " + minutesFr(shopReopen()) +
        ". En attendant, allons gagner plein de pièces avec les maths !");
    } else {
      Snd.sfx("boing");
      shopVoice(pick(["Chut… la boutique fait la sieste ! ", "Oh non, le rideau est baissé ! "]) + "Tu as déjà fait " + minutesFr(SHOP_MS) + " de boutique cette heure-ci. Elle rouvre dans " +
        minutesFr(shopReopen()) + ". Va vite résoudre des calculs : tu auras encore plus de pièces à dépenser !");
    }
  }

  function showShop() {
    G = null;
    if (shopLeft() <= 0) return showShopClosed(false);
    startShopTick();
    if (!companionUnlocked(shop.cid)) shop.cid = "flammeche";
    const friends = Object.values(Adventure.companions);
    const c = Adventure.companions[shop.cid], wr = wallet().wardrobe;
    const mine = wr.outfits[c.id] || {};
    const sel = shop.sel && W.byId[shop.sel];
    const tryOn = Object.assign({}, mine);
    if (sel) tryOn[sel.slot] = sel.id; // essayage avant achat
    const owned = (id) => !!wr.owned[id];
    const worn = (id) => mine[W.byId[id].slot] === id;
    let action = '<p class="shop-tip">Touche un objet pour l’essayer sur ' + c.name + " !</p>";
    if (sel) {
      const btn = owned(sel.id)
        ? (worn(sel.id) ? '<button class="big alt" data-act="unwear">Enlever</button>' : '<button class="big" data-act="wear">Porter</button>')
        : coins() >= W.priceOf(sel) ? '<button class="big" data-act="buy">Acheter · 🪙 ' + W.priceOf(sel) + (W.isDeal(sel) ? " (promo !)" : "") + "</button>"
          : '<button class="big" disabled>Encore 🪙 ' + (W.priceOf(sel) - coins()) + " à gagner</button>";
      action = '<div class="shop-action"><span>' + W.icon(sel.id) + "<b>" + sel.name + "</b></span>" + btn + "</div>";
    }
    app.innerHTML = '<div class="screen shop">' +
      '<header class="bar"><button class="btn-round" data-act="shop-back" aria-label="Retour">⬅️</button><div class="title">🛍️ La boutique</div><span class="bar-right">' + shopTimerPill() + coinPill() + "</span></header>" +
      '<main class="shop-main"><section class="shop-stage">' +
      '<div class="shop-figure">' + Adventure.figure(c.id, 0, "idle", tryOn) + "</div><h2>" + c.fullName + "</h2>" +
      '<div class="shop-fun"><button data-act="shop-random">🎲 Tenue surprise</button><button data-act="shop-catwalk">💃 Défilé</button></div>' +
      '<p class="shop-buddy">🧭 Ton compagnon de route : il te suit dans tous les parcours !</p>' +
      '<div class="shop-friends">' + friends.map((f) => {
        const ok = companionUnlocked(f.id);
        return '<button class="shop-friend' + (f.id === c.id ? " on" : "") + (ok ? "" : " locked") + '" data-shop-comp="' + f.id + '"' + (ok ? "" : " disabled") +
          ' aria-label="' + esc(ok ? f.fullName : "Compagnon pas encore éclos") + '">' +
          (ok ? Adventure.figure(f.id, 0, "idle") : '<span class="shop-egg">🥚</span>') + "<small>" + (ok ? f.name : "???") + "</small></button>";
      }).join("") + "</div>" +
      (friends.some((f) => !companionUnlocked(f.id)) ? '<p class="shop-hint">Fais éclore les œufs des aventures pour habiller d’autres amis !</p>' : "") +
      '</section><section class="shop-panel">' +
      '<div class="shop-collection"><span>🧺 Ma collection : ' + W.ITEMS.filter((it) => owned(it.id)).length + " / " + W.ITEMS.length + '</span><span class="bar-c"><i style="width:' +
        Math.round((100 * W.ITEMS.filter((it) => owned(it.id)).length) / W.ITEMS.length) + '%"></i></span></div>' +
      '<div class="shop-slots"><button class="shop-slot deals' + (shop.slot === "deals" ? " on" : "") + '" data-shop-slot="deals">🔥 Promos du jour</button>' +
      W.SLOTS.map((s) => '<button class="shop-slot' + (s.id === shop.slot ? " on" : "") + '" data-shop-slot="' + s.id + '">' + s.icon + " " + s.label + "</button>").join("") +
      '</div><div class="shop-items">' +
      W.ITEMS.filter((it) => (shop.slot === "deals" ? W.isDeal(it) : it.slot === shop.slot)).sort((x, y) => x.price - y.price).map((it) => {
        const deal = W.isDeal(it) && !owned(it.id);
        return '<button class="shop-item rar-' + W.rarityOf(it).id + (shop.sel === it.id ? " sel" : "") + (worn(it.id) ? " worn" : "") + (owned(it.id) ? " owned" : coins() < W.priceOf(it) ? " pricey" : "") + '" data-item="' + it.id + '">' +
          '<em class="rarity">' + W.rarityOf(it).label + "</em>" + (deal ? '<em class="deal">-' + Math.round(W.DEAL_OFF * 100) + "%</em>" : "") + W.icon(it.id) + "<b>" + it.name + "</b><span>" +
          (worn(it.id) ? "✅ Porté" : owned(it.id) ? "👜 À toi" : deal ? "<s>" + it.price + "</s>🪙 " + W.priceOf(it) : "🪙 " + it.price) + "</span></button>";
      }).join("") +
      "</div>" + action + "</section></main></div>";
  }

  function shopCheer(c, text) {
    const fig = $(".shop-figure .dragon");
    if (fig) fig.dataset.mood = "celebrate";
    const host = $(".shop-figure");
    if (host) burst(host, ["✨", "💖", "⭐", "🪙"], 16);
    Snd.sfx("sparkle");
    Snd.speak(companionSays(c, text));
  }

  // 🎲 Tenue surprise : un mélange au hasard des objets qu'on possède
  function shopRandom() {
    const wr = wallet().wardrobe, c = Adventure.companions[shop.cid];
    const mineAll = W.ITEMS.filter((it) => wr.owned[it.id]);
    if (!mineAll.length) { Snd.sfx("boing"); return shopCheer(c, "Achète d'abord quelques objets, et je te ferai une surprise !"); }
    const outfit = {};
    W.SLOTS.forEach((s) => {
      const list = mineAll.filter((it) => it.slot === s.id);
      if (list.length && Math.random() < 0.75) outfit[s.id] = pick(list).id;
    });
    if (!Object.keys(outfit).length) outfit[mineAll[0].slot] = mineAll[0].id;
    wr.outfits[c.id] = outfit; wr.buddy = c.id; shop.sel = null;
    persist(); showShop();
    Snd.sfx("sparkle");
    const fig = $(".shop-figure");
    if (fig) burst(fig, ["✨", "🎲", "⭐", "💫"], 14);
    shopCheer(c, pick(["Tadaa ! Qu'est-ce que tu en penses ?", "Surprise ! Je suis trop stylé !", "Wouah, quel mélange rigolo !"]));
  }
  // 💃 Défilé : projecteur, flashs d'appareil photo et danse du compagnon
  function shopCatwalk() {
    const fig = $(".shop-figure"), svg = fig && fig.querySelector(".dragon"), c = Adventure.companions[shop.cid];
    if (!svg || fig.querySelector(".catwalk-spot")) return;
    const spot = document.createElement("div");
    spot.className = "catwalk-spot";
    fig.prepend(spot);
    if (window.Celebrate) window.Celebrate.dance(svg, c.id, 4200, true);
    [300, 1100, 1700, 2600, 3300].forEach((ms) => setTimeout(() => {
      if (!fig.isConnected) return;
      const f = document.createElement("div");
      f.className = "catwalk-flash";
      document.body.appendChild(f);
      setTimeout(() => f.remove(), 400);
      Snd.sfx("swish");
      burst(fig, ["📸", "✨", "⭐"], 4);
    }, ms));
    setTimeout(() => { spot.remove(); }, 4300);
    Snd.speak(companionSays(c, pick(["Place au défilé ! Regardez ma tenue !", "Clic, clac, photo ! Je suis une star !", "Et un petit tour sur le podium !"])));
  }
  function shopAction(act) {
    const wr = wallet().wardrobe, it = W.byId[shop.sel], c = Adventure.companions[shop.cid];
    if (!it) return;
    const outfit = (wr.outfits[c.id] = wr.outfits[c.id] || {});
    wr.buddy = c.id; // il accompagne aussi les parcours CP et CE2
    if (act === "buy") {
      if (wr.owned[it.id] || coins() < W.priceOf(it)) return;
      state.coins -= W.priceOf(it);
      wr.owned[it.id] = true;
      outfit[it.slot] = it.id; // on le porte tout de suite
      persist(); showShop();
      Snd.sfx("coin");
      return shopCheer(c, pick(SHOP_THANKS));
    }
    if (act === "wear") { outfit[it.slot] = it.id; persist(); showShop(); return shopCheer(c, pick(SHOP_THANKS)); }
    if (act === "unwear") { delete outfit[it.slot]; shop.sel = null; persist(); showShop(); Snd.sfx("pop"); }
  }

  /* ---------- JEU ---------- */
  let G = null;           // partie en cours
  let pickedLevel = null; // niveau dont le choix de difficulté est ouvert
  let pickedPreview = false;
  let last = null;        // dernière partie terminée {li, t}
  let celebrate = null;   // id du niveau à fêter au retour sur la carte

  function showGame(p, li, t, preview) {
    Snd.stop();
    const level = resolve(p.levels[li], t);
    const nt = tiersOf(p.levels[li]).length, d = diff(t);
    G = { p, li, t, level, preview: !!preview, ok: 0, wrong: 0, streak: 0, ex: null, lastKey: "", busy: false, helping: false, interaction: 0, typed: "" };
    const flame = !!level.adventure;
    if (flame) Adventure.use(level.adventure);
    const timed = !!level.timer;
    if (timed) G.timed = { total: level.timer, left: level.timer, iv: null };
    const color = d.eggColor || level.reward.eggColor || "#ffe08a";
    const egg = '<div class="egg-holder tier-' + t + '" id="egg"><div class="rays"></div>' + eggSVG(color, t) + '<div class="glow"></div></div><div class="pedestal"></div>';
    app.innerHTML =
      '<div class="screen game' + (flame ? ' flame-game' : '') + '" style="--c:' + p.color + '">' +
      '<header class="bar"><button class="btn-round" data-act="map" aria-label="Retour">⬅️</button>' +
      '<div class="title">' + level.icon + " " + level.title +
      (nt > 1 ? ' <span class="tier-tag t' + t + '">' + d.icon + " " + d.label + "</span>" : "") +
      (!flame && !timed && elanOf(p.levels[li], t) ? '<span class="elan" title="Ton élan : les questions vont plus loin">' +
        Array.from({ length: ELAN_MAX }, (_, i) => '<i class="' + (i < elanOf(p.levels[li], t) ? "on" : "") + '">🚀</i>').join("") + "</span>" : "") + "</div>" +
      '<div class="stars" id="stars"></div></header>' +
      '<main class="game-grid">' +
      (flame ? Adventure.stage(t, egg, p.label, level.schoolMode) : timed ? timerZone(level) : '<section class="egg-zone">' + egg + buddyHTML("idle") + '</section>') +
      '<section class="quiz">' +
      (flame ? '<div class="flame-quiz-heading"><span>' + (level.schoolMode ? 'LES POUVOIRS DU CALCUL · ' + p.label : 'LE POUVOIR DES ADDITIONS') + '</span><button class="sound-toggle" data-act="sound" aria-label="' + (Snd.isMuted() ? 'Activer le son' : 'Couper le son') + '" aria-pressed="' + Snd.isMuted() + '">' + (Snd.isMuted() ? '🔇' : '🔊') + '</button></div>' : '') +
      '<div class="prompt-row"><button class="speaker" data-act="listen" aria-label="' + TX.listen + '">🔊</button>' +
      '<div class="prompt" id="prompt"></div></div>' +
      '<div class="visual" id="visual"></div>' +
      (flame ? '<button class="flame-help" data-act="flame-help">' + (level.schoolMode ? '💡 Une astuce avec ' + Adventure.current().name : '✋ Comptons ensemble') + '</button>' : '') +
      '<div class="hint" id="hint" role="status" hidden></div>' +
      '<div class="answers" id="answers"></div>' +
      "</section></main></div>";
    drawProgress();
    if (timed) return showTimedStart();
    nextQuestion();
  }

  /* ---------- DÉFIS CHRONOMÉTRÉS ---------- */
  const records = () => (state.records = state.records || {});
  // Historique des chronos : state.trophies = { log: {id: [scores récents]}, dates: {id: date du record}, tries: {id: n} }
  const trophyBook = () => {
    const t = (state.trophies = state.trophies || {});
    t.log = t.log || {}; t.dates = t.dates || {}; t.tries = t.tries || {};
    return t;
  };
  const medalRow = (L, rec) => '<div class="timed-medals">' + medalSteps(L).map((x, i) =>
    '<span class="' + (rec >= x ? "got" : "") + '" title="' + medalLabel(i) + '">' + MEDALS[i].icon + " " + x + "</span>").join("") + "</div>";
  function timerZone(level) {
    return '<section class="egg-zone timer-zone"><div class="timer-ring" id="timer-ring" style="--p:1">' +
      '<svg viewBox="0 0 120 120" aria-hidden="true"><circle class="tr-bg" cx="60" cy="60" r="52"/><circle class="tr-fg" cx="60" cy="60" r="52" pathLength="100"/></svg>' +
      '<b id="t-left">' + level.timer + "</b><small>secondes</small></div>" +
      '<div class="timer-score"><span>✅ <b id="t-score">0</b> bonnes réponses</span><span>🏆 Record : <b>' + (records()[level.id] || 0) + "</b></span>" +
      "<span>🪙 +" + level.coinPerAnswer + " par bonne réponse</span></div>" + buddyHTML("idle") + "</section>";
  }

  function showTimedStart() {
    const L = G.level, rec = records()[L.id] || 0;
    const ov = document.createElement("div");
    ov.className = "overlay";
    ov.innerHTML = '<div class="card timed-card"><div class="timed-icon">⏱️</div><h2>' + L.title + "</h2>" +
      "<p><b>" + L.timer + " secondes</b> pour trouver un maximum de bonnes réponses !</p>" +
      '<ul class="timed-rules"><li>🪙 <b>' + L.coinPerAnswer + " pièces</b> par bonne réponse</li><li>🏆 Ton record : <b>" + rec + "</b>" +
      (L.recordBonus ? " · bats-le pour <b>+" + L.recordBonus + " pièces</b>" : "") + "</li></ul>" +
      medalRow(L, rec) +
      '<button class="big" data-act="timed-go">C’est parti !</button><button class="ghost" data-act="map">Plus tard</button></div>';
    $(".screen").appendChild(ov);
    Snd.speak({ text: L.title + ". Tu as " + L.timer + " secondes. Prêt ?", mood: "wonder" });
  }

  function startTimed() {
    const game = G;
    const ov = $(".overlay"); if (ov) ov.remove();
    Snd.stop();
    const cd = document.createElement("div");
    cd.className = "countdown";
    $(".screen").appendChild(cd);
    let n = 3;
    const step = () => {
      if (G !== game) return cd.remove();
      cd.classList.remove("pop"); void cd.offsetWidth; cd.classList.add("pop");
      if (n > 0) { cd.textContent = n--; Snd.sfx("tap"); return setTimeout(step, 750); }
      cd.textContent = "Partez !"; Snd.sfx("correct");
      setTimeout(() => cd.remove(), 650);
      game.timed.iv = setInterval(() => tick(game), 1000);
      nextQuestion();
    };
    step();
  }

  function tick(game) {
    if (G !== game) return clearInterval(game.timed.iv);
    const tm = game.timed;
    tm.left--;
    const ring = $("#timer-ring");
    if (ring) {
      ring.style.setProperty("--p", (tm.left / tm.total).toFixed(3));
      ring.classList.toggle("hurry", tm.left <= 10);
      $("#t-left").textContent = Math.max(0, tm.left);
    }
    if (tm.left <= 10 && tm.left > 0) Snd.sfx("tap");
    if (tm.left <= 0) { clearInterval(tm.iv); endTimed(game); }
  }

  function endTimed(game) {
    game.busy = true; game.over = true;
    cancelHelp(); Snd.stop();
    const L = game.level, base = game.p.levels[game.li], score = game.ok;
    const prev = records()[L.id] || 0, newRec = score > prev;
    const bonus = newRec && score > 0 ? L.recordBonus || 0 : 0;
    const earned = score * L.coinPerAnswer + bonus;
    if (newRec) records()[L.id] = score;
    const book = trophyBook();
    book.tries[L.id] = (book.tries[L.id] || 0) + 1;
    book.log[L.id] = (book.log[L.id] || []).concat(score).slice(-8);
    if (newRec) book.dates[L.id] = new Date().toISOString().slice(0, 10);
    const medal = medalOf(L, score), oldMedal = medalOf(L, prev), newMedal = medal > oldMedal;
    const wasWorld = worldDone(game.p);
    if (score > 0) {
      const pr = prog(game.p.id);
      pr.done[base.id] = true;
      pr.tiers[base.id] = Math.max(pr.tiers[base.id] || 0, 1);
      celebrate = base.id;
    }
    wallet().coins += earned;
    persist();
    last = { li: game.li, t: 0, preview: false, earned };
    buddyMood("celebrate", 5000);
    const ov = document.createElement("div");
    ov.className = "overlay reveal";
    ov.innerHTML = '<div class="card reward-card timed-result' + (newRec ? " gold" : "") + '"><h2 class="rc-title">⏱️ Temps écoulé !</h2>' +
      '<div class="timed-big">' + score + "</div><p>bonne" + (score > 1 ? "s" : "") + " réponse" + (score > 1 ? "s" : "") + "</p>" +
      (newRec && score > 0 ? '<p class="new-record">🏆 Nouveau record !' + (bonus ? " +" + bonus + " pièces" : "") + "</p>" : "<p>Ton record : " + prev + "</p>") +
      (medal >= 0 ? '<p class="medal-won' + (newMedal ? " new" : "") + '"><span class="mw-icon">' + MEDALS[medal].icon + "</span> " +
        (newMedal ? "Nouvelle " + medalLabel(medal) + " !" : "Médaille " + MEDALS[medal].article + MEDALS[medal].name) + "</p>" : "") +
      nextMedalHTML(L, Math.max(score, prev)) +
      (earned ? '<div class="coin-reward"><span class="coin-spin" aria-hidden="true">🪙</span> +' + earned + " pièces <small>Tu en as " + coins() + "</small></div>" : "") +
      '<button class="big" data-act="timed-again">🔁 Rejouer</button>' +
      '<button class="ghost" data-act="trophies" data-from="map">🏆 Mes trophées</button>' +
      '<button class="ghost" data-act="map">🗺️ Retour aux défis</button><button class="ghost" data-act="shop" data-from="map">🛍️ La boutique</button></div>';
    $(".screen").appendChild(ov);
    if (newRec && score > 0) confetti($(".screen"), CONFETTI_GOLD, 70);
    if (newMedal) setTimeout(() => ov.isConnected && Snd.sfx("medal"), 900);
    if (earned) [0, 120, 240].forEach((ms) => setTimeout(() => ov.isConnected && Snd.sfx("coin"), 500 + ms));
    Snd.speak({ text: "Temps écoulé ! Tu as trouvé " + score + " bonne" + (score > 1 ? "s" : "") + " réponse" + (score > 1 ? "s" : "") + "." +
      (newMedal ? " Tu gagnes la " + medalLabel(medal) + " !" : newRec && score > 0 ? " C'est un nouveau record !" : ""), mood: "praise" });
    if (!wasWorld && worldDone(game.p)) queueParty(ov, game.p);
  }

  function nextMedalHTML(L, best) {
    const steps = medalSteps(L), i = steps.findIndex((x) => best < x);
    if (i < 0) return '<p class="tro-next">💎 Toutes les médailles ! Bravo !</p>';
    const n = steps[i] - best;
    return '<p class="tro-next">Encore ' + n + " bonne" + (n > 1 ? "s" : "") + " réponse" + (n > 1 ? "s" : "") + " pour " + MEDALS[i].icon + "</p>";
  }

  // La fête « Monde terminé ! » arrive quelques secondes après la carte de récompense.
  // Si l'enfant quitte la carte avant, la fête l'attend sur la carte ou l'accueil.
  let pendingParty = null;
  function queueParty(ov, p) {
    pendingParty = p;
    setTimeout(() => { if (ov.isConnected) playPendingParty(); }, 4200);
  }
  function playPendingParty() {
    const p = pendingParty;
    if (!p) return;
    pendingParty = null;
    const title = p.mode ? "Aventure " + p.label : isDefis(p) ? p.label : "Parcours " + p.label;
    showParty("Monde terminé !", "Tu as fini « " + title + " » ! 🎉",
      "Bravo ! Tu as terminé tout le monde " + title + " ! Regarde, c'est la danse de la victoire !");
  }

  /* ---------- QUESTION BONUS ----------
     En fin d'étape : un problème en plusieurs étapes (js/bonus.js). Gains : CP 12 / 18 / 25, CE2 15 / 25 / 35
     selon la difficulté ; la moitié si on l'a déjà réussi sur cette étape. state.bonus["idNiveau:difficulté"] = réussites */
  const BONUS_COINS = { cp: [12, 18, 25], ce2: [15, 25, 35] };
  const bonusBook = () => (state.bonus = state.bonus || {});
  function bonusPrize(p, base, t) {
    const list = BONUS_COINS[classOf(p)] || BONUS_COINS.cp, full = list[Math.min(t, list.length - 1)];
    return bonusBook()[base.id + ":" + t] ? Math.ceil(full / 2) : full;
  }
  function openBonus(btn) {
    if (!last || !current || window.BonusQuest.isOpen()) return;
    const base = current.levels[last.li], t = last.t, key = base.id + ":" + t, cid = buddyId();
    window.BonusQuest.open({
      classe: classOf(current), level: resolve(base, t), tier: t, prize: bonusPrize(current, base, t), cid,
      figureHTML: Adventure.figure(cid, companionForm(cid), "idle"),
      onWin: (coinsWon, solved) => {
        wallet().coins += coinsWon;
        if (solved) bonusBook()[key] = (bonusBook()[key] || 0) + 1;
        persist();
        app.querySelectorAll(".coin-reward small").forEach((s) => (s.textContent = "Tu en as " + coins()));
        btn.classList.add("done"); btn.disabled = true;
        btn.innerHTML = '<span class="bq-gift">' + (solved ? "🏆" : "📝") + "</span><span>" + (solved ? "Question bonus réussie !" : "Question bonus terminée") + "<small>+" + coinsWon + " 🪙</small></span>";
      }
    });
  }

  /* ---------- CRÉDITS (les licences CC BY / CC BY-SA des cris d'animaux demandent de citer les auteurs) ---------- */
  function showCredits() {
    G = null; Snd.stop();
    const S = window.ANIMAL_SOUNDS || {}, M = window.MegaDefis;
    const animal = (id) => { const m = M && M.ALL.find((x) => x.animal.id === id); return m ? m.animal.e + " " + m.animal.name : id; };
    const rows = Object.keys(S).map((id) => { const s = S[id]; return "<li><b>" + esc(animal(id)) + "</b> — " + esc(s.by) + " · " + esc(s.lic) +
      ' · <a href="https://commons.wikimedia.org/wiki/File:' + encodeURI(s.src) + '" target="_blank" rel="noopener">Wikimedia Commons</a></li>'; }).join("");
    app.innerHTML = '<div class="screen credits"><header class="bar"><button class="btn-round" data-act="home" aria-label="Retour">⬅️</button>' +
      '<div class="title">ℹ️ Crédits</div><span></span></header><main class="credits-body">' +
      "<h2>🎮 Maths Aventure</h2><p>Un jeu de calcul pour le CP et le CE2, fait à la maison. Aucune publicité. Les parties restent sur l’appareil, ou dans le dépôt GitHub privé de la famille quand le partage est activé (mot de passe).</p>" +
      "<h2>🔊 Cris d'animaux</h2><p>Vrais enregistrements venant de Wikimedia Commons, utilisés sans modification (seul un extrait est joué). Merci à leurs auteurs :</p><ul>" + rows + "</ul>" +
      "<p><small>Licences : CC0 et domaine public (libres), CC BY (citer l'auteur), CC BY-SA (citer l'auteur, partage dans les mêmes conditions). " +
      "Quand un fichier manque, l'animal garde un cri synthétisé par le jeu.</small></p>" +
      "<h2>🗣️ Voix et chansons</h2><p>Les quatre compagnons utilisent des voix de synthèse enregistrées avec Piper. Les leçons et les présentations des animaux des méga défis utilisent des voix Microsoft Edge préenregistrées. Les phrases générées en cours de jeu sont lues par le navigateur.</p>" +
      "<p>Les paroles, les mélodies et l’accompagnement des deux comptines ont été composés pour Maths Aventure. Le chant est synthétique.</p>" +
      '<p>Piper utilise les corpus vocaux <a href="https://datashare.ed.ac.uk/handle/10283/2353">SIWIS</a> et <a href="https://www.openslr.org/94/">Multilingual LibriSpeech</a> (CC BY 4.0), ainsi que <a href="https://github.com/marytts/upmc-jessica-data">UPMC Jessica</a> et <a href="https://github.com/marytts/upmc-pierre-data">UPMC Pierre</a> (CC BY-SA 4.0).</p>' +
      "</main></div>";
  }

  /* ---------- ALBUM DES TROPHÉES ---------- */
  const trophyNav = { from: "home" };
  function showTrophies() {
    G = null; Snd.stop();
    const me = window.Players.current() || {}, cls = me.classe;
    const groups = CFG.profiles.filter((p) => isDefis(p) && p.levels.some((l) => l.timer))
      .sort((a, b) => (classOf(b) === cls) - (classOf(a) === cls));
    const book = trophyBook();
    const count = [0, 0, 0, 0];
    let total = 0;
    groups.forEach((p) => p.levels.filter((l) => l.timer).forEach((l) => { total++; const m = medalOf(l, records()[l.id] || 0); for (let i = 0; i <= m; i++) count[i]++; }));
    const date = (d) => d ? d.slice(8, 10) + "/" + d.slice(5, 7) + "/" + d.slice(0, 4) : "";
    let k = 0;
    app.innerHTML = '<div class="screen trophies"><header class="bar"><button class="btn-round" data-act="trophies-back" aria-label="Retour">⬅️</button>' +
      '<div class="title">🏆 Mes trophées</div><span class="bar-right">' + coinPill() + "</span></header>" +
      '<div class="tro-summary">' + MEDALS.map((m, i) => '<span class="' + (count[i] ? "" : "dim") + '">' + m.icon + " " + count[i] + " / " + total + "</span>").join("") + "</div>" +
      groups.map((p) => '<section class="tro-group"><h2>' + p.avatar + " " + p.label + '</h2><div class="tro-shelf">' +
        p.levels.map((l, li) => {
          if (!l.timer) return "";
          const rec = records()[l.id] || 0, m = medalOf(l, rec), steps = medalSteps(l);
          const log = book.log[l.id] || [], top = Math.max(steps[3], rec, 1);
          const bars = log.length > 1 ?'<div class="tro-bars" title="Tes dernières parties">' + log.map((s) =>
            '<i class="' + (s === rec && rec ? "best" : "") + '" style="--h:' + Math.round((s / top) * 100) + '%"></i>').join("") + "</div>" : "";
          return '<div class="tro-card m' + m + '" style="--i:' + k++ + '" data-trophy="' + p.id + ":" + li + '">' +
            '<span class="tro-medal">' + (m >= 0 ? MEDALS[m].icon : "🏆") + "</span>" +
            '<b class="tro-title">' + l.icon + " " + l.title + "</b>" +
            (rec ? '<span class="tro-rec">' + rec + " <small>bonnes réponses</small></span>" +
              '<span class="tro-meta">' + (book.dates[l.id] ? "Record du " + date(book.dates[l.id]) + " · " : "") + (book.tries[l.id] || 0) + " partie" + ((book.tries[l.id] || 0) > 1 ? "s" : "") + "</span>"
              : '<span class="tro-meta">Pas encore joué</span>') +
            '<div class="tro-steps">' + steps.map((x, i) => '<span class="' + (rec >= x ? "got" : "") + '">' + MEDALS[i].icon + " " + x + "</span>").join("") + "</div>" +
            bars + nextMedalHTML(l, rec) +
            '<button class="big tro-go" data-trophy-play="' + p.id + ":" + li + '">⏱️ Jouer</button></div>';
        }).join("") + "</div></section>").join("") +
      (total ? "" : '<p class="tro-empty">Aucun défi chronométré pour l’instant.</p>') + "</div>";
    if (count[0]) setTimeout(() => Snd.sfx("sparkle"), 300);
  }

  function touchTrophy(card) {
    const [pid, li] = card.dataset.trophy.split(":");
    const p = CFG.profiles.find((x) => x.id === pid), l = p.levels[+li];
    const rec = records()[l.id] || 0, m = medalOf(l, rec);
    card.classList.remove("spin"); void card.offsetWidth; card.classList.add("spin");
    burst(card, m >= 0 ? [MEDALS[m].icon, "✨", "⭐"] : ["✨", "⭐"], 8);
    Snd.sfx(m >= 0 ? "medal" : "pop");
    Snd.speak({ text: rec ? l.title + " : ton record est de " + rec + " bonnes réponses." + (m >= 0 ? " Tu as la " + medalLabel(m) + " !" : "")
      : l.title + " : tu n'as pas encore joué. Essaie de gagner une médaille !", mood: "praise" });
  }

  function drawProgress() {
    if (G.timed) { const s = $("#t-score"); if (s) s.textContent = G.ok; $("#stars").innerHTML = '<span class="count">✅ ' + G.ok + "</span>"; return; }
    const goal = G.level.goal;
    $("#stars").innerHTML = goal > 10
      ? '<span class="count">⭐ ' + G.ok + " / " + goal + "</span>"
      : '<span class="on">' + "⭐".repeat(G.ok) + '</span><span class="off">' + "⭐".repeat(goal - G.ok) + "</span>";
    const cracks = app.querySelectorAll(".crack");
    const n = Math.ceil((G.ok / goal) * cracks.length);
    cracks.forEach((c, i) => c.classList.toggle("on", i < n));
    $("#egg").style.setProperty("--glow", (G.ok / goal).toFixed(2));
    const progress = $("#flame-progress");
    if (progress) progress.textContent = G.ok + " / " + goal + " pouvoirs pour réveiller l’œuf";
  }

  function makeChoices(ex, n) {
    if (ex.options) return ex.keepOrder ? ex.options.slice() : shuffle(ex.options);
    const a = ex.answer, set = new Set();
    const max = ex.maxChoice ?? Infinity;
    const pool = (ex.distractors || []).concat([a + 1, a - 1, a + 2, a - 2, a + 3, a + 10, a - 10, a + 4, a + 5, a - 3, a - 4]).filter((x) => x <= max);
    const pref = (ex.distractors || []).filter((x) => x >= 0 && x !== a && x <= max).sort(() => Math.random() - 0.5).slice(0, 2);
    pref.forEach((x) => set.add(x));
    const rest = pool.filter((x) => x >= 0 && x !== a).sort(() => Math.random() - 0.5);
    for (const x of rest) { if (set.size >= n - 1) break; set.add(x); }
    return [...set].slice(0, n - 1).concat(a).sort(() => Math.random() - 0.5);
  }

  function nextQuestion() {
    const first = !G.ex;
    const gen = TYPES[G.level.type];
    if (!gen) { $("#prompt").textContent = "Type d'exercice inconnu : " + G.level.type; return; }
    let ex, st;
    for (let i = 0; i < 10; i++) {
      st = stretchedParams(G);
      ex = gen(Object.assign({}, st.params, { questionIndex: G.ok }));
      if (ex.key !== G.lastKey) break;
    }
    G.ex = ex; G.lastKey = ex.key; G.wrong = 0; G.typed = ""; G.busy = false;
    G.helping = false; G.interaction++;
    const pr = $("#prompt");
    pr.textContent = ex.prompt;
    pr.classList.toggle("long", !!ex.long);
    $("#visual").innerHTML = ex.schoolMode ? '<div class="flame-challenge-intro"><b>' + ex.topic + '</b><span>Prends ton temps pour chercher une astuce.</span></div>' : ex.visual || "";
    const hint = $("#hint"); hint.hidden = true; hint.textContent = ""; hint.classList.remove("guided");
    // petite étiquette quand la question pousse au-delà de la difficulté choisie
    const row = $(".prompt-row"), oldTag = $(".push-tag");
    if (oldTag) oldTag.remove();
    if (row && st && st.changed && st.s >= 0.35) {
      const tag = document.createElement("span");
      tag.className = "push-tag" + (st.beyond ? " beyond" : "");
      tag.textContent = st.beyond ? "🚀 Au-delà !" : "🔥 Plus dur !";
      row.appendChild(tag);
    }
    const ans = $("#answers");
    if (G.level.input === "numpad" && !ex.options) {
      ans.className = "answers numpad";
      ans.innerHTML = '<div class="display" id="display">?</div><div class="keys">' +
        [1, 2, 3, 4, 5, 6, 7, 8, 9].map((d) => '<button data-k="' + d + '">' + d + "</button>").join("") +
        '<button data-k="del" class="k-del" aria-label="Effacer">⌫</button><button data-k="0">0</button>' +
        '<button data-k="ok" class="k-ok" aria-label="Valider">✔</button></div>';
    } else {
      const opts = makeChoices(ex, G.level.choices || 4);
      const wide = opts.some((v) => String(v).length > 4);
      ans.className = "answers choices" + (opts.length === 3 ? " three" : "") + (wide ? " wide" : "");
      ans.innerHTML = opts.map((v) => '<button class="choice" data-v="' + esc(v) + '">' + esc(v) + "</button>").join("");
    }
    const help = $('[data-act="flame-help"]'); if (help) help.disabled = false;
    if (G.level.adventure) Adventure.react("idle", ex.schoolMode ? "À toi de trouver ! Je peux te montrer une astuce si tu veux." : G.t === 2 ? "Essaie de tête. Mes pommes sont là si tu as besoin !" : "Réunis les pommes des deux groupes !");
    const question = { text: ex.speech, key: ex.audioKey, mood: "instruction" };
    Snd.speak(first && G.level.adventure ? [G.level.schoolMode ? Adventure.modeLines[G.level.schoolMode] : Adventure.lines.intro, question] : question);
  }

  async function helpWithApples(withRetry) {
    if (!G || G.busy || G.helping || !G.level.adventure) return;
    const game = G, ex = G.ex, interaction = ++G.interaction;
    const valid = () => G === game && G.ex === ex && G.interaction === interaction && !G.busy;
    G.helping = true;
    const help = $('[data-act="flame-help"]'); if (help) help.disabled = true;
    if (ex.schoolMode) $("#visual").innerHTML = Adventure.explanationHTML(ex);
    else if (!$(".apple-workshop")) $("#visual").innerHTML = Adventure.apples(...ex.terms);
    Adventure.react("thinking", ex.schoolMode ? "Un calcul se résout une étape à la fois." : "On compte doucement, une pomme après l’autre.");
    try {
      if (withRetry) await Snd.speak(ex.schoolMode ? Adventure.modeLines.retry : Adventure.lines.retry);
      if (valid()) await (ex.schoolMode ? Adventure.explain(ex, valid) : Adventure.countTogether(ex, valid));
    } finally {
      if (G === game && G.interaction === interaction) { G.helping = false; if (help && help.isConnected) help.disabled = false; }
    }
  }

  function cancelHelp() {
    G.interaction++; G.helping = false;
    const help = $('[data-act="flame-help"]'); if (help) help.disabled = false;
    const workshop = $(".apple-workshop.counting");
    if (workshop) { workshop.classList.remove("counting"); workshop.querySelector(".apple-caption").textContent = "Deux groupes… combien en tout ?"; }
  }

  function onKey(k) {
    if (!G || G.busy) return;
    const disp = $("#display");
    if (!disp) return;
    if (k === "del") G.typed = G.typed.slice(0, -1);
    else if (k === "ok") { if (G.typed !== "") submit(String(parseInt(G.typed, 10)), null); return; }
    else if (G.typed.length < 6) G.typed += k;
    Snd.sfx("tap");
    disp.textContent = G.typed === "" ? "?" : G.typed;
    disp.classList.remove("bad");
  }

  function submit(value, btn) {
    if (!G || G.busy) return;
    const ex = G.ex;
    const game = G;
    cancelHelp();
    Snd.stop();
    if (String(value) === String(ex.answer)) {
      G.busy = true; G.ok++;
      if (G.wrong === 0) G.streak++;
      if (btn) btn.classList.add("good");
      const disp = $("#display"); if (disp) disp.classList.add("good");
      // La mélodie monte avec la série ; à 2, 5 et 10 d'affilée, une fête de plus en plus grande.
      Snd.sfx("correct", G.streak);
      const combo = window.Celebrate ? window.Celebrate.combo(G.streak, { timed: !!G.timed }) : { level: 0 };
      // Petite récompense qui s'envole de la bonne réponse
      if (window.FX) window.FX.float(btn || disp, G.timed ? "+" + G.level.coinPerAnswer + " 🪙" : "+1 ⭐");
      if (G.timed) {
        // Chrono : on enchaîne vite, sans phrase de félicitations.
        drawProgress();
        buddyMood("happy", 900);
        const ring = $("#timer-ring"); if (ring) burst(ring, ["✨", "⭐"], 6);
        setTimeout(() => { if (G === game && G.ex === ex && !G.over) nextQuestion(); }, 280);
        return;
      }
      setTimeout(() => { if (G === game && G.ex === ex) Snd.sfx("crack"); }, 350);
      const egg = $("#egg");
      egg.classList.remove("wobble"); void egg.offsetWidth; egg.classList.add("wobble");
      burst(egg, ["✨", "⭐", "💫"], 10);
      drawProgress();
      // Grandes séries (5, 10…) : le compagnon le dit à voix haute ; à 2, le bandeau suffit.
      const streakMsg = combo.level >= 2 ? combo.text : "";
      let line;
      if (G.level.adventure) {
        const praise = ex.schoolMode ? Adventure.modeLines.praise : Adventure.lines.praise;
        line = streakMsg ? { text: noEmoji(streakMsg), mood: "praise", speaker: Adventure.current().id } : praise[(G.ok - 1) % praise.length];
        Adventure.react(streakMsg ? "celebrate" : "happy", line.text);        const apples = $(".apple-workshop");
        if (apples) {
          Adventure.joinApples(apples).then(() => { if (apples.isConnected) apples.classList.add("solved"); });
          apples.querySelector(".apple-caption").textContent = ex.terms[0] + " + " + ex.terms[1] + " = " + ex.answer + " !";
        }
      } else {
        if (combo.level < 3) buddyMood(streakMsg ? "celebrate" : "happy", 1600); // à 10, il danse déjà
        line = streakMsg ? { text: noEmoji(streakMsg), mood: "praise", speaker: buddyId() } : quipOf("praise", TX.praise, "praise_");
        if (window.FX) window.FX.say($(".buddy"), line.text);
      }
      // La suite attend aussi la fin de la réplique, même si elle dépasse le délai minimum.
      Promise.all([Snd.speak(line), new Promise((r) => setTimeout(r, GP.nextDelayMs))]).then(() => {
        if (G !== game || G.ex !== ex || !G.busy) return;
        G.ok >= G.level.goal ? hatch() : nextQuestion();
      });
    } else {
      if (window.Celebrate) window.Celebrate.comboBreak(G.streak);
      G.wrong++; G.streak = 0; G.errs = (G.errs || 0) + 1;
      Snd.sfx("wrong");
      // Le compagnon de route fait une petite mine triste, puis encourage
      buddyMood("sad", 1400);
      const retryLine = quipOf("retry", TX.retry, "retry_");
      if (window.FX && !G.timed) window.FX.say($(".buddy"), retryLine.text);
      const hint = $("#hint");
      if (btn) { btn.classList.add("bad"); btn.disabled = true; }
      const disp = $("#display");
      if (disp) { disp.classList.add("bad"); G.typed = ""; setTimeout(() => { if (disp.isConnected) { disp.textContent = "?"; disp.classList.remove("bad"); } }, 700); }
      if (disp && G.wrong >= GP.maxWrongBeforeReveal) {
        // On ne donne jamais la réponse : on montre les étapes, et l'enfant fait le dernier calcul.
        hint.hidden = false;
        const later = () => {
          G.busy = true;
          hint.textContent = "🔁 " + TX.skipLater;
          Promise.all([Snd.speak({ text: TX.skipLater, mood: "gentle", speaker: buddyId() }), new Promise((r) => setTimeout(r, G.timed ? 900 : 2800))]).then(() => {
            if (G === game && G.ex === ex && G.busy && !G.over) nextQuestion();
          });
        };
        if (G.timed || G.wrong >= GP.maxWrongBeforeReveal + 2) return later(); // jamais bloqué : on la garde pour plus tard
        if (G.wrong === GP.maxWrongBeforeReveal) return showGuide(ex, hint);
        Snd.speak({ text: pick(["Refais juste le dernier calcul, tu y es presque !", "Regarde bien la dernière étape. C'est toi le chef du calcul !"]), mood: "gentle", speaker: buddyId() });
        return;
      }
      hint.hidden = false; hint.textContent = "💡 " + ex.hint;
      if (G.timed) return; // chrono : l'indice s'affiche, sans voix
      if (G.level.adventure) helpWithApples(true);
      else Snd.speak([retryLine, { text: ex.hint, mood: "gentle", speaker: buddyId() }]);
    }
  }

  /* Après plusieurs erreurs : les étapes du calcul, sans le résultat final (« = ? »).
     ex.steps (fourni par le type d'exercice) ou, à défaut, l'indice. */
  const sayMath = (t) => String(t).replace(/−/g, " moins ").replace(/×/g, " fois ").replace(/÷/g, " divisé par ").replace(/= \?/g, " égale combien ?").replace(/→/g, ",");
  function showGuide(ex, hint) {
    const steps = ex.steps && ex.steps.length ? ex.steps : [ex.hint];
    hint.innerHTML = '<b class="guide-title">💡 Les étapes… le dernier calcul, c’est toi qui le fais !</b><ol class="guide">' +
      steps.map((s, i) => '<li style="animation-delay:' + (i * 0.5).toFixed(1) + 's">' + esc(s).replace(/= \?/, '= <b class="bq-q">?</b>') + "</li>").join("") + "</ol>";
    hint.classList.add("guided");
    Snd.speak([{ text: "Regarde, je te montre les étapes. Le dernier calcul, c'est toi qui le fais !", mood: "gentle", speaker: buddyId() }]
      .concat(steps.map((s) => ({ text: sayMath(s), mood: "gentle", speaker: buddyId() }))));
  }

  /* Éclosion en 3 temps :
     1. l'œuf tremble de plus en plus, des rayons de lumière sortent des fissures
     2. éclair, la coquille saute, la créature sort de l'œuf, confettis
     3. carte de récompense : rayons tournants, créature qui bondit, étoiles une à une */
  async function hatch() {
    if (!G) return;
    buddyMood("celebrate", 5000);
    const game = G;
    const { p, li, t, level } = G;
    const egg = $("#egg"), scr = $(".screen");
    if (!egg) return;
    const base = p.levels[li], nt = tiersOf(base).length, gold = t >= 2;
    if (level.adventure) {
      const scene = $(".flame-scene");
      scene.classList.add("hatching");
      Adventure.react("wonder", Adventure.lines.suspense.text);
      await Snd.speak(Adventure.lines.suspense);
      if (G !== game || !egg.isConnected) return;
      scene.classList.add("peeking");
      Adventure.react("wonder", Adventure.lines.peek.text);
      await Snd.speak(Adventure.lines.peek);
      if (G !== game || !egg.isConnected) return;
    }
    egg.classList.add("shake", "charging");
    Snd.sfx("rise");
    [200, 480, 700, 880].forEach((ms) => setTimeout(() => egg.isConnected && Snd.sfx("crack"), ms));
    setTimeout(() => {
      if (G !== game || !egg.isConnected) return;
      egg.classList.remove("shake"); egg.classList.add("hatched");
      if (!level.adventure) flash(scr, gold);
      Snd.sfx("hatch");
      const em = document.createElement("div");
      em.className = "emerge" + (t ? " evolve" : "");
      em.innerHTML = rewardHTML(level.reward, false, nt > 1 ? t + 1 : 0);
      egg.appendChild(em);
      if (level.adventure) { $(".flame-scene").classList.add("hatched-scene"); Adventure.react("celebrate", "La magie est réveillée !"); }
      burst(egg, gold ? ["👑", "✨", "⭐", "🌟", "💛"] : ["🎉", "✨", "⭐", "🎊", "💖"], 26);
      confetti(scr, gold ? CONFETTI_GOLD : CONFETTI, 70);
      let earned = 0, world = false;
      if (!G.preview) {
        const wasWorld = worldDone(p);
        const pr = prog(p.id);
        const before = tiersDone(p, base);
        pr.done[base.id] = true;
        pr.tiers[base.id] = Math.max(pr.tiers[base.id] || 0, t + 1);
        // Pièces : plus la difficulté est haute, plus on gagne ; rejouer rapporte un petit bonus.
        // Les défis difficiles fixent leurs propres gains (level.coins, level.replayCoins).
        const first = level.coins || W.REWARDS.firstTime;
        earned = before >= t + 1 ? (level.replayCoins ?? W.REWARDS.replay) : first[Math.min(t, first.length - 1)];
        wallet().coins += earned;
        persist();
        celebrate = base.id;
        world = !wasWorld && worldDone(p);
      }
      // Élan : sans (presque) d'erreur, la prochaine partie ira un peu plus loin
      let elanMove = 0;
      if (!G.preview && !level.adventure) {
        const k = base.id + ":" + t, book = pushBook(), e0 = book[k] || 0, errs = G.errs || 0;
        const e1 = errs <= 1 ? Math.min(ELAN_MAX, e0 + 1) : errs >= Math.ceil((level.goal || 5) / 2) ? Math.max(0, e0 - 1) : e0;
        if (e1 !== e0) { book[k] = e1; persist(); }
        elanMove = e1 > e0 ? e1 : e1 < e0 ? -1 : 0;
      }
      last = { li, t, preview: G.preview, earned, world, elanMove };
      setTimeout(() => { if (G === game && egg.isConnected) showRewardCard(p, li, t, level); }, level.adventure ? 2100 : 1500);
    }, level.adventure && Adventure.reduced() ? 50 : 1150);
  }

  function showRewardCard(p, li, t, level) {
    const base = p.levels[li], nt = tiersOf(base).length, d = diff(t);
    const hasHarder = t + 1 < nt, hasNext = !G.preview && li + 1 < p.levels.length;
    const bonusOk = !!window.BonusQuest && !G.preview && !level.timer;
    const title = t === 0 ? TX.hatchTitle : fmt(TX.tierTitle, { tier: d.label });
    const STAR_DELAY = 1.1, STAR_STEP = 0.35;
    let pips = "";
    for (let i = 0; i < nt; i++) {
      pips += i <= t
        ? '<span class="pip' + (i === t ? " new" : "") + '" style="animation-delay:' + (STAR_DELAY + i * STAR_STEP).toFixed(2) + 's">⭐</span>'
        : '<span class="pip off">⭐</span>';
    }
    let delay = STAR_DELAY + nt * STAR_STEP;
    const rise = () => ' style="animation-delay:' + (delay += 0.1).toFixed(2) + 's"';
    const ov = document.createElement("div");
    ov.className = "overlay reveal";
    ov.innerHTML = '<div class="card reward-card' + (t >= 2 ? " gold" : t === 1 ? " silver" : "") + '">' +
      '<h2 class="rc-title">🎉 ' + title + "</h2>" +
      '<div class="reward-stage"><div class="sunburst"></div>' +
      '<div class="reward-media' + (t ? " evolve" : "") + '">' + rewardHTML(level.reward, true, nt > 1 ? t + 1 : 0) + "</div>" +
      (level.adventure ? "" : buddyHTML("celebrate", "buddy-cheer")) + sparkles(8) + "</div>" +
      (nt > 1 ? '<div class="big-stars">' + pips + "</div>" : "") +
      '<p class="rc-name">' + (t === 0 ? TX.discovered : TX.powered) + " :<br><b>" + level.reward.name + "</b></p>" +
      (level.adventure ? '<p class="flame-evolution">' + Adventure.use(level.adventure).evolution[t] + "</p>" : "") +
      (last && last.elanMove > 0 ? '<p class="push-up">' + (last.elanMove >= ELAN_MAX
        ? "🌟 Élan au maximum ! Les prochaines questions iront au-delà" + (t + 1 >= nt ? " de ta classe." : " de cette difficulté.")
        : "🚀 Ton élan monte (" + last.elanMove + "/" + ELAN_MAX + ") : la prochaine fois, ce sera un peu plus dur !") + "</p>" : "") +
      (last && last.earned ? '<div class="coin-reward" style="animation-delay:' + (delay - 0.3).toFixed(2) + 's"><span class="coin-spin" aria-hidden="true">🪙</span> +' + last.earned +
        ' pièces <small>Tu en as ' + coins() + "</small></div>" : "") +
      (bonusOk ? '<button class="bonus-btn rise" data-act="bonus"' + rise() + '><span class="bq-gift" aria-hidden="true">🎁</span><span>Question bonus !<small>Un défi en plusieurs étapes · +' + bonusPrize(p, base, t) + " 🪙</small></span></button>" : "") +
      (hasHarder ? '<button class="big rise" data-act="harder"' + rise() + ">" + diff(t + 1).icon + " " + fmt(TX.harderBtn, { tier: diff(t + 1).label }) + "</button>" : "") +
      (hasNext ? '<button class="big alt rise" data-act="next"' + rise() + ">" + TX.nextLevelBtn + " ➡️</button>" : "") +
      '<button class="ghost rise" data-act="map"' + rise() + ">🗺️ " + TX.continueBtn + '</button><button class="ghost rise" data-act="album"' + rise() + ">📖 " + TX.albumBtn + "</button>" +
      (last && last.earned ? '<button class="ghost rise" data-act="shop" data-from="map"' + rise() + ">🛍️ La boutique</button>" : "") + "</div>";
    $(".screen").appendChild(ov);
    if (last && last.earned) [0, 0.12, 0.24].forEach((s) => setTimeout(() => ov.isConnected && Snd.sfx("coin"), (STAR_DELAY + nt * STAR_STEP - 0.3 + s) * 1000));
    burst($(".reward-stage", ov), ["🎉", "🎊", "⭐", "✨"], 24);
    if (last && last.world) queueParty(ov, p);
    setTimeout(() => ov.isConnected && Snd.sfx("pop"), 250);
    if (nt > 1) for (let i = 0; i <= t; i++) setTimeout(() => ov.isConnected && Snd.sfx(i === t ? "sparkle" : "pop"), (STAR_DELAY + i * STAR_STEP) * 1000);
    Snd.speak(level.adventure ? Adventure.lines.done[t] : t === 0
      ? { text: fmt(TX.levelDone, { reward: level.reward.name }), key: "done_" + base.id, speaker: buddyId(), mood: "praise" }
      : { text: fmt(TX.tierDone, { reward: level.reward.name, tier: d.label }), key: "done_" + base.id + "_" + t, speaker: buddyId(), mood: "praise" });
  }

  /* ---------- événements ---------- */
  let current = null, resetArmed = false;
  app.addEventListener("click", (e) => {
    const b = e.target.closest("button");
    if (!b) {
      // clic sur le fond sombre : ferme le choix de difficulté
      if (e.target.classList.contains("overlay") && $(".tier-card", e.target)) e.target.remove();
      // toucher un trophée : il tourne et on entend son record
      const tc = e.target.closest(".tro-card");
      if (tc) touchTrophy(tc);
      return;
    }
    if (b.dataset.trophyPlay) {
      const [pid, li] = b.dataset.trophyPlay.split(":");
      current = CFG.profiles.find((x) => x.id === pid);
      Snd.sfx("tap");
      return showGame(current, +li, 0);
    }
    if (b.disabled) return;
    if (b.dataset.shopComp) {
      shop.cid = b.dataset.shopComp; shop.sel = null; wallet().wardrobe.buddy = shop.cid; persist(); showShop();
      const c = Adventure.companions[shop.cid];
      Snd.sfx("tap"); Snd.speak(Object.assign({ speaker: c.id }, c.greeting));
      return;
    }
    if (b.dataset.shopSlot) { shop.slot = b.dataset.shopSlot; shop.sel = null; Snd.sfx("tap"); return showShop(); }
    if (b.dataset.item) { shop.sel = shop.sel === b.dataset.item ? null : b.dataset.item; Snd.sfx("tap"); return showShop(); }
    if (b.dataset.companion) {
      const c = Adventure.companions[b.dataset.companion];
      const fig = b.querySelector(".dragon");
      if (fig) { fig.dataset.mood = "celebrate"; setTimeout(() => { if (fig.isConnected) fig.dataset.mood = "idle"; }, 1700); }
      burst(b, ["✨", "💖", "⭐"], 8);
      Snd.sfx("pop");
      Snd.speak(Object.assign({ speaker: c.id }, c.greeting));
      return;
    }
    if (b.dataset.flameMode) {
      current = CFG.flameModes.find((p) => p.mode === b.dataset.flameMode);
      Snd.sfx("tap"); return showMap(current);
    }
    if (b.dataset.p) { current = CFG.profiles.find((x) => x.id === b.dataset.p); Snd.sfx("tap"); return showMap(current); }
    if (b.dataset.l !== undefined) { Snd.sfx("tap"); return showTierPicker(current, +b.dataset.l); }
    if (b.dataset.t !== undefined) { Snd.sfx("tap"); return showGame(current, pickedLevel, +b.dataset.t, pickedPreview); }
    if (b.dataset.pet !== undefined) return petCreature(b, current);
    if (b.dataset.v !== undefined) return submit(b.dataset.v, b);
    if (b.dataset.k !== undefined) return onKey(b.dataset.k);
    switch (b.dataset.act) {
      case "flame-demo": return showFlameModes();
      case "songs": G = null; return Songs?.show(app);
      case "megas": G = null; Snd.sfx("tap"); return window.MegaDefis ? window.MegaDefis.show() : null;
      case "trophies": trophyNav.from = b.dataset.from || "home"; Snd.sfx("tap"); return showTrophies();
      case "trophies-back": return trophyNav.from === "map" && current ? showMap(current) : showHome();
      case "bonus": Snd.stop(); return openBonus(b);
      case "dance": Snd.stop(); return showParty("La danse de la victoire !", "Chaque compagnon a sa danse à lui 💃", null);
      case "shop": G = null; Snd.stop(); shop.from = b.dataset.from || "home"; shop.sel = null; Snd.sfx("tap");
        if (enterShop()) { showShop(); return shopVoice(pick(["Bienvenue à la boutique ! ", "Coucou, entre vite ! "]) + "Tu as " + minutesFr(SHOP_MS) +
          " pour faire tes achats. Regarde le sablier en haut : quand il est vide, la boutique fait une pause jusqu'à la fin de l'heure."); }
        return showShop();
      case "shop-back": return shop.from === "modes" ? showFlameModes() : shop.from === "map" && current ? showMap(current) : showHome();
      case "buy": case "wear": case "unwear": return shopAction(b.dataset.act);
      case "shop-random": return shopRandom();
      case "shop-catwalk": return shopCatwalk();
      case "flame-first-steps":
        current = CFG.profiles.find((p) => p.levels.some((l) => l.adventure === "flammeche"));
        showMap(current);
        return showTierPicker(current, current.levels.findIndex((l) => l.adventure === "flammeche"), true);
      case "home": G = null; return showHome();
      case "credits": Snd.sfx("tap"); return showCredits();
      case "map": G = null; return showMap(current);
      case "album": G = null; return showAlbum(current);
      case "close": { const ov = b.closest(".overlay"); if (ov) ov.remove(); Snd.stop(); return; }
      case "harder": G = null; Snd.sfx("tap"); return showGame(current, last.li, last.t + 1, last.preview);
      case "next": G = null; Snd.sfx("tap"); showMap(current); return showTierPicker(current, last.li + 1);
      case "flame-help": return helpWithApples(false);
      case "sound": {
        Snd.setMuted(!Snd.isMuted());
        b.setAttribute("aria-pressed", String(Snd.isMuted()));
        b.setAttribute("aria-label", Snd.isMuted() ? "Activer le son" : "Couper le son");
        b.textContent = Snd.isMuted() ? "🔇" : "🔊";
        return;
      }
      case "listen": if (G && G.ex && !G.busy) { cancelHelp(); Snd.speak({ text: G.ex.speech, key: G.ex.audioKey, mood: "instruction" }); } return;
      case "logout": G = null; Snd.stop(); return window.Players.logout();
      case "export-save": return window.Players.exportCurrent();
      case "timed-go": return startTimed();
      case "timed-again": G = null; Snd.sfx("tap"); return showGame(current, last.li, 0);
      case "edit-avatar": G = null; Snd.stop(); return window.Players.editAvatar();
      case "toggle-classes": showAllClasses = !showAllClasses; Snd.sfx("tap"); return showHome();
      case "reset":
        if (!resetArmed) { resetArmed = true; b.textContent = TX.resetConfirm; b.classList.add("armed"); setTimeout(() => { resetArmed = false; if (b.isConnected) { b.textContent = TX.reset; b.classList.remove("armed"); } }, 3000); }
        else { state = {}; persist(); resetArmed = false; showHome(); }
        return;
    }
  });
  app.addEventListener("pointerover", (e) => {
    if (!G || G.busy || !G.level.adventure) return;
    const choice = e.target.closest(".choice, .keys button");
    const dragon = $(".flame-character .dragon");
    if (choice && dragon) { const box = choice.getBoundingClientRect(); dragon.style.setProperty("--look-x", (box.left + box.width / 2 < window.innerWidth * .75 ? -3 : 3) + "px"); }
  });
  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape") { const ov = $(".overlay"); if (ov && $(".tier-card", ov)) ov.remove(); return; }
    if (!G) return;
    if (/^[0-9]$/.test(e.key)) onKey(e.key);
    else if (e.key === "Backspace") onKey("del");
    else if (e.key === "Enter") onKey("ok");
  });

  // Méga défis (js/mega.js) : leçon + entraînement + méga problème, et l'enclos des animaux gagnés
  if (window.MegaDefis) window.MegaDefis.init({
    state: () => state, persist, coinPill, cid: () => buddyId(),
    addCoins: (n) => { wallet().coins += n; persist(); app.querySelectorAll(".coin-pill b").forEach((b) => (b.textContent = coins())); },
    figure: (cid, mood) => Adventure.figure(cid, companionForm(cid), mood || "idle"),
    classe: () => (window.Players.current() || {}).classe || "cp"
  });

  // Écran « Qui es-tu ? », puis accueil avec la partie du joueur choisi.
  window.Players.boot((st) => { state = migrateDefis(st || {}); G = null; current = null; showAllClasses = false; showHome(); });
})();
