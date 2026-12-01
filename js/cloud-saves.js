/* =====================================================================
   SAUVEGARDES PARTAGÉES (tablette + ordinateurs), CHIFFRÉES, dans le dépôt public du jeu
   - Les parties sont écrites sur la branche « parties » du dépôt GitHub du jeu (js/cloud-config.js),
     pas sur « main » : le site n'est pas reconstruit à chaque sauvegarde.
   - Tout y est CHIFFRÉ avec le mot de passe de la famille (PBKDF2 600 000 tours → clé AES-GCM 256) :
       cle.json        la clé d'accès GitHub (jeton) chiffrée + le sel du mot de passe
       parties/<x>.json une partie chiffrée par joueur ; <x> = empreinte du joueur (aucun prénom visible)
     Sans le mot de passe, on ne voit que du charabia.
   - Mise en place une fois, depuis le jeu (écran de connexion › « Partager les parties ») : coller un jeton
     GitHub et choisir le mot de passe. Ensuite chaque appareil demande seulement le mot de passe, une fois.
   - Le joueur le plus récent gagne (champ updated), sauf la partie qu'un enfant joue sur l'appareil.
   - Sans Internet, le jeu continue normalement ; l'envoi se refait plus tard.
   Utilisé par js/players.js.
   ===================================================================== */
