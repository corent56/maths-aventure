/* =====================================================================
   MON PARC EN 3D — visite interactive du parc des méga défis.
   En CSS 3D, sans bibliothèque (marche hors ligne et sur tablette).
   Le sol est un plateau découpé en espaces (ferme, mare, forêt, savane,
   jungle, banquise, océan) ; les animaux, arbres et panneaux sont des
   « images debout » qui font toujours face à la caméra.
   - glisser : tourner autour du parc (gauche/droite) et l'incliner (haut/bas)
   - molette, pincement à deux doigts ou ➕ ➖ : zoom
   - toucher un espace : on s'en approche ; toucher un animal : sa fiche
   Les espaces pas encore construits sont des chantiers 🚧.
   ===================================================================== */
window.Zoo3D = (function () {
  const Snd = window.GameAudio;
  const P = () => window.MegaDefis && window.MegaDefis.park;
  const reduced = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const T = 400; // côté d'une case du plateau
  // [colonne, ligne, largeur, hauteur] en cases
  const LAYOUT = { foret: [0, 0, 1, 1], banquise: [1, 0, 1, 1], ocean: [2, 0, 1, 1], jungle: [0, 1, 1, 1], ferme: [1, 1, 1, 1], mare: [2, 1, 1, 1], savane: [0, 2, 2, 1], entree: [2, 2, 1, 1] };
  const WORLD = 3 * T;
  // le décor debout de chaque espace : [emoji, x, y (0 à 1 dans l'espace), taille]
  const DECOR = {
    ferme: [["🛖", 0.22, 0.2, 80], ["🌳", 0.8, 0.16, 90], ["🌻", 0.12, 0.72, 34], ["🚜", 0.55, 0.12, 52], ["🌾", 0.42, 0.88, 32], ["🌷", 0.9, 0.9, 28], ["🪵", 0.08, 0.45, 30]],
    mare: [["🌾", 0.1, 0.12, 44], ["🪵", 0.88, 0.14, 36], ["🌿", 0.08, 0.88, 40], ["🪨", 0.92, 0.9, 32], ["🌼", 0.5, 0.08, 26], ["🌾", 0.94, 0.5, 38]],
    foret: [["🌲", 0.14, 0.14, 100], ["🌲", 0.42, 0.08, 76], ["🏔️", 0.8, 0.16, 130], ["🌲", 0.08, 0.6, 86], ["🍄", 0.5, 0.55, 26], ["🪵", 0.72, 0.72, 38], ["🌲", 0.9, 0.9, 76], ["🍂", 0.34, 0.86, 24]],
    savane: [["🌳", 0.08, 0.18, 96], ["🌳", 0.42, 0.1, 74], ["🌾", 0.22, 0.6, 34], ["🪨", 0.55, 0.3, 50], ["🌾", 0.95, 0.85, 30], ["🌿", 0.4, 0.9, 30], ["🌳", 0.96, 0.18, 66]],
    jungle: [["🌴", 0.12, 0.12, 100], ["🌴", 0.84, 0.1, 96], ["🎋", 0.48, 0.1, 64], ["🌿", 0.08, 0.6, 46], ["🍌", 0.9, 0.55, 34], ["🌺", 0.28, 0.88, 30], ["🌴", 0.72, 0.86, 84]],
    banquise: [["🏔️", 0.2, 0.14, 120], ["🧊", 0.84, 0.16, 54], ["⛄", 0.12, 0.8, 50], ["🧊", 0.5, 0.9, 40], ["❄️", 0.92, 0.85, 28]],
    ocean: [["🪸", 0.18, 0.84, 44], ["🐚", 0.88, 0.88, 26], ["🪨", 0.84, 0.16, 44], ["🪸", 0.5, 0.12, 36]],
    entree: [["🎪", 0.5, 0.3, 100], ["🎈", 0.16, 0.22, 44], ["🎈", 0.86, 0.3, 38], ["🪑", 0.8, 0.75, 38], ["🌷", 0.14, 0.82, 28], ["🍦", 0.32, 0.7, 34]]
  };
  // les points d'eau : [centre x, centre y, largeur, hauteur] (fraction de l'espace)
  const WATER = { mare: [0.5, 0.52, 0.6, 0.5], savane: [0.74, 0.58, 0.3, 0.45], banquise: [0.58, 0.5, 0.5, 0.4], ferme: [0.78, 0.55, 0.32, 0.34] };
  const SPEED = { walk: 9, gallop: 4, hop: 5, swim: 6, fly: 4, slow: 30, roll: 7, wade: 12, waddle: 14 };
  const night = () => { const h = new Date().getHours(); return h >= 20 || h < 7; };
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

  let ov = null, cam = null, view = null, timer = null, raf = 0, tour = false;
  const camera = { yaw: -20, tilt: 58, z: -600, cx: WORLD / 2, cy: WORLD / 2 };
  const animals = new Map(); // id → { a, el, x, y, hab, busy }

  const rect = (id) => { const [c, r, w, h] = LAYOUT[id]; return { x: c * T, y: r * T, w: w * T, h: h * T }; };
  const habOf = (id) => P().HAB[id];
  function waterOf(id, st) {
    if (id === "ocean") return "full";
    if (id === "ferme") return st.zoo.some((aid) => { const a = P().ANIMALS[aid]; return a && a.water && P().homeOf(a) === "ferme"; }) ? WATER.ferme : null;
    return WATER[id] || null;
  }
  const inEllipse = (w, fx, fy) => w && Math.hypot((fx - w[0]) / (w[2] / 2), (fy - w[1]) / (w[3] / 2)) < 1;

  /* ---------- construction de la scène ---------- */
  const bb = (x, y, html, cls, extra) => '<div class="z3-bb ' + (cls || "") + '" style="left:' + x.toFixed(0) + "px;top:" + y.toFixed(0) + "px" + (extra || "") + '">' + html + "</div>";
  function tileHTML(id, st) {
    const r = rect(id), P_ = P(), h = id === "entree" ? null : habOf(id);
    const built = id === "entree" || (h && (h.base || st.built[id]));
    const water = built ? waterOf(id, st) : null;
    let html = '<div class="z3-tile t-' + id + (built ? "" : " locked") + '" data-z3t="' + id + '" style="left:' + r.x + "px;top:" + r.y + "px;width:" + r.w + "px;height:" + r.h + 'px">';
    if (water === "full") html += '<div class="z3-sea"><i></i><i></i><i></i></div>';
    else if (water) html += '<div class="z3-water" style="left:' + (water[0] - water[2] / 2) * 100 + "%;top:" + (water[1] - water[3] / 2) * 100 + "%;width:" + water[2] * 100 + "%;height:" + water[3] * 100 + '%"><i></i><i></i></div>';
    // la clôture : 4 côtés debout, chacun dans un repère tourné autour du centre de l'espace
    if (built && id !== "entree" && id !== "ocean") html += [0, 90, 180, 270].map((d) => {
      const len = d % 180 ? r.h : r.w, dist = (d % 180 ? r.w : r.h) / 2 - 8;
      return '<div class="z3-side" style="left:' + r.w / 2 + "px;top:" + r.h / 2 + "px;transform:rotateZ(" + d + 'deg)"><div class="z3-fence" style="width:' + (len - 16) + "px;left:" + -(len - 16) / 2 + "px;top:" + -dist + 'px"></div></div>';
    }).join("");
    html += "</div>";
    // le décor debout
    if (built) html += (DECOR[id] || []).map(([e, fx, fy, s]) => bb(r.x + fx * r.w, r.y + fy * r.h, '<span class="z3-deco" style="font-size:' + s + 'px">' + e + "</span>", "deco")).join("");
    else html += [[0.3, 0.35, "🚧"], [0.7, 0.6, "🏗️"], [0.45, 0.75, "🚧"], [0.75, 0.25, "🪨"]].map(([fx, fy, e]) => bb(r.x + fx * r.w, r.y + fy * r.h, '<span class="z3-deco" style="font-size:' + (e === "🏗️" ? 90 : 46) + 'px">' + e + "</span>", "deco")).join("");
    // le panneau
    const name = id === "entree" ? "🐾 Le parc de " + ((window.Players && window.Players.current && (window.Players.current() || {}).name) || "mes animaux") : h.e + " " + h.name;
    html += bb(r.x + r.w / 2, r.y + r.h - 70, '<span class="z3-sign' + (built ? "" : " lock") + '" data-z3t="' + id + '">' + (built ? "" : "🔒 ") + name + (built ? "" : "<small>Chantier à réussir dans les méga défis</small>") + "</span>", "sign");
    return html;
  }
  function spot(a, hab, st) {
    const r = rect(hab), w = waterOf(hab, st);
    const swim = a.move === "swim", m = 0.1;
    for (let k = 0; k < 30; k++) {
      const fx = m + Math.random() * (1 - 2 * m), fy = m + Math.random() * (1 - 2 * m);
      if (w === "full" || a.move === "fly" || a.move === "wade") return [r.x + fx * r.w, r.y + fy * r.h];
      const inW = inEllipse(w, fx, fy);
      if (swim ? (inW || !w) : !inW) return [r.x + fx * r.w, r.y + fy * r.h];
    }
    return [r.x + r.w / 2, r.y + r.h / 2];
  }
  function animalHTML(a, hab, st) {
    const [x, y] = spot(a, hab, st);
    const w = waterOf(hab, st), wet = a.move === "swim" && w;
    return '<div class="z3-pos mv-' + a.move + (wet ? " wet" : "") + '" data-z3a="' + a.id + '" style="left:' + x.toFixed(0) + "px;top:" + y.toFixed(0) + 'px"><span class="z3-shadow"></span>' +
      '<div class="z3-bb animal"><button class="z3-sprite" data-z3a="' + a.id + '" aria-label="' + a.name + '"><span class="z3-dir"><span class="z3-body">' + a.e + '</span></span><span class="z3-emote"></span></button></div></div>';
  }
  function build(focus) {
    const st = P().state(), tiles = Object.keys(LAYOUT);
    const zoo = st.zoo.map((id) => P().ANIMALS[id]).filter(Boolean);
    ov.querySelector(".z3-world").innerHTML = '<div class="z3-base"></div>' + tiles.map((id) => tileHTML(id, st)).join("") +
      zoo.map((a) => animalHTML(a, P().homeOf(a), st)).join("") +
      (zoo.length ? "" : bb(WORLD / 2, WORLD / 2, '<span class="z3-sign">Réussis un méga défi pour accueillir ton premier animal !</span>', "sign"));
    animals.clear();
    ov.querySelectorAll(".z3-pos").forEach((el) => { const a = P().ANIMALS[el.dataset.z3a]; animals.set(a.id, { a, el, hab: P().homeOf(a), busy: 0 }); });
    const count = ov.querySelector(".z3-count");
    if (count) count.textContent = zoo.length + " / " + Object.keys(P().ANIMALS).length + " animaux · " + (1 + Object.keys(st.built).length) + " / " + P().HABITATS.length + " espaces";
    fit(focus);
  }

  /* ---------- la caméra ---------- */
  function apply(anim) {
    if (!cam) return;
    cam.classList.toggle("anim", !!anim);
    ov.style.setProperty("--yaw", camera.yaw.toFixed(2) + "deg");
    ov.style.setProperty("--tilt", camera.tilt.toFixed(2) + "deg");
    cam.style.transform = "translateZ(" + camera.z.toFixed(0) + "px) rotateX(" + camera.tilt.toFixed(2) + "deg) rotateZ(" + camera.yaw.toFixed(2) + "deg) translate(" + (-camera.cx).toFixed(0) + "px," + (-camera.cy).toFixed(0) + "px)";
  }
  const PERSP = 1000;
  const zFor = (size) => { const d = Math.min(view.clientWidth, view.clientHeight * 1.25) || 600; return clamp(PERSP - PERSP / (d / size), -3200, 600); };
  function fit(focus) {
    if (focus && LAYOUT[focus]) { const r = rect(focus); camera.cx = r.x + r.w / 2; camera.cy = r.y + r.h / 2; camera.z = zFor(Math.max(r.w, r.h) * 1.6); camera.tilt = 55; }
    else { camera.cx = WORLD / 2; camera.cy = WORLD / 2; camera.z = zFor(WORLD * 1.45); camera.tilt = 50; }
    apply(true);
  }
  const zoom = (k) => { camera.z = clamp(camera.z + k, -3400, 700); apply(true); };
  // les directions à l'écran : un animal qui va vers la droite de l'écran se retourne
  const screenDx = (dx, dy) => { const t = (camera.yaw * Math.PI) / 180; return dx * Math.cos(t) - dy * Math.sin(t); };

  /* ---------- la vie du parc ---------- */
  function emote(el, txt, ms) {
    const e = el.querySelector(".z3-emote");
    if (!e) return;
    e.textContent = txt; e.classList.remove("show"); void e.offsetWidth; e.classList.add("show");
    clearTimeout(e._t); e._t = setTimeout(() => e.classList.remove("show"), ms || 1800);
  }
  function walk(o) {
    const st = P().state(), [x, y] = spot(o.a, o.hab, st);
    const x0 = parseFloat(o.el.style.left), y0 = parseFloat(o.el.style.top);
    const ms = Math.max(800, (Math.hypot(x - x0, y - y0) / 4) * SPEED[o.a.move] * 10);
    o.el.style.setProperty("--t", ms + "ms");
    o.el.classList.toggle("right", screenDx(x - x0, y - y0) > 0);
    o.el.classList.add("moving");
    o.el.style.left = x.toFixed(0) + "px"; o.el.style.top = y.toFixed(0) + "px";
    o.busy = Date.now() + ms + 300;
    clearTimeout(o._mv); o._mv = setTimeout(() => o.el.classList.remove("moving"), ms);
  }
  let lastCry = 0;
  function life() {
    if (!ov || !ov.isConnected) return stop();
    const now = Date.now(), n = night();
    animals.forEach((o) => {
      if (o.busy > now) return;
      const r = Math.random();
      if (n && r < 0.3) { o.busy = now + 5000; o.el.classList.add("sleep"); emote(o.el, "💤", 5000); return setTimeout(() => o.el.classList.remove("sleep"), 5000); }
      if (r < 0.45) return walk(o);
      if (r < 0.55) { o.busy = now + 2200; emote(o.el, o.a.food, 2200); return; }
      if (r < 0.6) { o.busy = now + 1800; emote(o.el, "❤️", 1600); return; }
      if (r < 0.63 && now - lastCry > 15000 && !Snd.isSpeaking()) { lastCry = now; o.busy = now + 1600; emote(o.el, o.a.cry, 1600); P().cry(o.a); }
    });
  }
  function loop() {
    if (!ov) return;
    if (tour && !dragging) { camera.yaw += 0.12; apply(false); }
    raf = requestAnimationFrame(loop);
  }
  function stop() { clearInterval(timer); cancelAnimationFrame(raf); timer = null; }

  /* ---------- la fiche ---------- */
  function info(html) {
    const box = ov.querySelector(".z3-info");
    box.hidden = false;
    box.innerHTML = '<button class="z3-x" data-z3="info-close" aria-label="Fermer">✖</button>' + html;
    return box;
  }
  function showAnimal(a) {
    const o = animals.get(a.id);
    if (o) { o.busy = Date.now() + 4000; emote(o.el, "💖", 1400); o.el.classList.remove("hop"); void o.el.offsetWidth; o.el.classList.add("hop"); }
    const box = info('<div class="z3-info-head"><span class="z3-info-pic">' + a.e + "</span><b>" + a.name + '</b></div><p class="z3-say"></p>' + P().card(a) +
      '<button class="ghost" data-z3="hear" data-animal="' + a.id + '">🔊 Écouter ' + P().firstName(a) + "</button>");
    Snd.stop(); P().cry(a);
    setTimeout(() => !box.hidden && P().talk(a, box.querySelector(".z3-say"), box), 500);
  }
  function showTile(id) {
    if (id === "entree") return;
    const h = habOf(id), st = P().state();
    if (h.base || st.built[id]) {
      const here = [...animals.values()].filter((o) => o.hab === id).map((o) => o.a);
      info('<div class="z3-info-head"><span class="z3-info-pic">' + h.e + "</span><b>" + h.name + "</b></div>" +
        "<p>" + (here.length ? here.length + " animal" + (here.length > 1 ? "aux" : "") + " vi" + (here.length > 1 ? "vent" : "t") + " ici : " : "Personne ici pour l'instant.") + "</p>" +
        '<div class="z3-who">' + here.map((a) => '<button data-z3a="' + a.id + '" aria-label="' + a.name + '">' + a.e + "</button>").join("") + "</div>");
      return;
    }
    const ready = h.animals.some((aid) => st.zoo.includes(aid));
    info('<div class="z3-info-head"><span class="z3-info-pic">🚧</span><b>' + h.name + "</b></div>" +
      "<p>Cet espace est encore un chantier. " + (ready ? "Un de ses animaux t'attend à la ferme : construis-lui sa maison avec le <b>chantier</b> des méga défis !" : "Accueille d'abord un animal " + h.of + " en réussissant un méga défi.") + "</p>" +
      (ready ? '<button class="big" data-z3="chantier" data-hab="' + id + '">🔨 Aller au chantier</button>' : ""));
  }

  /* ---------- gestes ---------- */
  let dragging = false, moved = 0;
  const ptrs = new Map();
  let pinch0 = 0, z0 = 0;
  function onDown(e) {
    if (e.target.closest(".z3-info, .z3-bar, .z3-ctrl")) return;
    ptrs.set(e.pointerId, [e.clientX, e.clientY]);
    try { view.setPointerCapture(e.pointerId); } catch (err) {}
    if (ptrs.size === 1) { dragging = true; moved = 0; }
    if (ptrs.size === 2) { const [p, q] = [...ptrs.values()]; pinch0 = Math.hypot(p[0] - q[0], p[1] - q[1]); z0 = camera.z; }
  }
  function onMove(e) {
    if (!ptrs.has(e.pointerId)) return;
    const prev = ptrs.get(e.pointerId), dx = e.clientX - prev[0], dy = e.clientY - prev[1];
    ptrs.set(e.pointerId, [e.clientX, e.clientY]);
    if (ptrs.size === 2) {
      const [p, q] = [...ptrs.values()], d = Math.hypot(p[0] - q[0], p[1] - q[1]);
      if (pinch0) { camera.z = clamp(z0 + (d - pinch0) * 3, -3400, 700); moved = 99; apply(false); }
      return;
    }
    moved += Math.abs(dx) + Math.abs(dy);
    if (moved < 6) return;
    camera.yaw += dx * 0.35;
    camera.tilt = clamp(camera.tilt - dy * 0.25, 18, 78);
    apply(false);
  }
  function onUp(e) {
    const wasClick = ptrs.size === 1 && moved < 6;
    ptrs.delete(e.pointerId);
    if (ptrs.size === 0) dragging = false;
    if (!wasClick) return;
    const t = document.elementFromPoint(e.clientX, e.clientY);
    if (!t) return;
    const a = t.closest("[data-z3a]");
    if (a) { Snd.sfx("pop"); return showAnimal(P().ANIMALS[a.dataset.z3a]); }
    const tile = t.closest("[data-z3t]");
    if (tile) { Snd.sfx("tap"); tour = false; syncTour(); fit(tile.dataset.z3t); return showTile(tile.dataset.z3t); }
  }
  function onWheel(e) { e.preventDefault(); zoom(-e.deltaY * 1.2); }
  function onKey(e) {
    if (!ov) return;
    const k = e.key;
    if (k === "Escape") close();
    else if (k === "ArrowLeft") { camera.yaw -= 15; apply(true); }
    else if (k === "ArrowRight") { camera.yaw += 15; apply(true); }
    else if (k === "ArrowUp") { camera.tilt = clamp(camera.tilt + 6, 18, 78); apply(true); }
    else if (k === "ArrowDown") { camera.tilt = clamp(camera.tilt - 6, 18, 78); apply(true); }
    else if (k === "+" || k === "=") zoom(250);
    else if (k === "-") zoom(-250);
    else return;
    e.preventDefault(); e.stopPropagation();
  }
  const syncTour = () => { const b = ov && ov.querySelector('[data-z3="tour"]'); if (b) b.setAttribute("aria-pressed", tour); };

  function onClick(e) {
    const b = e.target.closest("button");
    if (!b) return;
    e.stopPropagation();
    if (b.dataset.z3a && b.closest(".z3-info")) { Snd.sfx("pop"); return showAnimal(P().ANIMALS[b.dataset.z3a]); }
    switch (b.dataset.z3) {
      case "close": return close();
      case "left": camera.yaw -= 30; Snd.sfx("swish"); return apply(true);
      case "right": camera.yaw += 30; Snd.sfx("swish"); return apply(true);
      case "in": Snd.sfx("tap"); return zoom(300);
      case "out": Snd.sfx("tap"); return zoom(-300);
      case "up": camera.tilt = clamp(camera.tilt + 10, 18, 78); return apply(true);
      case "down": camera.tilt = clamp(camera.tilt - 10, 18, 78); return apply(true);
      case "home": Snd.sfx("rise"); camera.yaw = -20; return fit();
      case "tour": tour = !tour; Snd.sfx("tap"); return syncTour();
      case "info-close": P().stopTalk(); ov.querySelector(".z3-info").hidden = true; return Snd.sfx("pop");
      case "hear": { const a = P().ANIMALS[b.dataset.animal]; const box = ov.querySelector(".z3-info"); P().stopTalk(); return a && P().talk(a, box.querySelector(".z3-say"), box); }
      case "chantier": { const id = b.dataset.hab; close(); return window.MegaDefis.openHabitat(id); }
    }
  }

  /* ---------- ouvrir / fermer ---------- */
  function open(focus) {
    if (ov || !P() || !P().ready()) return;
    ov = document.createElement("div");
    ov.className = "z3" + (night() ? " z3-night" : "");
    ov.setAttribute("role", "dialog");
    ov.setAttribute("aria-label", "Mon parc en 3D");
    ov.innerHTML = '<div class="z3-view"><div class="z3-cam"><div class="z3-world" style="width:' + WORLD + "px;height:" + WORLD + 'px"></div></div></div>' +
      '<div class="z3-shade" aria-hidden="true"></div>' +
      '<header class="z3-bar"><b>🌍 Mon parc en 3D</b><span class="z3-count"></span><button class="z3-close" data-z3="close" aria-label="Fermer">✖</button></header>' +
      '<div class="z3-ctrl"><button data-z3="left" aria-label="Tourner à gauche">⟲</button><button data-z3="right" aria-label="Tourner à droite">⟳</button>' +
      '<button data-z3="up" aria-label="Voir de plus haut">⤒</button><button data-z3="down" aria-label="Voir de plus bas">⤓</button>' +
      '<button data-z3="in" aria-label="Zoomer">➕</button><button data-z3="out" aria-label="Dézoomer">➖</button>' +
      '<button data-z3="tour" aria-pressed="false" aria-label="Visite automatique">🎥</button><button data-z3="home" aria-label="Voir tout le parc">🏠</button></div>' +
      '<p class="z3-help">👆 Glisse pour tourner · 🤏 pince pour zoomer · touche un animal ou un espace</p>' +
      '<div class="z3-info" hidden></div>';
    document.body.appendChild(ov);
    view = ov.querySelector(".z3-view"); cam = ov.querySelector(".z3-cam");
    camera.yaw = -20;
    build(focus);
    view.addEventListener("pointerdown", onDown);
    view.addEventListener("pointermove", onMove);
    ["pointerup", "pointercancel"].forEach((n) => view.addEventListener(n, onUp));
    view.addEventListener("wheel", onWheel, { passive: false });
    ov.addEventListener("click", onClick);
    document.addEventListener("keydown", onKey, true);
    window.addEventListener("resize", onResize);
    if (!reduced()) { timer = setInterval(life, 1300); setTimeout(life, 400); }
    raf = requestAnimationFrame(loop);
    setTimeout(() => ov && ov.querySelector(".z3-help") && ov.querySelector(".z3-help").classList.add("fade"), 6000);
  }
  function onResize() { if (ov) apply(false); }
  function close() {
    if (!ov) return;
    stop(); P().stopTalk(); tour = false;
    document.removeEventListener("keydown", onKey, true);
    window.removeEventListener("resize", onResize);
    ov.remove(); ov = null; cam = null; view = null; animals.clear(); ptrs.clear(); dragging = false;
  }
  return { open, close, isOpen: () => !!ov, camera };
})();
