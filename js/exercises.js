/* =====================================================================
   TYPES D'EXERCICES
   Chaque type est une fonction (params) -> exercice :
     {
       prompt   : texte affiché
       speech   : texte lu par la voix off
       audioKey : nom du fichier audio (mode "files"), optionnel
       visual   : HTML d'illustration, optionnel
       answer   : réponse attendue (nombre, ou texte si "options")
       hint     : indice lu/affiché après une erreur
       key      : identifiant pour éviter deux fois la même question de suite
       distractors : (optionnel) mauvaises réponses à privilégier
       maxChoice   : (optionnel) valeur maximale des boutons proposés
       options     : (optionnel) liste exacte des boutons (force le mode boutons)
       keepOrder   : (optionnel) ne pas mélanger les options
       long        : (optionnel) énoncé long (police plus petite)
     }
   Pour ajouter un type : EXERCISE_TYPES.monType = function (p) { ... }
   ===================================================================== */
(function () {
  const ri = (min, max) => Math.floor(Math.random() * (max - min + 1)) + min;
  const pick = (arr) => arr[ri(0, arr.length - 1)];
  const shuffle = (arr) => { const a = arr.slice(); for (let i = a.length - 1; i > 0; i--) { const j = ri(0, i); [a[i], a[j]] = [a[j], a[i]]; } return a; };
  const fmt = (s, v) => String(s).replace(/\{(\w+)\}/g, (m, k) => (k in v ? v[k] : m));
  const dots = (n, cls, crossed) => '<span class="dots ' + cls + '">' +
    Array.from({ length: n }, (_, i) => (crossed && i >= n - crossed ? '<i class="x"></i>' : "<i></i>")).join("") + "</span>";
  const de = (name) => (/^[aeiouyéèêàâîôûh]/i.test(name) ? "d'" : "de ");

  /* Blocs base dix : centaines (plaques), dizaines (barres), unités (cubes) */
  const blocks = (n) => {
    const h = Math.floor(n / 100), t = Math.floor(n / 10) % 10, u = n % 10;
    return '<div class="blocks">' +
      (h ? '<span class="b-h">' + "<i></i>".repeat(h) + "</span>" : "") +
      (t ? '<span class="b-t">' + "<i></i>".repeat(t) + "</span>" : "") +
      (u ? '<span class="b-u">' + "<i></i>".repeat(u) + "</span>" : "") + "</div>";
  };

  const T = {};

  /* Dénombrement visuel — params: min, max, items[{emoji,name}], mixed (intrus à ignorer) */
  T.count = function (p) {
    const items = p.items || [{ emoji: "⭐", name: "étoiles" }];
    const n = ri(p.min ?? 1, p.max ?? 10);
    const it = pick(items);
    let cells = Array(n).fill(it.emoji);
    if (p.mixed && items.length > 1) {
      const other = pick(items.filter((x) => x !== it));
      cells = shuffle(cells.concat(Array(ri(2, 6)).fill(other.emoji)));
    }
    return {
      prompt: "Combien " + de(it.name) + it.name + " ?",
      speech: (p.mixed ? "Attention aux intrus ! " : "") + "Combien y a-t-il " + de(it.name) + it.name + " ?",
      audioKey: "count_" + it.name,
      visual: '<div class="count-grid' + (cells.length > 10 ? " many" : "") + '">' + cells.map((e) => "<span>" + e + "</span>").join("") + "</div>",
      answer: n,
      hint: p.mixed ? "Compte seulement les " + it.name + ", pas les autres !" : "Compte-les une par une, avec ton doigt.",
      key: "count:" + n + it.name
    };
  };

  /* Addition simple — params: maxSum, minTerm, showDots */
  T.addition = function (p) {
    const maxSum = p.maxSum ?? 10, minT = p.minTerm ?? 1;
    const a = ri(minT, maxSum - minT);
    const b = ri(minT, maxSum - a);
    const big = Math.max(a, b), small = Math.min(a, b);
    return {
      prompt: a + " + " + b + " = ?",
      speech: "Combien font " + a + " plus " + b + " ?",
      audioKey: "add_" + a + "_" + b,
      terms: [a, b],
      maxChoice: p.animatedApples ? maxSum : undefined,
      distractors: p.animatedApples ? [a + b - 1, a + b + 1, a, b] : undefined,
      visual: p.showDots && maxSum <= 20
        ? (p.animatedApples && window.FlameAdventure ? window.FlameAdventure.apples(a, b)
          : '<div class="dots-row">' + dots(a, "c1") + '<b>+</b>' + dots(b, "c2") + "</div>") : "",
      answer: a + b,
      hint: small === 0 ? "Ajouter zéro ne change rien."
        : "Pars de " + big + " et avance de " + small + ".",
      key: "add:" + a + "+" + b
    };
  };

  /* Soustraction simple — params: maxStart, minTerm, showDots (points barrés) */
  T.subtraction = function (p) {
    const max = p.maxStart ?? 10, minT = p.minTerm ?? 1;
    const a = ri(minT + 1, max);
    const b = ri(minT, a - 1);
    return {
      prompt: a + " − " + b + " = ?",
      speech: "Combien font " + a + " moins " + b + " ?",
      audioKey: "sub_" + a + "_" + b,
      visual: p.showDots && max <= 20 ? '<div class="dots-row">' + dots(a, "c1", b) + "</div>" : "",
      answer: a - b,
      hint: p.showDots && max <= 20 ? "Les points barrés s'en vont. Compte ceux qui restent."
        : "Pars de " + a + " et recule de " + b + ".",
      key: "sub:" + a + "-" + b,
      distractors: [a + b, a - b + 1, a - b - 1]
    };
  };

  /* Complément — params: target (10 par défaut), step (ex. 10 pour les compléments à 100 par dizaines) */
  T.complement = function (p) {
    const t = p.target ?? 10, step = p.step ?? 1;
    const a = ri(1, t / step - 1) * step;
    let frame = "";
    if (t <= 20) {
      frame = '<div class="ten-frame" style="--cols:' + Math.ceil(t / 2) + '">';
      for (let i = 0; i < t; i++) frame += '<i class="' + (i < a ? "full" : "") + '"></i>';
      frame += "</div>";
    }
    return {
      prompt: a + " + ? = " + t,
      speech: "Combien faut-il ajouter à " + a + " pour faire " + t + " ?",
      audioKey: "comp_" + a + "_" + t,
      visual: frame,
      answer: t - a,
      hint: t <= 20 ? "Compte les cases vides." : "Avance de " + a + " jusqu'à " + t + ".",
      key: "comp:" + a,
      maxChoice: t,
      distractors: step > 1 ? [t - a + step, t - a - step] : undefined
    };
  };

  /* Additions / soustractions posées — params: ops, min, max, maxResult, forceCarry */
  T.addsub = function (p) {
    const min = p.min ?? 11, max = p.max ?? 69, maxR = p.maxResult ?? 99;
    const op = pick(p.ops || ["+", "-"]);
    let a, b, ok = false;
    for (let i = 0; i < 500 && !ok; i++) {
      a = ri(min, max); b = ri(min, max);
      if (op === "+") {
        ok = a + b <= maxR && (!p.forceCarry || (a % 10) + (b % 10) >= 10);
      } else {
        if (a < b) [a, b] = [b, a];
        ok = a > b && (!p.forceCarry || a % 10 < b % 10);
      }
    }
    const plus = op === "+";
    // Les étapes du calcul posé, colonne par colonne ; la dernière colonne reste à finir (« = ? »).
    const NAMES = ["unités", "dizaines", "centaines", "milliers"];
    const da = String(a).split("").reverse().map(Number), db = String(b).split("").reverse().map(Number);
    const steps = [];
    let carry = 0;
    const len = Math.max(da.length, db.length);
    for (let i = 0; i < len; i++) {
      const x = da[i] || 0, y = db[i] || 0, lastCol = i === len - 1;
      if (plus) {
        const s = x + y + carry, txt = "Les " + NAMES[i] + " : " + x + " + " + y + (carry ? " + 1 de retenue" : "");
        steps.push(lastCol ? txt + " = ?" : txt + " = " + s + (s >= 10 ? " → j'écris " + (s % 10) + " et je retiens 1" : " → j'écris " + s));
        carry = s >= 10 ? 1 : 0;
      } else {
        let top = x - carry, txt = "Les " + NAMES[i] + " : " + x + (carry ? " − 1 (la dizaine cassée)" : "");
        const broke = top < y && !lastCol;
        if (broke) { top += 10; txt = "Les " + NAMES[i] + " : " + (x - carry) + " est plus petit que " + y + ", je casse une " + NAMES[i + 1].replace(/s$/, "") + " : " + top; }
        steps.push(lastCol ? txt + " − " + y + " = ?" : txt + " − " + y + " = " + (top - y) + " → j'écris " + (top - y));
        carry = broke ? 1 : 0;
      }
    }
    return {
      steps,
      prompt: a + (plus ? " + " : " − ") + b + " = ?",
      speech: "Combien font " + a + (plus ? " plus " : " moins ") + b + " ?",
      audioKey: (plus ? "add_" : "sub_") + a + "_" + b,
      visual: "",
      answer: plus ? a + b : a - b,
      hint: plus
        ? "Commence par les unités : " + (a % 10) + " plus " + (b % 10) + ". N'oublie pas la retenue !"
        : "Commence par les unités. " + (a % 10) + " est plus petit que " + (b % 10) + " : il faut casser une dizaine.",
      key: "as:" + a + op + b,
      distractors: plus ? [a + b - 10, a + b + 10, a + b - 1] : [a - b + 10, a - b - 10, a - b + 1]
    };
  };

  /* Tables de multiplication — params: tables[], minFactor, maxFactor */
  T.multiplication = function (p) {
    const t = pick(p.tables || [2, 3, 5]);
    const f = ri(p.minFactor ?? 1, p.maxFactor ?? 10);
    const swap = Math.random() < 0.5;
    const a = swap ? f : t, b = swap ? t : f;
    const small = Math.min(a, b), big = Math.max(a, b);
    return {
      prompt: a + " × " + b + " = ?",
      speech: "Combien font " + a + " fois " + b + " ?",
      audioKey: "mul_" + a + "_" + b,
      visual: "",
      answer: a * b,
      hint: small <= 5 && small > 1
        ? "C'est " + Array(small).fill(big).join(" plus ") + "."
        : "Récite la table de " + t + ".",
      key: "mul:" + small + "x" + big,
      distractors: [a * b + t, a * b - t, a * b + 1, a + b].filter((x) => x !== a * b)
    };
  };

  /* Division exacte / partage — params: divisors[], maxQuotient, story (probabilité 0..1 d'un énoncé) */
  const SHARES = [
    { what: "bonbons", who: "enfants" }, { what: "billes", who: "copains" },
    { what: "gâteaux", who: "assiettes" }, { what: "crayons", who: "trousses" }, { what: "fleurs", who: "vases" }
  ];
  T.division = function (p) {
    const d = pick(p.divisors || [2, 5, 10]);
    const q = ri(p.minQuotient ?? 1, p.maxQuotient ?? 10);
    const a = d * q;
    const s = Math.random() < (p.story ?? 0) ? pick(SHARES) : null;
    const text = s ? "On partage " + a + " " + s.what + " entre " + d + " " + s.who + ". Combien chacun en reçoit-il ?" : null;
    return {
      prompt: text || a + " ÷ " + d + " = ?",
      speech: text || "Combien font " + a + " divisé par " + d + " ?",
      audioKey: text ? undefined : "div_" + a + "_" + d,
      visual: "",
      answer: q,
      hint: "Cherche dans la table de " + d + " : " + d + " fois combien font " + a + " ?",
      key: "div:" + a + "/" + d,
      long: !!text,
      distractors: [q + 1, q - 1, d]
    };
  };

  /* Comparer — params: min, max, mode ("biggest" | "smallest" | "signs" | "mix" | liste ["biggest","smallest"]),
     count (2 à 4 nombres proposés), close (nombres proches, plus difficile) */
  T.compare = function (p) {
    const min = p.min ?? 0, max = p.max ?? 20;
    const mode = Array.isArray(p.mode) ? pick(p.mode)
      : p.mode === "mix" || !p.mode ? pick(["biggest", "smallest", "signs"]) : p.mode;
    const near = (base) => p.close ? Math.min(max, Math.max(min, base + ri(-15, 15))) : ri(min, max);
    if (mode === "signs") {
      const a = ri(min, max);
      const b = Math.random() < 0.15 ? a : near(a);
      const ans = a < b ? "<" : a > b ? ">" : "=";
      return {
        prompt: a + " … " + b,
        speech: "Quel signe faut-il mettre entre " + a + " et " + b + " ?",
        visual: "",
        answer: ans,
        options: ["<", "=", ">"], keepOrder: true,
        hint: a === b ? "Regarde bien : les deux nombres sont-ils pareils ?" : "Le crocodile ouvre toujours la bouche vers le plus grand nombre.",
        key: "cmp:" + a + "?" + b
      };
    }
    const n = Math.min(4, Math.max(2, p.count ?? 2));
    const set = new Set(); const base = ri(min, max);
    for (let i = 0; set.size < n && i < 200; i++) set.add(i === 0 ? base : near(base));
    const nums = [...set];
    const big = mode === "biggest";
    const ans = big ? Math.max(...nums) : Math.min(...nums);
    return {
      prompt: big ? "Le plus grand ?" : "Le plus petit ?",
      speech: big ? "Quel est le plus grand nombre ?" : "Quel est le plus petit nombre ?",
      audioKey: big ? "cmp_biggest" : "cmp_smallest",
      visual: "",
      answer: ans,
      options: nums,
      hint: max >= 1000 ? "Compare d'abord les milliers, puis les centaines, les dizaines et les unités." : max >= 100 ? "Compare d'abord les centaines, puis les dizaines, puis les unités."
        : max >= 10 ? "Compare d'abord les dizaines, puis les unités." : "Compte dans ta tête : lequel arrive " + (big ? "en dernier" : "en premier") + " ?",
      key: "cmp:" + mode + nums.join(",")
    };
  };

  /* Suites de nombres — params: steps[], min, max, length, direction ("up"|"down"|"both"), missingAnywhere */
  T.sequence = function (p) {
    const step = pick(p.steps || [1]);
    const len = p.length ?? 5, min = p.min ?? 0, max = p.max ?? 20;
    const dir = p.direction === "both" ? pick(["up", "down"]) : p.direction || "up";
    const span = step * (len - 1);
    const start = ri(min, Math.max(min, max - span));
    let seq = Array.from({ length: len }, (_, i) => start + i * step);
    if (dir === "down") seq.reverse();
    const hole = p.missingAnywhere ? ri(1, len - 1) : len - 1;
    const shown = seq.map((v, i) => (i === hole ? "?" : v));
    return {
      prompt: "Quel nombre manque ?",
      speech: "Quel nombre manque dans la suite : " + shown.map((v) => (v === "?" ? "…" : v)).join(", ") + " ?",
      visual: '<div class="seq">' + shown.map((v) => '<span class="' + (v === "?" ? "hole" : "") + '">' + v + "</span>").join("") + "</div>",
      answer: seq[hole],
      hint: "Les nombres " + (dir === "up" ? "avancent" : "reculent") + " de " + step + " en " + step + ".",
      key: "seq:" + seq.join(",") + ":" + hole,
      distractors: [seq[hole] + 1, seq[hole] - 1, seq[hole] + step * (dir === "up" ? 1 : -1)]
    };
  };

  /* Doubles et moitiés — params: mode ("double" | "half" | "both"), max (plus grand nombre à doubler) */
  T.double = function (p) {
    const max = p.max ?? 10;
    const mode = p.mode === "both" ? pick(["double", "half"]) : p.mode || "double";
    const n = ri(1, max);
    if (mode === "half") {
      const total = 2 * n;
      return {
        prompt: "La moitié de " + total + " ?",
        speech: "Quelle est la moitié de " + total + " ?",
        audioKey: "half_" + total,
        visual: total <= 20 ? '<div class="dots-row">' + dots(total, "c2") + "</div>" : "",
        answer: n,
        hint: "Partage " + total + " en deux parts égales. Quel nombre plus lui-même fait " + total + " ?",
        key: "half:" + total,
        distractors: [total, n + 1, n - 1, n + 2]
      };
    }
    return {
      prompt: "Le double de " + n + " ?",
      speech: "Quel est le double de " + n + " ?",
      audioKey: "dbl_" + n,
      visual: n <= 10 ? '<div class="dots-row">' + dots(n, "c1") + "<b>+</b>" + dots(n, "c1") + "</div>" : "",
      answer: 2 * n,
      hint: "Le double, c'est " + n + " plus " + n + ".",
      key: "dbl:" + n,
      distractors: [n + 2, 2 * n + 1, 2 * n - 1, 2 * n + 2]
    };
  };

  /* Numération — params: min, max (99 ou 999), modes[] ("compose","tens","units","hundreds"), showBlocks, shuffle */
  T.placevalue = function (p) {
    const max = p.max ?? 99, n = ri(Math.max(p.min ?? 11, 1), max);
    const mode = pick(p.modes || ["compose"]);
    const th = Math.floor(n / 1000), h = Math.floor(n / 100) % 10, t = Math.floor(n / 10) % 10, u = n % 10;
    const vis = p.showBlocks && n < 1000 ? blocks(n) : "";
    if (mode === "compose") {
      let parts = [];
      if (th) parts.push(th + " millier" + (th > 1 ? "s" : ""));
      if (h || th) parts.push(h + " centaine" + (h > 1 ? "s" : ""));
      if (t || h || th) parts.push(t + " dizaine" + (t > 1 ? "s" : ""));
      parts.push(u + " unité" + (u > 1 ? "s" : ""));
      if (p.shuffle) parts = shuffle(parts);
      const txt = parts.length > 1 ? parts.slice(0, -1).join(", ") + " et " + parts[parts.length - 1] : parts[0];
      return {
        prompt: txt + " = ?",
        speech: "Quel nombre fait " + txt + " ?",
        visual: vis,
        answer: n,
        hint: (th ? "Les milliers d'abord, puis les centaines, les " : h ? "Les centaines d'abord, puis " : "Les ") + "dizaines, puis les unités, dans l'ordre !",
        key: "pv:c" + n,
        long: parts.length > 2,
        distractors: [n - t * 10 - u + u * 10 + t, n + 10, n - 10, n + 1, th ? n - th * 1000 + th * 100 : n + 100].filter((x) => x !== n && x > 0) // chiffres inversés, zéro oublié
      };
    }
    const names = { units: "unités", tens: "dizaines", hundreds: "centaines", thousands: "milliers" };
    const val = { units: u, tens: t, hundreds: h, thousands: th % 10 };
    const m = mode === "thousands" && n < 1000 ? "hundreds" : mode;
    const m2 = m === "hundreds" && n < 100 ? "tens" : m;
    const twoDigits = n < 100;
    return {
      prompt: twoDigits ? "Dans " + n + ", combien de " + names[m2] + " ?" : nf(n) + " : chiffre des " + names[m2] + " ?",
      speech: twoDigits ? "Dans " + n + ", combien y a-t-il de " + names[m2] + " ?" : "Dans le nombre " + n + ", quel est le chiffre des " + names[m2] + " ?",
      visual: vis,
      answer: val[m2],
      hint: twoDigits ? "Les dizaines, c'est le chiffre de gauche." : "De droite à gauche : unités, dizaines, centaines" + (n >= 1000 ? ", milliers." : "."),
      key: "pv:" + m2 + n,
      maxChoice: 9,
      distractors: [u, t, h, th % 10].filter((x) => x !== val[m2])
    };
  };

  /* Nombre manquant — params: max, ops ["+","-"] */
  T.missing = function (p) {
    const max = p.max ?? 20, op = pick(p.ops || ["+"]);
    const a = ri(1, max - 1), b = ri(1, max - a), c = a + b;
    const form = ri(0, 1);
    let prompt, answer, hint, speech;
    if (op === "+") {
      if (form === 0) { prompt = a + " + ? = " + c; answer = b; hint = "Avance de " + a + " jusqu'à " + c + " : combien de pas ?"; }
      else { prompt = "? + " + b + " = " + c; answer = a; hint = "Calcule " + c + " moins " + b + "."; }
    } else {
      if (form === 0) { prompt = c + " − ? = " + a; answer = b; hint = "De " + c + ", combien faut-il enlever pour arriver à " + a + " ?"; }
      else { prompt = "? − " + b + " = " + a; answer = c; hint = "Calcule " + a + " plus " + b + "."; }
    }
    speech = "Quel nombre manque ? " + prompt.replace("?", "combien").replace("−", "moins").replace("+", "plus").replace("=", "égale");
    return { prompt, speech, visual: "", answer, hint, key: "mis:" + prompt, distractors: [c, answer + 1, answer - 1] };
  };

  /* Lire l'heure — params: step (60 = heures pile, 30, 15, 5), afternoon (heures de l'après-midi) */
  const clockSVG = (h, m) => {
    let ticks = "";
    for (let i = 1; i <= 12; i++) {
      const ang = (i * 30 - 90) * Math.PI / 180;
      ticks += '<text x="' + (100 + Math.cos(ang) * 72).toFixed(1) + '" y="' + (100 + Math.sin(ang) * 72 + 7).toFixed(1) + '">' + i + "</text>";
    }
    for (let i = 0; i < 60; i++) {
      const ang = i * 6 * Math.PI / 180, r1 = i % 5 ? 86 : 82;
      ticks += '<line class="' + (i % 5 ? "mn" : "hr") + '" x1="' + (100 + Math.sin(ang) * r1).toFixed(1) + '" y1="' + (100 - Math.cos(ang) * r1).toFixed(1) +
        '" x2="' + (100 + Math.sin(ang) * 91).toFixed(1) + '" y2="' + (100 - Math.cos(ang) * 91).toFixed(1) + '"/>';
    }
    const ha = ((h % 12) + m / 60) * 30, ma = m * 6;
    return '<svg class="clock" viewBox="0 0 200 200" aria-hidden="true"><circle cx="100" cy="100" r="95" class="face"/>' + ticks +
      '<line class="h-hand" x1="100" y1="100" x2="100" y2="52" transform="rotate(' + ha + ' 100 100)"/>' +
      '<line class="m-hand" x1="100" y1="100" x2="100" y2="24" transform="rotate(' + ma + ' 100 100)"/>' +
      '<circle cx="100" cy="100" r="6" class="pin"/></svg>';
  };
  const hm = (h, m) => h + " h" + (m ? " " + String(m).padStart(2, "0") : "");
  // « 1 heure 30 », « un quart d'heure »…
  const dur = (x) => x === 15 ? "un quart d'heure" : x === 30 ? "une demi-heure" : x < 60 ? x + " minutes"
    : Math.floor(x / 60) + (x >= 120 ? " heures" : " heure") + (x % 60 ? " " + (x % 60) : "");
  T.clock = function (p) {
    const step = p.step ?? 60, pm = !!p.afternoon;
    const h = ri(1, 12), m = ri(0, 60 / step - 1) * step;
    const disp = (hh) => (pm ? (hh % 12) + 12 : hh);
    // Durées : « Quelle heure sera-t-il dans 30 minutes ? » — params.later = [minutes possibles]
    if (p.later && (p.laterOnly || Math.random() < 0.5)) {
      const x = pick(p.later), H = disp(h), tot = H * 60 + m + x;
      const H2 = Math.floor(tot / 60) % 24, m2 = tot % 60, ans = hm(H2, m2);
      const opts = new Set([ans]);
      [hm(H, m), hm((H2 + 1) % 24, m2), hm((H2 + 23) % 24, m2), hm(H2, (m2 + 30) % 60), hm((H + Math.floor(x / 60)) % 24, (m + x) % 60 === m2 ? (m2 + 15) % 60 : m2)]
        .forEach((c) => { if (opts.size < 4) opts.add(c); });
      while (opts.size < 4) opts.add(hm(ri(1, 12), ri(0, 3) * 15));
      const q = "Il est " + hm(H, m) + ". Quelle heure sera-t-il dans " + dur(x) + " ?";
      return {
        prompt: q, speech: q, visual: clockSVG(h, m), answer: ans, options: shuffle([...opts]),
        hint: x >= 60 ? "Avance d'abord les heures, puis les minutes. Une heure, c'est 60 minutes." : "Fais avancer la grande aiguille de " + x + " minutes. 60 minutes, c'est une heure.",
        key: "clkl:" + H + m + x, long: true
      };
    }
    const ans = hm(disp(h), m);
    const opts = new Set([ans]);
    const cand = [
      m && m % 5 === 0 ? hm(disp(m / 5 || 12), (h % 12) * 5) : null,     // aiguilles inversées
      hm(disp(h === 12 ? 1 : h + 1), m),
      hm(disp(h === 1 ? 12 : h - 1), m),
      step < 60 ? hm(disp(h), (m + 30) % 60) : null,
      pm ? hm(h, m) : null                                   // oubli de l'après-midi
    ].filter(Boolean);
    for (const c of shuffle(cand)) { if (opts.size >= 4) break; opts.add(c); }
    while (opts.size < 4) opts.add(hm(disp(ri(1, 12)), ri(0, 60 / step - 1) * step));
    return {
      prompt: pm ? "C'est l'après-midi. Quelle heure est-il ?" : "Quelle heure est-il ?",
      speech: pm ? "C'est l'après-midi. Quelle heure est-il ?" : "Quelle heure est-il ?",
      audioKey: pm ? "clock_pm" : "clock",
      visual: clockSVG(h, m),
      answer: ans,
      options: [...opts],
      hint: (m ? "La petite aiguille montre les heures, la grande montre les minutes." : "La grande aiguille est sur le 12 : c'est une heure pile. Regarde la petite aiguille.") +
        (pm ? " L'après-midi, on ajoute 12 aux heures." : ""),
      key: "clk:" + ans,
      long: pm
    };
  };

  /* Petits problèmes — params: templates[{text, a:[min,max], b:[min,max], c?:[min,max], op | formula, hint}]
     op : "+", "-", "*" ou "/" ; formula : expression avec a, b, c (ex. "a-b-c", "(a+b)*c")
     On retire jusqu'à obtenir un résultat entier et positif. */
  const evalFormula = (f, v) => {
    if (!/^[abc0-9+\-*/() ]+$/.test(f)) return NaN;
    try { return Function("a", "b", "c", "return " + f)(v.a, v.b, v.c); } catch (e) { return NaN; }
  };
  T.problem = function (p) {
    const tpl = pick(p.templates);
    const formula = tpl.formula || "a" + (tpl.op || "+") + "b";
    let v = {}, ans = NaN;
    for (let i = 0; i < 500 && !(Number.isInteger(ans) && ans >= 0); i++) {
      v = { a: ri(tpl.a[0], tpl.a[1]), b: ri(tpl.b[0], tpl.b[1]), c: tpl.c ? ri(tpl.c[0], tpl.c[1]) : 0 };
      ans = evalFormula(formula, v);
    }
    const text = fmt(tpl.text, v);
    return {
      prompt: text,
      speech: text,
      visual: "",
      answer: ans,
      hint: fmt(tpl.hint || "Relis bien la question.", v),
      key: "pb:" + p.templates.indexOf(tpl) + ":" + v.a + ":" + v.b + ":" + v.c,
      long: true
    };
  };

  /* ===================== CONCEPTS CP SUPPLÉMENTAIRES ===================== */

  /* Nombres en lettres (0 à 100) */
  const UNITS = ["zéro", "un", "deux", "trois", "quatre", "cinq", "six", "sept", "huit", "neuf", "dix",
    "onze", "douze", "treize", "quatorze", "quinze", "seize"];
  const TENS = { 2: "vingt", 3: "trente", 4: "quarante", 5: "cinquante", 6: "soixante" };
  function frWords(n) {
    if (n < 17) return UNITS[n];
    if (n < 20) return "dix-" + UNITS[n - 10];
    if (n < 70) { const t = Math.floor(n / 10), u = n % 10; return TENS[t] + (u === 0 ? "" : u === 1 ? " et un" : "-" + UNITS[u]); }
    if (n < 80) return "soixante" + (n === 71 ? " et onze" : "-" + frWords(n - 60));
    if (n < 100) return n === 80 ? "quatre-vingts" : "quatre-vingt-" + frWords(n - 80);
    if (n < 1000) {
      const h = Math.floor(n / 100), r = n % 100;
      return (h === 1 ? "cent" : UNITS[h] + " cent" + (r ? "" : "s")) + (r ? " " + frWords(r) : "");
    }
    // devant « mille », vingt et cent ne prennent pas de s (deux cent mille, quatre-vingt mille)
    const k = Math.floor(n / 1000), r = n % 1000;
    return (k === 1 ? "mille" : frWords(k).replace(/(vingt|cent)s$/, "$1") + " mille") + (r ? " " + frWords(r) : "");
  }
  // 12345 -> « 12 345 » (espace des milliers, comme à l'école)
  const nf = (n) => (Math.abs(n) >= 1000 ? String(n).replace(/\B(?=(\d{3})+(?!\d))/g, " ") : String(n));

  /* Avant, après, entre — params: min, max, modes ["after","before","between"], tensCross (passages de dizaine) */
  T.neighbor = function (p) {
    const min = p.min ?? 1, max = p.max ?? 20;
    const mode = pick(p.modes || ["after"]);
    let n = ri(min + 1, max - 1);
    if (p.tensCross && Math.random() < 0.6) {
      // nombres piégeux : 29 -> 30, 40 <- 39…
      const t = ri(Math.ceil((min + 1) / 10), Math.floor((max - 1) / 10)) * 10;
      n = mode === "after" ? t - 1 : mode === "before" ? t : pick([t - 1, t]);
      n = Math.min(max - 1, Math.max(min + 1, n));
    }
    let cells, answer, prompt, speech, hint;
    if (mode === "after") {
      answer = n + 1; cells = [n, "?"];
      prompt = "Juste après " + n + " ?"; speech = "Quel nombre vient juste après " + n + " ?";
      hint = "Juste après, c'est un de plus que " + n + ".";
    } else if (mode === "before") {
      answer = n - 1; cells = ["?", n];
      prompt = "Juste avant " + n + " ?"; speech = "Quel nombre vient juste avant " + n + " ?";
      hint = "Juste avant, c'est un de moins que " + n + ".";
    } else {
      answer = n; cells = [n - 1, "?", n + 1];
      prompt = "Entre " + (n - 1) + " et " + (n + 1) + " ?"; speech = "Quel nombre est entre " + (n - 1) + " et " + (n + 1) + " ?";
      hint = "Compte : " + (n - 1) + ", … , " + (n + 1) + ".";
    }
    return {
      prompt, speech, answer, hint,
      visual: '<div class="seq train"><span class="loco">🚂</span>' + cells.map((v) => '<span class="' + (v === "?" ? "hole" : "") + '">' + v + "</span>").join("") + "</div>",
      key: "nb:" + mode + n,
      distractors: [answer + 1, answer - 1, answer + 10, answer - 10]
    };
  };

  /* Algorithmes (motifs qui se répètent) — params: patterns ["AB","ABC","AAB"…], sets [[emoji…]], shown, missingAnywhere */
  const PATTERN_SETS = [["🔴", "🔵", "🟡", "🟢"], ["🍎", "🍌", "🍇", "🍓"], ["🐱", "🐶", "🐰", "🐭"], ["⭐", "🌙", "☀️", "☁️"], ["🟥", "🟦", "🟨", "🟩"]];
  T.pattern = function (p) {
    const motif = pick(p.patterns || ["AB"]);
    const set = shuffle(pick(p.sets || PATTERN_SETS));
    const letters = [...new Set(motif.split(""))];
    const map = {}; letters.forEach((l, i) => (map[l] = set[i]));
    const len = p.shown ?? Math.max(7, motif.length * 2 + 2);
    const seq = Array.from({ length: len }, (_, i) => map[motif[i % motif.length]]);
    const hole = p.missingAnywhere ? ri(Math.floor(len / 2), len - 1) : len - 1;
    const answer = seq[hole];
    const opts = letters.map((l) => map[l]);
    if (opts.length < 4 && set.length > opts.length) opts.push(set[letters.length]); // un intrus
    const unit = motif.split("").map((l) => map[l]).join("");
    return {
      prompt: hole === len - 1 ? "Qu'est-ce qui vient après ?" : "Qu'est-ce qui manque ?",
      speech: hole === len - 1 ? "Regarde bien le motif. Quel dessin vient après ?" : "Regarde bien le motif. Quel dessin manque ?",
      audioKey: hole === len - 1 ? "pattern_next" : "pattern_missing",
      visual: '<div class="pattern">' + seq.map((e, i) => '<span class="' + (i === hole ? "hole" : "") + '">' + (i === hole ? "?" : e) + "</span>").join("") + "</div>",
      answer,
      options: opts,
      hint: "Le motif qui se répète, c'est : " + unit + ".",
      key: "pat:" + motif + unit + hole
    };
  };

  /* Formes géométriques — params: modes ["name","count","sides"], shapes [...] */
  const SHAPES = {
    carré: { sides: 4, svg: '<rect x="18" y="18" width="64" height="64" rx="3"/>', hint: "4 côtés tous de la même longueur." },
    rectangle: { sides: 4, svg: '<rect x="6" y="26" width="88" height="48" rx="3"/>', hint: "4 côtés : 2 longs et 2 courts." },
    triangle: { sides: 3, svg: '<polygon points="50,10 92,86 8,86"/>', hint: "3 côtés et 3 pointes." },
    rond: { sides: 0, svg: '<circle cx="50" cy="50" r="40"/>', hint: "Il est tout rond, sans côté ni pointe." },
    losange: { sides: 4, svg: '<polygon points="50,6 86,50 50,94 14,50"/>', hint: "4 côtés pareils, posé sur une pointe." },
    pentagone: { sides: 5, svg: null, hint: "Compte les côtés un par un." },
    hexagone: { sides: 6, svg: null, hint: "Compte les côtés un par un." }
  };
  const polySVG = (n) => '<polygon points="' + Array.from({ length: n }, (_, i) => {
    const a = (i / n) * Math.PI * 2 - Math.PI / 2;
    return (50 + Math.cos(a) * 42).toFixed(1) + "," + (52 + Math.sin(a) * 42).toFixed(1);
  }).join(" ") + '"/>';
  const SHAPE_COLORS = ["#ff6b6b", "#4d96ff", "#2ecc71", "#ffb400", "#a66bff", "#ff8fc7"];
  const shapeSVG = (name, color, cls) => '<svg class="' + (cls || "shape") + '" viewBox="0 0 100 100" style="--sc:' + color + '">' +
    (SHAPES[name].svg || polySVG(SHAPES[name].sides)) + "</svg>";
  const plural = (name) => name + "s";
  T.shapes = function (p) {
    const mode = pick(p.modes || ["name"]);
    const pool = p.shapes || ["carré", "rectangle", "triangle", "rond"];
    if (mode === "count") {
      const target = pick(pool);
      const n = ri(9, 12), k = ri(1, Math.min(6, n - 3));
      const items = shuffle(Array(k).fill(target).concat(Array.from({ length: n - k }, () => pick(pool.filter((s) => s !== target)))));
      return {
        prompt: "Combien de " + plural(target) + " ?",
        speech: "Combien vois-tu de " + plural(target) + " ?",
        audioKey: "shapes_count_" + target,
        visual: '<div class="shape-grid">' + items.map((s) => shapeSVG(s, pick(SHAPE_COLORS), "shape mini")).join("") + "</div>",
        answer: k,
        hint: "Un " + target + " : " + SHAPES[target].hint + " Compte seulement ceux-là.",
        key: "shc:" + target + k + n
      };
    }
    if (mode === "sides") {
      const name = pick(pool.filter((s) => SHAPES[s].sides > 0));
      return {
        prompt: "Combien de côtés ?",
        speech: "Combien de côtés a cette forme ?",
        audioKey: "shapes_sides",
        visual: shapeSVG(name, pick(SHAPE_COLORS), "shape lg sides"),
        answer: SHAPES[name].sides,
        hint: "Suis le bord avec ton doigt et compte chaque trait droit.",
        key: "shs:" + name,
        maxChoice: 8
      };
    }
    const name = pick(pool);
    const others = shuffle(pool.filter((s) => s !== name)).slice(0, 3);
    return {
      prompt: "Quelle est cette forme ?",
      speech: "Comment s'appelle cette forme ?",
      audioKey: "shapes_name",
      visual: shapeSVG(name, pick(SHAPE_COLORS), "shape lg"),
      answer: name,
      options: [name].concat(others),
      hint: SHAPES[name].hint,
      key: "shn:" + name
    };
  };

  /* La monnaie (euros) — params: values [1,2,5,10,20], min, max, sorted (rangé du plus grand au plus petit) */
  const money = (v) => v >= 5
    ? '<span class="bill b' + v + '">' + v + " €</span>"
    : '<span class="coin c' + v + '">' + v + " €</span>";
  T.money = function (p) {
    const vals = (p.values || [1, 2]).slice().sort((a, b) => b - a);
    const max = p.max ?? 10, min = p.min ?? 3;
    let items = [], sum = 0;
    for (let tries = 0; tries < 200; tries++) {
      items = []; sum = 0;
      const n = ri(2, p.maxItems ?? 6);
      for (let i = 0; i < n; i++) {
        const fit = vals.filter((v) => sum + v <= max);
        if (!fit.length) break;
        const v = pick(fit); items.push(v); sum += v;
      }
      if (sum >= min && new Set(items).size > 1) break;
    }
    if (p.sorted !== false) items.sort((a, b) => b - a); else items = shuffle(items);
    return {
      prompt: "Combien d'euros ?",
      speech: "Combien d'euros y a-t-il en tout ?",
      audioKey: "money",
      visual: '<div class="wallet">' + items.map(money).join("") + "</div>",
      answer: sum,
      hint: "Commence par " + (vals[0] >= 5 ? "les billets" : "les plus grosses pièces") + ", puis ajoute le reste : " + items.slice().sort((a, b) => b - a).join(" + ") + ".",
      key: "mon:" + items.slice().sort().join(","),
      distractors: [sum + 1, sum - 1, items.length, sum + 2]
    };
  };

  /* Mesurer en carreaux — params: maxLen, cells, offset (ne commence pas au bord), compare (différence entre 2 objets) */
  const OBJECTS = [
    { name: "le crayon", emoji: "✏️", color: "#ffb400" }, { name: "le serpent", emoji: "🐍", color: "#2ecc71" },
    { name: "le ruban", emoji: "🎀", color: "#ff6b9a" }, { name: "le train", emoji: "🚂", color: "#4d96ff" },
    { name: "la chenille", emoji: "🐛", color: "#8bd450", f: true }
  ];
  const ruler = (cells, bars) => '<div class="measure" style="--n:' + cells + '">' +
    bars.map((b) => '<div class="mrow">' + "<i></i>".repeat(cells) +
      '<span class="mbar" style="left:calc(' + b.start + " * var(--cell));width:calc(" + b.len + " * var(--cell));--bc:" + b.obj.color + '"><b>' + b.obj.emoji + "</b></span></div>").join("") + "</div>";
  T.measure = function (p) {
    const cells = p.cells ?? 10, maxLen = Math.min(p.maxLen ?? 8, cells);
    const place = (len) => (p.offset ? ri(0, cells - len) : 0);
    if (p.compare) {
      const [o1, o2] = shuffle(OBJECTS);
      let a = ri(3, maxLen), b = ri(2, maxLen);
      while (a === b) b = ri(2, maxLen);
      const big = a > b ? o1 : o2, small = a > b ? o2 : o1;
      const txt = big.name[0].toUpperCase() + big.name.slice(1) + " est plus " + (big.f ? "longue" : "long") + " que " + small.name + ". De combien de carreaux ?";
      return {
        prompt: txt,
        speech: txt,
        visual: ruler(cells, [{ obj: o1, len: a, start: place(a) }, { obj: o2, len: b, start: place(b) }]),
        answer: Math.abs(a - b),
        hint: "Mesure les deux : " + Math.max(a, b) + " et " + Math.min(a, b) + ". Puis enlève le petit au grand.",
        key: "mes:c" + a + ":" + b,
        long: true,
        distractors: [a, b, a + b]
      };
    }
    const obj = pick(OBJECTS), len = ri(2, maxLen), start = place(len);
    return {
      prompt: "Combien de carreaux mesure " + obj.name + " ?",
      speech: "Combien de carreaux mesure " + obj.name + " ?",
      visual: ruler(cells, [{ obj, len, start }]),
      answer: len,
      hint: start ? "Attention, il ne commence pas au bord ! Compte seulement les carreaux sous " + obj.name + "." : "Compte les carreaux sous " + obj.name + ", un par un.",
      key: "mes:" + obj.emoji + len + ":" + start,
      long: true,
      maxChoice: cells
    };
  };

  /* Jours de la semaine — params: modes ["after","before","inDays","ago"], showWeek */
  const DAYS = ["lundi", "mardi", "mercredi", "jeudi", "vendredi", "samedi", "dimanche"];
  T.calendar = function (p) {
    const mode = pick(p.modes || ["after"]);
    const d = ri(0, 6), k = mode === "inDays" || mode === "ago" ? ri(2, p.maxDays ?? 3) : 1;
    const sign = mode === "after" || mode === "inDays" ? 1 : -1;
    const ans = DAYS[(d + sign * k + 7) % 7];
    const texts = {
      after: "Quel jour vient après " + DAYS[d] + " ?",
      before: "Quel jour vient avant " + DAYS[d] + " ?",
      inDays: "Aujourd'hui, c'est " + DAYS[d] + ". Quel jour serons-nous dans " + k + " jours ?",
      ago: "Aujourd'hui, c'est " + DAYS[d] + ". Quel jour était-ce il y a " + k + " jours ?"
    };
    const opts = new Set([ans, DAYS[(d + 7) % 7], DAYS[(d - sign * k + 7) % 7], DAYS[(d + sign * (k + 1) + 7) % 7]]);
    while (opts.size < 4) opts.add(pick(DAYS));
    return {
      prompt: texts[mode],
      speech: texts[mode],
      visual: p.showWeek ? '<div class="week">' + DAYS.map((x, i) => '<span class="' + (i === d ? "today" : "") + '">' + x.slice(0, 3) + "</span>").join("") + "</div>" : "",
      answer: ans,
      options: [...opts].slice(0, 4),
      hint: "Récite les jours dans l'ordre : lundi, mardi, mercredi, jeudi, vendredi, samedi, dimanche.",
      key: "cal:" + mode + d + k,
      long: true
    };
  };

  /* Droite numérique — params: min, max, tick (écart entre les traits), labelEvery (écart entre les nombres écrits) */
  T.numberline = function (p) {
    // slide : la portion de droite se décale au hasard (ex. 300 à 400, 700 à 800…)
    const shift = p.slide ? ri(0, p.slide) * (p.slideStep ?? ((p.max ?? 10) - (p.min ?? 0))) : 0;
    const min = (p.min ?? 0) + shift, max = (p.max ?? 10) + shift, tick = p.tick ?? 1, lab = p.labelEvery ?? 5;
    const cand = [];
    for (let v = min + tick; v < max; v += tick) if ((v - min) % lab !== 0) cand.push(v);
    const target = pick(cand);
    const W = 340, x0 = 20, x1 = W - 20, X = (v) => x0 + ((v - min) / (max - min)) * (x1 - x0);
    let svg = '<svg class="nline" viewBox="0 0 ' + W + ' 96"><line class="axis" x1="' + (x0 - 8) + '" y1="56" x2="' + (x1 + 10) + '" y2="56"/>';
    for (let v = min; v <= max; v += tick) {
      const big = (v - min) % lab === 0;
      svg += '<line class="tk' + (big ? " big" : "") + '" x1="' + X(v) + '" y1="' + (big ? 44 : 49) + '" x2="' + X(v) + '" y2="' + (big ? 68 : 63) + '"/>';
      if (big) svg += '<text x="' + X(v) + '" y="88">' + v + "</text>";
    }
    svg += '<g class="arrow"><polygon points="' + (X(target) - 9) + ",14 " + (X(target) + 9) + ",14 " + X(target) + ',36"/><text x="' + X(target) + '" y="11">?</text></g></svg>';
    const below = min + Math.floor((target - min) / lab) * lab;
    return {
      prompt: "Quel nombre montre la flèche ?",
      speech: "Quel nombre montre la flèche ?",
      audioKey: "numberline",
      visual: svg,
      answer: target,
      hint: "Pars de " + below + " et avance de " + tick + " à chaque petit trait.",
      key: "nl:" + target,
      distractors: [target + tick, target - tick, target + 1, target - 1].filter((x) => x !== target)
    };
  };

  /* Nombres dictés / écrits en lettres — params: min, max, written (lire les lettres au lieu d'écouter) */
  T.dictation = function (p) {
    const n = ri(p.min ?? 0, p.max ?? 20);
    const words = frWords(n);
    // pièges : dizaines et unités inversées, soixante-dix / quatre-vingts, zéros oubliés
    const sw = Math.floor(n / 100) * 100 + (n % 10) * 10 + (Math.floor(n / 10) % 10);
    const swap = n >= 10 && sw !== n ? sw : n + 2;
    const u = n % 100;
    const tricky = u >= 70 && u < 80 ? n - 10 : u >= 90 ? n - 10 : u >= 80 ? n - 20 : n + 10;
    const top = Math.max(100, Math.round((p.max ?? 20) * 1.2));
    const extra = n >= 1000 ? [n + 1000, n - 100, Math.floor(n / 1000) * 100 + (n % 100)] : n >= 100 ? [n + 100, n - 100] : [n + 1, n - 1];
    const distractors = [swap, tricky].concat(extra, [n + 1, n - 1]).filter((x) => x !== n && x >= 0 && x <= top);
    return p.written ? {
      prompt: words,
      speech: "Quel nombre est écrit ?",
      long: words.length > 22,
      audioKey: "written",
      visual: '<div class="read-tag">📖 Quel nombre est écrit ?</div>',
      answer: n,
      hint: n >= 1000 ? "Lis d'abord les milliers (avant le mot mille), puis le reste." : n >= 100 ? "Lis d'abord les centaines, puis les dizaines et les unités." : n >= 70 ? "Soixante-dix, c'est 60 + 10. Quatre-vingts, c'est 4 fois 20." : "Lis d'abord les dizaines, puis les unités.",
      key: "wr:" + n,
      distractors
    } : {
      prompt: "Écoute et trouve le nombre",
      speech: words,
      audioKey: "num_" + n,
      visual: '<div class="ear">👂</div>',
      answer: n,
      hint: "Écoute encore avec 🔊. Il s'écrit : « " + words + " ».",
      key: "dic:" + n,
      long: true,
      distractors
    };
  };

  window.EXERCISE_TYPES = T;
  window.GAME_UTILS = { ri, pick, fmt, shuffle, frWords, nf };
})();
