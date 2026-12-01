/* =====================================================================
   TYPES D'EXERCICES (suite) — pour couvrir tout le programme CP et CE2
   frame      ranger, encadrer, arrondir
   mental     calcul réfléchi (dizaines, passage de la dizaine, ×10, +9…)
   groups     groupements et partages avec des objets (vers la multiplication)
   fraction   moitié, tiers, quart, fractions, droite graduée
   solids     solides : reconnaître, rouler, faces / sommets / arêtes
   grid       se repérer : à droite de…, cases A1, déplacements
   chart      tableaux, pictogrammes, graphiques en barres
   bigmul     multiplier un grand nombre par un chiffre
   divrest    division avec reste (partages, groupements)
   units      unités de mesure, conversions, balances
   perimeter  périmètre (quadrillage, côtés, rectangle)
   geometry   angle droit, figures, axes de symétrie, symétrique
   Chaque type suit le même contrat que js/exercises.js.
   ===================================================================== */
(function () {
  const T = window.EXERCISE_TYPES;
  const { ri, pick, shuffle, frWords, nf } = window.GAME_UTILS;
  const uniq = (arr) => [...new Set(arr)];
  // 4 options : la bonne + des pièges différents (complétées au hasard si besoin)
  const options4 = (ans, traps, more) => {
    const out = [ans];
    for (const t of traps.concat(shuffle(more || []))) { if (out.length >= 4) break; if (t !== undefined && t !== null && !out.includes(t)) out.push(t); }
    return shuffle(out);
  };

  /* ---------- RANGER, ENCADRER, ARRONDIR — params: min, max, unit (10|100|1000), modes ["order","frame","round"] ---------- */
  const UNIT_NAMES = { 10: ["dizaine", "dizaines"], 100: ["centaine", "centaines"], 1000: ["millier", "milliers"] };
  T.frame = function (p) {
    const min = p.min ?? 0, max = p.max ?? 100, unit = p.units ? pick(p.units) : p.unit ?? 10;
    const mode = pick(p.modes || ["order"]);
    const [u1, u2] = UNIT_NAMES[unit] || UNIT_NAMES[10];
    if (mode === "frame" || mode === "round") {
      let n = 0;
      for (let i = 0; i < 200; i++) {
        n = ri(Math.max(min, 1), max - 1);
        if (n % unit && !(mode === "round" && (n % unit) * 2 === unit)) break;
      }
      const lo = Math.floor(n / unit) * unit, hi = lo + unit;
      if (mode === "round") {
        const ans = n - lo < hi - n ? lo : hi;
        return {
          prompt: "Arrondis " + nf(n) + " à la " + u1 + " la plus proche.",
          speech: "Arrondis " + n + " à la " + u1 + " la plus proche.",
          visual: '<div class="seq"><span>' + nf(lo) + '</span><span class="hole">' + nf(n) + "</span><span>" + nf(hi) + "</span></div>",
          answer: ans,
          hint: "Est-ce que " + n + " est plus près de " + lo + " ou de " + hi + " ? Regarde le chiffre des " + (unit === 10 ? "unités" : unit === 100 ? "dizaines" : "centaines") + ".",
          key: "rnd:" + n + ":" + unit, long: true,
          distractors: [ans === lo ? hi : lo, ans + unit, ans - unit].filter((x) => x >= 0)
        };
      }
      const s = (a, b) => nf(a) + " et " + nf(b);
      return {
        prompt: nf(n) + " est entre…",
        speech: "Entre quelles " + u2 + " se trouve " + n + " ?",
        visual: '<div class="seq"><span class="hole">?</span><span>' + nf(n) + '</span><span class="hole">?</span></div>',
        answer: s(lo, hi),
        options: options4(s(lo, hi), [lo - unit >= 0 ? s(lo - unit, lo) : null, s(hi, hi + unit), s(lo, hi + unit), lo - unit >= 0 ? s(lo - unit, hi) : null, s(hi, hi + 2 * unit)]),
        hint: "Cherche la " + u1 + " juste avant " + n + ", puis la " + u1 + " juste après.",
        key: "frm:" + n + ":" + unit
      };
    }
    // ranger : quel nombre peut aller dans la case ?
    const span = max - min;
    let vals = [];
    for (let i = 0; i < 300; i++) {
      vals = uniq(Array.from({ length: 4 }, () => ri(min, max))).sort((a, b) => a - b);
      if (vals.length === 4 && vals[1] - vals[0] >= 2 && vals[2] - vals[1] >= 2 && vals[3] - vals[2] >= 2) break;
    }
    const hole = ri(1, 2), ans = vals[hole], lo = vals[hole - 1], hi = vals[hole + 1];
    const gap = Math.max(1, Math.round(span / 12));
    const outside = [lo - ri(1, 3) * gap, hi + ri(1, 3) * gap, lo, hi, hi + 1, lo - 1, vals[3] + gap, Math.max(0, vals[0] - gap)].filter((x) => x >= 0 && (x <= lo || x >= hi));
    // un piège : les chiffres inversés (ex. 41 au lieu de 14) s'il est hors de la case
    const swp = ans >= 10 && ans < 100 ? (ans % 10) * 10 + Math.floor(ans / 10) : -1;
    if (swp >= 0 && (swp <= lo || swp >= hi)) outside.unshift(swp);
    return {
      prompt: "Du plus petit au plus grand : quel nombre va dans la case ?",
      speech: "Range du plus petit au plus grand. Quel nombre peut aller entre " + lo + " et " + hi + " ?",
      visual: '<div class="seq order">' + vals.map((v, i) => (i === hole ? '<span class="hole">?</span>' : "<span>" + nf(v) + "</span>")).join('<b class="lt">&lt;</b>') + "</div>",
      answer: ans,
      options: options4(ans, uniq(outside)),
      hint: "Le nombre doit être plus grand que " + lo + " et plus petit que " + hi + ".",
      key: "ord:" + vals.join(",") + ":" + hole, long: true
    };
  };

  /* ---------- CALCUL RÉFLÉCHI — params: modes[], max ----------
     tens (30 + 20), plus10 (47 + 10), tensU (47 + 30, 85 − 40), bridge (8 + 5, 27 + 6),
     add2 (32 + 25), add2c (38 + 27), sub2 (68 − 25), x10, x100, div10, near (45 + 9, 63 − 9, 28 + 19), x20 (7 × 20) */
  T.mental = function (p) {
    const max = p.max ?? 100, mode = pick(p.modes || ["tens"]);
    let a, b, op = "+", ans, hint;
    switch (mode) {
      case "tens": {
        a = ri(1, Math.max(1, Math.floor(max / 10) - 1)) * 10; b = ri(1, Math.max(1, Math.floor((max - a) / 10))) * 10;
        if (Math.random() < 0.4 && a > b) { op = "−"; hint = a / 10 + " dizaines moins " + b / 10 + " dizaines."; }
        else hint = a / 10 + " dizaines plus " + b / 10 + " dizaines.";
        break;
      }
      case "plus10": {
        a = ri(1, max - 11); b = 10; if (Math.random() < 0.4 && a > 10) op = "−";
        hint = "Ajouter ou enlever 10, c'est changer seulement le chiffre des dizaines."; break;
      }
      case "tensU": {
        a = ri(11, max - 11); if (a % 10 === 0) a++;
        if (Math.random() < 0.5 && a >= 20) { op = "−"; b = ri(1, Math.floor(a / 10)) * 10; if (b === a) b -= 10; }
        else b = ri(1, Math.max(1, Math.floor((max - a) / 10))) * 10;
        if (b <= 0) { op = "+"; b = 10; }
        hint = "Seul le chiffre des dizaines change : " + Math.floor(a / 10) + (op === "+" ? " + " : " − ") + b / 10 + " dizaines."; break;
      }
      case "bridge": {
        const ua = ri(5, 9); a = ri(0, Math.max(0, Math.floor(max / 10) - 2)) * 10 + ua; b = ri(11 - ua, 9);
        const to = 10 - ua; hint = "Complète d'abord à la dizaine : " + a + " + " + to + " = " + (a + to) + ", puis ajoute " + (b - to) + "."; break;
      }
      case "add2": case "add2c": {
        let found = false;
        for (let i = 0; i < 300 && !found; i++) {
          a = ri(11, Math.max(11, max - 22)); b = ri(11, Math.max(11, max - a));
          const carry = (a % 10) + (b % 10) >= 10;
          found = a + b <= max && (mode === "add2c" ? carry : !carry);
        }
        if (!found) { a = mode === "add2c" ? 28 : 32; b = mode === "add2c" ? 15 : 25; }
        hint = "Ajoute d'abord les dizaines : " + a + " + " + Math.floor(b / 10) * 10 + " = " + (a + Math.floor(b / 10) * 10) + ", puis les unités."; break;
      }
      case "sub2": {
        let found = false;
        for (let i = 0; i < 300 && !found; i++) { a = ri(21, max); b = ri(11, a - 1); found = b % 10 <= a % 10 && a - b > 0; }
        if (!found) { a = 68; b = 25; }
        op = "−"; hint = "Enlève d'abord les dizaines : " + a + " − " + Math.floor(b / 10) * 10 + " = " + (a - Math.floor(b / 10) * 10) + ", puis les unités."; break;
      }
      case "x10": case "x100": {
        const k = mode === "x10" ? 10 : 100; a = ri(2, p.maxX ?? 99); b = k; op = "×";
        hint = "Multiplier par " + k + ", c'est ajouter " + (k === 10 ? "un zéro" : "deux zéros") + " : les unités deviennent des " + (k === 10 ? "dizaines" : "centaines") + "."; break;
      }
      case "div10": {
        const r = ri(2, p.maxX ?? 99); a = r * 10; b = 10; op = "÷";
        hint = "Diviser par 10, c'est enlever le zéro des unités."; break;
      }
      case "x20": {
        a = ri(2, 9); b = pick([20, 30, 40, 50]); op = "×";
        hint = a + " × " + b + ", c'est " + a + " × " + b / 10 + " = " + a * b / 10 + ", puis × 10."; break;
      }
      default: { // near : +9, −9, +19, +11
        const k = pick([9, 11, 19, 21]); a = ri(12, max - k - 1); b = k;
        if (Math.random() < 0.4 && a > k + 5 && (k === 9 || k === 11)) op = "−";
        const r = k < 15 ? 10 : 20, d = k - r;
        hint = (op === "+" ? "Ajoute " : "Enlève ") + r + ", puis " + (op === "+" ? (d < 0 ? "enlève 1" : "ajoute 1") : (d < 0 ? "ajoute 1" : "enlève 1")) + ".";
      }
    }
    ans = op === "+" ? a + b : op === "−" ? a - b : op === "×" ? a * b : a / b;
    const sp = { "+": " plus ", "−": " moins ", "×": " fois ", "÷": " divisé par " }[op];
    // étapes guidées (après plusieurs erreurs) : la dernière reste à calculer
    let steps = null;
    if (mode === "bridge") { const to = 10 - (a % 10); steps = [a + " + " + to + " = " + (a + to) + " (on complète à la dizaine)", (a + to) + " + " + (b - to) + " = ?"]; }
    else if (mode === "add2" || mode === "add2c") { const t = Math.floor(b / 10) * 10; steps = [a + " + " + t + " = " + (a + t) + " (d'abord les dizaines)", (a + t) + " + " + (b % 10) + " = ?"]; }
    else if (mode === "sub2") { const t = Math.floor(b / 10) * 10; steps = [a + " − " + t + " = " + (a - t) + " (d'abord les dizaines)", (a - t) + " − " + (b % 10) + " = ?"]; }
    else if (mode === "x20") steps = [a + " × " + b / 10 + " = " + (a * b) / 10, (a * b) / 10 + " × 10 = ?"];
    else if (mode === "near") {
      const r = b < 15 ? 10 : 20, d = b - r;
      steps = op === "+" ? [a + " + " + r + " = " + (a + r), (a + r) + (d < 0 ? " − 1" : " + 1") + " = ?"]
        : [a + " − " + r + " = " + (a - r), (a - r) + (d < 0 ? " + 1" : " − 1") + " = ?"];
    }
    return {
      steps,
      prompt: nf(a) + " " + op + " " + nf(b) + " = ?",
      speech: "Combien font " + a + sp + b + " ?",
      visual: "",
      answer: ans,
      hint,
      key: "mt:" + a + op + b,
      distractors: op === "×" ? [ans * 10, ans / 10, a + b].filter(Number.isInteger) : [ans + 10, ans - 10, ans + 1, ans - 1].filter((x) => x >= 0)
    };
  };

  /* ---------- ORDRES DE GRANDEUR — params: ops ["+","−","×","÷"], min, max (termes de + et −),
     minA, maxA, minB, maxB (×), minQ, maxQ (÷ : quotient), story (0..1) ----------
     Le calcul est trop dur pour être fait de tête : parmi 4 réponses, une seule a le bon ordre
     de grandeur (les autres sont 10 fois trop grandes, 10 fois trop petites, ou bien trop loin).
     On trouve la bonne en arrondissant les nombres. */
  const lead = (n) => Math.pow(10, Math.max(0, Math.floor(Math.log10(Math.max(1, n)))));
  const roundLead = (n) => Math.round(n / lead(n)) * lead(n);
  const EST_STORIES = {
    "+": ["Au zoo, il y a eu {a} visiteurs samedi et {b} visiteurs dimanche. Combien en tout, à peu près ?", "Une école a {a} élèves et l'école voisine {b}. Combien d'élèves en tout, à peu près ?"],
    "−": ["Un livre a {a} pages. Tu en as lu {b}. Combien en reste-t-il, à peu près ?", "Il y avait {a} ballons. {b} se sont envolés. Combien en reste-t-il, à peu près ?"],
    "×": ["Une boîte contient {a} perles. Combien de perles dans {b} boîtes, à peu près ?", "Un car transporte {a} personnes. Combien de personnes dans {b} cars, à peu près ?"],
    "÷": ["On partage {a} cartes entre {b} enfants. Combien de cartes chacun, à peu près ?", "{a} œufs sont rangés dans {b} grandes boîtes pareilles. Combien d'œufs par boîte, à peu près ?"]
  };
  T.estimate = function (p) {
    for (let tries = 0; tries < 300; tries++) {
      const op = pick(p.ops || ["+"]);
      let a, b, ans;
      if (op === "+") { a = ri(p.min ?? 11, p.max ?? 49); b = ri(p.min ?? 11, p.max ?? 49); ans = a + b; }
      else if (op === "−") { a = ri(p.min ?? 11, p.max ?? 99); b = ri(p.min ?? 11, p.max ?? 99); if (a < b) [a, b] = [b, a]; ans = a - b; if (ans < a * 0.3) continue; }
      else if (op === "×") { a = ri(p.minA ?? 11, p.maxA ?? 49); b = ri(p.minB ?? 2, p.maxB ?? 9); ans = a * b; }
      else { b = ri(p.minB ?? 2, p.maxB ?? 9); const q = ri(p.minQ ?? 11, p.maxQ ?? 99); a = b * q; ans = q; }
      /* close = à quel point les propositions sont proches :
         0 : pièges d'ordre de grandeur (×10, ÷10, ×3) — arrondir au premier chiffre suffit ;
         1 : un piège ×10 ou ÷10 et deux réponses à 40-70 % du résultat ;
         2 : trois réponses à 10-25 % du résultat, avec les mêmes derniers chiffres : il faut arrondir finement. */
      const close = p.close ?? 0;
      // arrondi fin : deux chiffres significatifs (4 832 ≈ 4 800) ; pour ×, le petit facteur au premier chiffre
      const r2 = (n) => (n >= 100 ? Math.round(n / (lead(n) / 10)) * (lead(n) / 10) : roundLead(n));
      let ea, eb, est;
      if (op === "÷") {
        const l = close >= 2 ? Math.max(1, lead(ans) / 10) : lead(ans);
        eb = b; ea = Math.max(1, Math.round(a / (b * l))) * b * l; est = ea / b;
      } else if (close >= 2) {
        ea = r2(a); eb = op === "×" ? roundLead(b) : r2(b);
        if (op === "×" && a < 100) ea = roundLead(a);
        est = op === "+" ? ea + eb : op === "−" ? ea - eb : ea * eb;
      } else { ea = roundLead(a); eb = roundLead(b); est = op === "+" ? ea + eb : op === "−" ? ea - eb : ea * eb; }
      if (est <= 0 || ans / est > 1.5 || est / ans > 1.5) continue; // l'arrondi doit mener à la bonne réponse
      let cands;
      if (close >= 2) {
        const unit = roundLead(Math.max(1, Math.round((ans * ri(12, 22)) / 100)));
        cands = shuffle([-2, -1, 1, 2]).map((j) => ans + j * unit).filter((x) => x > 0);
      } else if (close === 1) {
        const unit = lead(ans), k = () => Math.max(1, Math.round((ans * (0.4 + Math.random() * 0.3)) / unit));
        const tenth = Math.round(ans / 10);
        cands = [ans + k() * unit, ans - k() * unit, Math.random() < 0.5 || tenth < 2 ? ans * 10 : tenth, ans + 2 * k() * unit];
      } else {
        const tenth = Math.round(ans / 10);
        cands = [ans * 10, tenth >= 2 ? tenth : ans * 100, ans * ri(3, 4) + ri(1, 9)];
      }
      cands = cands.filter((x) => x && x > 0 && x !== ans);
      const opts = [...new Set([ans].concat(cands))].slice(0, 4);
      if (opts.length < 4) continue;
      // une seule réponse doit être clairement la plus proche de l'estimation
      const dist = opts.map((x) => Math.abs(x - est)).sort((x, y) => x - y);
      if (Math.abs(ans - est) !== dist[0] || dist[1] - dist[0] < ans * (close >= 2 ? 0.05 : 0.15)) continue;
      const sym = op === "−" ? "−" : op;
      const story = Math.random() < (p.story ?? 0) ? pick(EST_STORIES[op]).replace("{a}", nf(a)).replace("{b}", nf(b)) : null;
      const said = { "+": "plus", "−": "moins", "×": "fois", "÷": "divisé par" }[op];
      return {
        prompt: story || "Sans calculer exactement : " + nf(a) + " " + sym + " " + nf(b) + ", c'est à peu près…",
        speech: (story || "Sans calculer exactement : " + a + " " + said + " " + b + ", c'est à peu près combien ?") +
          (close >= 2 ? " Attention, les réponses sont proches : arrondis finement !" : " Une seule réponse a le bon ordre de grandeur."),
        visual: '<div class="est-calc">' + nf(a) + " " + sym + " " + nf(b) + ' <b>≈ ?</b></div><div class="est-tip">' +
          (close >= 2 ? "🔍 Les réponses sont proches : arrondis finement (aux dizaines ou aux centaines) !" : close === 1 ? "🎯 Arrondis, puis élimine les réponses trop loin !" : "🎯 Arrondis les nombres dans ta tête, puis choisis !") + "</div>",
        answer: nf(ans),
        options: shuffle(opts.map(nf)),
        hint: "Arrondis : " + nf(a) + " ≈ " + nf(ea) + (op === "÷" ? "" : " et " + nf(b) + " ≈ " + nf(eb)) + ". Calcule " + nf(ea) + " " + sym + " " + nf(eb) +
          ", puis cherche la réponse la plus proche." + (close >= 2 ? " Les derniers chiffres ne t'aideront pas : compare bien les premiers chiffres !" : " Attention aux réponses 10 fois trop grandes ou trop petites !"),
        key: "est:" + a + op + b,
        long: !!story
      };
    }
    return T.mental({ modes: ["tens"], max: 100 });
  };

  /* ---------- GROUPEMENTS ET PARTAGES — params: modes ["groups","share","count","times"], maxGroups, maxPer, visual ---------- */
  const GROUP_ITEMS = [
    { e: "🍎", n: "pommes", box: "paniers" }, { e: "🥚", n: "œufs", box: "boîtes" }, { e: "⚽", n: "ballons", box: "sacs" },
    { e: "🌸", n: "fleurs", box: "vases" }, { e: "🍪", n: "gâteaux", box: "assiettes" }, { e: "🖍️", n: "crayons", box: "pots" }
  ];
  const groupsHTML = (g, k, e) => '<div class="groups">' + Array.from({ length: g }, () => '<span class="grp">' + e.repeat(k) + "</span>").join("") + "</div>";
  const looseHTML = (n, e, extra) => '<div class="loose">' + Array.from({ length: n }, () => "<span>" + e + "</span>").join("") + "</div>" + (extra || "");
  T.groups = function (p) {
    const mode = pick(p.modes || ["groups"]), it = pick(GROUP_ITEMS);
    const g = ri(2, p.maxGroups ?? 4), k = ri(2, p.maxPer ?? 5), total = g * k, show = p.visual !== false;
    if (mode === "share") {
      const kids = '<div class="kids">' + "🧒".repeat(g) + "</div>";
      const q = "On partage " + total + " " + it.n + " entre " + g + " enfants. Combien chaque enfant en reçoit-il ?";
      return { prompt: q, speech: q, visual: show ? looseHTML(total, it.e, kids) : "", answer: k,
        hint: "Donne " + it.n.replace(/s$/, "") + " par " + it.n.replace(/s$/, "") + " : un pour chaque enfant, puis on recommence.",
        key: "gs:" + total + "/" + g + it.e, long: true, distractors: [g, k + 1, k - 1, total] };
    }
    if (mode === "count") {
      const q = "On range " + total + " " + it.n + " par " + k + ". Combien de " + it.box + " faut-il ?";
      return { prompt: q, speech: q, visual: show ? looseHTML(total, it.e) : "", answer: g,
        hint: "Fais des paquets de " + k + " et compte les paquets.", key: "gc:" + total + "/" + k + it.e, long: true, distractors: [k, g + 1, g - 1, total] };
    }
    if (mode === "times") {
      return { prompt: g + " × " + k + " = ?", speech: "Combien font " + g + " fois " + k + " ?", visual: show ? groupsHTML(g, k, it.e) : "",
        answer: total, hint: g + " fois " + k + ", c'est " + Array(g).fill(k).join(" + ") + ".", key: "gt:" + g + "x" + k,
        distractors: [g + k, total + k, total - k] };
    }
    const q = g + " " + it.box + " de " + k + " " + it.n + ". Combien " + (/^[aeiouyéœ]/i.test(it.n) ? "d'" : "de ") + it.n + " en tout ?";
    return { prompt: q, speech: q, visual: show ? groupsHTML(g, k, it.e) : "", answer: total,
      hint: "Compte " + k + " par " + k + " : " + Array.from({ length: g }, (_, i) => (i + 1) * k).join(", ") + "…", key: "gg:" + g + "x" + k + it.e, long: true,
      distractors: [g + k, total + k, total - 1, total + 1] };
  };

  /* ---------- FRACTIONS — params: modes ["name","equal","read","of","compare","unit","line"], dens[], notation, nonUnit, maxQ ---------- */
  const DEN = { 2: ["demi", "demis"], 3: ["tiers", "tiers"], 4: ["quart", "quarts"], 5: ["cinquième", "cinquièmes"], 6: ["sixième", "sixièmes"], 8: ["huitième", "huitièmes"], 10: ["dixième", "dixièmes"] };
  const fracWords = (k, n) => (k === 1 ? (n === 2 ? "un" : "un") : frWords(k)) + " " + DEN[n][k > 1 ? 1 : 0];
  const PART_NAME = { 2: "la moitié", 3: "le tiers", 4: "le quart" };
  const FRAC_COLORS = ["#ff8a65", "#4dabf7", "#69db7c", "#ffd43b", "#b197fc"];
  // une barre ou un disque partagé en n parts (parts inégales possibles : cuts = positions 0..1)
  function fracSVG(n, k, shape, color, cuts) {
    const col = color || pick(FRAC_COLORS);
    if (shape === "disc" && !cuts) {
      let s = '<svg class="frac disc" viewBox="0 0 120 120">';
      if (n === 1) return s + '<circle cx="60" cy="60" r="52" fill="' + (k ? col : "#fff") + '" stroke="#2d3250" stroke-width="3"/></svg>';
      for (let i = 0; i < n; i++) {
        const a0 = (i / n) * Math.PI * 2 - Math.PI / 2, a1 = ((i + 1) / n) * Math.PI * 2 - Math.PI / 2;
        const p0 = [60 + 52 * Math.cos(a0), 60 + 52 * Math.sin(a0)], p1 = [60 + 52 * Math.cos(a1), 60 + 52 * Math.sin(a1)];
        s += '<path d="M60 60 L' + p0[0].toFixed(1) + " " + p0[1].toFixed(1) + " A52 52 0 " + (1 / n > 0.5 ? 1 : 0) + " 1 " + p1[0].toFixed(1) + " " + p1[1].toFixed(1) +
          ' Z" fill="' + (i < k ? col : "#fff") + '" stroke="#2d3250" stroke-width="3" stroke-linejoin="round"/>';
      }
      return s + "</svg>";
    }
    const xs = cuts || Array.from({ length: n + 1 }, (_, i) => i / n);
    let s = '<svg class="frac bar" viewBox="0 0 240 60">';
    for (let i = 0; i < xs.length - 1; i++) {
      s += '<rect x="' + (6 + xs[i] * 228).toFixed(1) + '" y="6" width="' + ((xs[i + 1] - xs[i]) * 228).toFixed(1) + '" height="48" fill="' + (i < k ? col : "#fff") + '" stroke="#2d3250" stroke-width="3"/>';
    }
    return s + "</svg>";
  }
  const fr = (k, n) => k + "/" + n;
  T.fraction = function (p) {
    const mode = pick(p.modes || ["name"]), dens = p.dens || [2, 3, 4], shape = pick(["bar", "disc"]);
    if (mode === "name") {
      const n = pick(dens.filter((d) => PART_NAME[d])), ans = PART_NAME[n];
      return { prompt: "Quelle part est coloriée ?", speech: "Quelle part de la figure est coloriée ?", visual: fracSVG(n, 1, shape),
        answer: ans, options: (() => { const o = Object.entries(PART_NAME).filter(([d]) => dens.includes(+d)).map((x) => x[1]); return o.length >= 2 ? o : Object.values(PART_NAME); })(),
        hint: "Compte en combien de parts égales la figure est partagée : 2 parts, c'est la moitié ; 3 parts, le tiers ; 4 parts, le quart.",
        key: "frn:" + n + shape };
    }
    if (mode === "equal") {
      const n = pick([2, 3, 4]), equal = Math.random() < 0.5;
      let cuts = null;
      if (!equal) {
        const inner = Array.from({ length: n - 1 }, (_, i) => (i + 1) / n + (Math.random() < 0.5 ? -1 : 1) * (0.1 + Math.random() * 0.08));
        cuts = [0].concat(inner.sort((a, b) => a - b).map((x) => Math.min(0.92, Math.max(0.08, x))), [1]);
      }
      return { prompt: "Les parts sont-elles égales ?", speech: "La barre est-elle partagée en parts égales ?", visual: fracSVG(n, 0, "bar", null, cuts || undefined),
        answer: equal ? "oui" : "non", options: ["oui", "non"], keepOrder: true,
        hint: "Des parts égales ont toutes exactement la même taille.", key: "fre:" + n + equal + Math.random().toString().slice(2, 4) };
    }
    if (mode === "of") {
      const n = pick(dens), q = ri(1, p.maxQ ?? 5), N = n * q, k = p.nonUnit ? ri(1, n - 1) : 1, ans = q * k;
      const label = p.notation || k > 1 ? fr(k, n) + " de " + N : (PART_NAME[n] || fr(1, n)) + " de " + N;
      const said = p.notation || k > 1 ? fracWords(k, n) + " de " + N : (PART_NAME[n] || fracWords(1, n)) + " de " + N;
      return { prompt: label[0].toUpperCase() + label.slice(1) + " ?", speech: "Combien font " + said + " ?",
        visual: N <= 24 ? '<div class="loose">' + "<span>🍬</span>".repeat(N) + "</div>" : "",
        answer: ans, hint: "Partage " + N + " en " + n + " parts égales" + (k > 1 ? ", puis prends-en " + k : "") + ".",
        key: "fro:" + k + "/" + n + ":" + N, distractors: [N, q + 1, N - q, n].filter((x) => x !== ans && x >= 0) };
    }
    if (mode === "compare") {
      let a, b;
      if (Math.random() < 0.5) { const n = pick(dens.filter((d) => d >= 3)) || 4; const k1 = ri(1, n - 1); let k2 = ri(1, n - 1); while (k2 === k1) k2 = ri(1, n - 1); a = [k1, n]; b = [k2, n]; }
      else { const d = shuffle(dens.slice()).slice(0, 2); if (d[0] === d[1] || d.length < 2) { d[0] = 2; d[1] = 4; } a = [1, d[0]]; b = [1, d[1]]; }
      const va = a[0] / a[1], vb = b[0] / b[1], ans = va > vb ? fr(...a) : fr(...b), col = pick(FRAC_COLORS);
      return { prompt: "Quelle fraction est la plus grande ?", speech: "Quelle fraction est la plus grande : " + fracWords(...a) + " ou " + fracWords(...b) + " ?",
        visual: '<div class="frac-cmp"><div>' + fracSVG(a[1], a[0], "bar", col) + "<b>" + fr(...a) + "</b></div><div>" + fracSVG(b[1], b[0], "bar", col) + "<b>" + fr(...b) + "</b></div></div>",
        answer: ans, options: [fr(...a), fr(...b)], hint: a[1] === b[1] ? "Même nombre de parts : celle qui en prend le plus est la plus grande." : "Plus on partage en beaucoup de parts, plus chaque part est petite !",
        key: "frc:" + fr(...a) + fr(...b) };
    }
    if (mode === "unit") {
      const n = pick(dens), u = p.nonUnit ? ri(2, 3) : 1, ans = n * u;
      const q = "Combien de " + DEN[n][1] + " faut-il pour faire " + (u === 1 ? "une unité" : u + " unités") + " ?";
      return { prompt: q, speech: q, visual: fracSVG(n, 1, "bar"), answer: ans, hint: "Compte les parts de la barre : chacune est un " + DEN[n][0] + ".",
        key: "fru:" + n + ":" + u, distractors: [n + 1, n - 1, u, 2 * ans].filter((x) => x !== ans && x > 0) };
    }
    if (mode === "line") {
      const n = pick(dens), k = ri(1, (p.nonUnit ? 2 * n : n) - 1), max = p.nonUnit ? 2 : 1;
      const W = 340, x0 = 20, x1 = W - 20, X = (v) => x0 + (v / max) * (x1 - x0);
      let svg = '<svg class="nline" viewBox="0 0 ' + W + ' 96"><line class="axis" x1="' + (x0 - 8) + '" y1="56" x2="' + (x1 + 10) + '" y2="56"/>';
      for (let i = 0; i <= n * max; i++) {
        const big = i % n === 0;
        svg += '<line class="tk' + (big ? " big" : "") + '" x1="' + X(i / n) + '" y1="' + (big ? 44 : 49) + '" x2="' + X(i / n) + '" y2="' + (big ? 68 : 63) + '"/>';
        if (big) svg += '<text x="' + X(i / n) + '" y="88">' + i / n + "</text>";
      }
      svg += '<g class="arrow"><polygon points="' + (X(k / n) - 9) + ",14 " + (X(k / n) + 9) + ",14 " + X(k / n) + ',36"/><text x="' + X(k / n) + '" y="11">?</text></g></svg>';
      const ans = fr(k, n);
      return { prompt: "Quelle fraction montre la flèche ?", speech: "Quelle fraction montre la flèche ?", visual: svg, answer: ans,
        options: options4(ans, [fr(k + 1, n), fr(Math.max(1, k - 1), n), fr(k, n + 1), fr(n, k)].filter((x) => x !== ans)),
        hint: "L'unité est partagée en " + n + " parts égales. Compte les petits traits depuis 0.", key: "frl:" + k + "/" + n };
    }
    // read : quelle fraction est coloriée ?
    const n = pick(dens), k = ri(1, n - 1 || 1), ans = fr(k, n);
    return { prompt: "Quelle fraction est coloriée ?", speech: "Quelle fraction de la figure est coloriée ?", visual: fracSVG(n, k, shape),
      answer: ans, options: options4(ans, [fr(n - k, n), fr(n, k), fr(k, n + 1), fr(k + 1, n)].filter((x) => x !== ans && !/\/0|^0/.test(x))),
      hint: "En bas : le nombre de parts en tout (" + n + "). En haut : les parts coloriées.", key: "frr:" + ans + shape };
  };

  /* ---------- SOLIDES — params: modes ["name","rolls","count","face"], solids[] ---------- */
  const SOLIDS = {
    cube: { art: "un cube", faces: 6, sommets: 8, aretes: 12, rolls: false, face: "carré",
      svg: '<polygon class="f" points="20,40 80,40 80,100 20,100"/><polygon class="t" points="20,40 42,20 102,20 80,40"/><polygon class="s" points="80,40 102,20 102,80 80,100"/>' },
    pavé: { art: "un pavé", faces: 6, sommets: 8, aretes: 12, rolls: false, face: "rectangle",
      svg: '<polygon class="f" points="8,55 90,55 90,102 8,102"/><polygon class="t" points="8,55 30,35 112,35 90,55"/><polygon class="s" points="90,55 112,35 112,82 90,102"/>' },
    pyramide: { art: "une pyramide", faces: 5, sommets: 5, aretes: 8, rolls: false, face: "triangle",
      svg: '<polyline class="h" points="16,88 46,72 106,80"/><line class="h" x1="46" y1="72" x2="60" y2="12"/><polygon class="f" points="60,12 16,88 74,104"/><polygon class="s" points="60,12 74,104 106,80"/>' },
    cylindre: { art: "un cylindre", rolls: true, face: "rond",
      svg: '<path class="f" d="M24 26 L24 94 A36 11 0 0 0 96 94 L96 26 Z"/><ellipse class="t" cx="60" cy="26" rx="36" ry="11"/>' },
    cône: { art: "un cône", rolls: true,
      svg: '<path class="h" d="M24 94 A36 11 0 0 1 96 94" fill="none"/><path class="f" d="M60 12 L24 94 A36 11 0 0 0 96 94 Z"/>' },
    boule: { art: "une boule", rolls: true,
      svg: '<circle class="f" cx="60" cy="60" r="44"/><path class="h" d="M16 60 A44 13 0 0 0 104 60" fill="none"/><circle class="t" cx="44" cy="42" r="12" opacity=".55"/>' }
  };
  const solidSVG = (name, col) => '<svg class="solid" viewBox="0 0 120 120" style="--sc:' + (col || pick(FRAC_COLORS)) + '">' + SOLIDS[name].svg + "</svg>";
  T.solids = function (p) {
    const mode = pick(p.modes || ["name"]), pool = p.solids || Object.keys(SOLIDS);
    if (mode === "rolls") {
      const s = pick(pool), ans = SOLIDS[s].rolls ? "oui" : "non";
      return { prompt: "Ce solide peut-il rouler ?", speech: "Ce solide peut-il rouler ?", visual: solidSVG(s), answer: ans, options: ["oui", "non"], keepOrder: true,
        hint: "Un solide roule s'il a une partie toute ronde, sans coin.", key: "sr:" + s };
    }
    if (mode === "count") {
      const s = pick(pool.filter((x) => SOLIDS[x].faces)), what = pick(["faces", "sommets", "aretes"]);
      const label = { faces: "faces", sommets: "sommets", aretes: "arêtes" }[what];
      const q = "Combien " + (what === "aretes" ? "d'" : "de ") + label + " a " + SOLIDS[s].art + " ?";
      return { prompt: q, speech: q, visual: solidSVG(s), answer: SOLIDS[s][what],
        hint: { faces: "Les faces sont les surfaces plates. N'oublie pas celles qu'on ne voit pas derrière !", sommets: "Les sommets sont les coins pointus, devant et derrière.", aretes: "Les arêtes sont les traits où deux faces se touchent. Compte aussi ceux cachés derrière." }[what],
        key: "sc:" + s + what, distractors: [6, 8, 12, 5, 4].filter((x) => x !== SOLIDS[s][what]) };
    }
    if (mode === "face") {
      const s = pick(pool.filter((x) => SOLIDS[x].face));
      const q = s === "cylindre" ? "Quelle forme ont les deux bases du cylindre ?" : s === "pyramide" ? "Quelle forme ont les faces de côté de la pyramide ?" : "Quelle forme ont les faces " + (s === "cube" ? "du cube" : "du pavé") + " ?";
      return { prompt: q, speech: q, visual: solidSVG(s), answer: SOLIDS[s].face, options: shuffle(["carré", "rectangle", "triangle", "rond"]),
        hint: "Imagine que tu poses le solide sur du sable : quelle trace laisse-t-il ?", key: "sf:" + s, long: true };
    }
    const s = pick(pool);
    const names = options4(s, shuffle(pool.filter((x) => x !== s)), Object.keys(SOLIDS).filter((x) => x !== s));
    return { prompt: "Comment s'appelle ce solide ?", speech: "Comment s'appelle ce solide ?", visual: solidSVG(s), answer: s, options: names,
      hint: SOLIDS[s].rolls ? "Il peut rouler." : "Il a des faces plates et des coins.", key: "sn:" + s };
  };

  /* ---------- SE REPÉRER — params: modes ["side","find","locate","move"], size, dirs[] ---------- */
  const CRITTERS = [
    { e: "🐱", n: "le chat", du: "du chat" }, { e: "🐶", n: "le chien", du: "du chien" }, { e: "🐸", n: "la grenouille", du: "de la grenouille" },
    { e: "🐰", n: "le lapin", du: "du lapin" }, { e: "🐭", n: "la souris", du: "de la souris" }, { e: "🐻", n: "l'ours", du: "de l'ours" },
    { e: "🐷", n: "le cochon", du: "du cochon" }, { e: "🦊", n: "le renard", du: "du renard" }, { e: "🐔", n: "la poule", du: "de la poule" },
    { e: "🐵", n: "le singe", du: "du singe" }
  ];
  const DIRS = { droite: [1, 0, "à droite"], gauche: [-1, 0, "à gauche"], haut: [0, -1, "au-dessus"], bas: [0, 1, "en dessous"] };
  const COLS = "ABCDEF";
  function gridHTML(size, cells, mark) {
    let h = '<table class="gridmap" style="--n:' + size + '"><tr><th></th>' + Array.from({ length: size }, (_, c) => "<th>" + COLS[c] + "</th>").join("") + "</tr>";
    for (let r = 0; r < size; r++) {
      h += "<tr><th>" + (r + 1) + "</th>";
      for (let c = 0; c < size; c++) { const it = cells[r * size + c]; h += '<td class="' + (mark === r * size + c ? "mark" : "") + '">' + (it ? it.e : "") + "</td>"; }
      h += "</tr>";
    }
    return h + "</table>";
  }
  T.grid = function (p) {
    const size = p.size ?? 4, mode = pick(p.modes || ["side"]);
    const cells = Array(size * size).fill(null);
    const crit = shuffle(CRITTERS).slice(0, Math.min(CRITTERS.length, Math.round(size * size * 0.55)));
    shuffle(Array.from({ length: size * size }, (_, i) => i)).slice(0, crit.length).forEach((pos, i) => (cells[pos] = crit[i]));
    const coord = (i) => COLS[i % size] + (Math.floor(i / size) + 1);
    const at = (c, r) => (c >= 0 && r >= 0 && c < size && r < size ? cells[r * size + c] : null);
    const filled = cells.map((x, i) => (x ? i : -1)).filter((i) => i >= 0);
    if (mode === "find" || mode === "locate") {
      const i = pick(filled), it = cells[i];
      if (mode === "find") {
        return { prompt: "Qui est dans la case " + coord(i) + " ?", speech: "Qui est dans la case " + coord(i)[0] + " " + coord(i).slice(1) + " ?", visual: gridHTML(size, cells),
          answer: it.e, options: options4(it.e, filled.filter((j) => j !== i).map((j) => cells[j].e)),
          hint: "Trouve la colonne " + coord(i)[0] + " en haut, puis descends jusqu'à la ligne " + coord(i).slice(1) + ".", key: "gf:" + coord(i) + it.e };
      }
      const c = i % size, r = Math.floor(i / size);
      const traps = [[c + 1, r], [c - 1, r], [c, r + 1], [c, r - 1], [r, c]].filter(([x, y]) => x >= 0 && y >= 0 && x < size && y < size).map(([x, y]) => COLS[x] + (y + 1));
      return { prompt: "Dans quelle case est " + it.e + " ?", speech: "Dans quelle case est " + it.n + " ?", visual: gridHTML(size, cells),
        answer: coord(i), options: options4(coord(i), traps),
        hint: "D'abord la lettre de la colonne (en haut), puis le numéro de la ligne (à gauche).", key: "gl:" + coord(i) };
    }
    if (mode === "move") {
      for (let tries = 0; tries < 200; tries++) {
        const s = pick(filled), c = s % size, r = Math.floor(s / size);
        const ms = p.maxStep ?? 2, dx = ri(-ms, ms), dy = ri(-ms, ms);
        const t = at(c + dx, r + dy);
        if (!t || (dx === 0 && dy === 0) || t === cells[s]) continue;
        const parts = [];
        if (dx) parts.push(Math.abs(dx) + " case" + (Math.abs(dx) > 1 ? "s" : "") + (dx > 0 ? " à droite" : " à gauche"));
        if (dy) parts.push(Math.abs(dy) + " case" + (Math.abs(dy) > 1 ? "s" : "") + (dy > 0 ? " vers le bas" : " vers le haut"));
        const q = "Pars " + cells[s].du + " " + cells[s].e + ", avance de " + parts.join(", puis ") + ". Qui trouves-tu ?";
        return { prompt: q, speech: "Pars " + cells[s].du + ", avance de " + parts.join(", puis ") + ". Qui trouves-tu ?", visual: gridHTML(size, cells, s),
          answer: t.e, options: options4(t.e, [at(c - dx, r + dy), at(c + dx, r - dy), at(c + dy, r + dx), at(c, r + dy), at(c + dx, r)].filter(Boolean).map((x) => x.e), filled.map((j) => cells[j].e)),
          hint: "Pose ton doigt sur " + cells[s].e + " et compte les cases une par une.", key: "gm:" + s + dx + dy, long: true };
      }
    }
    // side : qui est juste à droite de… ?
    const dirs = p.dirs || ["droite", "gauche"];
    for (let tries = 0; tries < 300; tries++) {
      const s = pick(filled), d = DIRS[pick(dirs)], c = s % size, r = Math.floor(s / size), t = at(c + d[0], r + d[1]);
      if (!t) continue;
      const opp = at(c - d[0], r - d[1]);
      return { prompt: "Qui est juste " + d[2] + " " + cells[s].du + " " + cells[s].e + " ?", speech: "Qui est juste " + d[2] + " " + cells[s].du + " ?", visual: gridHTML(size, cells, s),
        answer: t.e, options: options4(t.e, [opp && opp.e, (at(c + d[1], r + d[0]) || {}).e, (at(c - d[1], r - d[0]) || {}).e], filled.map((j) => cells[j].e)),
        hint: d[0] ? (d[0] > 0 ? "Regarde la case juste à côté, du côté droit de l'écran." : "Regarde la case juste à côté, du côté gauche de l'écran.") : (d[1] < 0 ? "Au-dessus, c'est la case juste en haut." : "En dessous, c'est la case juste en bas."),
        key: "gs:" + s + d[2], long: true };
    }
    return T.grid(Object.assign({}, p, { modes: ["find"] }));
  };

  /* ---------- TABLEAUX ET GRAPHIQUES — params: kind ("picto"|"bars"|"table"), scale, maxSteps, modes ["read","most","least","diff","total"] ---------- */
  const CHART_SETS = [
    { title: "Les fruits préférés de la classe", unit: "votes", items: [{ e: "🍎", n: "pommes" }, { e: "🍌", n: "bananes" }, { e: "🍓", n: "fraises" }, { e: "🍐", n: "poires" }] },
    { title: "Les animaux de la ferme", unit: "animaux", items: [{ e: "🐔", n: "poules" }, { e: "🐮", n: "vaches" }, { e: "🐷", n: "cochons" }, { e: "🐑", n: "moutons" }] },
    { title: "Les livres lus ce mois-ci", unit: "livres", items: [{ e: "📕", n: "contes" }, { e: "📗", n: "BD" }, { e: "📘", n: "documentaires" }, { e: "📙", n: "romans" }] },
    { title: "La météo du mois", unit: "jours", items: [{ e: "☀️", n: "soleil" }, { e: "🌧️", n: "pluie" }, { e: "☁️", n: "nuages" }, { e: "❄️", n: "neige" }] }
  ];
  function chartHTML(kind, set, vals, scale) {
    if (kind === "table") {
      return '<table class="data-table"><tr>' + set.items.map((it) => "<th>" + it.e + "<small>" + it.n + "</small></th>").join("") + "</tr><tr>" +
        vals.map((v) => "<td>" + v + "</td>").join("") + "</tr></table>";
    }
    if (kind === "picto") {
      return '<div class="picto"><b class="ch-title">' + set.title + "</b>" + set.items.map((it, i) => '<div class="pr"><span class="pl">' + it.n + "</span><span>" + it.e.repeat(vals[i] / scale) + "</span></div>").join("") +
        (scale > 1 ? '<small class="legend">1 dessin = ' + scale + " " + set.unit + "</small>" : "") + "</div>";
    }
    const top = Math.max(...vals), steps = Math.ceil(top / scale) + 1, H = 150, W = 300, x0 = 40, y0 = 170, bw = 40;
    const Y = (v) => y0 - (v / (steps * scale)) * H;
    let s = '<svg class="bars" viewBox="0 0 ' + W + ' 210"><text class="ch-title" x="' + W / 2 + '" y="14">' + set.title + "</text>";
    const labelEvery = steps > 8 ? 2 : 1;
    for (let i = 0; i <= steps; i++) {
      s += '<line class="gl" x1="' + x0 + '" y1="' + Y(i * scale) + '" x2="' + (W - 8) + '" y2="' + Y(i * scale) + '"/>';
      if (i % labelEvery === 0) s += '<text class="yl" x="' + (x0 - 6) + '" y="' + (Y(i * scale) + 4) + '">' + i * scale + "</text>";
    }
    vals.forEach((v, i) => {
      const x = x0 + 18 + i * 62;
      s += '<rect class="bar b' + i + '" x="' + x + '" y="' + Y(v) + '" width="' + bw + '" height="' + (y0 - Y(v)) + '" rx="4"/>' +
        '<text class="xl" x="' + (x + bw / 2) + '" y="' + (y0 + 26) + '">' + set.items[i].e + "</text>";
    });
    return s + '<line class="ax" x1="' + x0 + '" y1="' + y0 + '" x2="' + (W - 8) + '" y2="' + y0 + '"/><line class="ax" x1="' + x0 + '" y1="' + y0 + '" x2="' + x0 + '" y2="' + (Y(steps * scale)) + '"/></svg>';
  }
  T.chart = function (p) {
    const kind = p.kind || "picto", scale = p.scale ?? 1, maxSteps = p.maxSteps ?? 6, mode = pick(p.modes || ["read"]);
    const set = pick(CHART_SETS);
    let steps;
    do { steps = Array.from({ length: 4 }, () => ri(1, maxSteps)); } while (uniq(steps).length < 3);
    const vals = steps.map((s) => s * scale);
    const visual = chartHTML(kind, set, vals, scale);
    const name = (i) => set.items[i].e + " " + set.items[i].n;
    const hintRead = kind === "picto" && scale > 1 ? "Chaque dessin vaut " + scale + " : compte " + scale + " par " + scale + "." : kind === "bars" ? "Suis le haut de la barre jusqu'aux nombres à gauche." : "Lis le nombre sous l'image.";
    if (mode === "most" || mode === "least") {
      const target = mode === "most" ? Math.max(...vals) : Math.min(...vals);
      if (vals.filter((v) => v === target).length > 1) return T.chart(p);
      const i = vals.indexOf(target);
      const q = mode === "most" ? "Lequel est le plus nombreux ?" : "Lequel est le moins nombreux ?";
      return { prompt: q, speech: q, visual, answer: name(i), options: set.items.map((_, j) => name(j)), hint: mode === "most" ? "Cherche la plus grande quantité." : "Cherche la plus petite quantité.", key: "chm:" + vals.join(",") + mode, wideChoices: true };
    }
    if (mode === "diff" || mode === "total") {
      let i, j; do { i = ri(0, 3); j = ri(0, 3); } while (i === j || (mode === "diff" && vals[i] === vals[j]));
      if (mode === "diff" && vals[i] < vals[j]) [i, j] = [j, i];
      const ans = mode === "diff" ? vals[i] - vals[j] : vals[i] + vals[j];
      const q = mode === "diff" ? "Combien de " + set.items[i].n + " de plus que de " + set.items[j].n + " ?" : "Combien de " + set.items[i].n + " et de " + set.items[j].n + " en tout ?";
      return { prompt: q, speech: q, visual, answer: ans, hint: hintRead + (mode === "diff" ? " Puis fais la différence : le plus grand moins le plus petit." : " Puis additionne les deux."),
        key: "chd:" + vals.join(",") + mode + i + j, long: true, distractors: [vals[i], vals[j], mode === "diff" ? vals[i] + vals[j] : Math.abs(vals[i] - vals[j])].filter((x) => x !== ans) };
    }
    const i = ri(0, 3), q = "Combien de " + set.items[i].n + " ?";
    return { prompt: q + " " + set.items[i].e, speech: q, visual, answer: vals[i], hint: hintRead, key: "chr:" + vals.join(",") + i,
      distractors: [vals[i] / scale, vals[i] + scale, vals[i] - scale].filter((x) => x !== vals[i] && x > 0) };
  };

  /* ---------- MULTIPLIER UN GRAND NOMBRE — params: minA, maxA, bs[] ---------- */
  T.bigmul = function (p) {
    const a = ri(p.minA ?? 12, p.maxA ?? 49), b = pick(p.bs || [2, 3, 4, 5]), ans = a * b;
    const parts = []; let rest = a, pow = 1;
    while (rest > 0) { const d = rest % 10; if (d) parts.unshift(d * pow); rest = Math.floor(rest / 10); pow *= 10; }
    const noCarry = String(a).split("").reverse().reduce((s, d, i) => s + ((+d * b) % 10) * Math.pow(10, i), 0);
    return {
      steps: parts.length > 1 ? parts.map((x) => nf(x) + " × " + b + " = " + nf(x * b)).concat(["On ajoute : " + parts.map((x) => nf(x * b)).join(" + ") + " = ?"]) : null,
      prompt: nf(a) + " × " + b + " = ?",
      speech: "Combien font " + a + " fois " + b + " ?",
      visual: p.decomp === false ? "" : '<div class="decomp">' + parts.map((x) => "<span>" + nf(x) + " × " + b + "</span>").join("<b>+</b>") + "</div>",
      answer: ans,
      hint: "Décompose : " + parts.map((x) => x + " × " + b + " = " + x * b).join(" ; ") + ". Puis ajoute tout.",
      key: "bm:" + a + "x" + b,
      distractors: [noCarry, ans + 10, ans - 10, ans + b].filter((x) => x !== ans && x > 0)
    };
  };

  /* ---------- DIVISION AVEC RESTE — params: divisors[], maxQuotient, ask ["q","r"], story (0..1) ---------- */
  const REST_STORIES = [
    { q: "On range {N} œufs dans des boîtes de {d}. Combien de boîtes pleines ?", r: "On range {N} œufs dans des boîtes de {d}. Combien d'œufs restent en dehors des boîtes ?" },
    { q: "On partage {N} billes entre {d} enfants, le plus possible chacun. Combien de billes reçoit chaque enfant ?", r: "On partage {N} billes entre {d} enfants, le plus possible chacun. Combien de billes reste-t-il ?" },
    { q: "{N} élèves montent dans des voitures de {d} places. Combien de voitures sont pleines ?", r: "{N} élèves montent dans des voitures de {d} places. Combien d'élèves restent sans voiture pleine ?" },
    { q: "Avec {N} fleurs, on fait des bouquets de {d}. Combien de bouquets ?", r: "Avec {N} fleurs, on fait des bouquets de {d}. Combien de fleurs restent ?" }
  ];
  T.divrest = function (p) {
    const d = pick(p.divisors || [2, 3, 4, 5]), q = ri(p.minQuotient ?? 2, p.maxQuotient ?? 9), r = ri(1, d - 1), N = d * q + r;
    const ask = pick(p.ask || ["q", "r"]), ans = ask === "q" ? q : r;
    const story = Math.random() < (p.story ?? 0.7);
    const txt = story ? pick(REST_STORIES)[ask].replace("{N}", N).replace("{d}", d)
      : ask === "q" ? N + " = " + d + " × ? + " + r : N + " = " + d + " × " + q + " + ?";
    return {
      prompt: txt, speech: story ? txt : ask === "q" ? N + " égale " + d + " fois combien, plus " + r + " ?" : N + " égale " + d + " fois " + q + ", plus combien ?",
      steps: ask === "r" ? [d + " × " + q + " = " + d * q + " (et " + d + " × " + (q + 1) + " = " + d * (q + 1) + ", c'est trop)", N + " − " + d * q + " = ?"]
        : ["Récite la table de " + d + " : " + Array.from({ length: Math.min(q + 1, 10) }, (_, i) => d * (i + 1)).join(", ") + "…", "Le plus grand résultat qui ne dépasse pas " + N + " : " + d + " × ? "],
      visual: "",
      answer: ans,
      hint: "Récite la table de " + d + " jusqu'à dépasser " + N + ". Le reste doit toujours être plus petit que " + d + ".",
      key: "dr:" + N + "/" + d + ask, long: story,
      distractors: ask === "q" ? [q + 1, q - 1, r, N - d] : [r + 1, d, d - r, q].filter((x) => x !== ans && x >= 0)
    };
  };

  /* ---------- MESURES ET UNITÉS — params: modes ["choose","convert","compare","balance","balanceCount"], families[], compound, reverse ---------- */
  const UNIT_OBJECTS = [
    { t: "la longueur d'un crayon", u: "cm", f: "long" }, { t: "la longueur d'une piscine", u: "m", f: "long" }, { t: "la distance entre deux villes", u: "km", f: "long" },
    { t: "l'épaisseur d'une pièce de monnaie", u: "mm", f: "long" }, { t: "la hauteur d'une maison", u: "m", f: "long" },
    { t: "la masse d'une pomme", u: "g", f: "mass" }, { t: "la masse d'un sac de pommes de terre", u: "kg", f: "mass" }, { t: "la masse d'un bébé", u: "kg", f: "mass" },
    { t: "ce que contient une baignoire", u: "L", f: "vol" }, { t: "ce que contient un verre", u: "cL", f: "vol" },
    { t: "la durée d'un film", u: "h", f: "time" }, { t: "la durée d'une récréation", u: "min", f: "time" }, { t: "le temps pour cligner des yeux", u: "s", f: "time" }
  ];
  const UNIT_FAMILY = { long: ["mm", "cm", "m", "km"], mass: ["g", "kg"], vol: ["cL", "L"], time: ["s", "min", "h"] };
  const CONV = {
    long: [["m", "cm", 100], ["km", "m", 1000], ["cm", "mm", 10]],
    mass: [["kg", "g", 1000]],
    vol: [["L", "cL", 100]],
    time: [["h", "min", 60], ["min", "s", 60], ["semaines", "jours", 7], ["jours", "heures", 24]],
    money: [["€", "c", 100]]
  };
  const BIGGER = { long: "le plus long", mass: "le plus lourd", vol: "ce qui contient le plus", time: "le plus long", money: "ce qui vaut le plus" };
  const HEAVY = [{ e: "🍉", w: 5 }, { e: "🍎", w: 2 }, { e: "🪶", w: 0.1 }, { e: "🧱", w: 4 }, { e: "🎈", w: 0.2 }, { e: "📕", w: 3 }, { e: "🍓", w: 0.5 }, { e: "🎃", w: 6 }];
  function balanceSVG(left, right, tilt) {
    const a = tilt * 9;
    return '<svg class="balance" viewBox="0 0 240 150"><polygon class="foot" points="104,140 136,140 124,60 116,60"/>' +
      '<g transform="rotate(' + a + ' 120 58)"><line class="beam" x1="30" y1="58" x2="210" y2="58"/>' +
      '<g transform="rotate(' + -a + ' 40 58)"><line class="str" x1="40" y1="58" x2="20" y2="100"/><line class="str" x1="40" y1="58" x2="60" y2="100"/><path class="pan" d="M10 100 Q40 118 70 100 Z"/><text x="40" y="96">' + left + "</text></g>" +
      '<g transform="rotate(' + -a + ' 200 58)"><line class="str" x1="200" y1="58" x2="180" y2="100"/><line class="str" x1="200" y1="58" x2="220" y2="100"/><path class="pan" d="M170 100 Q200 118 230 100 Z"/><text x="200" y="96">' + right + "</text></g></g>" +
      '<circle class="pivot" cx="120" cy="58" r="6"/></svg>';
  }
  T.units = function (p) {
    const mode = pick(p.modes || ["choose"]), fams = p.families || ["long"];
    if (mode === "balance") {
      let a, b; do { [a, b] = shuffle(HEAVY).slice(0, 2); } while (a.w === b.w);
      const heavy = a.w > b.w ? a : b, light = a.w > b.w ? b : a, askHeavy = Math.random() < 0.6;
      const q = askHeavy ? "Lequel est le plus lourd ?" : "Lequel est le plus léger ?";
      return { prompt: q, speech: q, visual: balanceSVG(a.e, b.e, a.w > b.w ? -1 : 1), answer: askHeavy ? heavy.e : light.e, options: [a.e, b.e], keepOrder: true,
        hint: "Le plateau le plus lourd descend vers le bas.", key: "bal:" + a.e + b.e + askHeavy };
    }
    if (mode === "balanceCount") {
      const it = pick(HEAVY.filter((x) => x.w >= 2)), n = ri(2, p.maxCount ?? 8);
      return { prompt: "La balance est équilibrée. " + it.e + " pèse autant que combien de cubes ?", speech: "La balance est équilibrée. L'objet pèse autant que combien de cubes ?",
        visual: balanceSVG(it.e, '<tspan class="cubes">' + "🟫".repeat(n) + "</tspan>", 0), answer: n, hint: "La balance est droite : les deux côtés pèsent pareil. Compte les cubes.", key: "bac:" + it.e + n, long: true };
    }
    if (mode === "convert") {
      const fam = pick(fams.filter((f) => CONV[f])), [big, small, k] = pick(CONV[fam]);
      const max = p.max ?? 9, a = ri(1, max);
      if (p.compound && Math.random() < 0.6) {
        const b = ri(1, k - 1), ans = a * k + b;
        const q = a + " " + big + " " + b + " " + small + " = ? " + small;
        const steps = ["1 " + big + " = " + k + " " + small + ", donc " + a + " " + big + " = " + a * k + " " + small, a * k + " + " + b + " = ?"];
        return { prompt: q, speech: "Combien de " + small + " font " + a + " " + big + " et " + b + " " + small + " ?", visual: "", answer: ans, steps,
          hint: "1 " + big + " = " + k + " " + small + ". Donc " + a + " " + big + " = " + a * k + " " + small + ", puis ajoute " + b + ".", key: "cv:" + q,
          distractors: [a * 10 + b, a + b, a * k, ans + k].filter((x) => x !== ans) };
      }
      if (p.reverse && Math.random() < 0.5) {
        const q = nf(a * k) + " " + small + " = ? " + big;
        return { prompt: q, speech: "Combien de " + big + " font " + a * k + " " + small + " ?", visual: "", answer: a, steps: ["1 " + big + " = " + k + " " + small, "Combien de fois " + k + " dans " + a * k + " ? " + a * k + " ÷ " + k + " = ?"],
          hint: "1 " + big + " = " + k + " " + small + ". Combien de fois " + k + " dans " + a * k + " ?", key: "cv:" + q, distractors: [a * 10, a * k, a + 1].filter((x) => x !== a) };
      }
      const q = a + " " + big + " = ? " + small;
      return { prompt: q, speech: "Combien de " + small + " font " + a + " " + big + " ?", visual: "", answer: a * k,
        hint: "1 " + big + " = " + k + " " + small + ".", key: "cv:" + q, distractors: [a * 10, a * 100, a * 1000, a * 60, a + k].filter((x) => x !== a * k) };
    }
    if (mode === "compare") {
      const fam = pick(fams.filter((f) => CONV[f])), [big, small, k] = pick(CONV[fam]);
      const STEP = { 10: [1, 2, 5], 100: [10, 20, 50], 1000: [100, 200, 500], 60: [10, 15, 30], 7: [1, 2, 3], 24: [2, 4, 12] };
      const a = ri(1, 5);
      let b = a * k;
      if (Math.random() >= 0.15) { b = a * k + pick([-1, 1]) * pick(STEP[k] || [1]); if (b <= 0) b = a * k + pick(STEP[k] || [1]); }
      const sa = a + " " + big, sb = nf(b) + " " + small, eq = "C'est pareil";
      const ans = a * k === b ? eq : a * k > b ? sa : sb;
      const q = "Qu'est-ce qui est " + BIGGER[fam] + " ?";
      return { prompt: q, speech: "Qu'est-ce qui est " + BIGGER[fam] + " : " + sa + " ou " + sb + " ?", visual: '<div class="seq"><span>' + sa + "</span><span>" + sb + "</span></div>",
        answer: ans, options: [sa, sb, eq], keepOrder: true, hint: "Écris tout dans la même unité : 1 " + big + " = " + k + " " + small + ".", key: "cmpu:" + sa + sb };
    }
    // choose : quelle unité ?
    const ok = (u) => !p.only || p.only.includes(u);
    const objs = UNIT_OBJECTS.filter((o) => fams.includes(o.f) && ok(o.u)), o = pick(objs);
    const others = shuffle(UNIT_FAMILY[o.f].filter((u) => u !== o.u && ok(u))).concat(shuffle(Object.keys(UNIT_FAMILY).filter((f) => f !== o.f && fams.includes(f)).flatMap((f) => UNIT_FAMILY[f].filter(ok))));
    const q = "Quelle unité pour mesurer " + o.t + " ?";
    return { prompt: q, speech: q, visual: "", answer: o.u, options: options4(o.u, others, ["cm", "kg", "L", "min"]),
      hint: { long: "mm et cm pour les petites longueurs, m pour les grandes, km pour les distances.", mass: "g pour les objets légers, kg pour les objets lourds.", vol: "cL pour un petit récipient, L pour un grand.", time: "s pour un instant, min pour un petit moment, h pour un long moment." }[o.f],
      key: "ch:" + o.t, long: true };
  };

  /* ---------- PÉRIMÈTRE — params: modes ["grid","sides","rect","missing"], max ---------- */
  T.perimeter = function (p) {
    const mode = pick(p.modes || ["grid"]), max = p.max ?? 9;
    if (mode === "grid") {
      const w = ri(2, 6), h = ri(2, 4), cut = Math.random() < (p.lshape ?? 0) ? [ri(1, w - 1), ri(1, h - 1)] : null;
      const C = 26, ox = 13, oy = 13, cols = 8, rows = 6;
      let s = '<svg class="perim" viewBox="0 0 ' + (cols * C + 26) + " " + (rows * C + 26) + '">';
      for (let i = 0; i <= cols; i++) s += '<line class="g" x1="' + (ox + i * C) + '" y1="' + oy + '" x2="' + (ox + i * C) + '" y2="' + (oy + rows * C) + '"/>';
      for (let j = 0; j <= rows; j++) s += '<line class="g" x1="' + ox + '" y1="' + (oy + j * C) + '" x2="' + (ox + cols * C) + '" y2="' + (oy + j * C) + '"/>';
      const x0 = ox + C, y0 = oy + C;
      const pts = cut
        ? [[0, 0], [w - cut[0], 0], [w - cut[0], cut[1]], [w, cut[1]], [w, h], [0, h]]
        : [[0, 0], [w, 0], [w, h], [0, h]];
      s += '<polygon class="shape-p" points="' + pts.map(([x, y]) => x0 + x * C + "," + (y0 + y * C)).join(" ") + '"/></svg>';
      const ans = 2 * (w + h);
      return { prompt: "Quel est le périmètre de la figure ? (1 côté de carreau = 1 unité)", speech: "Quel est le périmètre de la figure, en côtés de carreaux ?", visual: s, answer: ans,
        hint: "Le périmètre, c'est le tour de la figure. Suis le bord avec ton doigt et compte chaque côté de carreau.", key: "pg:" + w + h + (cut || ""),
        long: true, distractors: [w * h, w + h, ans + 2, ans - 2] };
    }
    if (mode === "rect" || mode === "missing") {
      const sq = mode === "rect" && Math.random() < 0.3, L = ri(3, max + 3), l = sq ? L : ri(2, Math.max(2, L - 1));
      const fig = '<svg class="perim" viewBox="0 0 240 150"><rect class="shape-p" x="40" y="25" width="' + (sq ? 100 : 160) + '" height="' + (sq ? 100 : 90) + '"/>' +
        '<text x="' + (sq ? 90 : 120) + '" y="18">' + (mode === "missing" ? L + " cm" : L + " cm") + "</text>" +
        '<text x="' + (sq ? 160 : 222) + '" y="' + (sq ? 80 : 75) + '">' + (mode === "missing" ? "? cm" : l + " cm") + "</text></svg>";
      if (mode === "missing") {
        const P = 2 * (L + l), q = "Le périmètre de ce rectangle est " + P + " cm. Sa longueur est " + L + " cm. Quelle est sa largeur ?";
        return { prompt: q, speech: q, visual: fig, answer: l, steps: [P + " ÷ 2 = " + P / 2 + " (une longueur + une largeur)", P / 2 + " − " + L + " = ?"], hint: "Le tour fait " + P + " cm : deux longueurs et deux largeurs. Enlève les deux longueurs, puis partage en deux.",
          key: "pm:" + P + ":" + L, long: true, distractors: [P - L, P - 2 * L, L].filter((x) => x !== l && x > 0) };
      }
      const ans = 2 * (L + l), q = sq ? "Quel est le périmètre d'un carré de " + L + " cm de côté ?" : "Quel est le périmètre de ce rectangle ?";
      const steps = sq ? null : [L + " + " + l + " = " + (L + l) + " (une longueur + une largeur)", (L + l) + " × 2 = ?"];
      return { steps, prompt: q, speech: sq ? q : "Quel est le périmètre de ce rectangle de " + L + " centimètres sur " + l + " centimètres ?", visual: fig, answer: ans,
        hint: sq ? "Un carré a 4 côtés égaux : " + L + " + " + L + " + " + L + " + " + L + "." : "Deux longueurs et deux largeurs : " + L + " + " + l + " + " + L + " + " + l + ".",
        key: "pr:" + L + "x" + l, long: true, distractors: [L * l, L + l, ans + 2].filter((x) => x !== ans) };
    }
    // sides : polygone dont on connaît les côtés
    const n = ri(3, 5), sides = Array.from({ length: n }, () => ri(2, max));
    const pts = Array.from({ length: n }, (_, i) => {
      const a = (i / n) * Math.PI * 2 - Math.PI / 2 + (n === 4 ? Math.PI / 4 : 0), r = 52 + (i % 2) * 8;
      return [120 + Math.cos(a) * r * 1.2, 80 + Math.sin(a) * r * 0.9];
    });
    let s = '<svg class="perim" viewBox="0 0 240 160"><polygon class="shape-p" points="' + pts.map((q) => q.map((v) => v.toFixed(0)).join(",")).join(" ") + '"/>';
    pts.forEach((a, i) => {
      const b = pts[(i + 1) % n], mx = (a[0] + b[0]) / 2, my = (a[1] + b[1]) / 2, dx = mx - 120, dy = my - 80, d = Math.hypot(dx, dy) || 1;
      s += '<text x="' + (mx + (dx / d) * 30).toFixed(0) + '" y="' + (my + (dy / d) * 18 + 5).toFixed(0) + '">' + sides[i] + " cm</text>";
    });
    const ans = sides.reduce((a, b) => a + b, 0);
    return { prompt: "Quel est le périmètre de cette figure ?", speech: "Quel est le périmètre de cette figure ? Les longueurs sont écrites sur les côtés.", visual: s + "</svg>", answer: ans,
      hint: "Additionne la longueur de tous les côtés : " + sides.join(" + ") + ".", key: "ps:" + sides.join(","), distractors: [ans + 1, ans - 1, ans + sides[0], n] };
  };

  /* ---------- GÉOMÉTRIE — params: modes ["right","riddle","draw","axes","symmetric","mirror"] ---------- */
  const FIG_RIDDLES = [
    { t: "J'ai 4 côtés de la même longueur et 4 angles droits.", a: "carré" },
    { t: "J'ai 4 angles droits. Mes côtés opposés ont la même longueur, mais je ne suis pas un carré.", a: "rectangle" },
    { t: "J'ai 4 côtés de la même longueur, mais pas d'angle droit.", a: "losange" },
    { t: "J'ai 3 côtés et un angle droit.", a: "triangle rectangle" },
    { t: "Je suis tout rond : tous mes points sont à la même distance du centre.", a: "cercle" }
  ];
  const FIG_DRAW = {
    carré: '<rect x="30" y="20" width="80" height="80"/>',
    rectangle: '<rect x="10" y="32" width="120" height="60"/>',
    losange: '<polygon points="70,8 112,60 70,112 28,60"/>',
    "triangle rectangle": '<polygon points="25,105 25,20 120,105"/><polyline class="mk" points="25,92 38,92 38,105"/>',
    cercle: '<circle cx="70" cy="60" r="48"/><circle class="ctr" cx="70" cy="60" r="3"/>'
  };
  const AXES = [
    { name: "carré", n: 4, svg: '<rect x="30" y="20" width="80" height="80"/>' }, { name: "rectangle", n: 2, svg: '<rect x="10" y="32" width="120" height="60"/>' },
    { name: "losange", n: 2, svg: '<polygon points="70,8 112,60 70,112 28,60"/>' }, { name: "triangle équilatéral", n: 3, svg: '<polygon points="70,12 122,102 18,102"/>' },
    { name: "triangle isocèle", n: 1, svg: '<polygon points="70,8 105,108 35,108"/>' }, { name: "cœur", n: 1, svg: '<path d="M70 108 C20 70 18 30 45 22 C58 18 68 28 70 38 C72 28 82 18 95 22 C122 30 120 70 70 108 Z"/>' },
    { name: "cerf-volant", n: 1, svg: '<polygon points="70,8 104,44 70,112 36,44"/>' }
  ];
  const geoSVG = (inner, col) => '<svg class="geo" viewBox="0 0 140 120" style="--sc:' + (col || pick(FRAC_COLORS)) + '">' + inner + "</svg>";
  function angleSVG(deg, rot, label) {
    const r = (d) => (d * Math.PI) / 180, vx = 50, vy = 52, L = 40;
    const p1 = [vx + Math.cos(r(rot)) * L, vy - Math.sin(r(rot)) * L], p2 = [vx + Math.cos(r(rot + deg)) * L, vy - Math.sin(r(rot + deg)) * L];
    return '<div class="angle-card"><svg class="geo ang" viewBox="0 0 100 100"><polyline points="' + p1.map((v) => v.toFixed(1)).join(",") + " " + vx + "," + vy + " " + p2.map((v) => v.toFixed(1)).join(",") + '"/>' +
      '<circle cx="' + vx + '" cy="' + vy + '" r="3"/></svg><b>' + label + "</b></div>";
  }
  // motif dans une demi-grille 4×4 (colonnes 0..3), l'axe est entre la colonne 3 et 4
  function mirrorSVG(left, right, cls) {
    const C = 14, W = 8 * C;
    let s = '<svg class="mirror ' + (cls || "") + '" viewBox="-2 -2 ' + (W + 4) + " " + (4 * C + 4) + '">';
    for (let i = 0; i <= 8; i++) s += '<line class="g" x1="' + i * C + '" y1="0" x2="' + i * C + '" y2="' + 4 * C + '"/>';
    for (let j = 0; j <= 4; j++) s += '<line class="g" x1="0" y1="' + j * C + '" x2="' + W + '" y2="' + j * C + '"/>';
    left.forEach(([c, r]) => (s += '<rect class="on" x="' + c * C + '" y="' + r * C + '" width="' + C + '" height="' + C + '"/>'));
    right.forEach(([c, r]) => (s += '<rect class="on r" x="' + c * C + '" y="' + r * C + '" width="' + C + '" height="' + C + '"/>'));
    return s + '<line class="axis" x1="' + 4 * C + '" y1="-2" x2="' + 4 * C + '" y2="' + (4 * C + 2) + '"/></svg>';
  }
  const mirrorOf = (cells) => cells.map(([c, r]) => [7 - c, r]);
  const shiftOf = (cells) => cells.map(([c, r]) => [c + 4, r]);
  function randomCells() {
    const set = new Set();
    const n = ri(3, 5);
    while (set.size < n) set.add(ri(0, 3) + "," + ri(0, 3));
    const cells = [...set].map((s) => s.split(",").map(Number));
    // éviter un motif déjà symétrique en lui-même (le décalé serait alors aussi juste)
    const key = (cs) => cs.map((x) => x.join(",")).sort().join(";");
    return key(cells) === key(cells.map(([c, r]) => [3 - c, r])) ? randomCells() : cells;
  }
  T.geometry = function (p) {
    const mode = pick(p.modes || ["right"]);
    if (mode === "right") {
      const labels = ["A", "B", "C", "D"], others = shuffle([40, 60, 120, 135, 150, 75, 105]).slice(0, 3);
      const degs = shuffle([90].concat(others)), ans = labels[degs.indexOf(90)];
      return { prompt: "Lequel est un angle droit ?", speech: "Lequel de ces angles est un angle droit ?",
        visual: '<div class="angles">' + degs.map((d, i) => angleSVG(d, ri(0, 3) * 90 + pick([0, 0, 15, -15, 30]), labels[i])).join("") + "</div>",
        answer: ans, options: labels, keepOrder: true, hint: "Un angle droit, c'est comme le coin d'une feuille ou d'une équerre.", key: "ar:" + degs.join(",") };
    }
    if (mode === "draw") {
      const names = Object.keys(FIG_DRAW), n = pick(names);
      return { prompt: "Comment s'appelle cette figure ?", speech: "Comment s'appelle cette figure ?", visual: geoSVG(FIG_DRAW[n]), answer: n,
        options: options4(n, shuffle(names.filter((x) => x !== n))), hint: FIG_RIDDLES.find((r) => r.a === n).t, key: "gd:" + n };
    }
    if (mode === "axes") {
      const f = pick(AXES);
      return { prompt: "Combien d'axes de symétrie a cette figure ?", speech: "Combien d'axes de symétrie a cette figure ? Un axe, c'est un pli où les deux moitiés se superposent.",
        visual: geoSVG(f.svg), answer: f.n, hint: "Imagine que tu plies la figure : combien de plis différents font tomber les deux moitiés l'une sur l'autre ?",
        key: "ax:" + f.name, maxChoice: 4, distractors: [1, 2, 3, 4].filter((x) => x !== f.n) };
    }
    if (mode === "symmetric") {
      const left = randomCells(), ok = Math.random() < 0.5;
      let right = mirrorOf(left);
      if (!ok) right = Math.random() < 0.5 ? shiftOf(left) : right.map((c, i) => (i === 0 ? [c[0] === 4 ? 5 : c[0] - 1, c[1]] : c));
      return { prompt: "La figure est-elle symétrique par rapport à la ligne rouge ?", speech: "La figure est-elle symétrique par rapport à la ligne rouge ?",
        visual: mirrorSVG(left, right, "lg"), answer: ok ? "oui" : "non", options: ["oui", "non"], keepOrder: true,
        hint: "Chaque case doit avoir sa jumelle de l'autre côté, à la même distance de la ligne rouge.", key: "sy:" + JSON.stringify(left) + ok };
    }
    if (mode === "mirror") {
      const left = randomCells(), good = mirrorOf(left), bad1 = shiftOf(left), bad2 = good.map((c, i) => (i === 0 ? [c[0] === 7 ? 6 : c[0] + 1, c[1]] : c));
      const labs = ["A", "B", "C"], order = shuffle([good, bad1, bad2]), ans = labs[order.indexOf(good)];
      return { prompt: "Quelle figure est complétée par symétrie ?", speech: "Quelle figure a été complétée correctement par symétrie par rapport à la ligne rouge ?",
        visual: '<div class="mirrors">' + order.map((r, i) => '<div class="mcard">' + mirrorSVG(left, r) + "<b>" + labs[i] + "</b></div>").join("") + "</div>",
        answer: ans, options: labs, keepOrder: true, hint: "Comme dans un miroir : une case collée à la ligne rouge reste collée à la ligne de l'autre côté.", key: "mi:" + JSON.stringify(left) };
    }
    // riddle : qui suis-je ?
    const r = pick(FIG_RIDDLES);
    return { prompt: r.t + " Qui suis-je ?", speech: r.t + " Qui suis-je ?", visual: "", answer: r.a,
      options: options4(r.a, shuffle(FIG_RIDDLES.filter((x) => x !== r).map((x) => x.a))), hint: "Pense aux côtés et aux angles droits de chaque figure.", key: "rd:" + r.a, long: true };
  };
})();
