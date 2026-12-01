/* =====================================================================
   JOUEURS ET SAUVEGARDES
   - Chaque enfant a son profil : prénom, avatar, code secret facultatif.
   - Sa partie (progression, étoiles, pièces, accessoires, tenues) est
     enregistrée dans un petit fichier : sauvegardes/<prénom>.json,
     dans le dossier du jeu.
     · Lancé par « Lancer Maths Aventure.bat » : sauvegarde automatique par le petit
       serveur local serveur.ps1 (aucune autorisation, fonctionne sur tout PC).
     · Ouvert en double-clic (Chrome, Edge) : accès au dossier autorisé une fois,
       puis d'un clic à chaque nouvelle session.
   - Une copie reste toujours dans le navigateur (localStorage).
   - Autres navigateurs : export / import du fichier de sauvegarde.
   ===================================================================== */
window.Players = (function () {
  const CFG = window.GAME_CONFIG;
  const KEY = CFG.storageKey;                 // ancienne sauvegarde unique, puis copie de la partie en cours
  const LIST = KEY + ":joueurs";              // liste des joueurs (copie navigateur)
  const pKey = (id) => KEY + ":joueur:" + id; // partie de chaque joueur (copie navigateur)
  const SUBDIR = "sauvegardes";
  const AVATARS = ["🦊", "🐼", "🐯", "🦄", "🐸", "🐙", "🦁", "🐨", "🐰", "🐻", "🐱", "🐶", "🐵", "🐧", "🦖", "🐝"];
  const CODE_PICS = ["🍎", "⭐", "🐟", "🌈", "🚀", "🌻"];
  // Classe du joueur : l'accueil montre les mondes (parcours, aventure, défis) de sa classe.
  const CLASSES = [{ id: "cp", label: "CP", icon: "🦊", sub: "6-7 ans" }, { id: "ce2", label: "CE2", icon: "🦉", sub: "8-9 ans" }];
  const classLabel = (id) => (CLASSES.find((c) => c.id === id) || {}).label || "";
  const classButtons = (act, chosen) => '<div class="pl-classes">' + CLASSES.map((c) =>
    '<button class="pl-class' + (chosen === c.id ? " on" : "") + '" data-pl="' + act + '" data-v="' + c.id + '"><span>' + c.icon + "</span><b>" + c.label + "</b><small>" + c.sub + "</small></button>").join("") + "</div>";
  const canFolder = typeof window.showDirectoryPicker === "function";
  const app = document.getElementById("app");
  const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
  const $ = (s) => app.querySelector(s);

  let onLogin = null;     // rappel du moteur : (state) => afficher l'accueil
  let current = null;     // joueur connecté
  let dir = null;         // dossier « sauvegardes » (FileSystemDirectoryHandle)
  let dirState = canFolder ? "none" : "unsupported"; // none | prompt | granted | denied | unsupported | error
  let lastSaved = null;   // { at: Date, file: "lea.json" } ou { at, local: true }
  let creating = null;    // formulaire de création en cours

  /* ---------- copie dans le navigateur ---------- */
  const lsGet = (k) => { try { return JSON.parse(localStorage.getItem(k)); } catch (e) { return null; } };
  const lsSet = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} };
  const ids = () => lsGet(LIST) || [];
  const cached = (id) => lsGet(pKey(id));
  const allCached = () => ids().map(cached).filter(Boolean);
  function cache(p) {
    lsSet(pKey(p.id), p);
    const list = ids();
    if (!list.includes(p.id)) { list.push(p.id); lsSet(LIST, list); }
  }

  /* ---------- poignée du dossier, mémorisée dans IndexedDB ---------- */
  function idb(mode, value) {
    return new Promise((resolve) => {
      const timer = setTimeout(() => resolve(null), 1500);
      try {
        const rq = indexedDB.open("maths-aventure", 1);
        rq.onupgradeneeded = () => rq.result.createObjectStore("dossier");
        rq.onerror = () => { clearTimeout(timer); resolve(null); };
        rq.onsuccess = () => {
          try {
            const tx = rq.result.transaction("dossier", mode === "set" ? "readwrite" : "readonly");
            const st = tx.objectStore("dossier");
            const op = mode === "set" ? st.put(value, SUBDIR) : st.get(SUBDIR);
            op.onsuccess = () => { clearTimeout(timer); resolve(op.result || null); };
            op.onerror = () => { clearTimeout(timer); resolve(null); };
          } catch (e) { clearTimeout(timer); resolve(null); } // poignée non mémorisable : on continue sans
        };
      } catch (e) { clearTimeout(timer); resolve(null); }
    });
  }

  async function permission(ask) {
    if (!dir) return "none";
    try {
      let p = await dir.queryPermission({ mode: "readwrite" });
      if (p === "prompt" && ask) p = await dir.requestPermission({ mode: "readwrite" });
      return p;
    } catch (e) { return "error"; }
  }

  // Lit tous les fichiers du dossier ; garde la version la plus récente de chaque joueur.
  async function syncFromFolder() {
    if (!dir) return;
    const fresh = new Set(); // joueurs dont le fichier est à jour
    try {
      for await (const [name, handle] of dir.entries()) {
        if (handle.kind !== "file" || !name.endsWith(".json")) continue;
        try {
          const p = JSON.parse(await (await handle.getFile()).text());
          if (!p || !p.id || !p.name || typeof p.state !== "object") continue;
          const local = cached(p.id);
          if (!local || (p.updated || 0) >= (local.updated || 0)) { cache(p); fresh.add(p.id); }
        } catch (e) { /* fichier illisible : ignoré */ }
      }
    } catch (e) { dirState = "error"; return; }
    // joueurs plus récents dans le navigateur, ou absents du dossier : on écrit leur fichier
    for (const p of allCached()) if (!fresh.has(p.id)) await writeFile(p);
  }

  /* ---------- mode automatique : jeu lancé par « Lancer Maths Aventure.bat » ----------
     Le petit serveur local (serveur.ps1) lit et écrit lui-même les fichiers du dossier
     « sauvegardes » : aucune autorisation à donner, et ça marche sur tout PC où le dossier
     du jeu est copié ou synchronisé (OneDrive…). */
  let serverOk = false, hosted = false;
  async function api(method, path, body) {
    const ctl = new AbortController(), t = setTimeout(() => ctl.abort(), 4000);
    try {
      const r = await fetch("api/" + path, { method, body, cache: "no-store", signal: ctl.signal, headers: body ? { "Content-Type": "application/json" } : {} });
      if (!r.ok) throw new Error("http " + r.status);
      return await r.json();
    } finally { clearTimeout(t); }
  }
  async function syncFromServer() {
    let list;
    try { list = await api("GET", "saves"); } catch (e) { return; }
    const fresh = new Set();
    for (const p of list) {
      if (!p || !p.id || !p.name || typeof p.state !== "object") continue;
      const local = cached(p.id);
      if (!local || (p.updated || 0) >= (local.updated || 0)) { cache(p); fresh.add(p.id); }
    }
    for (const p of allCached()) if (!fresh.has(p.id)) await writeFile(p);
  }

  let queue = Promise.resolve();
  function writeFile(p) {
    if (serverOk) {
      queue = queue.then(async () => {
        try {
          await api("PUT", "saves/" + p.id, JSON.stringify(p, null, 2));
          if (current && p.id === current.id) {
            lastSaved = { at: new Date(), file: SUBDIR + "/" + p.id + ".json" };
            const el = document.querySelector(".save-status");
            if (el) el.textContent = status();
          }
          return true;
        } catch (e) { return false; }
      });
      return queue;
    }
    if (!dir || dirState !== "granted") return Promise.resolve(false);
    queue = queue.then(async () => {
      try {
        const fh = await dir.getFileHandle(p.id + ".json", { create: true });
        const w = await fh.createWritable();
        await w.write(JSON.stringify(p, null, 2));
        await w.close();
        if (current && p.id === current.id) {
          lastSaved = { at: new Date(), file: SUBDIR + "/" + p.id + ".json" };
          const el = document.querySelector(".save-status");
          if (el) el.textContent = status();
        }
        return true;
      } catch (e) { dirState = "error"; return false; }
    });
    return queue;
  }

  async function connectFolder() {
    try {
      let h = await window.showDirectoryPicker({ id: "maths-aventure", mode: "readwrite" });
      // On choisit le dossier du jeu : les fichiers vont dans son sous-dossier « sauvegardes ».
      if (h.name !== SUBDIR) h = await h.getDirectoryHandle(SUBDIR, { create: true });
      dir = h;
      await idb("set", h);
      dirState = "granted";
      await syncFromFolder();
      if (current) await writeFile(current);
    } catch (e) { /* choix annulé */ }
  }

  async function boot(cb) {
    onLogin = cb;
    if (/^https?:$/.test(location.protocol)) {
      try { serverOk = !!(await api("GET", "ping")).ok; } catch (e) { serverOk = false; }
      if (serverOk) { dirState = "granted"; await syncFromServer(); return start(); }
      // Jeu en ligne (GitHub Pages, appli installée sur la tablette) : les parties restent dans l'appareil.
      if (!/^(localhost|127\.0\.0\.1)$/.test(location.hostname)) {
        hosted = true; dirState = "unsupported";
        // demande au navigateur de ne pas effacer les parties pour faire de la place
        try { if (navigator.storage && navigator.storage.persist) navigator.storage.persist(); } catch (e) {}
        return start();
      }
    }
    if (canFolder) {
      dir = await idb("get");
      if (dir) {
        dirState = await permission(false);
        if (dirState === "granted") await syncFromFolder();
      }
    }
    start();
  }
  // Sauvegardes partagées : mot de passe de la famille (une fois par appareil), puis lecture de GitHub.
  async function start() {
    if (Cloud) await Cloud.init();
    if (Cloud && Cloud.locked()) return showUnlock();
    await cloudSync();
    showLogin();
  }

  /* ---------- sauvegardes partagées sur GitHub (js/cloud-saves.js) ---------- */
  const Cloud = window.CloudSaves;
  let cloudBusy = null;
  function cloudSync() {
    if (!Cloud || !Cloud.configured()) return Promise.resolve();
    if (cloudBusy) return cloudBusy;
    cloudBusy = (async () => {
      const r = await Cloud.pull();
      if (!r) return; // GitHub injoignable : on joue avec la copie de l'appareil
      for (const p of r.players) {
        const local = cached(p.id);
        if (!local || (p.updated || 0) >= (local.updated || 0)) { cache(p); if (serverOk || dirState === "granted") await writeFile(p); }
      }
      // parties plus récentes ici (ou absentes de GitHub) : on les envoie
      for (const p of allCached()) {
        if (!r.ids.includes(p.id) || (p.updated || 0) > (await Cloud.syncedUp(p.id))) {
          const newer = await Cloud.push(p);
          if (newer) adoptRemote(newer);
        }
      }
    })().finally(() => { cloudBusy = null; });
    return cloudBusy;
  }
  // Version plus récente jouée sur un autre appareil : on la reprend.
  function adoptRemote(p) {
    cache(p);
    if (serverOk || dirState === "granted") writeFile(p);
    if (current && current.id === p.id) { current = p; lsSet(KEY, p.state); }
  }

  function showUnlock(msg) {
    app.innerHTML = '<div class="screen login unlock">' +
      '<h1 class="logo">🔒 ' + esc(CFG.texts.appTitle) + "</h1>" +
      '<p class="sub">Mot de passe de la famille</p>' +
      '<form class="pl-form pl-unlock" data-pl-form="unlock" autocomplete="off">' +
      '<input id="pl-pass" type="password" autocomplete="current-password" placeholder="Mot de passe" aria-label="Mot de passe">' +
      (msg ? '<p class="pl-msg">' + esc(msg) + "</p>" : "") +
      '<button class="pl-btn" type="submit">Entrer</button>' +
      '<p class="pl-hint">À taper une seule fois sur cet appareil. Les parties de toute la famille sont ensuite partagées entre la tablette et les ordinateurs.</p>' +
      "</form></div>";
    const i = $("#pl-pass"); if (i) i.focus();
  }
  // Mise en place du partage (une fois, par un parent) : clé d'accès GitHub + mot de passe de la famille.
  function showSetup(msg) {
    app.innerHTML = '<div class="screen login unlock setup">' +
      '<header class="bar"><button class="btn-round" data-pl="back" aria-label="Retour">⬅️</button><div class="title">☁️ Partager les parties</div><span></span></header>' +
      '<form class="pl-form pl-unlock pl-setup" data-pl-form="setup" autocomplete="off">' +
      '<p class="pl-hint">Pour les parents, une seule fois. Les parties de la famille seront gardées en ligne, <b>chiffrées</b> avec votre mot de passe, et suivront sur la tablette et les ordinateurs.</p>' +
      '<ol class="pl-steps"><li><a href="' + esc(Cloud.tokenLink()) + '" target="_blank" rel="noopener"><b>Créer la clé d’accès sur GitHub</b></a> (formulaire déjà rempli). ' +
      "Dans « Repository access », choisir <b>Only select repositories</b> › <b>" + esc(Cloud.repo().split("/")[1]) + "</b>, vérifier « Contents : Read and write », puis <b>Generate token</b> et copier la clé.</li>" +
      "<li>La coller ici :</li></ol>" +
      '<input id="pl-token" type="password" autocomplete="off" placeholder="github_pat_…" aria-label="Clé d’accès GitHub">' +
      '<p class="pl-hint">Puis choisir le <b>mot de passe de la famille</b> (10 caractères minimum, une petite phrase c’est très bien) :</p>' +
      '<input id="pl-p1" type="password" autocomplete="new-password" placeholder="Mot de passe" aria-label="Mot de passe">' +
      '<input id="pl-p2" type="password" autocomplete="new-password" placeholder="Encore une fois" aria-label="Mot de passe, encore une fois">' +
      (msg ? '<p class="pl-msg">' + esc(msg) + "</p>" : "") +
      '<button class="pl-btn" type="submit">Partager les parties</button>' +
      "</form></div>";
  }
  async function trySetup() {
    const tok = $("#pl-token").value, p1 = $("#pl-p1").value, p2 = $("#pl-p2").value, btn = app.querySelector(".pl-setup .pl-btn");
    if (p1 !== p2) return showSetup("Les deux mots de passe ne sont pas pareils.");
    if (btn) { btn.disabled = true; btn.textContent = "Mise en place…"; }
    const r = await Cloud.setup(tok, p1);
    if (!r.ok) return showSetup(r.msg);
    app.innerHTML = '<div class="screen login"><h1 class="logo">☁️ ' + esc(CFG.texts.appTitle) + '</h1><p class="sub">J’envoie les parties de la famille…</p></div>';
    await cloudSync();
    showLogin("C’est prêt ! Sur la tablette et les autres ordinateurs, le jeu demandera ce mot de passe une seule fois.");
  }
  async function tryUnlock() {
    const i = $("#pl-pass"), btn = app.querySelector(".pl-unlock .pl-btn");
    if (!i || !i.value) return;
    if (btn) { btn.disabled = true; btn.textContent = "Vérification…"; }
    if (!(await Cloud.unlock(i.value))) return showUnlock("Ce n’est pas le bon mot de passe.");
    app.innerHTML = '<div class="screen login"><h1 class="logo">☁️ ' + esc(CFG.texts.appTitle) + '</h1><p class="sub">Je récupère les parties de la famille…</p></div>';
    await cloudSync();
    showLogin();
  }

  /* ---------- connexion ---------- */
  function slug(name) {
    const base = name.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "") || "joueur";
    let id = base, n = 2;
    while (ids().includes(id)) id = base + "-" + n++;
    return id;
  }

  // Joueur créé avant l'arrivée des classes : on lui demande sa classe une seule fois.
  function showClassPicker(p) {
    app.innerHTML = '<div class="screen login classe">' +
      '<h1 class="logo">' + face(p, "mini") + " Bonjour " + esc(p.name) + " !</h1>" +
      '<p class="sub">Tu es dans quelle classe ?</p>' + classButtons("set-classe", "") +
      '<p class="pl-hint">Tu verras les parcours, les aventures et les défis de ta classe. Tu pourras changer dans « Mon profil ».</p></div>';
    classFor = p;
  }
  let classFor = null;

  function enter(p) {
    if (!p.classe) return showClassPicker(p);
    current = p;
    p.lastPlayed = Date.now();
    cache(p);
    lsSet(KEY, p.state); // copie de la partie en cours (compatibilité)
    lastSaved = dirState === "granted" ? lastSaved : { at: new Date(), local: true };
    writeFile(p);
    onLogin(p.state);
  }

  // Le moteur appelle save(state) à chaque changement (bonne réponse, achat, tenue…).
  let timer = null;
  function save(state) {
    if (!current) return;
    current.state = state;
    current.updated = Date.now();
    cache(current);
    lsSet(KEY, state);
    if (dirState !== "granted") lastSaved = { at: new Date(), local: true };
    clearTimeout(timer);
    timer = setTimeout(() => writeFile(current), 250);
    if (Cloud) Cloud.queue(current);
  }

  async function logout() {
    if (current) { clearTimeout(timer); writeFile(current); }
    current = null;
    if (Cloud && Cloud.configured()) { await Cloud.flush(); await cloudSync(); }
    // On relit le dossier : une partie jouée entre-temps sur un autre PC apparaît.
    if (serverOk) return queue.then(syncFromServer).then(() => showLogin());
    showLogin();
  }

  // Fermeture de l'onglet : dernière sauvegarde envoyée sans attendre.
  window.addEventListener("pagehide", () => {
    if (!current || !serverOk || !timer) return;
    clearTimeout(timer); timer = null;
    try { navigator.sendBeacon("api/saves/" + current.id, new Blob([JSON.stringify(current, null, 2)], { type: "application/json" })); } catch (e) {}
  });

  /* ---------- avatar : un emoji ou sa propre photo ----------
     La photo est recadrée en carré, réduite (192 px, JPEG) et gardée dans le profil :
     elle est enregistrée dans sauvegardes/<prénom>.json (et, si les sauvegardes partagées sont branchées,
     dans le dépôt GitHub PRIVÉ de la famille). */
  const face = (p, cls) => (p && p.photo
    ? '<img class="pl-photo' + (cls ? " " + cls : "") + '" src="' + p.photo + '" alt="">'
    : p ? p.avatar : "");

  function squarePhoto(source, w, h, mirror) {
    const size = 192, side = Math.min(w, h);
    const c = document.createElement("canvas");
    c.width = c.height = size;
    const g = c.getContext("2d");
    if (mirror) { g.translate(size, 0); g.scale(-1, 1); } // même sens que l'aperçu de la caméra
    g.drawImage(source, (w - side) / 2, (h - side) / 2, side, side, 0, 0, size, size);
    return c.toDataURL("image/jpeg", 0.82);
  }
  function photoFromFile(file) {
    return new Promise((resolve, reject) => {
      const img = new Image(), url = URL.createObjectURL(file);
      img.onload = () => { URL.revokeObjectURL(url); resolve(squarePhoto(img, img.naturalWidth, img.naturalHeight, false)); };
      img.onerror = () => { URL.revokeObjectURL(url); reject(new Error("image")); };
      img.src = url;
    });
  }

  // La photo choisie va dans le formulaire en cours : création ou modification.
  function setPhoto(ctx, url) {
    if (ctx === "create") { creating.photo = url; return showCreate(); }
    pick.photo = url; editAvatar();
  }
  const photoTools = (ctx, hasPhoto) => '<div class="pl-photo-tools">' +
    (navigator.mediaDevices && navigator.mediaDevices.getUserMedia ? '<button class="pl-btn small" data-pl="cam" data-ctx="' + ctx + '">📸 Prendre une photo</button>' : "") +
    '<label class="pl-btn small alt">🖼️ Choisir une photo<input type="file" accept="image/*" capture="user" data-pl="photo-file" data-ctx="' + ctx + '" hidden></label>' +
    (hasPhoto ? '<button class="pl-link" data-pl="photo-clear" data-ctx="' + ctx + '">Enlever la photo</button>' : "") + "</div>";

  /* ---------- caméra (webcam de l'ordinateur ou caméra de la tablette) ---------- */
  let camStream = null, camCtx = null;
  async function openCamera(ctx) {
    camCtx = ctx;
    try {
      camStream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: "user", width: { ideal: 640 }, height: { ideal: 640 } }, audio: false });
    } catch (e) {
      const msg = document.createElement("p");
      msg.className = "pl-msg"; msg.textContent = "La caméra n’est pas disponible. Choisis plutôt une photo.";
      const tools = $(".pl-photo-tools"); if (tools) tools.after(msg);
      return;
    }
    const ov = document.createElement("div");
    ov.className = "overlay cam-overlay";
    ov.innerHTML = '<div class="card cam-card"><h2>📸 Souris !</h2><div class="cam-view"><video autoplay playsinline muted></video><div class="cam-frame"></div><div class="cam-flash"></div></div>' +
      '<button class="pl-btn" data-pl="cam-snap">Prendre la photo</button><button class="pl-link" data-pl="cam-cancel">Annuler</button></div>';
    $(".screen").appendChild(ov);
    ov.querySelector("video").srcObject = camStream;
  }
  function closeCamera() {
    if (camStream) camStream.getTracks().forEach((t) => t.stop());
    camStream = null;
    const ov = $(".cam-overlay"); if (ov) ov.remove();
  }
  // Une image entièrement noire = la caméra n'a pas encore fourni d'image : on réessaie.
  function isBlank(url) {
    return new Promise((resolve) => {
      const img = new Image();
      img.onload = () => {
        const c = document.createElement("canvas"); c.width = c.height = 16;
        const g = c.getContext("2d"); g.drawImage(img, 0, 0, 16, 16);
        const d = g.getImageData(0, 0, 16, 16).data;
        let sum = 0; for (let i = 0; i < d.length; i += 4) sum += d[i] + d[i + 1] + d[i + 2];
        resolve(sum < 16 * 16 * 3 * 4);
      };
      img.onerror = () => resolve(true);
      img.src = url;
    });
  }
  async function snap() {
    const v = $(".cam-overlay video");
    if (!v || !v.videoWidth) return;
    const fl = $(".cam-flash"); if (fl) { fl.classList.remove("on"); void fl.offsetWidth; fl.classList.add("on"); }
    let url = squarePhoto(v, v.videoWidth, v.videoHeight, true);
    for (let i = 0; i < 6 && (await isBlank(url)); i++) {
      await new Promise((r) => setTimeout(r, 200));
      url = squarePhoto(v, v.videoWidth, v.videoHeight, true);
    }
    closeCamera();
    setPhoto(camCtx, url);
  }

  /* ---------- changer d'avatar (joueur connecté) ---------- */
  let pick = null;   // { avatar, photo } en cours de choix
  function editAvatar() {
    if (!current) return;
    pick = pick || { avatar: current.avatar, photo: current.photo || "", classe: current.classe };
    const changed = pick.avatar !== current.avatar || pick.photo !== (current.photo || "") || pick.classe !== current.classe;
    app.innerHTML = '<div class="screen login create edit-avatar">' +
      '<header class="bar"><button class="btn-round" data-pl="edit-back" aria-label="Retour">⬅️</button><div class="title">Mon profil</div><span></span></header>' +
      '<main class="pl-form">' +
      '<div class="pl-preview"><span class="pl-avatar">' + face(pick) + "</span><b>" + esc(current.name) + "</b>" +
      "<small>🎒 " + classLabel(pick.classe) + "</small></div>" +
      '<div class="pl-field"><span>Ma classe</span>' + classButtons("edit-classe", pick.classe) + "</div>" +
      '<div class="pl-field"><span>Mon avatar' + (pick.avatar !== current.avatar || pick.photo !== (current.photo || "") ? " <small>(avant : " + face(current, "mini") + ")</small>" : "") + "</span>" +
      photoTools("edit", !!pick.photo) +
      '<div class="pl-avatars">' + AVATARS.map((a) => '<button class="pl-av' + (!pick.photo && a === pick.avatar ? " on" : "") + '" data-pl="edit-pick" data-v="' + a + '">' + a + "</button>").join("") + "</div></div>" +
      '<button class="pl-btn" data-pl="edit-save"' + (changed ? "" : " disabled") + ">Enregistrer mon profil</button></main></div>";
  }
  function saveAvatar() {
    if (!current || !pick) return;
    current.avatar = pick.avatar;
    current.photo = pick.photo || "";
    current.classe = pick.classe || current.classe;
    current.updated = Date.now();
    cache(current);
    writeFile(current); // le fichier sauvegardes/<prénom>.json garde le nouvel avatar (et la photo)
    pick = null;
    onLogin(current.state);
  }

  /* ---------- export / import d'un fichier ---------- */
  function exportCurrent() {
    if (!current) return;
    const blob = new Blob([JSON.stringify(current, null, 2)], { type: "application/json" });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = current.id + ".json";
    document.body.appendChild(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(a.href), 2000);
  }

  function importFile(file) {
    const rd = new FileReader();
    rd.onload = () => {
      try {
        const p = JSON.parse(rd.result);
        if (!p || !p.id || !p.name || typeof p.state !== "object") throw new Error("format");
        const local = cached(p.id);
        if (local && (local.updated || 0) > (p.updated || 0) && !confirm("La partie de " + p.name + " sur cet ordinateur est plus récente. Remplacer quand même par le fichier ?")) return;
        cache(p);
        writeFile(p);
        showLogin("Partie de " + p.name + " chargée !");
      } catch (e) { showLogin("Ce fichier n'est pas une sauvegarde de Maths Aventure."); }
    };
    rd.readAsText(file);
  }

  /* ---------- écrans ---------- */
  const stars = (st) => Object.values(st || {}).reduce((s, v) => s + (v && v.tiers ? Object.values(v.tiers).reduce((a, b) => a + (+b || 0), 0) : 0), 0);

  function folderBar() {
    const cloud = Cloud && Cloud.configured()
      ? '<div class="save-bar ' + (Cloud.state() === "error" ? "warn" : "ok") + '">' + esc(Cloud.status() || "☁️ Sauvegardes partagées") +
        (Cloud.state() === "error" ? "" : " : les parties de la famille suivent sur la tablette et les ordinateurs ✅") + "</div>" : "";
    if (serverOk) return '<div class="save-bar ok">💾 Sauvegarde automatique dans le dossier <b>' + SUBDIR + "</b> du jeu ✅</div>" + cloud;
    if (cloud && hosted) return cloud;
    if (hosted) return '<div class="save-bar ok">💾 Les parties sont gardées sur cet appareil ✅</div>' +
      '<div class="save-bar tip">💡 Pour continuer une partie sur un autre appareil : dans le jeu, touche <b>⬇️ Ma sauvegarde</b>, puis sur l’autre appareil <b>Charger un fichier de sauvegarde</b>.</div>';
    // Jeu ouvert en double-clic sur index.html : on conseille le lanceur, plus simple.
    const tip = '<div class="save-bar tip">💡 Pour une sauvegarde <b>automatique</b> (et sur un autre PC), lance plutôt le jeu avec <b>« Lancer Maths Aventure »</b>, dans le dossier du jeu.</div>';
    if (dirState === "unsupported") {
      return tip + '<div class="save-bar warn">💾 Ce navigateur garde les parties sur cet appareil.</div>';
    }
    if (dirState !== "granted") return tip + folderBarFsa();
    return folderBarFsa();
  }
  function folderBarFsa() {
    if (dirState === "granted") return '<div class="save-bar ok">📁 Sauvegardes dans le dossier <b>' + SUBDIR + '</b> du jeu ✅</div>';
    if (dir && (dirState === "prompt" || dirState === "denied")) {
      return '<div class="save-bar"><span>📁 Le dossier des sauvegardes est prêt. Touche ton prénom, puis <b>Autoriser</b>.</span><button class="pl-link" data-pl="grant">Autoriser maintenant</button></div>';
    }
    return '<div class="save-bar"><span>📁 Pour garder les parties dans un fichier, choisis le dossier du jeu <b>maths-aventure</b>.</span><button class="pl-btn small" data-pl="folder">Choisir le dossier</button></div>';
  }

  function showLogin(msg) {
    creating = null;
    const players = allCached().sort((a, b) => (b.lastPlayed || 0) - (a.lastPlayed || 0));
    app.innerHTML = '<div class="screen login">' +
      '<h1 class="logo">🥚 ' + esc(CFG.texts.appTitle) + "</h1>" +
      '<p class="sub">' + (players.length ? "Qui es-tu ?" : "Bienvenue ! Crée ton joueur pour commencer.") + "</p>" +
      (msg ? '<p class="pl-msg">' + esc(msg) + "</p>" : "") +
      '<div class="pl-grid">' +
      players.map((p, i) => '<button class="pl-card" data-pl="login" data-id="' + esc(p.id) + '" style="--i:' + i + '"><span class="pl-avatar">' + face(p) + '</span><b>' + esc(p.name) + "</b>" +
        "<small>" + (p.classe ? "🎒 " + classLabel(p.classe) + " · " : "") + "🪙 " + ((p.state && p.state.coins) || 0) + " · ⭐ " + stars(p.state) + (p.code ? " · 🔒" : "") + "</small></button>").join("") +
      '<button class="pl-card new" data-pl="new"><span class="pl-avatar">➕</span><b>Nouveau joueur</b><small>Crée ton profil</small></button>' +
      "</div>" + folderBar() +
      '<div class="pl-tools"><label class="pl-link">⬆️ Charger un fichier de sauvegarde<input type="file" accept=".json,application/json" data-pl="import" hidden></label>' +
      (Cloud && Cloud.canSetup() ? '<button class="pl-link" data-pl="cloud-setup">☁️ Partager les parties entre la tablette et les ordinateurs</button>' : "") + "</div>" +
      "</div>";
  }

  function showCreate() {
    creating = creating || { name: "", avatar: AVATARS[Math.floor(Math.random() * AVATARS.length)], code: [] };
    const legacy = lsGet(KEY) && !ids().length && !localStorage.getItem(KEY + ":reprise");
    app.innerHTML = '<div class="screen login create">' +
      '<header class="bar"><button class="btn-round" data-pl="back" aria-label="Retour">⬅️</button><div class="title">Nouveau joueur</div><span></span></header>' +
      '<main class="pl-form">' +
      '<label class="pl-field"><span>Ton prénom</span><input id="pl-name" maxlength="16" autocomplete="off" value="' + esc(creating.name) + '" placeholder="Prénom"></label>' +
      '<div class="pl-field' + (creating.needClass ? " missing" : "") + '"><span>Ta classe' + (creating.needClass ? ' <small class="bad-text">← choisis ta classe</small>' : "") + "</span>" +
      classButtons("classe", creating.classe) + "</div>" +
      '<div class="pl-field"><span>Ton avatar</span>' +
      (creating.photo ? '<div class="pl-preview small"><span class="pl-avatar">' + face(creating) + "</span></div>" : "") + photoTools("create", !!creating.photo) +
      '<div class="pl-avatars">' +
      AVATARS.map((a) => '<button class="pl-av' + (!creating.photo && a === creating.avatar ? " on" : "") + '" data-pl="avatar" data-v="' + a + '">' + a + "</button>").join("") + "</div></div>" +
      '<div class="pl-field"><span>Ton code secret <small>(facultatif : 3 images, dans l’ordre)</small></span>' +
      '<div class="pl-code-slots">' + [0, 1, 2].map((i) => "<i>" + (creating.code[i] || "") + "</i>").join("") +
      (creating.code.length ? '<button class="pl-link" data-pl="code-clear">Effacer</button>' : "") + "</div>" +
      '<div class="pl-pics">' + CODE_PICS.map((c) => '<button class="pl-pic" data-pl="code-add" data-v="' + c + '"' + (creating.code.length >= 3 ? " disabled" : "") + ">" + c + "</button>").join("") + "</div></div>" +
      (legacy ? '<p class="pl-msg">La partie déjà commencée sur cet ordinateur sera reprise dans ce profil.</p>' : "") +
      '<button class="pl-btn" data-pl="create">C’est parti !</button></main></div>';
    const input = $("#pl-name");
    input.addEventListener("input", () => { creating.name = input.value; });
    if (!creating.name) input.focus();
  }

  function create() {
    const name = (creating.name || "").trim();
    if (!name) { const i = $("#pl-name"); i.classList.add("bad"); i.focus(); return; }
    if (!creating.classe) { creating.needClass = true; return showCreate(); }
    if (creating.code.length && creating.code.length < 3) return;
    // Première fois : on reprend la partie déjà commencée (ancienne sauvegarde unique).
    let state = {};
    if (!ids().length && !localStorage.getItem(KEY + ":reprise")) {
      state = lsGet(KEY) || {};
      try { localStorage.setItem(KEY + ":reprise", "1"); } catch (e) {}
    }
    const p = { app: "maths-aventure", version: 1, id: slug(name), name, avatar: creating.avatar, photo: creating.photo || "", classe: creating.classe, code: creating.code.length === 3 ? creating.code.join("") : "",
      created: Date.now(), updated: Date.now(), state };
    enter(p);
  }

  function showCode(p, attempt) {
    app.innerHTML = '<div class="screen login code">' +
      '<header class="bar"><button class="btn-round" data-pl="back" aria-label="Retour">⬅️</button><div class="title">' + face(p, "mini") + " " + esc(p.name) + "</div><span></span></header>" +
      '<main class="pl-form"><p class="sub">Ton code secret</p>' +
      '<div class="pl-code-slots lg' + (attempt === "bad" ? " bad" : "") + '">' + [0, 1, 2].map((i) => "<i>" + (codeTry[i] || "") + "</i>").join("") + "</div>" +
      '<div class="pl-pics lg">' + CODE_PICS.map((c) => '<button class="pl-pic" data-pl="code-try" data-v="' + c + '">' + c + "</button>").join("") + "</div>" +
      (attempt === "bad" ? '<p class="pl-msg">Ce n’est pas le bon code. Réessaie !</p>' : "") + "</main></div>";
  }
  let codeTry = [], codeFor = null;

  async function login(id, gesture) {
    // Mode automatique : on relit le fichier, au cas où il a été joué sur un autre PC.
    if (serverOk) await syncFromServer();
    // Le clic sur le prénom sert aussi à autoriser l'accès au dossier.
    else if (gesture && dir && dirState !== "granted") {
      dirState = await permission(true);
      if (dirState === "granted") await syncFromFolder();
    }
    // partie peut-être jouée sur un autre appareil depuis : on relit GitHub (rapide si rien n'a changé)
    await cloudSync();
    const p = cached(id);
    if (!p) return showLogin();
    if (p.code) { codeFor = p; codeTry = []; return showCode(p); }
    enter(p);
  }

  /* ---------- événements ---------- */
  app.addEventListener("click", (e) => {
    const b = e.target.closest("[data-pl]");
    if (!b || b.disabled || b.tagName === "INPUT") return;
    const act = b.dataset.pl, v = b.dataset.v;
    if (act === "login") return login(b.dataset.id, true);
    if (act === "new") return showCreate();
    if (act === "cloud-setup") return showSetup();
    if (act === "back") { closeCamera(); return showLogin(); }
    if (act === "folder") return connectFolder().then(() => showLogin());
    if (act === "grant") return permission(true).then(async (st) => { dirState = st; if (st === "granted") await syncFromFolder(); showLogin(); });
    if (act === "avatar") { creating.avatar = v; creating.photo = ""; return showCreate(); }
    if (act === "cam") return openCamera(b.dataset.ctx);
    if (act === "cam-snap") return snap();
    if (act === "cam-cancel") return closeCamera();
    if (act === "photo-clear") return setPhoto(b.dataset.ctx, "");
    if (act === "code-add") { if (creating.code.length < 3) creating.code.push(v); return showCreate(); }
    if (act === "code-clear") { creating.code = []; return showCreate(); }
    if (act === "create") return create();
    if (act === "classe") { creating.classe = v; creating.needClass = false; return showCreate(); }
    if (act === "edit-classe") { pick.classe = v; return editAvatar(); }
    if (act === "set-classe" && classFor) { const p = classFor; classFor = null; p.classe = v; p.updated = Date.now(); cache(p); return enter(p); }
    if (act === "edit-pick") { pick.avatar = v; pick.photo = ""; return editAvatar(); }
    if (act === "edit-save") return saveAvatar();
    if (act === "edit-back") { closeCamera(); pick = null; return onLogin(current.state); }
    if (act === "code-try") {
      codeTry.push(v);
      if (codeTry.length < 3) return showCode(codeFor);
      if (codeTry.join("") === codeFor.code) return enter(codeFor);
      codeTry = []; return showCode(codeFor, "bad");
    }
  });
  app.addEventListener("change", (e) => {
    if (e.target.matches('[data-pl="import"]') && e.target.files[0]) importFile(e.target.files[0]);
    if (e.target.matches('[data-pl="photo-file"]') && e.target.files[0]) {
      const ctx = e.target.dataset.ctx;
      photoFromFile(e.target.files[0]).then((url) => setPhoto(ctx, url)).catch(() => {});
    }
  });
  app.addEventListener("submit", (e) => {
    if (e.target.matches('[data-pl-form="unlock"]')) { e.preventDefault(); tryUnlock(); }
    if (e.target.matches('[data-pl-form="setup"]')) { e.preventDefault(); trySetup(); }
  });
  app.addEventListener("keydown", (e) => { if (e.key === "Enter" && e.target.id === "pl-name") create(); });

  /* ---------- pour le moteur ---------- */
  function status() {
    const cloud = Cloud ? Cloud.status() : "";
    if (!lastSaved) return cloud;
    const t = lastSaved.at.toLocaleTimeString("fr-FR", { hour: "2-digit", minute: "2-digit" });
    return (lastSaved.local ? "💾 Partie gardée sur cet appareil (" + t + ")" : "💾 Enregistré dans " + lastSaved.file + " (" + t + ")") + (cloud ? " · " + cloud : "");
  }

  // Utilisé par les contrôles automatiques : connecte (ou crée) un joueur sans passer par l'écran.
  function quickStart(name, classe) {
    const id = slug(name), existing = allCached().find((p) => p.name === name);
    const p = existing || { app: "maths-aventure", version: 1, id, name, avatar: "🦊", classe: "cp", code: "", created: Date.now(), updated: Date.now(), state: {} };
    p.classe = classe || p.classe || "cp";
    const legacy = lsGet(KEY);
    if (legacy) p.state = legacy;
    enter(p);
  }

  return {
    boot, save, logout, status, exportCurrent, quickStart, connectFolder, editAvatar, avatarHTML: face,
    current: () => current, folderState: () => dirState, adoptRemote, isPlaying: (id) => !!current && current.id === id
  };
})();