window.CloudSaves = (function () {
  const CONF = window.CLOUD_SAVES || null;       // { repo: "compte/depot", branch: "parties" }
  const CFG_KEY = "maths-aventure:cloud2";       // { lockId, token, key } une fois déverrouillé sur cet appareil
  const LOCK_KEY = "maths-aventure:cloud-lock";  // copie de cle.json (pour démarrer sans Internet)
  const SYNC_KEY = "maths-aventure:cloud-sync2"; // { fichier: { sha, up, id } } dernier état connu de GitHub
  const API = "https://api.github.com";
  const DIR = "parties";
  const ITER = 600000;
  const DELAY = 20000;                           // regroupe les envois pendant le jeu (20 s)

  const lsGet = (k) => { try { return JSON.parse(localStorage.getItem(k)); } catch (e) { return null; } };
  const lsSet = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} };
  const lsDel = (k) => { try { localStorage.removeItem(k); } catch (e) {} };
  try { localStorage.removeItem("maths-aventure:cloud"); localStorage.removeItem("maths-aventure:cloud-sync"); } catch (e) {} // ancienne version

  let lock = lsGet(LOCK_KEY);   // { salt, iv, data, iter }
  let cfg = lsGet(CFG_KEY);
  let sync = lsGet(SYNC_KEY) || {};
  let aes = null;               // CryptoKey en mémoire
  let state = "off", lastOk = null, lastErr = "", lockKnown = false;

  const b64 = (u8) => { let t = ""; for (let i = 0; i < u8.length; i += 0x8000) t += String.fromCharCode.apply(null, u8.subarray(i, i + 0x8000)); return btoa(t); };
  const unb64 = (s) => { const t = atob(String(s).replace(/\s/g, "")), b = new Uint8Array(t.length); for (let i = 0; i < t.length; i++) b[i] = t.charCodeAt(i); return b; };
  const utf8 = (s) => new TextEncoder().encode(s);
  const unutf8 = (b) => new TextDecoder().decode(b);
  const hex = (buf) => [...new Uint8Array(buf)].map((x) => x.toString(16).padStart(2, "0")).join("");

  const available = () => !!(CONF && CONF.repo && window.crypto && crypto.subtle);
  const configured = () => !!(available() && lock && cfg && cfg.lockId === lock.data && cfg.token && cfg.key);
  const locked = () => !!(available() && lock && !configured());
  const canSetup = () => !!(available() && lockKnown && !lock);

  /* ---------- chiffrement ---------- */
  async function derive(password, salt, iter) {
    const base = await crypto.subtle.importKey("raw", utf8(password), "PBKDF2", false, ["deriveBits"]);
    return new Uint8Array(await crypto.subtle.deriveBits({ name: "PBKDF2", salt, iterations: iter, hash: "SHA-256" }, base, 256));
  }
  const importAes = (raw) => crypto.subtle.importKey("raw", raw, { name: "AES-GCM" }, false, ["encrypt", "decrypt"]);
  async function key() { if (!aes && cfg && cfg.key) aes = await importAes(unb64(cfg.key)); return aes; }
  async function seal(k, text) {
    const iv = crypto.getRandomValues(new Uint8Array(12));
    return { iv: b64(iv), data: b64(new Uint8Array(await crypto.subtle.encrypt({ name: "AES-GCM", iv }, k, utf8(text)))) };
  }
  async function open(k, box) { return unutf8(await crypto.subtle.decrypt({ name: "AES-GCM", iv: unb64(box.iv) }, k, unb64(box.data))); }
  // nom de fichier d'un joueur : empreinte (clé + id), le prénom n'apparaît pas
  async function fileOf(id) { return hex(await crypto.subtle.digest("SHA-256", utf8(cfg.key + ":" + id))).slice(0, 24) + ".json"; }

  /* ---------- GitHub ---------- */
  async function gh(method, path, body, token) {
    const ctl = new AbortController(), t = setTimeout(() => ctl.abort(), 15000);
    try {
      const headers = { Accept: "application/vnd.github+json", "X-GitHub-Api-Version": "2022-11-28" };
      const tok = token === undefined ? cfg && cfg.token : token;
      if (tok) headers.Authorization = "Bearer " + tok;
      if (body) headers["Content-Type"] = "application/json";
      const r = await fetch(API + path, { method, cache: "no-store", signal: ctl.signal, headers, body: body ? JSON.stringify(body) : undefined });
      const data = r.status === 204 ? null : await r.json().catch(() => null);
      return { status: r.status, data };
    } finally { clearTimeout(t); }
  }
  const contents = (p) => "/repos/" + CONF.repo + "/contents/" + p;
  const ref = () => "?ref=" + encodeURIComponent(CONF.branch || "parties");
  function fail(e, status) {
    state = (typeof navigator !== "undefined" && !navigator.onLine) || (e && e.name === "AbortError") || !status ? "offline" : "error";
    lastErr = status === 401 ? "clé d'accès refusée (expirée ?)" : status === 403 ? "accès refusé" : status === 404 ? "dépôt introuvable" : status ? "erreur GitHub " + status : "pas de connexion";
  }
  const okNow = () => { state = "ok"; lastOk = new Date(); lastErr = ""; };

  /* Lit cle.json (sans jeton : le dépôt est public). Sans Internet : la copie de l'appareil. */
  async function init() {
    if (!available()) return;
    try {
      const r = await gh("GET", contents("cle.json") + ref(), null, null); // dépôt public : sans jeton
      if (r.status === 200 && r.data && r.data.content) { lock = JSON.parse(unutf8(unb64(r.data.content))); lock.sha = r.data.sha; lsSet(LOCK_KEY, lock); lockKnown = true; }
      else if (r.status === 404) { lock = null; lsDel(LOCK_KEY); lockKnown = true; }
    } catch (e) { /* hors ligne : on garde la copie */ }
    if (cfg && lock && cfg.lockId !== lock.data) { cfg = null; aes = null; lsDel(CFG_KEY); sync = {}; lsDel(SYNC_KEY); } // mot de passe changé
  }

  /* Mot de passe sur cet appareil. true si c'est le bon (vérifié en déchiffrant, marche sans Internet). */
  async function unlock(password) {
    if (!lock) return false;
    try {
      const raw = await derive(String(password || ""), unb64(lock.salt), lock.iter || ITER);
      const k = await importAes(raw);
      const token = await open(k, lock);
      cfg = { lockId: lock.data, token, key: b64(raw) }; aes = k; lsSet(CFG_KEY, cfg);
      return true;
    } catch (e) { return false; }
  }

  /* Mise en place (une fois) : vérifie le jeton, chiffre-le avec le mot de passe, écrit cle.json. */
  async function setup(token, password) {
    token = String(token || "").trim();
    if (!token) return { ok: false, msg: "Colle la clé d'accès GitHub." };
    if (String(password || "").length < 10) return { ok: false, msg: "Mot de passe trop court : 10 caractères minimum (une petite phrase, c'est très bien)." };
    let r;
    try { r = await gh("GET", "/repos/" + CONF.repo, null, token); } catch (e) { return { ok: false, msg: "Pas de connexion à GitHub." }; }
    if (r.status === 401) return { ok: false, msg: "Clé refusée par GitHub : vérifie que tu l'as bien copiée en entier." };
    if (r.status !== 200 || !r.data) return { ok: false, msg: "Cette clé ne donne pas accès au dépôt " + CONF.repo + " (choisis-le dans « Repository access »)." };
    if (r.data.permissions && !r.data.permissions.push) return { ok: false, msg: "Cette clé ne peut pas écrire : mets « Contents » sur « Read and write »." };
    let b;
    try { b = await gh("GET", "/repos/" + CONF.repo + "/branches/" + encodeURIComponent(CONF.branch || "parties"), null, token); } catch (e) { return { ok: false, msg: "Pas de connexion à GitHub." }; }
    if (b.status !== 200) return { ok: false, msg: "La branche « " + (CONF.branch || "parties") + " » n'existe pas dans le dépôt." };
    const salt = crypto.getRandomValues(new Uint8Array(16));
    const raw = await derive(String(password), salt, ITER), k = await importAes(raw);
    const box = await seal(k, token);
    const newLock = { v: 1, iter: ITER, salt: b64(salt), iv: box.iv, data: box.data };
    const old = await gh("GET", contents("cle.json") + ref(), null, token).catch(() => ({ status: 0 }));
    const body = { message: "Cle des sauvegardes", branch: CONF.branch || "parties", content: b64(utf8(JSON.stringify(newLock, null, 2))) };
    if (old.status === 200 && old.data) body.sha = old.data.sha;
    const w = await gh("PUT", contents("cle.json"), body, token).catch(() => ({ status: 0 }));
    if (w.status !== 200 && w.status !== 201) return { ok: false, msg: w.status === 403 ? "Cette clé ne peut pas écrire : mets « Contents » sur « Read and write »." : "GitHub n'a pas accepté l'écriture (" + w.status + ")." };
    lock = newLock; lock.sha = w.data && w.data.content && w.data.content.sha; lsSet(LOCK_KEY, lock); lockKnown = true;
    cfg = { lockId: lock.data, token, key: b64(raw) }; aes = k; lsSet(CFG_KEY, cfg);
    sync = {}; lsSet(SYNC_KEY, sync);
    okNow();
    return { ok: true };
  }
  function forget() { cfg = null; aes = null; sync = {}; lsDel(CFG_KEY); lsDel(SYNC_KEY); state = "off"; }

  /* ---------- parties ---------- */
  const valid = (p) => p && p.id && p.name && typeof p.state === "object";
  const saveSync = () => lsSet(SYNC_KEY, sync);

  /* Lit les parties sur GitHub. Renvoie { players: joueurs dont le fichier a changé, ids: tous les joueurs
     connus sur GitHub }, ou null si GitHub est injoignable. */
  async function pull() {
    if (!configured()) return null;
    let r;
    try { r = await gh("GET", contents(DIR) + ref()); } catch (e) { fail(e, 0); return null; }
    if (r.status === 404) { okNow(); return { players: [], ids: [] }; } // dossier pas encore créé
    if (r.status !== 200 || !Array.isArray(r.data)) { fail(null, r.status); return null; }
    const files = r.data.filter((f) => f.type === "file" && /\.json$/.test(f.name));
    const k = await key(), players = [], present = new Set(files.map((f) => f.name));
    for (const f of files) {
      if (sync[f.name] && sync[f.name].sha === f.sha) continue;
      try {
        const g = await gh("GET", contents(DIR + "/" + f.name) + ref());
        if (g.status !== 200 || !g.data || !g.data.content) continue;
        const p = JSON.parse(await open(k, JSON.parse(unutf8(unb64(g.data.content)))));
        if (valid(p)) { players.push(p); sync[f.name] = { sha: g.data.sha, up: p.updated || 0, id: p.id }; }
      } catch (e) { /* fichier illisible (autre mot de passe ?) : ignoré */ }
    }
    for (const n of Object.keys(sync)) if (!present.has(n)) delete sync[n];
    saveSync(); okNow();
    return { players, ids: Object.values(sync).map((s) => s.id) };
  }
  async function syncedUp(id) { if (!configured()) return -1; const s = sync[await fileOf(id)]; return s ? s.up : -1; }

  /* Écrit un joueur (chiffré). Conflit (joué ailleurs entre-temps) : on relit ; le plus récent gagne,
     sauf si l'enfant joue en ce moment avec ce joueur ici. Renvoie le joueur distant à reprendre, sinon null. */
  async function push(p) {
    if (!configured() || !valid(p)) return null;
    const name = await fileOf(p.id), k = await key();
    for (let attempt = 0; attempt < 3; attempt++) {
      const box = await seal(k, JSON.stringify(p));
      const body = { message: "Sauvegarde " + new Date().toISOString().slice(0, 16).replace("T", " "), branch: CONF.branch || "parties", content: b64(utf8(JSON.stringify(box))) };
      if (sync[name]) body.sha = sync[name].sha;
      let r;
      try { r = await gh("PUT", contents(DIR + "/" + name), body); } catch (e) { fail(e, 0); return null; }
      if (r.status === 200 || r.status === 201) { sync[name] = { sha: r.data && r.data.content && r.data.content.sha, up: p.updated || 0, id: p.id }; saveSync(); okNow(); return null; }
      if (r.status === 409 || r.status === 422) {
        let g;
        try { g = await gh("GET", contents(DIR + "/" + name) + ref()); } catch (e) { fail(e, 0); return null; }
        if (g.status === 404) { delete sync[name]; continue; }
        if (g.status !== 200 || !g.data) { fail(null, g.status); return null; }
        let remote = null;
        try { remote = JSON.parse(await open(k, JSON.parse(unutf8(unb64(g.data.content))))); } catch (e) {}
        sync[name] = { sha: g.data.sha, up: (remote && remote.updated) || 0, id: p.id }; saveSync();
        const playingHere = window.Players && window.Players.isPlaying && window.Players.isPlaying(p.id);
        if (valid(remote) && (remote.updated || 0) > (p.updated || 0) && !playingHere) { okNow(); return remote; }
        continue;
      }
      fail(null, r.status); return null;
    }
    return null;
  }

  /* ---------- envois regroupés pendant le jeu ---------- */
  const pending = new Map();
  let timer = null, flushing = null;
  function queue(p) {
    if (!configured() || !valid(p)) return;
    pending.set(p.id, JSON.parse(JSON.stringify(p)));
    clearTimeout(timer);
    timer = setTimeout(flush, DELAY);
  }
  async function flush() {
    clearTimeout(timer);
    while (flushing) await flushing;
    if (!pending.size) return;
    const list = [...pending.values()]; pending.clear();
    flushing = (async () => {
      for (const p of list) {
        const newer = await push(p);
        if (state !== "ok" && !newer) { if (!pending.has(p.id)) pending.set(p.id, p); continue; } // à renvoyer plus tard
        if (newer && window.Players && window.Players.adoptRemote) window.Players.adoptRemote(newer);
      }
    })();
    await flushing; flushing = null;
  }
  // l'enfant ferme l'appli ou change d'appli : on envoie tout de suite
  document.addEventListener("visibilitychange", () => { if (document.visibilityState === "hidden") flush(); });
  window.addEventListener("pagehide", () => { flush(); });
  window.addEventListener("online", () => { if (pending.size) flush(); });

  function status() {
    if (!configured()) return "";
    const t = lastOk ? lastOk.toLocaleTimeString("fr-FR", { hour: "2-digit", minute: "2-digit" }) : "";
    if (state === "ok") return "☁️ Partagé en ligne" + (t ? " (" + t + ")" : "");
    if (state === "offline") return "☁️ Hors ligne : envoi dès le retour d'Internet";
    if (state === "error") return "☁️ Partage : " + lastErr;
    return "☁️ Parties partagées";
  }
  // lien qui pré-remplit la création de la clé d'accès sur GitHub
  function tokenLink() {
    const owner = CONF ? CONF.repo.split("/")[0] : "";
    return "https://github.com/settings/personal-access-tokens/new?name=" + encodeURIComponent("Maths Aventure - sauvegardes") +
      "&description=" + encodeURIComponent("Sauvegardes partagées du jeu Maths Aventure") + "&target_name=" + encodeURIComponent(owner) +
      "&expires_in=none&contents=write";
  }

  return { available, configured, locked, canSetup, init, unlock, setup, forget, pull, push, syncedUp, queue, flush, status, tokenLink,
    repo: () => CONF && CONF.repo, state: () => state };
})();
