/* =====================================================================
   SAUVEGARDES PARTAGÉES SUR GITHUB (tablette + ordinateurs), protégées par le mot de passe de la famille
   - Les parties sont rangées dans un dépôt GitHub PRIVÉ (dossier sauvegardes/, un fichier par joueur),
     distinct du dépôt public du jeu : les prénoms et photos des enfants ne sont jamais publics.
   - La clé d'accès à ce dépôt (jeton GitHub « fine-grained », limité à ce seul dépôt) est rangée CHIFFRÉE
     dans js/cloud-config.js (créé avec tools/mot-de-passe.html). Seul le mot de passe de la famille
     l'ouvre (PBKDF2 + AES-GCM, dans le navigateur). Sur chaque appareil, on tape le mot de passe une fois.
   - Le joueur le plus récent gagne (champ updated), comme pour le dossier « sauvegardes » du PC.
   - Sans Internet, le jeu continue normalement ; l'envoi se refait plus tard.
   Utilisé par js/players.js.
   ===================================================================== */
window.CloudSaves = (function () {
  const LOCK = window.CLOUD_SAVES || null;      // { repo, iter, salt, iv, data } (js/cloud-config.js)
  const CFG_KEY = "maths-aventure:cloud";       // { repo, token } une fois déverrouillé sur cet appareil
  const SYNC_KEY = "maths-aventure:cloud-sync"; // { id: { sha, up } } : dernier état connu de chaque fichier distant
  const DIR = "sauvegardes";
  const API = "https://api.github.com";
  const DELAY = 20000;                          // regroupe les envois pendant le jeu (20 s)

  const lsGet = (k) => { try { return JSON.parse(localStorage.getItem(k)); } catch (e) { return null; } };
  const lsSet = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} };
  let cfg = lsGet(CFG_KEY);
  // nouvelle clé publiée (autre dépôt) : on redemande le mot de passe
  if (cfg && LOCK && cfg.repo !== LOCK.repo) { cfg = null; try { localStorage.removeItem(CFG_KEY); } catch (e) {} }
  let sync = lsGet(SYNC_KEY) || {};
  let state = "off";        // off | ok | error | offline
  let lastOk = null, lastErr = "";

  const configured = () => !!(cfg && cfg.repo && cfg.token);
  const locked = () => !!LOCK && !configured();
  const b64 = (u8) => { let t = ""; for (let i = 0; i < u8.length; i += 0x8000) t += String.fromCharCode.apply(null, u8.subarray(i, i + 0x8000)); return btoa(t); };
  const unb64 = (s) => { const t = atob(String(s).replace(/\s/g, "")), b = new Uint8Array(t.length); for (let i = 0; i < t.length; i++) b[i] = t.charCodeAt(i); return b; };
  const enc = (s) => b64(new TextEncoder().encode(s));
  const dec = (s) => new TextDecoder().decode(unb64(s));
  const saveSync = () => lsSet(SYNC_KEY, sync);

  /* ---------- mot de passe ---------- */
  async function keyFrom(password, salt, iter) {
    const base = await crypto.subtle.importKey("raw", new TextEncoder().encode(password), "PBKDF2", false, ["deriveKey"]);
    return crypto.subtle.deriveKey({ name: "PBKDF2", salt, iterations: iter, hash: "SHA-256" }, base, { name: "AES-GCM", length: 256 }, false, ["encrypt", "decrypt"]);
  }
  // Chiffre le jeton (utilisé par tools/mot-de-passe.html)
  async function seal(repo, token, password, iter) {
    iter = iter || 600000;
    const salt = crypto.getRandomValues(new Uint8Array(16)), iv = crypto.getRandomValues(new Uint8Array(12));
    const key = await keyFrom(password, salt, iter);
    const data = new Uint8Array(await crypto.subtle.encrypt({ name: "AES-GCM", iv }, key, new TextEncoder().encode(token)));
    return { repo, iter, salt: b64(salt), iv: b64(iv), data: b64(data) };
  }
  // Ouvre la clé avec le mot de passe ; marche aussi sans Internet. true si le mot de passe est bon.
  async function unlock(password) {
    if (!LOCK || !window.crypto || !crypto.subtle) return false;
    try {
      const key = await keyFrom(String(password || ""), unb64(LOCK.salt), LOCK.iter || 600000);
      const token = new TextDecoder().decode(await crypto.subtle.decrypt({ name: "AES-GCM", iv: unb64(LOCK.iv) }, key, unb64(LOCK.data)));
      cfg = { repo: LOCK.repo, token }; lsSet(CFG_KEY, cfg);
      return true;
    } catch (e) { return false; }
  }
  function forget() { cfg = null; sync = {}; try { localStorage.removeItem(CFG_KEY); localStorage.removeItem(SYNC_KEY); } catch (e) {} state = "off"; }

  /* ---------- GitHub ---------- */
  async function gh(method, path, body, conf) {
    const c = conf || cfg;
    const ctl = new AbortController(), t = setTimeout(() => ctl.abort(), 12000);
    try {
      const r = await fetch(API + path, {
        method, cache: "no-store", signal: ctl.signal,
        headers: Object.assign({ Authorization: "Bearer " + c.token, Accept: "application/vnd.github+json", "X-GitHub-Api-Version": "2022-11-28" }, body ? { "Content-Type": "application/json" } : {}),
        body: body ? JSON.stringify(body) : undefined
      });
      const data = r.status === 204 ? null : await r.json().catch(() => null);
      return { status: r.status, data };
    } finally { clearTimeout(t); }
  }
  const filePath = (id) => "/repos/" + cfg.repo + "/contents/" + DIR + "/" + encodeURIComponent(id) + ".json";
  const valid = (p) => p && p.id && p.name && typeof p.state === "object";
  function fail(e, status) {
    state = (typeof navigator !== "undefined" && !navigator.onLine) || (e && e.name === "AbortError") || !status ? "offline" : "error";
    lastErr = status === 401 ? "clé refusée (jeton expiré ?)" : status === 403 ? "accès refusé" : status === 404 ? "dépôt introuvable" : status ? "erreur GitHub " + status : "pas de connexion";
  }
  const okNow = () => { state = "ok"; lastOk = new Date(); lastErr = ""; };

  /* Vérifie un dépôt + jeton (tools/mot-de-passe.html). Le dépôt doit être PRIVÉ et le jeton pouvoir écrire. */
  async function test(repo, token) {
    repo = String(repo || "").trim().replace(/^https?:\/\/github\.com\//i, "").replace(/\.git$/, "").replace(/\/+$/, "");
    token = String(token || "").trim();
    if (!/^[\w.-]+\/[\w.-]+$/.test(repo)) return { ok: false, msg: "Écris le dépôt sous la forme compte/nom-du-depot." };
    if (!token) return { ok: false, msg: "Colle le jeton GitHub." };
    let r;
    try { r = await gh("GET", "/repos/" + repo, null, { repo, token }); } catch (e) { return { ok: false, msg: "Pas de connexion à GitHub." }; }
    if (r.status === 401) return { ok: false, msg: "Jeton refusé : vérifie-le (ou il a expiré)." };
    if (r.status === 404 || r.status === 403) return { ok: false, msg: "Dépôt introuvable avec ce jeton : vérifie le nom, et que le jeton donne accès à ce dépôt." };
    if (r.status !== 200 || !r.data) return { ok: false, msg: "Réponse inattendue de GitHub (" + r.status + ")." };
    if (!r.data.private) return { ok: false, msg: "Ce dépôt est PUBLIC : tout le monde pourrait voir les parties des enfants. Utilise un dépôt privé." };
    if (r.data.permissions && !r.data.permissions.push) return { ok: false, msg: "Ce jeton peut lire mais pas écrire : donne-lui le droit « Contents : Read and write »." };
    return { ok: true, repo, token };
  }

  /* Lit le dossier distant. Renvoie { players: joueurs dont le fichier a changé depuis la dernière
     lecture, ids: tous les joueurs présents }, ou null si GitHub est injoignable. */
  async function pull() {
    if (!configured()) return null;
    let r;
    try { r = await gh("GET", "/repos/" + cfg.repo + "/contents/" + DIR); } catch (e) { fail(e, 0); return null; }
    if (r.status === 404) { okNow(); return { players: [], ids: [] }; } // dossier pas encore créé
    if (r.status !== 200 || !Array.isArray(r.data)) { fail(null, r.status); return null; }
    const files = r.data.filter((f) => f.type === "file" && /\.json$/.test(f.name));
    const players = [];
    for (const f of files) {
      const id = f.name.replace(/\.json$/, "");
      if (sync[id] && sync[id].sha === f.sha) continue;
      try {
        const g = await gh("GET", filePath(id));
        if (g.status !== 200 || !g.data || !g.data.content) continue;
        const p = JSON.parse(dec(g.data.content));
        if (valid(p)) { players.push(p); sync[id] = { sha: g.data.sha, up: p.updated || 0 }; }
      } catch (e) { /* fichier illisible : ignoré */ }
    }
    saveSync(); okNow();
    return { players, ids: files.map((f) => f.name.replace(/\.json$/, "")) };
  }
  // Date (updated) de la version de ce joueur qu'on sait être sur GitHub
  const syncedUp = (id) => (sync[id] ? sync[id].up : -1);

  /* Écrit un joueur. Si le fichier a changé ailleurs entre-temps, on relit : le plus récent gagne.
     Renvoie le joueur distant s'il est plus récent (à reprendre localement), sinon null. */
  async function push(p) {
    if (!configured() || !valid(p)) return null;
    for (let attempt = 0; attempt < 3; attempt++) {
      let r;
      const body = { message: "Partie de " + p.name + " (" + new Date().toISOString().slice(0, 16).replace("T", " ") + ")", content: enc(JSON.stringify(p, null, 2)) };
      if (sync[p.id]) body.sha = sync[p.id].sha;
      try { r = await gh("PUT", filePath(p.id), body); } catch (e) { fail(e, 0); return null; }
      if (r.status === 200 || r.status === 201) { sync[p.id] = { sha: r.data && r.data.content && r.data.content.sha, up: p.updated || 0 }; saveSync(); okNow(); return null; }
      if (r.status === 409 || r.status === 422 || (r.status === 404 && sync[p.id])) {
        // empreinte périmée (partie jouée sur un autre appareil) : on relit le fichier distant
        let g;
        try { g = await gh("GET", filePath(p.id)); } catch (e) { fail(e, 0); return null; }
        if (g.status === 404) { delete sync[p.id]; continue; }
        if (g.status !== 200 || !g.data) { fail(null, g.status); return null; }
        let remote = null;
        try { remote = JSON.parse(dec(g.data.content)); } catch (e) {}
        sync[p.id] = { sha: g.data.sha, up: (remote && remote.updated) || 0 }; saveSync();
        // l'enfant joue en ce moment avec ce joueur sur cet appareil : sa partie en cours gagne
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
    if (state === "ok") return "☁️ Partagé sur GitHub" + (t ? " (" + t + ")" : "");
    if (state === "offline") return "☁️ Hors ligne : envoi sur GitHub dès le retour d'Internet";
    if (state === "error") return "☁️ GitHub : " + lastErr;
    return "☁️ Sauvegardes partagées";
  }

  return { configured, locked, unlock, seal, test, forget, pull, push, syncedUp, queue, flush, status,
    repo: () => cfg && cfg.repo, state: () => state, hasLock: () => !!LOCK };
})();
