/* =====================================================================
   MÉGA DÉFIS — une notion de la classe du dessus, en 4 temps :
   1. 📖 la leçon de Professeure Chouette (quelques cartes illustrées et parlées)
   2. 🎯 l'entraînement (3 bonnes réponses ; en cas d'erreur, une explication
      sans la réponse, puis une autre question)
   3. 🧩 un exemple résolu, puis un problème guidé
   4. 🏆 le méga problème en plusieurs étapes (écran de la question bonus)
   Récompense : un animal rejoint l'ENCLOS, visible sur le côté de l'écran.
   state.megas = { done: {id: nb de victoires}, zoo: [id des animaux, dans l'ordre], fresh: id }
   ===================================================================== */
window.MegaDefis = (function () {
  const Snd = window.GameAudio;
  const { ri, pick, shuffle, nf, frWords } = window.GAME_UTILS;
  const app = document.getElementById("app");
  const reduced = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  let H = null; // accès au moteur (state, pièces, compagnon…) donné par engine.js

  /* ---------- petits dessins pour les leçons ---------- */
  const dots = (r, c, e) => '<div class="mg-dots" style="--c:' + c + '">' + Array.from({ length: r * c }, () => "<i>" + (e || "") + "</i>").join("") + "</div>";
  const blocks = (c, d, u) => '<div class="mg-blocks">' + '<b class="cent"></b>'.repeat(c) + '<b class="diz"></b>'.repeat(d) + '<b class="uni"></b>'.repeat(u) + "</div>";
  const big = (t) => '<div class="mg-big">' + t + "</div>";
  const emo = (e, n) => '<div class="mg-emo">' + Array.from({ length: n }, () => "<span>" + e + "</span>").join("") + "</div>";
  const groups = (e, k, q) => '<div class="mg-groups">' + Array.from({ length: k }, () => '<div class="mg-basket">' + e.repeat(q) + "</div>").join("") + "</div>";
  const col = (a, b, carry) => {
    const r = a + b, w = String(Math.max(a, b, r)).length + 1;
    const row = (cls, s) => '<tr class="' + cls + '">' + String(s).padStart(w, " ").split("").map((c) => "<td>" + (c === " " ? "" : c) + "</td>").join("") + "</tr>";
    return '<table class="mg-col">' + (carry ? row("carry", carry) : "") + row("", a) + row("plus", b).replace("<td></td>", "<td>+</td>") + row("res", r) + "</table>";
  };
  const grid = (L, l, hole) => '<div class="mg-grid" style="--c:' + L + '">' + Array.from({ length: L * l }, (_, i) => '<i class="' + (hole && i % L < hole && Math.floor(i / L) < hole ? "h" : "") + '"></i>').join("") + "</div>";
  const bar10 = (n) => '<div class="mg-bar10">' + Array.from({ length: 10 }, (_, i) => '<i class="' + (i < n ? "on" : "") + '"></i>').join("") + "</div>";
  const ptable = (head, rows) => '<table class="mg-ptable"><tr>' + head.map((h) => '<th scope="col">' + h + "</th>").join("") + "</tr>" + rows.map((r) => "<tr>" + r.map((c) => "<td>" + c + "</td>").join("") + "</tr>").join("") + "</table>";
  const clock = (h, m) => {
    const a = (deg, len, w, c) => { const t = (deg - 90) * Math.PI / 180; return '<line x1="50" y1="50" x2="' + (50 + len * Math.cos(t)).toFixed(1) + '" y2="' + (50 + len * Math.sin(t)).toFixed(1) + '" stroke="' + c + '" stroke-width="' + w + '" stroke-linecap="round"/>'; };
    let s = '<svg class="mg-clock" viewBox="0 0 100 100"><circle cx="50" cy="50" r="46" fill="#fff" stroke="#2d3250" stroke-width="4"/>';
    for (let i = 1; i <= 12; i++) { const t = (i * 30 - 90) * Math.PI / 180; s += '<text x="' + (50 + 36 * Math.cos(t)).toFixed(1) + '" y="' + (54 + 36 * Math.sin(t)).toFixed(1) + '" font-size="10" text-anchor="middle" font-weight="700" fill="#2d3250">' + i + "</text>"; }
    return s + a((h % 12) * 30 + m / 2, 22, 5, "#2d3250") + a(m * 6, 33, 3, "#e94f37") + '<circle cx="50" cy="50" r="3" fill="#2d3250"/></svg>';
  };
  const ruler = () => '<div class="mg-ruler">' + Array.from({ length: 11 }, (_, i) => "<i><small>" + i * 10 + "</small></i>").join("") + "<span>100 cm = 1 m</span></div>";
  const divLay = (n, k, q) => '<div class="mg-div"><span class="n">' + n + '</span><span class="k">' + k + '</span><span class="q">' + q + "</span></div>";
  const dec = (x) => String(Math.round(x * 100) / 100).replace(".", ",");

  /* ---------- choix de réponses ---------- */
  function choices(ans, cands) {
    const out = [String(ans)];
    cands.forEach((c) => { const s = String(c); if (out.length < 4 && s !== "" && s !== "NaN" && !/^-/.test(s) && !out.includes(s)) out.push(s); });
    if (typeof ans === "number") for (let k = 1; out.length < 4 && k < 40; k++) [ans + k, ans - k].forEach((x) => { if (out.length < 4 && x >= 0 && !out.includes(String(x))) out.push(String(x)); });
    return shuffle(out);
  }
  const N = (n) => nf(n); // nombre affiché (espaces des milliers)
  const Q = (q, answer, cands, tip, v) => ({ q, v: v || "", answer: String(answer), options: choices(answer, cands), tip });
  const pickN = (pool, n) => shuffle(pool.slice()).slice(0, n);

  /* ---------- les méga défis ----------
     lesson : [titre de la carte, texte (dit à voix haute), dessin]
     practice : fonctions qui tirent une question { q, v, options, answer, tip }
     problem : modèle de BonusQuest (v, let, steps, check, unit) */
  const M = (o) => o;
  const MEGAS = {
    cp: [
      M({ id: "mega-cp-multi", icon: "✖️", title: "La multiplication", from: "CE1",
        animal: { id: "girafe", e: "🦒", name: "Gigi la girafe", hello: "Bonjour ! Moi, c'est Gigi la girafe. J'ai un très long cou pour voir tous tes calculs de loin !" },
        lesson: [
          ["Ajouter plusieurs fois le même nombre", "Regarde ces points : 3 lignes de 4 points. Pour les compter, on peut faire 4 + 4 + 4. On ajoute plusieurs fois le même nombre !", dots(3, 4) + big("4 + 4 + 4 = 12")],
          ["Le signe × se lit « fois »", "4 + 4 + 4, c'est 3 fois 4. On l'écrit avec un nouveau signe : 3 × 4. Et 3 × 4 = 12. C'est une multiplication !", big("4 + 4 + 4 = <b>3 × 4</b> = 12")],
          ["L'astuce qui tourne", "Si on tourne les points, on a 4 lignes de 3 : 4 × 3, c'est aussi 12. On peut multiplier dans le sens qu'on veut !", dots(4, 3) + big("3 × 4 = 4 × 3 = 12")]
        ],
        practice: [
          () => { const r = ri(2, 4), c = ri(2, 5); return Q("Quelle multiplication correspond à ces points ?", r + " × " + c, [r + " + " + c, r + 1 + " × " + c, r + " × " + (c + 1), r - 1 + " × " + c],
            "Compte les lignes, puis les points dans une ligne. Le nombre de lignes, fois le nombre de points par ligne.", dots(r, c)); },
          () => { const a = ri(2, 5), b = ri(2, 5); return Q(a + " × " + b + " = ?", a * b, [a + b, a * b + b, a * b - b],
            a + " × " + b + ", c'est " + a + " fois " + b + " : " + Array(a).fill(b).join(" + ") + ". Calcule cette addition !"); },
          () => { const a = ri(3, 5), b = ri(2, 5); return Q(Array(a).fill(b).join(" + ") + ", c'est…", a + " × " + b, [a + " + " + b, b + " × " + b, a + 1 + " × " + b, a - 1 + " × " + b],
            "Compte combien de fois on écrit le nombre " + b + ". C'est ce nombre de fois " + b + "."); }
        ],
        problem: { text: "Au zoo, il y a {a} cages. Dans chaque cage, il y a {b} singes. Le gardien donne {c} bananes à chaque singe. Il avait 50 bananes. Combien lui en reste-t-il ?",
          v: { a: [2, 3], b: [2, 4], c: [2, 3] }, check: "s2<50", unit: "bananes",
          steps: [["Les singes : {a} cages de {b} singes, {a} × {b} = {s1}", "a*b"], ["Les bananes : {s1} singes × {c} = {s2}", "s1*c"], ["Il reste : 50 − {s2} = {s3}", "50-s2"]] } }),
      M({ id: "mega-cp-mille", icon: "💯", title: "Les nombres jusqu'à 1 000", from: "CE1",
        animal: { id: "panda", e: "🐼", name: "Pompon le panda", hello: "Coucou ! Je suis Pompon le panda. Je compte mes bambous par centaines, miam !" },
        lesson: [
          ["10 dizaines = 1 centaine", "Quand on a 10 dizaines, on les attache ensemble : ça fait une centaine. Une centaine, c'est 100 !", blocks(0, 10, 0) + big("10 dizaines = 1 centaine = 100")],
          ["Les trois rangs", "Dans 345, il y a 3 centaines, 4 dizaines et 5 unités. Le chiffre de gauche, ce sont les centaines.", blocks(3, 4, 5) + big("<b>3</b> centaines · <b>4</b> dizaines · <b>5</b> unités = 345")],
          ["Lire les grands nombres", "345 se lit : trois cent quarante-cinq. Et après 999, vient 1 000 : mille ! Dix centaines.", big("345 → trois cent quarante-cinq<br>999 + 1 = 1 000")]
        ],
        practice: [
          () => { const c = ri(2, 9), d = ri(1, 9), u = ri(1, 9); return Q(c + " centaines, " + d + " dizaines et " + u + " unités, c'est…", c * 100 + d * 10 + u,
            [u * 100 + d * 10 + c, c * 100 + u * 10 + d, c * 10 + d + u, (c + 1) * 100 + d * 10 + u], "Chaque centaine vaut 100, chaque dizaine vaut 10. Écris le chiffre des centaines, puis des dizaines, puis des unités.", blocks(c, d, u)); },
          () => { const c = ri(2, 8), nums = new Set(); while (nums.size < 3) nums.add(c * 100 + ri(0, 99)); nums.add((c - 1) * 100 + ri(90, 99)); const arr = [...nums];
            return Q("Lequel est le plus grand ?", Math.max(...arr), arr.filter((x) => x !== Math.max(...arr)), "Compare d'abord les centaines. Si elles sont pareilles, compare les dizaines, puis les unités."); },
          () => { const n = ri(110, 880); return Q(n + " + 100 = ?", n + 100, [n + 10, n + 1, n + 200], "Ajouter 100, c'est ajouter une centaine : seul le chiffre des centaines change !"); }
        ],
        problem: { text: "Pompon le panda range ses bambous. Il a {c} grosses caisses de 100 bambous, {d} paquets de 10 bambous et {u} bambous tout seuls. Il en mange {m} au goûter. Combien de bambous lui reste-t-il ?",
          v: { c: [2, 8], d: [1, 9], u: [3, 9], m: [1, 3] }, unit: "bambous",
          steps: [["Les caisses : {c} × 100 = {s1}", "c*100"], ["Avec les paquets : {s1} + {d} dizaines = {s2}", "s1+d*10"], ["Avec les bambous seuls : {s2} + {u} = {s3}", "s2+u"], ["Après le goûter : {s3} − {m} = {s4}", "s3-m"]] } }),
      M({ id: "mega-cp-partage", icon: "🧺", title: "Partager en parts égales", from: "CE1",
        animal: { id: "kangourou", e: "🦘", name: "Kiki le kangourou", hello: "Boing boing ! Je suis Kiki le kangourou. Dans ma poche, je partage tout avec mes amis !" },
        lesson: [
          ["Partager équitablement", "Partager équitablement, c'est donner la même chose à chacun. Personne n'a plus que les autres !", groups("🥕", 3, 4)],
          ["Chacun son tour", "Pour partager 12 carottes entre 3 lapins, on en donne une à chacun, chacun son tour, jusqu'à ce qu'il n'y en ait plus. Chaque lapin en a 4.", big("12 carottes ÷ 3 lapins = 4 chacun")],
          ["Vérifier avec une multiplication", "Pour vérifier : 3 lapins qui ont 4 carottes, c'est 3 fois 4, donc 12. On retrouve bien les 12 carottes !", big("3 × 4 = 12 ✔")]
        ],
        practice: [
          () => { const k = ri(2, 4), q = ri(2, 5), n = k * q; return Q("On partage " + n + " carottes entre " + k + " lapins, autant chacun. Combien de carottes pour chaque lapin ?", q, [q + 1, q - 1, n - k, k],
            "Distribue une carotte à chaque lapin, chacun son tour. Ou cherche : " + k + " fois combien font " + n + " ?", emo("🥕", n)); },
          () => { const n = ri(5, 16); return Q("Peut-on partager " + n + " billes entre 2 enfants, sans qu'il en reste ?", n % 2 ? "Non" : "Oui", [n % 2 ? "Oui" : "Non"],
            "Fais des paires : une bille pour toi, une bille pour moi… S'il en reste une toute seule, le partage ne tombe pas juste.", emo("🔵", n)); },
          () => { const h = ri(3, 10); return Q("La moitié de " + 2 * h + ", c'est…", h, [h + 1, h - 1, 2 * h - 2, 4 * h], "La moitié, c'est partager en 2 parts égales : quel nombre plus lui-même fait " + 2 * h + " ?"); }
        ],
        problem: { text: "Kiki le kangourou cueille {a} carottes le matin et {b} carottes le soir. Il les partage entre ses {k} amis, autant chacun. Chaque ami en mange 2 tout de suite. Combien de carottes reste-t-il à chaque ami ?",
          v: { k: [2, 4], q: [4, 7], b: [3, 9] }, let: { a: "k*q-b" }, check: "a>b", unit: "carottes",
          steps: [["Toutes les carottes : {a} + {b} = {s1}", "a+b"], ["Le partage : {s1} carottes pour {k} amis, {s2} chacun", "s1/k"], ["Après en avoir mangé 2 : {s2} − 2 = {s3}", "s2-2"]] } }),
      M({ id: "mega-cp-heures", icon: "⏰", title: "Les heures et les minutes", from: "CE1",
        animal: { id: "paresseux", e: "🦥", name: "Pacôme le paresseux", hello: "Bâââillement… Bonjour… Je suis Pacôme le paresseux. Je suis le roi de la sieste… et je bouge tout doucement, doucement…" },
        lesson: [
          ["1 heure = 60 minutes", "Quand la grande aiguille fait tout le tour du cadran, une heure est passée. Dans une heure, il y a 60 minutes.", clock(3, 0) + big("1 heure = 60 minutes")],
          ["La demi-heure", "Une demi-heure, c'est la moitié d'une heure : 30 minutes. La grande aiguille est en bas, sur le 6.", clock(3, 30) + big("une demi-heure = 30 minutes")],
          ["Le quart d'heure", "Un quart d'heure, c'est 15 minutes. La grande aiguille sur le 3. Et 1 heure et 15 minutes, c'est 60 + 15 = 75 minutes !", clock(3, 15) + big("un quart d'heure = 15 minutes")]
        ],
        practice: [
          () => { const h = ri(1, 2), m = pick([10, 15, 20, 30, 45]); return Q(h + " h et " + m + " min, c'est combien de minutes ?", h * 60 + m, [h * 60, h + m, h * 100 + m, h * 60 + m + 10],
            "1 heure = 60 minutes. Compte d'abord les minutes des heures, puis ajoute les " + m + " minutes."); },
          () => { const h = ri(2, 9), w = pick([["une demi-heure", 30], ["un quart d'heure", 15], ["trois quarts d'heure", 45]]);
            return Q("Il est " + h + " h. Dans " + w[0] + ", il sera…", h + " h " + w[1], [h + " h 30", h + " h 15", h + " h 45", h + 1 + " h", h + " h 50"],
              "Une demi-heure = 30 minutes, un quart d'heure = 15 minutes, trois quarts d'heure = 45 minutes.", clock(h, 0)); },
          () => { const pool = [["une demi-heure", 30], ["un quart d'heure", 15], ["1 heure", 60], ["45 minutes", 45], ["50 minutes", 50], ["1 h 10 min", 70], ["80 minutes", 80], ["1 h et demie", 90], ["2 heures", 120], ["100 minutes", 100]];
            const four = pickN(pool, 4), top = four.reduce((a, b) => (b[1] > a[1] ? b : a));
            return Q("Quelle durée est la plus longue ?", top[0], four.filter((x) => x !== top).map((x) => x[0]), "Transforme tout en minutes : 1 heure = 60 minutes, une demi-heure = 30 minutes."); }
        ],
        problem: { text: "Pacôme le paresseux fait une sieste de {h} h et {m} min. Ensuite, il mange des feuilles pendant 25 minutes. Combien de minutes cela fait-il en tout ?",
          v: { h: [1, 2], k: [1, 5] }, let: { m: "k*10" }, unit: "minutes",
          steps: [["{h} h = {h} × 60 = {s1} minutes", "h*60"], ["Avec les {m} minutes : {s1} + {m} = {s2}", "s1+m"], ["Avec le repas : {s2} + 25 = {s3}", "s2+25"]] } }),
      M({ id: "mega-cp-retenue", icon: "🧮", title: "L'addition posée avec retenue", from: "CE1",
        animal: { id: "zebre", e: "🦓", name: "Zébulon le zèbre", hello: "Salut ! Je suis Zébulon le zèbre. Mes rayures sont bien alignées, comme les chiffres d'une addition posée !" },
        lesson: [
          ["On pose l'addition", "Pour calculer 38 + 47, on écrit les nombres l'un sous l'autre : les unités sous les unités, les dizaines sous les dizaines.", col(38, 47)],
          ["La retenue", "On commence par les unités : 8 + 7 = 15. On écrit 5, et on retient 1 dizaine, qu'on note en haut de la colonne des dizaines.", col(38, 47, " 1 ")],
          ["Les dizaines", "Puis les dizaines : 3 + 4, plus la retenue 1, ça fait 8. Le résultat est 85. N'oublie jamais la retenue !", big("3 + 4 + <b>1</b> = 8 → 38 + 47 = 85")]
        ],
        practice: [
          () => { let a, b; do { a = ri(15, 58); b = ri(15, 39); } while (a % 10 + b % 10 < 10); const u = a % 10 + b % 10;
            return Q(a + " + " + b + " = ?", a + b, [a + b - 10, a + b + 10, a + b + 1], "Les unités d'abord : " + (a % 10) + " + " + (b % 10) + " = " + u + ". On écrit " + (u % 10) + " et on retient 1. Puis les dizaines, sans oublier la retenue !", col(a, b)); },
          () => { const mk = (carry) => { let a, b; do { a = ri(12, 68); b = ri(11, 29); } while ((a % 10 + b % 10 >= 10) !== carry); return a + " + " + b; };
            const yes = mk(true); return Q("Dans quelle addition y a-t-il une retenue ?", yes, [mk(false), mk(false), mk(false)], "Il y a une retenue quand les unités ensemble font 10 ou plus."); },
          () => { let a, b; do { a = ri(105, 450); b = ri(105, 450); } while (a % 10 + b % 10 < 10 || (a % 100) + (b % 100) >= 100);
            return Q(a + " + " + b + " = ?", a + b, [a + b - 10, a + b + 10, a + b - 100], "Même chose avec 3 chiffres : unités, puis dizaines (avec la retenue), puis centaines.", col(a, b)); }
        ],
        problem: { text: "Zébulon le zèbre a {a} rayures noires et {b} rayures blanches. Son cousin Zorro a {c} rayures de plus que lui. Combien de rayures a Zorro ?",
          v: { a: [16, 39], b: [15, 38], c: [17, 29] }, check: "(a%10+b%10)>=10 && (s1%10+c%10)>=10", unit: "rayures",
          steps: [["Les rayures de Zébulon : {a} + {b} = {s1}", "a+b"], ["Celles de Zorro : {s1} + {c} = {s2}", "s1+c"]] } }),
      M({ id: "mega-cp-metre", icon: "📏", title: "Le mètre et le centimètre", from: "CE1",
        animal: { id: "flamant", e: "🦩", name: "Flora le flamant rose", hello: "Bonjour bonjour ! Je suis Flora le flamant rose. Je tiens sur une patte et je mesure plus d'un mètre !" },
        lesson: [
          ["Le centimètre", "Sur la règle, l'écart entre deux grands traits, c'est un centimètre : 1 cm. C'est à peu près la largeur de ton doigt.", ruler()],
          ["Le mètre", "Un mètre, c'est 100 centimètres. C'est à peu près un grand pas d'adulte, ou la hauteur d'une guitare.", big("1 m = 100 cm")],
          ["Mètres et centimètres ensemble", "1 mètre et 20 centimètres, c'est 100 + 20 = 120 centimètres. On transforme les mètres en centimètres, puis on ajoute.", big("1 m 20 cm = 100 cm + 20 cm = 120 cm")]
        ],
        practice: [
          () => { const x = ri(5, 95); return Q("1 m et " + x + " cm, c'est combien de centimètres ?", 100 + x, [10 + x, 1 + x, 1000 + x], "1 mètre = 100 centimètres. Ajoute ensuite les centimètres en plus."); },
          () => Q("Quel objet mesure environ 1 mètre ?", pick(["une guitare", "un grand pas d'adulte", "un vélo d'enfant"]), pickN(["une gomme", "un crayon", "un immeuble", "une fourmi", "un timbre", "une cuillère"], 3),
            "1 mètre = 100 centimètres : c'est à peu près 5 crayons mis bout à bout. Imagine-les à côté de chaque objet !"),
          () => { const vals = new Set(); while (vals.size < 4) vals.add(ri(6, 15) * 10 + pick([0, 5])); const lab = (v) => (v >= 100 && Math.random() < 0.6 ? "1 m" + (v > 100 ? " " + (v - 100) + " cm" : "") : v + " cm");
            const arr = [...vals].map((v) => [lab(v), v]), top = arr.reduce((a, b) => (b[1] > a[1] ? b : a));
            return Q("Lequel est le plus long ?", top[0], arr.filter((x) => x !== top).map((x) => x[0]), "Écris tout en centimètres : 1 m = 100 cm."); }
        ],
        problem: { text: "Flora le flamant rose mesure 1 m et {a} cm. Son bébé mesure {b} cm de moins qu'elle. S'ils montent l'un sur l'autre, combien mesurent-ils à eux deux ?",
          v: { a: [10, 40], b: [30, 60] }, unit: "cm",
          steps: [["Flora en centimètres : 100 + {a} = {s1}", "100+a"], ["Le bébé : {s1} − {b} = {s2}", "s1-b"], ["Les deux ensemble : {s1} + {s2} = {s3}", "s1+s2"]] } })
    ],
    ce2: [
      M({ id: "mega-ce2-decimaux", icon: "🔟", title: "Les nombres à virgule", from: "CM1",
        animal: { id: "dauphin", e: "🐬", name: "Dino le dauphin", water: true, hello: "Hiii hiii ! Je suis Dino le dauphin. Je nage à deux virgule cinq kilomètres à l'heure… non, beaucoup plus vite !" },
        lesson: [
          ["Entre deux nombres entiers", "Entre 2 et 3, il y a d'autres nombres ! On coupe une unité en 10 parts égales : chaque part est un dixième.", bar10(5) + big("1 unité = 10 dixièmes")],
          ["La virgule", "2,5 se lit « deux virgule cinq » : 2 unités et 5 dixièmes. À gauche de la virgule, les unités ; à droite, les dixièmes.", big("2,5 = 2 unités + 5 dixièmes")],
          ["Deux moitiés font un", "0,5 c'est cinq dixièmes, la moitié d'une unité. Donc 0,5 + 0,5 = 1. Et 1,5 + 1,5 = 3 !", bar10(5) + bar10(5) + big("0,5 + 0,5 = 1")]
        ],
        practice: [
          () => { const u = ri(1, 9); let d; do { d = ri(1, 9); } while (d === u); return Q(u + " unités et " + d + " dixièmes, c'est…", u + "," + d, [d + "," + u, "" + u + d, u + ",0" + d], "Les unités avant la virgule, les dixièmes juste après.", bar10(d)); },
          () => { const u = ri(1, 8), t = pickN([1, 2, 3, 4, 5, 6, 7, 8, 9], 3).sort(), lo = ri(1, t[2] - 1), arr = t.map((x) => u + x / 10).concat([u + (lo * 10 + ri(1, 9)) / 100]);
            const top = Math.max(...arr); return Q("Lequel est le plus grand ?", dec(top), arr.filter((x) => x !== top).map(dec), "Compare d'abord les unités, puis le premier chiffre après la virgule (les dixièmes). 2,5 est plus grand que 2,45 !"); },
          () => { const a = ri(1, 6), b = ri(1, 6); return Q(a + ",5 + " + b + ",5 = ?", a + b + 1, [(a + b) + ",10", (a + b) + ",5", (a + b + 1) + ",5"], "Deux moitiés font une unité : 0,5 + 0,5 = 1. Ajoute ensuite les unités."); }
        ],
        problem: { text: "Dino le dauphin nage {a},5 km le matin et {b},5 km l'après-midi. Il fait pareil pendant {d} jours. Combien de kilomètres nage-t-il en tout ?",
          v: { a: [1, 4], b: [1, 3], d: [3, 6] }, unit: "km",
          steps: [["Les deux moitiés : 0,5 + 0,5 = {s1}", "1"], ["Une journée : {a} + {b} + {s1} = {s2} km", "a+b+s1"], ["{d} jours : {s2} × {d} = {s3}", "s2*d"]] } }),
      M({ id: "mega-ce2-grands", icon: "🌌", title: "Les grands nombres", from: "CM1",
        animal: { id: "baleine", e: "🐋", name: "Bubulle la baleine", water: true, hello: "Bloup bloup ! Je suis Bubulle la baleine. Je pèse cent cinquante mille kilos, mais je suis très douce !" },
        lesson: [
          ["Après 9 999", "Après 9 999, il y a 10 000 : dix mille. Puis on continue jusqu'à 999 999 !", big("9 999 + 1 = 10 000")],
          ["Les classes", "On groupe les chiffres par trois : la classe des mille à gauche, la classe des unités à droite. 345 678 se lit : trois cent quarante-cinq mille six cent soixante-dix-huit.", big('<span class="mg-cls">345</span> <span class="mg-cls u">678</span><br><small>mille · unités</small>')],
          ["Le million", "Mille fois mille, c'est un million : 1 000 000. Il y a six zéros ! Les baleines, les étoiles et les grains de sable se comptent en millions.", big("1 000 000 = un million")]
        ],
        practice: [
          () => { let t; do { t = ri(101, 999); } while (t % 100 === 0 || t % 100 === 80); const r = ri(11, 99), n = t * 1000 + r;
            return Q("Écris en chiffres : « " + frWords(t) + " mille " + frWords(r) + " »", N(n), [N(t * 100 + r), N(t * 1000 + r * 10), N((t + 1) * 1000 + r)], "Écris d'abord la classe des mille (3 chiffres), puis la classe des unités avec 3 chiffres : n'oublie pas les zéros !"); },
          () => { const arr = [ri(100, 120) * 1000 + ri(0, 999), ri(95, 99) * 1000 + ri(0, 999), ri(121, 299) * 1000 + ri(0, 999), ri(10, 99) * 10000 + ri(0, 9999)];
            const top = Math.max(...arr); return Q("Lequel est le plus grand ?", N(top), arr.filter((x) => x !== top).map(N), "Le nombre qui a le plus de chiffres est le plus grand. Sinon, compare chiffre par chiffre en partant de la gauche."); },
          () => { const a = ri(120, 480), b = ri(110, 490); return Q(N(a * 1000) + " + " + N(b * 1000) + " = ?", N((a + b) * 1000), [N((a + b) * 100), N((a + b - 10) * 1000), N((a + b + 100) * 1000)],
            "Calcule avec les milliers comme avec des unités : " + a + " mille + " + b + " mille = combien de mille ?"); }
        ],
        problem: { text: "Le parc aquatique a reçu {c} visiteurs en juin, {a} en juillet et {b} en août. Il espère 100 000 visiteurs pour tout l'été. Combien en manque-t-il encore pour septembre ?",
          v: { a: [21000, 39999], b: [22000, 35000], c: [8000, 19999] }, check: "s2<100000", unit: "visiteurs",
          steps: [["Juin et juillet : {c} + {a} = {s1}", "c+a"], ["Avec août : {s1} + {b} = {s2}", "s1+b"], ["Ce qu'il manque : 100 000 − {s2} = {s3}", "100000-s2"]] } }),
      M({ id: "mega-ce2-aire", icon: "🟩", title: "L'aire des figures", from: "CM1",
        animal: { id: "herisson", e: "🦔", name: "Piquant le hérisson", hello: "Bonjour ! Je suis Piquant le hérisson. Mon jardin a une aire de vingt-quatre mètres carrés, et je le connais par cœur !" },
        lesson: [
          ["L'aire, c'est l'intérieur", "L'aire, c'est la place qu'il y a à l'intérieur d'une figure. On peut la mesurer en comptant des carreaux.", grid(4, 3) + big("12 carreaux")],
          ["Le rectangle", "Pour un rectangle, on compte les carreaux d'une ligne, puis on multiplie par le nombre de lignes : 4 × 3 = 12. Un carreau de 1 cm de côté s'appelle un centimètre carré : 1 cm².", big("aire = longueur × largeur = 4 × 3 = 12 cm²")],
          ["Attention au piège", "Le périmètre fait le tour de la figure, l'aire remplit l'intérieur. Pour ce rectangle : périmètre 14 cm, aire 12 cm². Ce n'est pas pareil !", grid(4, 3) + big("tour : 14 cm · intérieur : 12 cm²")]
        ],
        practice: [
          () => { const L = ri(3, 7), l = ri(2, 5); return Q("Quelle est l'aire de ce rectangle, en carreaux ?", L * l, [2 * (L + l), L + l, L * l + L], "Compte les carreaux d'une ligne, puis le nombre de lignes, et multiplie.", grid(L, l)); },
          () => { const L = ri(4, 9), l = ri(2, 6); return Q("Un rectangle mesure " + L + " cm sur " + l + " cm. Quelle est son aire ?", L * l + " cm²", [2 * (L + l) + " cm²", L + l + " cm²", L * l + l + " cm²"], "Aire = longueur × largeur. Le tour, c'est le périmètre, pas l'aire !"); },
          () => { const set = new Map(); while (set.size < 4) { const a = ri(1, 7), b = ri(2, 9), k = a * b; if (![...set.values()].includes(k)) set.set(a + " × " + b, k); }
            const arr = [...set], top = arr.reduce((x, y) => (y[1] > x[1] ? y : x)); return Q("Quel rectangle a la plus grande aire ? (longueur × largeur, en cm)", top[0], arr.filter((x) => x !== top).map((x) => x[0]), "Calcule l'aire de chacun : longueur × largeur."); }
        ],
        problem: { text: "Le jardin de Piquant est un rectangle de {L} m sur {l} m. Il construit sa maison sur un carré de {c} m de côté, et il plante des fraises partout ailleurs. Quelle est l'aire du champ de fraises ?",
          v: { L: [6, 12], l: [4, 9], c: [2, 3] }, check: "c<l", unit: "m²",
          steps: [["L'aire du jardin : {L} × {l} = {s1}", "L*l"], ["L'aire de la maison : {c} × {c} = {s2}", "c*c"], ["Les fraises : {s1} − {s2} = {s3}", "s1-s2"]] } }),
      M({ id: "mega-ce2-multiples", icon: "🔢", title: "Multiples et diviseurs", from: "CM1",
        animal: { id: "perroquet", e: "🦜", name: "Coco le perroquet", hello: "Coco ! Coco ! Je suis Coco le perroquet. Je répète la table de trois : trois, six, neuf, douze, coco !" },
        lesson: [
          ["Un multiple", "24 est un multiple de 6, car 24 est dans la table de 6 : 6 × 4 = 24. On dit aussi que 6 est un diviseur de 24.", big("6 × 4 = 24 → 24 est un multiple de 6")],
          ["Les astuces 2, 5 et 10", "Un multiple de 2 finit par 0, 2, 4, 6 ou 8. Un multiple de 5 finit par 0 ou 5. Un multiple de 10 finit par 0.", big("2 → 0 2 4 6 8 · 5 → 0 5 · 10 → 0")],
          ["L'astuce magique de 3", "Pour savoir si un nombre est un multiple de 3, on additionne ses chiffres. 51 : 5 + 1 = 6, et 6 est dans la table de 3. Donc 51 est un multiple de 3 !", big("51 → 5 + 1 = 6 ✔")]
        ],
        practice: [
          () => { const k = pick([2, 5, 10, 3, 4, 6]), ans = k * ri(3, 12), bad = []; while (bad.length < 3) { const x = ri(11, 99); if (x % k && !bad.includes(x)) bad.push(x); }
            return Q("Lequel est un multiple de " + k + " ?", ans, bad, { 2: "Un multiple de 2 finit par 0, 2, 4, 6 ou 8.", 5: "Un multiple de 5 finit par 0 ou 5.", 10: "Un multiple de 10 finit par 0.", 3: "Additionne les chiffres : le total doit être dans la table de 3." }[k] || "Cherche dans la table de " + k + "."); },
          () => { const k = pick([3, 4, 6, 7, 9]), n = Math.random() < 0.5 ? k * ri(4, 11) : k * ri(4, 11) + ri(1, k - 1);
            return Q(n + " est-il un multiple de " + k + " ?", n % k ? "Non" : "Oui", [n % k ? "Oui" : "Non"], "Récite la table de " + k + " : est-ce qu'on tombe pile sur " + n + " ?"); },
          () => { const ans = 10 * ri(2, 9), bad = [5 * (2 * ri(2, 9) + 1), 2 * (5 * ri(1, 9) + ri(1, 4)), 10 * ri(1, 9) + pick([3, 7, 9])]; return Q("Quel nombre est à la fois un multiple de 2 ET de 5 ?", ans, bad, "Multiple de 2 et de 5 en même temps : il doit finir par 0 !"); }
        ],
        problem: { text: "Coco le perroquet a {n} graines. Il fait des tas de {k} graines, le plus de tas possible. Il mange les graines qui ne rentrent dans aucun tas, puis il donne 2 tas à son frère. Combien de graines lui reste-t-il ?",
          v: { k: [6, 9], q: [4, 9], r: [1, 5] }, let: { n: "k*q+r" }, check: "r<k", unit: "graines",
          steps: [["Le plus grand multiple de {k} sous {n} : {k} × {q} = {s1}", "k*q"], ["Les graines mangées : {n} − {s1} = {s2}", "n-s1"], ["Il garde {q} − 2 tas : ({q} − 2) × {k} = {s3}", "(q-2)*k"]] } }),
      M({ id: "mega-ce2-propor", icon: "🍯", title: "La proportionnalité", from: "CM1",
        animal: { id: "ours", e: "🐻", name: "Nounours le gourmand", hello: "Grrr… de joie ! Je suis Nounours. Pour deux pots de miel, il me faut quatre cuillères. Pour dix pots… miam, je fais le calcul !" },
        lesson: [
          ["Deux fois plus", "Pour 2 gâteaux, il faut 3 œufs. Pour 4 gâteaux, il y a deux fois plus de gâteaux, donc il faut deux fois plus d'œufs : 6 œufs !", ptable(["Gâteaux", "Œufs"], [[2, 3], [4, 6]])],
          ["On multiplie pareil", "Si on multiplie le nombre de gâteaux par 3, on multiplie le nombre d'œufs par 3 aussi. 6 gâteaux : 9 œufs.", ptable(["Gâteaux", "Œufs"], [[2, 3], ["× 3 → 6", "× 3 → 9"]])],
          ["Passer par 1", "Si 4 cahiers coûtent 12 euros, 1 cahier coûte 12 ÷ 4 = 3 euros. Alors 7 cahiers coûtent 7 × 3 = 21 euros !", big("4 → 12 € · 1 → 3 € · 7 → 21 €")]
        ],
        practice: [
          () => { const a = ri(2, 4), b = ri(3, 7), k = ri(2, 4); return Q("Pour " + a + " gâteaux, il faut " + b + " œufs. Pour " + a * k + " gâteaux, il faut…", b * k, [b + a * k - a, b * k + k, b * (k + 1)],
            "Il y a " + k + " fois plus de gâteaux, donc il faut " + k + " fois plus d'œufs.", ptable(["Gâteaux", "Œufs"], [[a, b], [a * k, "?"]])); },
          () => { const n = ri(3, 6), u = ri(2, 6); return Q(n + " cahiers coûtent " + n * u + " €. Combien coûte 1 cahier ?", u + " €", [u + 1 + " €", n * u - n + " €", n + " €", u * 2 + " €", u + 2 + " €", u + 3 + " €"], "Partage le prix en " + n + " parts égales."); },
          () => { const a = ri(2, 4), b = ri(2, 5); return Q("Pour " + a + " crêpes : " + b + " œufs. Pour " + 2 * a + " crêpes : " + 2 * b + " œufs. Pour " + 3 * a + " crêpes ?", 3 * b, [2 * b + 1, 3 * b + a, 4 * b],
            3 * a + " crêpes, c'est " + a + " crêpes + " + 2 * a + " crêpes. Additionne les œufs de la même façon !", ptable(["Crêpes", "Œufs"], [[a, b], [2 * a, 2 * b], [3 * a, "?"]])); }
        ],
        problem: { text: "Pour faire {a} pots de confiture, il faut {b} kg de fruits. Nounours veut faire {c} pots. Il a déjà cueilli {d} kg de fruits. Combien de kilos doit-il encore cueillir ?",
          v: { a: [2, 4], u: [2, 5], c: [6, 12], d: [3, 10] }, let: { b: "a*u" }, check: "d<s2 && c!=a", unit: "kg",
          steps: [["Pour 1 pot : {b} ÷ {a} = {s1} kg", "b/a"], ["Pour {c} pots : {s1} × {c} = {s2} kg", "s1*c"], ["Il doit encore cueillir : {s2} − {d} = {s3}", "s2-d"]] } }),
      M({ id: "mega-ce2-division", icon: "➗", title: "La division posée", from: "CM1",
        animal: { id: "chameau", e: "🐫", name: "Caramel le chameau", hello: "Salam ! Je suis Caramel le chameau. Je partage mes dattes équitablement, même dans le désert !" },
        lesson: [
          ["On pose la division", "Pour calculer 84 ÷ 4, on pose la division : le nombre à partager à gauche, le diviseur à droite, et le résultat en dessous.", divLay(84, 4, "?")],
          ["Les dizaines d'abord", "Combien de fois 4 dans 8 dizaines ? 2 fois. On écrit 2 au quotient. Puis les unités : combien de fois 4 dans 4 ? 1 fois. Résultat : 21.", divLay(84, 4, 21)],
          ["On vérifie", "Pour vérifier une division, on fait une multiplication : 21 × 4 = 84. C'est juste ! La division et la multiplication sont amies.", big("21 × 4 = 84 ✔")]
        ],
        practice: [
          () => { const k = ri(2, 5), q = ri(12, 39), n = k * q; return Q(n + " ÷ " + k + " = ?", q, [q + 10, q - 1, q + 1, q - 10],
            "Combien de fois " + k + " dans les dizaines de " + n + " ? Puis continue avec ce qui reste. Vérifie : ta réponse × " + k + " doit donner " + n + ".", divLay(n, k, "?")); },
          () => { const k = ri(3, 6), q = ri(11, 25), n = k * q; return Q("Quel calcul permet de vérifier " + n + " ÷ " + k + " = " + q + " ?", q + " × " + k, [q + " + " + k, n + " × " + k, n + " − " + q],
            "On vérifie une division avec l'opération amie : on remultiplie !"); },
          () => { const k = ri(3, 7), q = ri(4, 9), r = ri(1, k - 1), n = k * q + r; return Q(n + " ÷ " + k + " : combien reste-t-il ?", r, [q, r + 1, k, 0],
            "Cherche le plus grand nombre de la table de " + k + " qui ne dépasse pas " + n + ", puis calcule l'écart."); }
        ],
        problem: { text: "Caramel le chameau transporte {n} dattes. Il les range dans {k} sacs, autant dans chaque sac. Chaque sac est ensuite partagé entre 2 enfants. Chaque enfant mange 5 dattes. Combien de dattes reste-t-il à chaque enfant ?",
          v: { k: [3, 6], q: [8, 19] }, let: { n: "k*q*2" }, unit: "dattes",
          steps: [["Un sac : {n} ÷ {k} = {s1} dattes", "n/k"], ["Un enfant : {s1} ÷ 2 = {s2}", "s1/2"], ["Après en avoir mangé 5 : {s2} − 5 = {s3}", "s2-5"]] } })
    ]
  };
  /* ---------- 6 méga défis de plus (et 6 nouveaux animaux) ---------- */
  const frac = (k, n) => '<div class="mg-frac" style="--n:' + n + '">' + Array.from({ length: n }, (_, i) => '<i class="' + (i < k ? "on" : "") + '"></i>').join("") + "</div>";
  MEGAS.cp.push(
    M({ id: "mega-cp-pairs", icon: "🧦", title: "Pair ou impair ?", from: "CE1",
      animal: { id: "manchot", e: "🐧", name: "Pingo le manchot", water: true, hello: "Coin coin ! Euh non… Je suis Pingo le manchot ! Je glisse sur le ventre et je compte tout par paires !" },
      lesson: [
        ["Les nombres pairs", "Un nombre est pair quand on peut faire des paires sans qu'il reste personne. 8 chaussettes, c'est 4 paires : 8 est pair !", '<div class="mg-emo">🧦🧦 🧦🧦 🧦🧦 🧦🧦</div>' + big("8 = 4 paires → pair")],
        ["Les nombres impairs", "Avec 7 chaussettes, on fait 3 paires et il en reste une toute seule. 7 est impair.", '<div class="mg-emo">🧦🧦 🧦🧦 🧦🧦 🧦</div>' + big("7 = 3 paires + 1 → impair")],
        ["L'astuce du dernier chiffre", "Pour les grands nombres, on regarde seulement le chiffre des unités. S'il est 0, 2, 4, 6 ou 8, le nombre est pair. Sinon, il est impair. 58 est pair, 73 est impair.", big("pair : 0 2 4 6 8 · impair : 1 3 5 7 9")]
      ],
      practice: [
        () => { const n = ri(4, 99); return Q("Le nombre " + n + " est-il pair ?", n % 2 ? "Non" : "Oui", [n % 2 ? "Oui" : "Non"], "Regarde le chiffre des unités : est-ce 0, 2, 4, 6 ou 8 ?", n < 13 ? emo("🧦", n) : ""); },
        () => { const odd = 2 * ri(5, 49) + 1, ev = []; while (ev.length < 3) { const x = 2 * ri(5, 49); if (!ev.includes(x)) ev.push(x); } return Q("Lequel est impair ?", odd, ev, "Un nombre impair finit par 1, 3, 5, 7 ou 9."); },
        () => { const n = ri(10, 90); return Q("Quel est le nombre pair juste après " + n + " ?", n % 2 ? n + 1 : n + 2, [n + 1, n + 3, n - 1, n], "Les nombres pairs vont de 2 en 2 : 10, 12, 14… Lequel vient juste après " + n + " ?"); }
      ],
      problem: { text: "Pingo le manchot a pêché {n} poissons. Il les range par paires. Il donne {d} paires à ses copains. Combien de poissons lui reste-t-il ?",
        v: { k: [8, 20], d: [2, 6] }, let: { n: "k*2" }, check: "d<k", unit: "poissons",
        steps: [["Les paires : {n} ÷ 2 = {s1} paires", "n/2"], ["Après le cadeau : {s1} − {d} = {s2} paires", "s1-d"], ["En poissons : {s2} paires × 2 = {s3}", "s2*2"]] } }),
    M({ id: "mega-cp-soustraction", icon: "➖", title: "La soustraction posée", from: "CE1",
      animal: { id: "koala", e: "🐨", name: "Kaïa la koala", hello: "Mmh… bonjour… Je suis Kaïa la koala. Je fais des câlins aux arbres… et des soustractions entre deux siestes !" },
      lesson: [
        ["On pose la soustraction", "Pour calculer 64 − 27, on écrit les nombres l'un sous l'autre, unités sous unités. On commence toujours par les unités.", big("64 − 27 = ?")],
        ["Casser une dizaine", "4 − 7, c'est impossible ! Alors on casse une dizaine de 64 : il reste 5 dizaines, et les unités deviennent 14. 14 − 7 = 7.", big("6 dizaines 4 → 5 dizaines <b>14</b><br>14 − 7 = 7")],
        ["Les dizaines", "Puis les dizaines : 5 − 2 = 3. Le résultat est 37. On vérifie avec une addition : 37 + 27 = 64. C'est juste !", big("64 − 27 = 37 ✔ (37 + 27 = 64)")]
      ],
      practice: [
        () => { let a, b; do { a = ri(31, 95); b = ri(12, a - 10); } while (a % 10 >= b % 10); return Q(a + " − " + b + " = ?", a - b, [a - b + 10, a - b - 10, Math.abs(a % 10 - b % 10) + 10 * (Math.floor(a / 10) - Math.floor(b / 10))],
          "Les unités d'abord : " + (a % 10) + " − " + (b % 10) + ", c'est impossible. Casse une dizaine : " + (a % 10 + 10) + " − " + (b % 10) + ". Puis les dizaines, avec une dizaine en moins !"); },
        () => { const mk = (borrow) => { let a, b; do { a = ri(30, 98); b = ri(11, a - 5); } while ((a % 10 < b % 10) !== borrow); return a + " − " + b; };
          return Q("Dans quelle soustraction faut-il casser une dizaine ?", mk(true), [mk(false), mk(false), mk(false)], "On casse une dizaine quand le chiffre des unités du haut est plus petit que celui du bas."); },
        () => { const a = ri(25, 90), b = ri(11, a - 5); return Q("Quelle addition permet de vérifier " + a + " − " + b + " = " + (a - b) + " ?", (a - b) + " + " + b, [a + " + " + b, (a - b) + " + " + a, a + " − " + (a - b)], "Le résultat plus le nombre enlevé doit redonner le nombre du départ."); }
      ],
      problem: { text: "Kaïa la koala a {a} feuilles d'eucalyptus. Elle en mange {b} le matin et {c} l'après-midi. Combien de feuilles lui reste-t-il ?",
        v: { a: [62, 98], b: [15, 29], c: [13, 28] }, check: "a%10<b%10 && s1%10<c%10 && s2>5", unit: "feuilles",
        steps: [["Après le matin : {a} − {b} = {s1}", "a-b"], ["Après l'après-midi : {s1} − {c} = {s2}", "s1-c"]] } }),
    M({ id: "mega-cp-tables", icon: "🔟", title: "Les tables de 2, 5 et 10", from: "CE1",
      animal: { id: "ecureuil", e: "🐿️", name: "Noisette l'écureuil", hello: "Tchik tchik ! Je suis Noisette l'écureuil ! Je cache mes noisettes par 2, par 5 et par 10… et après j'oublie où !" },
      lesson: [
        ["La table de 2", "La table de 2, ce sont les doubles : 2, 4, 6, 8, 10… On avance de 2 en 2. 3 × 2, c'est le double de 3 : 6.", big("2 · 4 · 6 · 8 · 10 · 12 · 14 · 16 · 18 · 20")],
        ["La table de 5", "La table de 5, c'est comme compter les doigts des mains : 5, 10, 15, 20… Les résultats finissent toujours par 0 ou par 5 !", '<div class="mg-emo">🖐️🖐️🖐️</div>' + big("3 × 5 = 15")],
        ["La table de 10", "La table de 10, c'est la plus facile : on ajoute un zéro ! 4 × 10 = 40, 7 × 10 = 70.", big("4 × 10 = 4<b>0</b> · 7 × 10 = 7<b>0</b>")]
      ],
      practice: [
        () => { const k = pick([2, 5, 10]), n = ri(2, 10); return Q(n + " × " + k + " = ?", n * k, [n + k, n * k + k, n * k - k, n * (k === 10 ? 100 : k + 1)], { 2: "Fois 2, c'est le double : " + n + " + " + n + ".", 5: "Compte de 5 en 5, " + n + " fois : 5, 10, 15…", 10: "Fois 10 : on ajoute un zéro à droite." }[k]); },
        () => { const n = ri(2, 9); return Q("Combien de doigts sur " + n + " mains ?", n * 5, [n * 10, n + 5, n * 5 + 5], "Chaque main a 5 doigts. Compte de 5 en 5 : 5, 10, 15…", emo("🖐️", n)); },
        () => { const n = ri(2, 9); return Q(n + " paquets de 10 noisettes, ça fait…", n * 10, [n + 10, n * 100, n * 10 + 1], "Chaque paquet a 10 noisettes : " + n + " dizaines."); }
      ],
      problem: { text: "Noisette cache {a} noisettes dans chacun de ses {b} trous. Elle a aussi {c} paquets de 10 noisettes dans son arbre. Combien de noisettes a-t-elle en tout ?",
        v: { a: [2, 5], b: [3, 9], c: [2, 6] }, check: "a==2||a==5", unit: "noisettes",
        steps: [["Dans les trous : {a} × {b} = {s1}", "a*b"], ["Dans l'arbre : {c} × 10 = {s2}", "c*10"], ["En tout : {s1} + {s2} = {s3}", "s1+s2"]] } })
  );
  MEGAS.ce2.push(
    M({ id: "mega-ce2-fractions", icon: "🍕", title: "Les fractions", from: "CM1",
      animal: { id: "pieuvre", e: "🐙", name: "Octave la pieuvre", water: true, hello: "Blop ! Je suis Octave la pieuvre ! Avec mes huit bras, je partage les pizzas en parts égales plus vite que tout le monde !" },
      lesson: [
        ["Une part d'un tout", "On coupe une pizza en 4 parts égales. Une part, c'est un quart : on l'écrit 1/4. Le nombre du bas dit en combien de parts on a coupé.", frac(1, 4) + big("1/4 = un quart")],
        ["Plusieurs parts", "Si on prend 3 parts sur 4, c'est trois quarts : 3/4. Le nombre du haut dit combien de parts on prend.", frac(3, 4) + big("3/4 = trois quarts")],
        ["La fraction d'un nombre", "Un quart de 20 bonbons : on partage 20 en 4, ça fait 5. Trois quarts de 20, c'est 3 fois 5 : 15 bonbons !", big("1/4 de 20 = 20 ÷ 4 = 5<br>3/4 de 20 = 3 × 5 = 15")]
      ],
      practice: [
        () => { const n = pick([3, 4, 5, 6, 8]), k = ri(1, n - 1); return Q("Quelle fraction de la barre est coloriée ?", k + "/" + n, [n + "/" + k, k + "/" + (n - k), (n - k) + "/" + n, (k + 1) + "/" + n], "Compte toutes les parts (en bas), puis les parts coloriées (en haut).", frac(k, n)); },
        () => { const d = pick([2, 3, 4, 5, 10]), q = ri(2, 9), n = d * q; return Q("1/" + d + " de " + n + ", c'est…", q, [n - d, n * d, q + 1, d], "Pour prendre 1/" + d + ", on partage " + n + " en " + d + " parts égales."); },
        () => { const ds = pickN([2, 3, 4, 5, 8, 10], 4), top = Math.min(...ds); return Q("Quelle fraction est la plus grande ?", "1/" + top, ds.filter((x) => x !== top).map((x) => "1/" + x), "Plus on coupe en beaucoup de parts, plus chaque part est petite !"); }
      ],
      problem: { text: "Octave la pieuvre a attrapé {n} crabes. Elle en donne le quart à son frère et la moitié à sa sœur. Combien de crabes lui reste-t-il ?",
        v: { k: [3, 12] }, let: { n: "k*4" }, unit: "crabes",
        steps: [["Le quart de {n} : {n} ÷ 4 = {s1}", "n/4"], ["La moitié de {n} : {n} ÷ 2 = {s2}", "n/2"], ["Il reste : {n} − {s1} − {s2} = {s3}", "n-s1-s2"]] } }),
    M({ id: "mega-ce2-km", icon: "🏃", title: "Kilomètres et mètres", from: "CM1",
      animal: { id: "guepard", e: "🐆", name: "Flash le guépard", hello: "Zoum ! Tu m'as vu passer ? Je suis Flash le guépard, l'animal le plus rapide de la Terre !" },
      lesson: [
        ["Le kilomètre", "Pour les grandes distances, on utilise le kilomètre : 1 km = 1 000 mètres. C'est à peu près 15 minutes de marche.", big("1 km = 1 000 m")],
        ["Convertir", "2 km et 300 m, c'est 2 000 m + 300 m = 2 300 m. On transforme les kilomètres en mètres, puis on ajoute.", big("2 km 300 m = 2 000 + 300 = 2 300 m")],
        ["Et les petites longueurs", "1 mètre = 100 centimètres = 1 000 millimètres. Le millimètre, c'est le plus petit trait de ta règle !", big("1 m = 100 cm = 1 000 mm")]
      ],
      practice: [
        () => { const a = ri(1, 9), b = ri(1, 9) * 100 + pick([0, 50]); return Q(a + " km et " + b + " m, c'est…", N(a * 1000 + b) + " m", [N(a * 100 + b) + " m", N(a * 1000 + b * 10) + " m", N(a + b) + " m"], "1 km = 1 000 m. Transforme les kilomètres en mètres, puis ajoute les " + b + " m."); },
        () => { const k = ri(2, 9); return Q(N(k * 1000) + " m, c'est combien de kilomètres ?", k + " km", [k * 10 + " km", k * 100 + " km", k * 1000 + " km"], "Dans 1 km, il y a 1 000 m. Combien de fois 1 000 dans " + N(k * 1000) + " ?"); },
        () => { const vals = new Set(); while (vals.size < 4) vals.add(ri(8, 35) * 100); const lab = (v) => (v % 1000 === 0 ? v / 1000 + " km" : v > 1000 && Math.random() < 0.5 ? Math.floor(v / 1000) + " km " + (v % 1000) + " m" : N(v) + " m");
          const arr = [...vals].map((v) => [lab(v), v]), top = arr.reduce((a, b) => (b[1] > a[1] ? b : a)); return Q("Quelle distance est la plus longue ?", top[0], arr.filter((x) => x !== top).map((x) => x[0]), "Écris tout en mètres : 1 km = 1 000 m."); }
      ],
      problem: { text: "Flash le guépard court {a} km et {b} m le matin, puis {c} m l'après-midi. Combien de mètres a-t-il couru en tout ?",
        v: { a: [1, 4], k: [1, 9], c: [350, 900] }, let: { b: "k*100" }, unit: "m",
        steps: [["{a} km = {s1} m", "a*1000"], ["Le matin : {s1} + {b} = {s2} m", "s1+b"], ["Avec l'après-midi : {s2} + {c} = {s3}", "s2+c"]] } }),
    M({ id: "mega-ce2-fois10", icon: "🚀", title: "Multiplier par 10, 100, 1 000", from: "CM1",
      animal: { id: "elephant", e: "🐘", name: "Éléonore l'éléphante", hello: "Pouuuu ! Je suis Éléonore l'éléphante. Je bois cent litres d'eau par jour… et je n'oublie jamais une multiplication !" },
      lesson: [
        ["Fois 10", "Quand on multiplie par 10, chaque chiffre glisse d'un rang vers la gauche : les unités deviennent des dizaines. On écrit un zéro à droite. 45 × 10 = 450.", big("45 × 10 = 45<b>0</b>")],
        ["Fois 100 et fois 1 000", "Fois 100, on glisse de deux rangs : deux zéros. Fois 1 000 : trois zéros ! 23 × 100 = 2 300 et 7 × 1 000 = 7 000.", big("23 × 100 = 2 3<b>00</b> · 7 × 1 000 = 7 <b>000</b>")],
        ["L'astuce de 20 et 300", "Pour 6 × 20, on fait 6 × 2 = 12, puis fois 10 : 120. Pour 4 × 300 : 4 × 3 = 12, puis fois 100 : 1 200.", big("6 × 20 = 6 × 2 × 10 = 120")]
      ],
      practice: [
        () => { const k = pick([10, 100, 1000]), n = ri(3, k === 1000 ? 99 : 450); return Q(n + " × " + N(k) + " = ?", N(n * k), [N(n * k / 10), N(n * k * 10), N(n + k)], "Fois " + N(k) + " : " + (k === 10 ? "un zéro" : k === 100 ? "deux zéros" : "trois zéros") + " à droite."); },
        () => { const a = ri(2, 9), b = pick([20, 30, 40, 50]); return Q(a + " × " + b + " = ?", a * b, [a * b / 10, a * b * 10, a * (b / 10) + 10], "D'abord " + a + " × " + b / 10 + ", puis fois 10."); },
        () => { const n = ri(12, 99) * 100; return Q("Combien de centaines y a-t-il dans " + N(n) + " ?", n / 100, [n / 10, n / 100 - 10, n / 100 + 10], "Une centaine, c'est 100. Cherche quel nombre fois 100 donne " + N(n) + "."); }
      ],
      problem: { text: "Au zoo, chaque éléphant boit {a} litres d'eau par jour. Il y a {b} éléphants. Le gardien prépare l'eau pour 10 jours, mais il a déjà {c} litres. Combien de litres doit-il encore apporter ?",
        v: { a: [80, 150], b: [3, 6], c: [1000, 3000] }, check: "c<s2", unit: "litres",
        steps: [["Pour un jour : {a} × {b} = {s1} L", "a*b"], ["Pour 10 jours : {s1} × 10 = {s2} L", "s1*10"], ["À apporter : {s2} − {c} = {s3}", "s2-c"]] } })
  );
  /* ---------- encore 6 méga défis (et 6 animaux de plus à découvrir) ---------- */
  const euro = (c) => Math.floor(c / 100) + "," + String(c % 100).padStart(2, "0") + " €";
  const change = (n) => { const out = []; [50, 20, 10, 5, 2, 1].forEach((v) => { while (n >= v) { out.push(v + " €"); n -= v; } }); return out.join(" + "); };
  MEGAS.cp.push(
    M({ id: "mega-cp-monnaie", icon: "💶", title: "Les euros et la monnaie", from: "CE1",
      animal: { id: "tortue", e: "🐢", name: "Tic-Tac la tortue", hello: "Bonjour… je suis Tic-Tac la tortue. Je suis lente… mais je compte mes sous très vite !" },
      lesson: [
        ["Les pièces et les billets", "Pour payer, on utilise des pièces de 1 € et de 2 €, et des billets de 5 €, 10 €, 20 € et 50 €.", big("🪙 1 € · 2 €<br>💶 5 € · 10 € · 20 € · 50 €")],
        ["Faire une somme", "Pour payer 17 €, on peut donner un billet de 10 €, un billet de 5 € et une pièce de 2 €. 10 + 5 + 2 = 17 !", big("10 € + 5 € + 2 € = 17 €")],
        ["Rendre la monnaie", "Un jouet coûte 7 €. Je paie avec un billet de 10 €. Le vendeur me rend 3 €, car de 7 à 10, il y a 3. C'est 10 − 7.", big("10 € − 7 € = 3 € rendus")]
      ],
      practice: [
        () => { const vals = pickN([1, 2, 5, 10, 20, 50], ri(2, 4)).sort((x, y) => y - x), s = vals.reduce((x, y) => x + y, 0);
          return Q("Combien d'argent : " + vals.map((v) => v + " €").join(" + ") + " ?", s + " €", [s + 1 + " €", s - 1 + " €", s + 5 + " €", s + 10 + " €"], "Additionne d'abord les billets, puis les pièces."); },
        () => { const pay = pick([10, 20]), p = ri(2, pay - 1); return Q("Un jouet coûte " + p + " €. Je paie avec un billet de " + pay + " €. Combien me rend-on ?", pay - p + " €", [p + " €", pay - p + 1 + " €", pay - p - 1 + " €", pay + p + " €"], "Avance de " + p + " jusqu'à " + pay + " : combien de bonds ? C'est " + pay + " − " + p + "."); },
        () => { const n = ri(8, 45); return Q("Quel paiement fait exactement " + n + " € ?", change(n), [change(n + 1), change(n - 2), change(n + 5)], "Additionne les billets et les pièces de chaque proposition."); }
      ],
      problem: { text: "Tic-Tac la tortue achète {a} salades à {p} € chacune et un arrosoir à {q} €. Elle paie avec un billet de 50 €. Combien lui rend-on ?",
        v: { a: [2, 4], p: [2, 5], q: [6, 15] }, check: "s2<50", unit: "€",
        steps: [["Les salades : {a} × {p} = {s1} €", "a*p"], ["Avec l'arrosoir : {s1} + {q} = {s2} €", "s1+q"], ["La monnaie : 50 − {s2} = {s3} €", "50-s2"]],
        explain: ["D'abord, le prix des salades : {a} salades à {p} € chacune, c'est {a} fois {p}.", "On ajoute le prix de l'arrosoir pour connaître le prix total.", "Elle paie avec 50 € : la monnaie, c'est l'écart entre 50 et le prix total."] } }),
    M({ id: "mega-cp-cent", icon: "➕", title: "Les compléments à 100", from: "CE1",
      animal: { id: "grenouille", e: "🐸", name: "Gribouille la grenouille", hello: "Croâ ! Je suis Gribouille la grenouille. Je saute de nénuphar en nénuphar… jusqu'à cent !" },
      lesson: [
        ["Aller jusqu'à 100", "Le complément à 100, c'est ce qu'il faut ajouter pour arriver à 100. 70 + 30 = 100 : 30 est le complément de 70.", big("70 + <b>30</b> = 100")],
        ["Par bonds", "Pour 64 : d'abord, on saute jusqu'à la dizaine suivante, 64 + 6 = 70. Puis de 70 à 100, on ajoute 30. En tout : 6 + 30 = 36.", big("64 → <b>+6</b> → 70 → <b>+30</b> → 100<br>6 + 30 = 36")],
        ["L'astuce des chiffres", "Regarde 64 + 36 : les dizaines font 9 ensemble (6 + 3), et les unités font 10 (4 + 6). C'est toujours comme ça pour faire 100 !", big("dizaines : 6 + 3 = 9 · unités : 4 + 6 = 10")]
      ],
      practice: [
        () => { const n = ri(1, 9) * 10; return Q("Combien faut-il ajouter à " + n + " pour faire 100 ?", 100 - n, [100 - n + 10, 100 - n - 10, n], "Compte de 10 en 10 à partir de " + n + " jusqu'à 100."); },
        () => { let n; do { n = ri(11, 89); } while (n % 10 === 0); const t = Math.floor(n / 10), u = n % 10;
          return Q("Combien faut-il ajouter à " + n + " pour faire 100 ?", 100 - n, [(10 - t) * 10 + (10 - u), 100 - n + 1, 100 - n - 1, 100 - n + 10], "D'abord jusqu'à la dizaine suivante : " + n + " + " + (10 - u) + " = " + (n + 10 - u) + ". Puis jusqu'à 100."); },
        () => { let n; do { n = ri(11, 89); } while (n % 10 === 0); return Q("Quel calcul fait exactement 100 ?", n + " + " + (100 - n), [n + " + " + (110 - n), n + " + " + (90 - n), n + " + " + (101 - n)], "Les dizaines doivent faire 9 ensemble, et les unités 10."); }
      ],
      problem: { text: "Gribouille la grenouille veut sauter sur 100 nénuphars. Elle en saute {a} le matin et {b} l'après-midi. Combien de nénuphars lui reste-t-il à sauter ?",
        v: { a: [21, 45], b: [12, 38] }, check: "s1<100 && s1%10!=0", unit: "nénuphars",
        steps: [["Déjà sautés : {a} + {b} = {s1}", "a+b"], ["Jusqu'à 100 : 100 − {s1} = {s2}", "100-s1"]],
        explain: ["D'abord, tous les nénuphars déjà sautés : ceux du matin plus ceux de l'après-midi.", "Pour aller jusqu'à 100, on cherche le complément à 100 : par bonds, jusqu'à la dizaine suivante, puis jusqu'à 100."] } }),
    M({ id: "mega-cp-astuces", icon: "🧠", title: "Les astuces : +9, +19, −9", from: "CE1",
      animal: { id: "phoque", e: "🦭", name: "Phiphi le phoque", water: true, hello: "Ouh ouh ! Je suis Phiphi le phoque. Je fais tous mes calculs de tête, en nageant !" },
      lesson: [
        ["Ajouter 9", "Ajouter 9, c'est presque ajouter 10 ! On ajoute 10, puis on enlève 1. 37 + 9 = 37 + 10 − 1 = 46.", big("37 + 9 = 37 + <b>10</b> − <b>1</b> = 46")],
        ["Ajouter 19 ou 29", "19, c'est 20 moins 1. Donc 45 + 19 = 45 + 20 − 1 = 64. Et pour 29 : on ajoute 30, puis on enlève 1.", big("45 + 19 = 45 + <b>20</b> − <b>1</b> = 64")],
        ["Enlever 9", "Enlever 9, c'est enlever 10, puis rajouter 1, car on en a enlevé un de trop. 52 − 9 = 52 − 10 + 1 = 43.", big("52 − 9 = 52 − <b>10</b> + <b>1</b> = 43")]
      ],
      practice: [
        () => { const n = ri(14, 88); return Q(n + " + 9 = ?", n + 9, [n + 10, n + 8, n + 19], "Ajoute 10, puis enlève 1."); },
        () => { const k = pick([19, 29]), n = ri(14, 99 - k); return Q(n + " + " + k + " = ?", n + k, [n + k + 2, n + k - 10, n + k + 1], "Ajoute " + (k + 1) + ", puis enlève 1."); },
        () => { const n = ri(21, 95); return Q(n + " − 9 = ?", n - 9, [n - 10, n - 8, n - 11], "Enlève 10, puis rajoute 1."); }
      ],
      problem: { text: "Phiphi le phoque a {a} poissons. Il en pêche 19 de plus, puis il en mange 9. Le soir, il en pêche encore 29. Combien de poissons a-t-il maintenant ?",
        v: { a: [23, 50] }, unit: "poissons",
        steps: [["Il en pêche 19 : {a} + 19 = {s1}", "a+19"], ["Il en mange 9 : {s1} − 9 = {s2}", "s1-9"], ["Il en pêche 29 : {s2} + 29 = {s3}", "s2+29"]],
        explain: ["Il en pêche 19 de plus : on ajoute 20, puis on enlève 1.", "Il en mange 9 : on enlève 10, puis on rajoute 1.", "Il en pêche encore 29 : on ajoute 30, puis on enlève 1."] } })
  );
  MEGAS.ce2.push(
    M({ id: "mega-ce2-durees", icon: "⏱️", title: "Calculer une durée", from: "CM1",
      animal: { id: "lion", e: "🦁", name: "Léon le lion", hello: "Roaaar ! Je suis Léon le lion, le roi de la savane… et le roi des horloges !" },
      lesson: [
        ["Heures, minutes, secondes", "1 heure = 60 minutes, et 1 minute = 60 secondes. Une heure, c'est donc 3 600 secondes !", big("1 h = 60 min · 1 min = 60 s")],
        ["Calculer une durée par bonds", "Le film commence à 14 h 35 et finit à 16 h 10. De 14 h 35 à 15 h : 25 minutes. De 15 h à 16 h : 1 heure. De 16 h à 16 h 10 : 10 minutes. Le film dure 1 h 35 min.", big("14 h 35 → <b>25 min</b> → 15 h → <b>1 h</b> → 16 h → <b>10 min</b> → 16 h 10")],
        ["Le piège", "Attention : une heure n'a pas 100 minutes ! Pour aller de 9 h 50 à 10 h 10, il y a 20 minutes, pas 60.", big("9 h 50 → <b>10 min</b> → 10 h → <b>10 min</b> → 10 h 10")]
      ],
      practice: [
        () => { const m = ri(1, 4), s = pick([10, 15, 20, 30, 45]); return Q(m + " min " + s + " s, c'est combien de secondes ?", m * 60 + s, [m * 100 + s, m + s, m * 60 + s + 10], "1 minute = 60 secondes. Compte les secondes des minutes, puis ajoute les " + s + " s."); },
        () => { const h = ri(8, 16), m = ri(7, 11) * 5, d = ri(4, 16) * 5, e = h * 60 + m + d, eh = Math.floor(e / 60), em = e % 60, fm = (x) => (x < 10 ? "0" : "") + x;
          return Q("Le cours commence à " + h + " h " + fm(m) + " et finit à " + eh + " h " + fm(em) + ". Combien de minutes dure-t-il ?", d + " min", [(eh * 100 + em) - (h * 100 + m) + " min", d + 10 + " min", d - 5 + " min", d + 60 + " min"], "Avance par bonds : d'abord jusqu'à l'heure pile, puis le reste. Une heure a 60 minutes, pas 100 !"); },
        () => { const pool = [["100 s", 100], ["2 min", 120], ["1 min 50 s", 110], ["90 s", 90], ["1 min 30 s", 90], ["150 s", 150], ["2 min 20 s", 140], ["3 min", 180], ["170 s", 170]];
          let four; do { four = pickN(pool, 4); } while (new Set(four.map((x) => x[1])).size < 4);
          const top = four.reduce((a, b) => (b[1] > a[1] ? b : a)); return Q("Quelle durée est la plus longue ?", top[0], four.filter((x) => x !== top).map((x) => x[0]), "Transforme tout en secondes : 1 min = 60 s."); }
      ],
      problem: { text: "Léon le lion fait la sieste de {h} h {mm} à 16 h. Ensuite, il chasse pendant {c} minutes. Combien de minutes cela fait-il en tout ?",
        v: { h: [13, 14], k: [2, 10], c: [15, 45] }, let: { mm: "k*5", h1: "h+1" }, unit: "minutes",
        steps: [["De {h} h {mm} à {h1} h : 60 − {mm} = {s1} min", "60-mm"], ["De {h1} h à 16 h : {s2} min", "(16-h1)*60"], ["En tout : {s1} + {s2} + {c} = {s3}", "s1+s2+c"]],
        explain: ["D'abord, de {h} h {mm} jusqu'à l'heure pile suivante, {h1} h : on complète jusqu'à 60 minutes.", "Ensuite, de {h1} h à 16 h : chaque heure fait 60 minutes.", "On additionne tout : la sieste en deux morceaux, puis les {c} minutes de chasse."] } }),
    M({ id: "mega-ce2-prix", icon: "🏷️", title: "Les prix à virgule", from: "CM1",
      animal: { id: "hippo", e: "🦛", name: "Hippolyte l'hippopotame", hello: "Hon hon ! Je suis Hippolyte l'hippopotame. Je suis très gros, mais je compte mes centimes avec délicatesse !" },
      lesson: [
        ["Euros et centimes", "1 euro = 100 centimes. 3,50 € se lit « trois euros cinquante » : 3 euros et 50 centimes.", big("3,50 € = 3 € et 50 c")],
        ["Additionner des prix", "2,50 € + 1,50 € : les centimes d'abord, 50 + 50 = 100 centimes, c'est 1 euro. Puis les euros : 2 + 1 + 1 = 4 €.", big("2,50 € + 1,50 € = 4,00 €")],
        ["Rendre la monnaie", "Je paie 5 € pour un objet à 3,20 €. De 3,20 € à 4 € : 80 centimes. De 4 € à 5 € : 1 €. On me rend 1,80 €.", big("3,20 € → <b>0,80 €</b> → 4 € → <b>1 €</b> → 5 € : 1,80 €")]
      ],
      practice: [
        () => { const e = ri(1, 9), c = ri(1, 9) * 10 + pick([0, 5]); return Q(euro(e * 100 + c) + ", c'est combien de centimes ?", e * 100 + c + " c", [e * 10 + c + " c", e + c + " c", e * 1000 + c + " c"], "1 € = 100 centimes. Transforme les euros, puis ajoute les centimes."); },
        () => { const a = ri(1, 6), b = ri(1, 6); return Q(a + ",50 € + " + b + ",50 € = ?", euro((a + b + 1) * 100), [a + b + ",100 €", euro((a + b) * 100 + 50), euro((a + b + 1) * 100 + 50)], "Les centimes d'abord : 50 + 50 = 100 centimes = 1 €."); },
        () => { const p = ri(11, 89) * 10, c = 1000 - p; return Q("Je paie avec 10 € un objet à " + euro(p) + ". Combien me rend-on ?", euro(c),
            [euro((10 - Math.floor(p / 100)) * 100 + ((100 - (p % 100)) % 100)), euro(c + 100), euro(c - 10)], "Avance par bonds : jusqu'à l'euro suivant, puis jusqu'à 10 €."); }
      ],
      problem: { text: "Une glace coûte 1,50 €. Hippolyte l'hippopotame en achète {a} pour ses amis. Il paie avec un billet de 20 €. Combien d'euros lui rend-on ?",
        v: { k: [1, 5] }, let: { a: "k*2" }, unit: "€",
        steps: [["En centimes : 150 × {a} = {s1} c", "150*a"], ["En euros : {s1} c = {s2} €", "s1/100"], ["La monnaie : 20 − {s2} = {s3} €", "20-s2"]],
        explain: ["Avec une virgule, c'est plus facile en centimes : 1,50 € = 150 centimes. On multiplie par le nombre de glaces.", "On repasse en euros : 100 centimes font 1 euro.", "Il paie avec 20 € : la monnaie, c'est l'écart entre 20 € et le prix."] } }),
    M({ id: "mega-ce2-multi2", icon: "✳️", title: "La multiplication à 2 chiffres", from: "CM1",
      animal: { id: "tigre", e: "🐯", name: "Tsar le tigre", hello: "Grraou ! Je suis Tsar le tigre. Je multiplie aussi vite que je cours !" },
      lesson: [
        ["Décomposer", "Pour calculer 23 × 14, on décompose 14 en 10 + 4. On calcule 23 × 4, puis 23 × 10, et on additionne.", big("23 × 14 = 23 × 4 + 23 × 10")],
        ["Les deux lignes", "23 × 4 = 92. 23 × 10 = 230 : n'oublie pas le zéro ! Puis 92 + 230 = 322.", big("92 + 2<b>30</b> = 322")],
        ["Vérifier l'ordre de grandeur", "23 × 14, c'est à peu près 20 × 15, donc environ 300. Notre résultat, 322, est proche : il est sûrement juste !", big("23 × 14 ≈ 20 × 15 = 300 → 322 ✔")]
      ],
      practice: [
        () => { const a = ri(12, 39), b = ri(12, 19), u = b - 10; return Q(a + " × " + b + " = ?", a * b, [a * u + a, a * b + 10, a * b - a], "Décompose " + b + " en 10 + " + u + " : calcule " + a + " × " + u + ", puis " + a + " × 10, et additionne."); },
        () => { const a = ri(12, 39), b = ri(12, 19), u = b - 10; return Q("Pour calculer " + a + " × " + b + ", quelle décomposition est juste ?", a + " × " + u + " + " + a + " × 10", [a + " × " + u + " + " + a + " × 1", a + " + " + u + " × 10", a + " × " + u + " × 10"], b + " = 10 + " + u + " : on multiplie " + a + " par chaque morceau."); },
        () => { const a = ri(12, 48), b = ri(12, 48), r = Math.round(a / 10) * 10 * Math.round(b / 10) * 10; return Q("Quel est l'ordre de grandeur de " + a + " × " + b + " ?", N(r), [N(r * 10), N(r / 10), N(Math.round(a / 10) * 10 + Math.round(b / 10) * 10)], "Arrondis chaque nombre à la dizaine la plus proche, puis multiplie."); }
      ],
      problem: { text: "Au cirque, Tsar le tigre compte les places : il y a {r} rangées de {p} places. {o} places sont déjà prises. Combien de places sont libres ?",
        v: { r: [12, 25], p: [12, 19], o: [50, 150] }, let: { u: "p-10" }, unit: "places",
        steps: [["{r} × {u} = {s1}", "r*u"], ["{r} × 10 = {s2}", "r*10"], ["Toutes les places : {s1} + {s2} = {s3}", "s1+s2"], ["Places libres : {s3} − {o} = {s4}", "s3-o"]],
        explain: ["Pour {r} × {p}, on décompose {p} en 10 + {u}. D'abord, {r} × {u}.", "Ensuite, {r} × 10 : on ajoute un zéro !", "On additionne les deux résultats : ce sont toutes les places du cirque.", "On enlève les {o} places déjà prises."] } })
  );
  const trailTable = (redAM, redPM, blueAM, bluePM) =>
    ptable(["Sentier", "Matin", "Après-midi"], [["Rouge", redAM, redPM], ["Bleu", blueAM, bluePM]]);
  const grams = (n) => N(n) + " g";
  MEGAS.cp.unshift(
    M({ id: "mega-cp-parts-egales", icon: "🍰", title: "Les fractions en parts égales", from: "CE1",
      animal: { id: "raton", e: "🦝", name: "Romy le raton laveur", hello: "Coucou ! Je suis Romy. Je partage ma bande de papier en parts de même taille." },
      lesson: [
        ["Partager en parts égales", "Cette bande est divisée en quatre parts de même taille. Une part, c'est un quart de la bande.", frac(1, 4)],
        ["Lire une fraction", "Trois quarts, c'est trois parts coloriées sur quatre parts égales. Le nombre du bas indique le nombre de parts en tout.", frac(3, 4)],
        ["Réunir des parts", "Deux cinquièmes de la bande, plus un autre cinquième, font trois cinquièmes. On compte trois parts, et la bande reste divisée en cinq.", frac(3, 5)]
      ],
      practice: [
        () => {
          const n = pick([3, 4, 5, 6, 8]), k = ri(1, n - 1);
          return Q("Quelle fraction de la bande est coloriée ?", k + "/" + n,
            [n + "/" + k, (k + 1) + "/" + n, k + "/" + (n + 1)], "Compte les parts coloriées et les parts au total.", frac(k, n));
        },
        () => {
          const n = ri(3, 8), k = ri(1, n - 1);
          return Q("On colorie " + k + "/" + n + " d'une bande. Combien de parts égales y a-t-il dans toute la bande ?",
            n, [k, n + 1, n + 2], "Cherche le nombre au-dessous de la barre de fraction.");
        },
        () => {
          const n = ri(4, 8), a = ri(1, n - 2), b = ri(1, n - a - 1), sum = a + b;
          return Q(a + "/" + n + " + " + b + "/" + n + " = ?", sum + "/" + n,
            [(sum - 1) + "/" + n, (sum + 1) + "/" + n, sum + "/" + (2 * n)], "Additionne les parts prises. La taille des parts reste la même.");
        }
      ],
      problem: {
        text: "Romy divise une bande de papier en {n} parts égales, puis colorie {a} parts en jaune et {b} autres parts en bleu. Combien de parts restent sans couleur ?",
        v: { n: [6, 9], a: [1, 2], b: [1, 2] }, unit: "parts",
        steps: [["Parts coloriées — {a} + {b} = {s1}", "a+b"], ["Parts sans couleur — {n} − {s1} = {s2}", "n-s1"]],
        explain: ["On réunit les parts jaunes et les parts bleues.", "On retire les parts coloriées du nombre total de parts égales."]
      } }),
    M({ id: "mega-cp-masses", icon: "⚖️", title: "Les grammes et les kilogrammes", from: "CE1",
      animal: { id: "castor", e: "🦫", name: "Basile le castor", water: true, hello: "Salut, je suis Basile. Je pèse les branches de mon abri avant de les transporter !" },
      lesson: [
        ["Grammes et kilogrammes", "On mesure la masse avec une balance. Un kilogramme, c'est mille grammes.", big("⚖️ 1 kg = 1 000 g")],
        ["Tout exprimer en grammes", "Un kilo et deux cents grammes, c'est mille grammes plus deux cents grammes, donc mille deux cents grammes.", big("1 kg et 200 g = 1 200 g")],
        ["Comparer sur la balance", "Huit cents grammes, c'est plus léger qu'un kilogramme. Pour le voir, compare huit cents grammes à mille grammes.", big("800 g &lt; 1 000 g")]
      ],
      practice: [
        () => {
          const k = ri(1, 4);
          return Q(k + " kg, c'est combien de grammes ?", grams(k * 1000),
            [grams(k * 100), grams(k * 10), grams((k + 1) * 1000)], "Compte 1 000 grammes pour chaque kilogramme.");
        },
        () => {
          const g = 100 * ri(1, 8);
          return Q("1 kg et " + g + " g, c'est combien de grammes ?", grams(1000 + g),
            [grams(g), grams(1000), grams(100 + g)], "Transforme d'abord le kilogramme en grammes, puis ajoute le reste.");
        },
        () => {
          const k = ri(1, 3), d = 100 * ri(2, 8), max = k * 1000 + d;
          return Q("Quel sac est le plus lourd ?", k + " kg et " + d + " g",
            [k + " kg", grams(k * 1000 - 100), grams(max - 100)], "Écris les quatre masses en grammes pour les comparer.");
        }
      ],
      problem: {
        text: "Basile met {k} kg de petites branches et {b} g de feuilles dans son panier. Il utilise ensuite {c} g de branches pour son abri. Combien de grammes reste-t-il dans le panier ?",
        v: { k: [1, 2], x: [2, 6], y: [2, 7] }, let: { b: "100*x", c: "100*y" }, unit: "g",
        steps: [["Les branches seules — {k} × 1 000 = {s1} g", "k*1000"], ["Avec les feuilles — {s1} + {b} = {s2} g", "s1+b"], ["Ce qui reste — {s2} − {c} = {s3} g", "s2-c"]],
        explain: ["Chaque kilogramme vaut mille grammes. On exprime les branches en grammes.", "On ajoute la masse des feuilles.", "On retire la masse des branches utilisées."]
      } }),
    M({ id: "mega-cp-angles-droits", icon: "📐", title: "Reconnaître les angles droits", from: "CE1",
      animal: { id: "chien", e: "🐕", name: "Pixel le chien", hello: "Ouaf ! Je suis Pixel. Je retrouve les angles droits dans les pièces de mon puzzle." },
      lesson: [
        ["Le coin de l'équerre", "Le coin d'une feuille forme un angle droit. On peut le comparer au coin d'une équerre, même quand la figure est tournée.", big("📐 ∟")],
        ["Les quatre coins du rectangle", "Un rectangle a quatre angles droits, un à chaque sommet. Un carré aussi.", big("▭<br>4 angles droits")],
        ["Le triangle rectangle", "Le triangle rectangle a trois côtés et un seul angle droit.", big("◺<br>1 angle droit")]
      ],
      practice: [
        () => {
          const ex = window.EXERCISE_TYPES.geometry({ modes: ["right"] });
          return { q: ex.prompt, v: ex.visual, answer: ex.answer, options: ex.options, tip: ex.hint };
        },
        () => {
          const shape = pick(["un rectangle", "un carré", "un triangle rectangle"]);
          return Q("Combien d'angles droits a " + shape + " ?", shape === "un triangle rectangle" ? 1 : 4,
            [4, 0, 2, 3], "Pense aux sommets et aux coins que tu peux vérifier avec une équerre.");
        },
        () => Q("Quel outil permet de vérifier un angle droit ?", "Une équerre",
          ["Un compas", "Une balance", "Un mètre ruban"], "Cherche l'outil qui a un coin en forme d'angle droit.")
      ],
      problem: {
        text: "Dans son puzzle, Pixel pose {a} rectangles puis {b} triangles rectangles. Les pièces ne se touchent pas. Combien d'angles droits y a-t-il sur toutes ces pièces ?",
        v: { a: [2, 4], b: [2, 6] }, unit: "angles droits",
        steps: [["Les rectangles — {a} × 4 = {s1}", "a*4"], ["Les triangles rectangles — {b} × 1 = {s2}", "b"], ["En tout — {s1} + {s2} = {s3}", "s1+s2"]],
        explain: ["Chaque rectangle a quatre angles droits.", "Chaque triangle rectangle a un seul angle droit.", "On compte ensemble les angles droits des deux sortes de pièces."]
      } }),
    M({ id: "mega-cp-tableaux", icon: "📊", title: "Lire un tableau", from: "CE1",
      animal: { id: "coccinelle", e: "🐞", name: "Pimprenelle la coccinelle", hello: "Bonjour, je suis Pimprenelle. Dans mon tableau, chaque résultat a sa case !" },
      lesson: [
        ["Choisir la bonne ligne", "Une ligne rassemble les résultats d'un même sentier. Suis la ligne Rouge pour trouver les jetons du sentier rouge.", trailTable(12, 8, 5, 9)],
        ["Choisir la bonne colonne", "Pour lire le résultat du sentier bleu l'après-midi, croise la ligne Bleu et la colonne Après-midi. On lit neuf.", trailTable(12, 8, 5, "<b>9</b>")],
        ["Réunir les résultats", "Pour trouver le total du sentier rouge, on additionne le matin et l'après-midi. Douze plus huit font vingt.", big("12 + 8 = 20 jetons")]
      ],
      practice: [
        () => {
          const [a, b, c, d] = pickN([3, 4, 6, 8, 10, 12, 15, 17], 4);
          return Q("Combien de jetons sur le sentier bleu le matin ?", c, [a, b, d],
            "Croise la ligne Bleu et la colonne Matin.", trailTable(a, b, c, d));
        },
        () => {
          const [a, b, c, d] = pickN([3, 4, 6, 8, 10, 12, 15, 17], 4);
          return Q("Quel sentier a donné le plus de jetons l'après-midi ?", b > d ? "Rouge" : "Bleu",
            [b > d ? "Bleu" : "Rouge"], "Compare les nombres de la colonne Après-midi.", trailTable(a, b, c, d));
        },
        () => {
          const [a, b, c, d] = pickN([3, 4, 6, 8, 10, 12, 15, 17], 4);
          return Q("Combien de jetons en tout sur le sentier rouge ?", a + b, [a, b, a + b + 1],
            "Additionne les deux nombres de la ligne Rouge.", trailTable(a, b, c, d));
        }
      ],
      problem: {
        text: "Pimprenelle note les jetons trouvés sur les deux sentiers. Au total, combien de jetons de plus a-t-on trouvés sur le sentier rouge que sur le sentier bleu ?",
        visual: trailTable("{a}", "{b}", "{c}", "{d}"),
        speech: "Pimprenelle note les jetons trouvés sur les deux sentiers. Sur le sentier rouge, on trouve {a} jetons le matin et {b} l'après-midi. Sur le sentier bleu, {c} le matin et {d} l'après-midi. Au total, combien de jetons de plus a-t-on trouvés sur le sentier rouge que sur le sentier bleu ?",
        v: { a: [11, 18], b: [8, 16], c: [3, 8], d: [3, 9] }, unit: "jetons",
        steps: [["Le sentier rouge — {a} + {b} = {s1}", "a+b"], ["Le sentier bleu — {c} + {d} = {s2}", "c+d"], ["L'écart — {s1} − {s2} = {s3}", "s1-s2"]],
        explain: ["On additionne les deux cases de la ligne Rouge.", "On fait la même chose pour la ligne Bleu.", "On soustrait les deux totaux pour trouver combien de jetons de plus on a trouvés sur le sentier rouge."]
      } })
  );
  const milliliters = (n) => N(n) + " mL";
  MEGAS.ce2.unshift(
    M({ id: "mega-ce2-fractions-au-dela", icon: "🧩", title: "Les fractions au-delà de 1", from: "CM1",
      animal: { id: "blaireau", e: "🦡", name: "Boris le blaireau", hello: "Je suis Boris. Avec tous mes quarts mis bout à bout, je dépasse une bande entière !" },
      lesson: [
        ["Reconstituer une unité", "Une bande est partagée en quatre quarts. Tous les quarts réunis font une bande entière.", frac(4, 4) + big("4/4 = 1")],
        ["Dépasser une unité", "Sept quarts, c'est une bande entière de quatre quarts et encore trois quarts d'une autre bande de même longueur.", frac(4, 4) + frac(3, 4) + big("7/4 = 1 + 3/4")],
        ["Encadrer entre deux entiers", "Huit quarts font deux et douze quarts font trois. Neuf quarts est donc entre deux et trois.", big("8/4 &lt; <b>9/4</b> &lt; 12/4")]
      ],
      practice: [
        () => {
          const n = pick([3, 4, 5, 6, 8]), k = ri(1, n - 1);
          return Q("Chaque bande est une unité. Quelle fraction représente la partie coloriée ?", (n + k) + "/" + n,
            [k + "/" + n, n + "/" + (n + k), (n + k) + "/" + (2 * n)], "Compte aussi les parts de la bande entièrement coloriée.", frac(n, n) + frac(k, n));
        },
        () => {
          const n = ri(3, 8), k = ri(1, n - 1), total = 2 * n + k;
          return Q("Combien de parts de taille 1/" + n + " y a-t-il dans 2 + " + k + "/" + n + " ?", total,
            [n + k, total + 1, total + n], "Chaque unité apporte " + n + " parts. Pense aux deux unités entières.");
        },
        () => {
          const n = ri(3, 8), a = ri(1, 4), num = a * n + ri(1, n - 1);
          const between = (i) => i + " et " + (i + 1);
          return Q("Entre quels entiers consécutifs se trouve " + num + "/" + n + " ?", between(a),
            [between(a - 1), between(a + 1), between(a + 2)], "Groupe les parts par " + n + " pour former des unités entières.");
        }
      ],
      problem: {
        text: "Boris a {a} m de ruban. Il ajoute un morceau de {b} quarts de mètre puis utilise {c} quarts de mètre. Combien de quarts de mètre lui restent ?",
        v: { a: [2, 4], b: [2, 3], c: [2, 3] }, unit: "quarts de mètre",
        steps: [["Les mètres en quarts — {a} × 4 = {s1}", "a*4"], ["Avec le morceau ajouté — {s1} + {b} = {s2}", "s1+b"], ["Ce qui reste — {s2} − {c} = {s3}", "s2-c"]],
        explain: ["Un mètre contient quatre quarts de mètre. On transforme les mètres entiers en quarts.", "On ajoute les quarts du nouveau morceau de ruban.", "On retire les quarts utilisés et on garde la réponse en quarts de mètre."]
      } }),
    M({ id: "mega-ce2-perimetre", icon: "📏", title: "Le périmètre des figures", from: "CM1",
      animal: { id: "loup", e: "🐺", name: "Lino le loup", hello: "Coucou, je suis Lino. Je fais le tour de mon jardin pour mesurer la clôture." },
      lesson: [
        ["Suivre tout le contour", "Le périmètre est la longueur du tour d'une figure. Pour ce triangle, on additionne les trois côtés de trois, quatre et cinq centimètres.", big("△<br>3 cm + 4 cm + 5 cm = 12 cm")],
        ["Les côtés opposés", "Dans un rectangle de six mètres sur trois mètres, les deux grands côtés mesurent six mètres chacun, et les deux petits mesurent trois mètres chacun.", big("▭<br>6 + 3 + 6 + 3 = 18 m")],
        ["Laisser une ouverture", "Pour poser une clôture avec une ouverture de deux mètres, calcule le périmètre puis enlève ces deux mètres.", big("18 m − 2 m = 16 m de clôture")]
      ],
      practice: [
        () => {
          const a = ri(7, 12), b = ri(2, 6), p = 2 * (a + b);
          return Q("Quel est le périmètre d'un rectangle de " + a + " m sur " + b + " m ?", p,
            [a + b, a * b, p + 1], "Additionne les deux longueurs et les deux largeurs.");
        },
        () => {
          const a = ri(4, 10), p = 4 * a;
          return Q("Un carré a un périmètre de " + p + " cm. Quelle est la longueur d'un côté, en centimètres ?", a,
            [2 * a, p, a + 1], "Le carré a quatre côtés de la même longueur. Partage son périmètre en quatre parts égales.");
        },
        () => {
          const a = ri(7, 14), b = ri(3, 6), g = ri(1, 2), p = 2 * (a + b);
          return Q("Un jardin mesure " + a + " m sur " + b + " m. Il faut laisser " + g + " m d'ouverture. Combien de mètres de clôture faut-il ?",
            p - g, [p, p + g, a + b - g], "Calcule d'abord tout le tour, puis enlève l'ouverture.");
        }
      ],
      problem: {
        text: "Le potager rectangulaire de Lino mesure {a} m de long et {b} m de large. Il laisse une ouverture de {c} m pour entrer. Combien de mètres de clôture faut-il pour le reste du tour ?",
        v: { a: [8, 14], b: [4, 7], c: [1, 3] }, unit: "m",
        steps: [["Les deux longueurs — {a} + {a} = {s1} m", "2*a"], ["Le tour entier — {s1} + {b} + {b} = {s2} m", "s1+2*b"], ["La clôture — {s2} − {c} = {s3} m", "s2-c"]],
        explain: ["Les deux grands côtés du rectangle ont la même longueur.", "On ajoute les deux petits côtés pour obtenir le périmètre complet.", "L'ouverture ne reçoit pas de clôture. On enlève sa longueur."]
      } }),
    M({ id: "mega-ce2-contenances", icon: "🫗", title: "Litres, centilitres et millilitres", from: "CM1",
      animal: { id: "canard", e: "🦆", name: "Nino le canard", water: true, hello: "Coin coin, je suis Nino. Pour comparer mes récipients, je compte tout en millilitres !" },
      lesson: [
        ["Les trois unités", "Un litre d'eau, c'est cent centilitres ou mille millilitres.", big("1 L = 100 cL = 1 000 mL")],
        ["Passer des centilitres aux millilitres", "Un centilitre contient dix millilitres. Vingt-cinq centilitres contiennent donc deux cent cinquante millilitres.", big("25 cL = 250 mL")],
        ["Comparer des contenances", "Un litre et trente centilitres, c'est mille trois cents millilitres. C'est plus que mille deux cents millilitres.", big("1 L et 30 cL = 1 300 mL<br>1 300 mL &gt; 1 200 mL")]
      ],
      practice: [
        () => {
          const c = ri(12, 95);
          return Q(c + " cL, c'est combien de millilitres ?", milliliters(10 * c),
            [milliliters(c), milliliters(100 * c), milliliters(c + 10)], "Compte dix millilitres pour chaque centilitre.");
        },
        () => {
          const l = ri(2, 4), c = ri(15, 80), total = 1000 * l + 10 * c;
          return Q(l + " L et " + c + " cL, c'est combien de millilitres ?", milliliters(total),
            [milliliters(1000 * l + c), milliliters(100 * l + 10 * c), milliliters(total + 100)], "Transforme les litres et les centilitres en millilitres avant d'additionner.");
        },
        () => {
          const l = ri(1, 3), c = ri(20, 70), total = 1000 * l + 10 * c;
          return Q("Quel récipient contient le plus ?", l + " L et " + c + " cL",
            [l + " L", milliliters(total - 100), (100 * l + c - 1) + " cL"], "Compare les récipients dans la même unité.");
        }
      ],
      problem: {
        text: "Nino verse {a} bouteilles d'un litre dans un seau et ajoute {b} cL d'eau. Il verse ensuite {c} mL de cette eau dans un autre récipient. Combien de millilitres restent dans le seau ?",
        v: { a: [2, 4], b: [15, 80], c: [250, 950] }, unit: "mL",
        steps: [["Les bouteilles — {a} × 1 000 = {s1} mL", "a*1000"], ["L'eau ajoutée — {b} × 10 = {s2} mL", "b*10"], ["Ce qui reste — {s1} + {s2} − {c} = {s3} mL", "s1+s2-c"]],
        explain: ["Chaque bouteille contient un litre, soit mille millilitres.", "Un centilitre contient dix millilitres. On transforme aussi l'eau ajoutée.", "On réunit tout ce qui a été versé dans le seau, puis on enlève l'eau retirée."]
      } }),
    M({ id: "mega-ce2-tirages", icon: "🎲", title: "Les tirages au hasard", from: "CM1",
      animal: { id: "chauve-souris", e: "🦇", name: "Lune la chauve-souris", hello: "Bonsoir, je suis Lune. Même dans le noir, je sais repérer quelle couleur a le plus de chances de sortir." },
      lesson: [
        ["Impossible, possible ou certain", "Si le sac ne contient que des jetons rouges, tirer rouge est certain et tirer bleu est impossible. Avec des rouges et des bleus, tirer rouge est possible mais pas certain.", ptable(["Le sac contient", "Rouge", "Bleu"], [["Seulement du rouge", "Certain", "Impossible"], ["Rouge et bleu", "Possible", "Possible"]])],
        ["Comparer les chances", "On tire un jeton sans regarder. Tous les jetons ont la même taille. S'il y a plus de jetons rouges que de bleus, rouge a plus de chances de sortir.", ptable(["Rouges", "Bleus"], [[6, 2]])],
        ["Une chance sur deux", "Il y a une chance sur deux de tirer rouge quand les jetons rouges et bleus sont aussi nombreux et que le sac ne contient aucune autre couleur.", ptable(["Rouges", "Bleus"], [[4, 4]])]
      ],
      practice: [
        () => {
          const labels = ["Impossible", "Possible mais pas certain", "Certain"];
          const i = ri(0, labels.length - 1), r = i === 0 ? 0 : ri(2, 7), b = i === 2 ? 0 : ri(2, 7);
          return Q("On tire un jeton au hasard. Tirer rouge est…", labels[i], labels,
            "Regarde si le sac contient des jetons rouges et s'il contient aussi une autre couleur.", ptable(["Rouges", "Bleus"], [[r, b]]));
        },
        () => {
          const r = ri(2, 8), b = ri(2, 8);
          return Q("On tire un jeton au hasard. Quelle couleur a le plus de chances ?", r === b ? "Autant de chances" : r > b ? "Rouge" : "Bleu",
            ["Rouge", "Bleu", "Autant de chances"], "Compare les nombres de jetons de chaque couleur.", ptable(["Rouges", "Bleus"], [[r, b]]));
        },
        () => {
          const n = ri(2, 8), options = ["A", "B", "C", "D"];
          const rows = shuffle([[n, n], [n + 1, n], [n, n + 2], [n + 3, n + 1]]);
          return Q("Dans quel sac a-t-on une chance sur deux de tirer rouge ?", options[rows.findIndex(([r, b]) => r === b)], options,
            "Cherche le sac où il y a exactement autant de rouges que de bleus.", ptable(["Sac", "Rouges", "Bleus"], rows.map((row, i) => [options[i], ...row])));
        }
      ],
      problem: {
        text: "Lune prépare un tirage. Dans le sac, il y a {r} jetons rouges et {b} jetons bleus. Elle ajoute {a} jetons rouges et retire {d} jetons bleus. Combien de jetons bleus doit-elle ajouter pour qu'il y ait autant de chances de tirer rouge que de tirer bleu ?",
        v: { r: [6, 10], b: [5, 8], a: [2, 5], d: [2, 4] }, unit: "jetons bleus",
        steps: [["Les rouges — {r} + {a} = {s1}", "r+a"], ["Les bleus qui restent — {b} − {d} = {s2}", "b-d"], ["Les bleus à ajouter — {s1} − {s2} = {s3}", "s1-s2"]],
        explain: ["On calcule combien il y a de jetons rouges après l'ajout.", "On calcule combien il reste de jetons bleus après le retrait.", "Pour avoir les mêmes chances, les deux couleurs doivent être aussi nombreuses. On cherche combien de bleus il manque."]
      } })
  );
  const EXTRA_FACTS = {
    raton: { kind: "un raton laveur", home: "l'Amérique du Nord, où je vis dans les bois et près des villes", eats: "des fruits, des graines et de petits animaux", food: "🍇", move: "walk", cry: "Trrr !",
      fact: "Mes pattes avant sont très habiles. Je les utilise pour explorer et saisir ma nourriture." },
    castor: { kind: "un castor d'Europe", home: "l'Europe, où je vis au bord des rivières", eats: "des rameaux, de l'écorce et des plantes aquatiques", food: "🌿", move: "swim", cry: "Plouf !",
      fact: "Je coupe des branches avec mes incisives. Je peux les assembler pour construire un barrage." },
    chien: { kind: "un chien", home: "la maison des humains qui prennent soin de moi", eats: "des aliments adaptés aux chiens", food: "🍖", move: "gallop", cry: "Ouaf ouaf !",
      fact: "Mon odorat m'aide à suivre une piste, même quand les traces de pas ne se voient plus." },
    coccinelle: { kind: "une coccinelle à sept points", home: "la campagne, où je me pose sur les plantes des jardins", eats: "des pucerons", food: "🪲", move: "fly", cry: "Bzzz !",
      fact: "Mes ailes fines se replient sous mes deux étuis rouges et rigides." },
    blaireau: { kind: "un blaireau européen", home: "la forêt d'Europe, près des prairies", eats: "des vers de terre, des insectes et des fruits", food: "🪱", move: "walk", cry: "Rrr !",
      fact: "Je creuse des galeries. Mon terrier peut avoir plusieurs entrées." },
    loup: { kind: "un loup gris", home: "la forêt, où je vis avec ma meute", eats: "surtout de la viande", food: "🍖", move: "gallop", cry: "Aouuu !",
      fact: "Je peux hurler pour communiquer avec ma meute à distance." },
    canard: { kind: "un canard colvert", home: "la mare et ses berges, où je cherche à manger", eats: "des graines, des plantes d'eau et de petits invertébrés", food: "🌾", move: "swim", cry: "Coin coin !",
      fact: "Mes pattes palmées poussent l'eau comme des pagaies et m'aident à nager." },
    "chauve-souris": { kind: "une pipistrelle", home: "l'Europe, où je chasse près des jardins et des lisières de forêt", eats: "des moustiques et d'autres petits insectes", food: "🦟", move: "fly", cry: "Tsi tsi !",
      fact: "Dans l'obscurité, j'envoie des sons très aigus et j'écoute leur écho pour me repérer." },
    tortue: { kind: "une tortue d'Hermann", home: "les garrigues et les forêts du sud de l'Europe, et même du sud de la France", eats: "des feuilles, des fleurs et des fruits", food: "🥬", move: "slow", cry: "Mmm…",
      fact: "Je peux vivre plus de 80 ans ! Ma carapace grandit avec moi, et je dors tout l'hiver sous la terre." },
    grenouille: { kind: "une grenouille verte", home: "les mares et les étangs de France", eats: "des mouches, des moustiques et des petits insectes, attrapés avec ma langue collante", food: "🪰", move: "hop", cry: "Croâ croâ !",
      fact: "Quand j'étais petite, j'étais un têtard avec une queue, qui vivait dans l'eau ! Je peux sauter à vingt fois ma taille." },
    phoque: { kind: "un phoque", home: "les côtes froides de l'Atlantique et des mers du Nord, et même de Bretagne", eats: "des poissons et des calamars", food: "🐟", move: "swim", cry: "Ouh ouh !",
      fact: "Sous l'eau, je peux retenir ma respiration pendant 20 minutes ! Sur la plage, j'avance en me tortillant comme une chenille." },
    lion: { kind: "un lion", home: "la savane d'Afrique", eats: "des gnous et des antilopes… mais jamais mes amis du zoo !", food: "🍖", move: "walk", cry: "Roaaar !",
      fact: "Mon rugissement s'entend à 8 kilomètres ! Je dors jusqu'à 20 heures par jour : ce sont surtout les lionnes qui chassent." },
    hippo: { kind: "un hippopotame", home: "les rivières et les lacs d'Afrique", eats: "de l'herbe, 40 kilos chaque nuit", food: "🌾", move: "walk", cry: "Hon hon !",
      fact: "Je passe la journée dans l'eau pour me rafraîchir. Je ne sais pas vraiment nager : je marche au fond de la rivière !" },
    tigre: { kind: "un tigre", home: "les forêts et les jungles d'Asie, en Inde par exemple", eats: "des cerfs et des sangliers", food: "🍖", move: "gallop", cry: "Grraou !",
      fact: "Contrairement aux chats, j'adore l'eau et je nage très bien ! Mes rayures sont aussi dessinées sur ma peau." },
    manchot: { kind: "un manchot empereur", home: "l'Antarctique, le continent de glace tout au sud de la Terre", eats: "des poissons, des calamars et du krill", food: "🐟", move: "waddle", cry: "Pinpin !",
      fact: "Je ne sais pas voler, mais je nage très vite ! C'est le papa manchot qui garde l'œuf au chaud sur ses pattes pendant tout l'hiver." },
    koala: { kind: "un koala… enfin, une koala", home: "les forêts d'eucalyptus d'Australie", eats: "uniquement des feuilles d'eucalyptus", food: "🍃", move: "slow", cry: "Grumpf…",
      fact: "Je dors jusqu'à 20 heures par jour ! Et ce n'est pas un ours : mon bébé grandit dans une poche, comme celui du kangourou." },
    ecureuil: { kind: "un écureuil roux", home: "les forêts et les parcs de France et d'Europe", eats: "des noisettes, des glands, des graines de pin", food: "🌰", move: "hop", cry: "Tchik tchik !",
      fact: "Je cache des réserves pour l'hiver, mais j'en oublie beaucoup… et elles deviennent de nouveaux arbres ! Ma queue me sert de parapluie et de couverture." },
    pieuvre: { kind: "une pieuvre", home: "le fond des mers, cachée entre les rochers", eats: "des crabes, des crevettes et des coquillages", food: "🦀", move: "swim", cry: "Blop !",
      fact: "J'ai huit bras, trois cœurs et le sang bleu ! Je peux changer de couleur pour me cacher." },
    guepard: { kind: "un guépard", home: "la savane d'Afrique", eats: "des gazelles et des antilopes", food: "🍖", move: "gallop", cry: "Miaou… rrr !",
      fact: "Je cours jusqu'à 110 kilomètres à l'heure, aussi vite qu'une voiture sur l'autoroute ! Mais seulement pendant quelques secondes." },
    elephant: { kind: "une éléphante d'Afrique", home: "la savane et les forêts d'Afrique", eats: "de l'herbe, des branches et des fruits, 150 kilos par jour", food: "🌿", move: "walk", cry: "Pouuuu !",
      fact: "Je suis le plus gros animal sur terre ! Ma trompe a environ 40 000 muscles, et je m'en sers pour boire, me doucher et dire bonjour." }
  };
  const ALL = MEGAS.cp.concat(MEGAS.ce2);

  /* ---------- pourquoi on fait chaque étape du méga problème ----------
     Utilisé par l'exemple résolu et par l'entraînement « À toi ! », étape par étape. */
  const EXPLAIN = {
    "mega-cp-multi": ["D'abord, on cherche combien il y a de singes en tout : {a} cages, avec {b} singes dans chacune. C'est une multiplication.", "Ensuite, chaque singe reçoit {c} bananes : on multiplie le nombre de singes par {c}.", "Enfin, le gardien avait 50 bananes : on enlève celles qu'il a données."],
    "mega-cp-mille": ["On compte d'abord les bambous des grosses caisses : chaque caisse, c'est une centaine.", "On ajoute les paquets de 10 : {d} paquets, ce sont {d} dizaines.", "On ajoute les bambous tout seuls : ce sont les unités.", "Il en mange {m} au goûter : on les enlève."],
    "mega-cp-partage": ["D'abord, on rassemble toutes les carottes : celles du matin et celles du soir.", "Ensuite, on partage toutes les carottes en {k} parts égales, une part par ami.", "Chaque ami en mange 2 : on les enlève de sa part."],
    "mega-cp-heures": ["Une heure, c'est 60 minutes : on transforme les {h} heures en minutes.", "On ajoute les {m} minutes de la sieste.", "On ajoute les 25 minutes du repas."],
    "mega-cp-retenue": ["D'abord, toutes les rayures de Zébulon : les noires plus les blanches. Pose l'addition, et attention à la retenue !", "Zorro a {c} rayures de plus que Zébulon : on ajoute {c}."],
    "mega-cp-metre": ["1 mètre = 100 centimètres : on écrit la taille de Flora en centimètres.", "Le bébé mesure {b} cm de moins que sa maman : on enlève {b}.", "L'un sur l'autre, leurs tailles s'ajoutent."],
    "mega-ce2-decimaux": ["Deux moitiés font une unité : on additionne les deux 0,5.", "On ajoute les unités du matin et de l'après-midi : c'est la distance d'une journée.", "Il nage pareil pendant {d} jours : on multiplie par {d}."],
    "mega-ce2-grands": ["On additionne les visiteurs de juin et de juillet.", "On ajoute ceux d'août pour avoir tout l'été.", "Pour savoir combien il en manque, on calcule l'écart jusqu'à 100 000."],
    "mega-ce2-aire": ["L'aire du jardin rectangulaire : longueur × largeur.", "L'aire de la maison, qui est un carré : côté × côté.", "Les fraises sont partout sauf sur la maison : on enlève l'aire de la maison."],
    "mega-ce2-multiples": ["On cherche le plus grand nombre de la table de {k} qui ne dépasse pas {n} : ce sont les graines rangées en tas.", "Les graines qui restent ne rentrent dans aucun tas : c'est l'écart avec {n}.", "Il avait {q} tas et en donne 2 : on compte les graines des tas qu'il garde."],
    "mega-ce2-propor": ["On passe par 1 : pour un seul pot, on partage les {b} kg en {a}.", "Pour {c} pots, il faut {c} fois la quantité d'un pot.", "Il a déjà cueilli {d} kg : on calcule ce qui manque."],
    "mega-ce2-division": ["On partage toutes les dattes en {k} sacs égaux : c'est une division.", "Chaque sac est partagé entre 2 enfants : on divise encore par 2.", "Chaque enfant mange 5 dattes : on les enlève."],
    "mega-cp-pairs": ["Une paire, c'est 2 poissons : pour savoir combien de paires, on partage par 2.", "Il donne {d} paires : on les enlève.", "On revient aux poissons : chaque paire, ce sont 2 poissons."],
    "mega-cp-soustraction": ["On enlève les feuilles mangées le matin. Pose la soustraction : il faudra peut-être casser une dizaine !", "On enlève aussi celles de l'après-midi, au nouveau nombre."],
    "mega-cp-tables": ["Dans les trous : {b} trous de {a} noisettes, c'est {b} fois {a}.", "Dans l'arbre : {c} paquets de 10, c'est la table de 10.", "On additionne les noisettes des trous et celles de l'arbre."],
    "mega-ce2-fractions": ["Le quart, c'est partager en 4 parts égales : on divise {n} par 4.", "La moitié, c'est partager en 2 : on divise {n} par 2.", "On enlève les deux cadeaux du nombre de départ."],
    "mega-ce2-km": ["1 km = 1 000 m : on transforme les kilomètres en mètres.", "On ajoute les {b} m du matin.", "On ajoute les {c} m de l'après-midi."],
    "mega-ce2-fois10": ["L'eau d'un jour : {b} éléphants qui boivent chacun {a} litres. C'est une multiplication.", "Pour 10 jours, on multiplie par 10 : un zéro de plus !", "Il a déjà {c} litres : on calcule ce qui manque."]
  };
  ALL.forEach((m) => { if (EXPLAIN[m.id]) m.problem.explain = EXPLAIN[m.id]; });
  // la question posée : la dernière phrase de l'énoncé
  const questionOf = (text) => { const parts = text.match(/[^.!?]+[.!?]/g) || [text]; return (parts.filter((s) => /\?/.test(s)).pop() || parts.pop()).trim(); };
  const byId = Object.fromEntries(ALL.map((m) => [m.id, m]));
  const PRIZE = { cp: 50, ce2: 50 }; // même récompense en CP et en CE2

  /* ---------- la fiche d'identité de chaque animal ----------
     kind : son espèce ; home : d'où il vient ; eats : ce qu'il mange (food = l'emoji de son repas) ;
     fact : le « le savais-tu ? » ; move : sa façon de bouger dans l'enclos ; cry : son petit cri */
  const FACTS = {
    girafe: { kind: "une girafe", home: "la savane d'Afrique, là où il fait très chaud", eats: "des feuilles d'acacia, tout en haut des arbres", food: "🌿", move: "walk", cry: "Mmmh !",
      fact: "Je mesure jusqu'à 5 mètres, plus haut qu'une maison ! Et ma langue est violette, longue comme une règle de 50 centimètres." },
    panda: { kind: "un panda géant", home: "les forêts de bambous, dans les montagnes de Chine", eats: "du bambou, du bambou… et encore du bambou !", food: "🎋", move: "roll", cry: "Miam miam !",
      fact: "Je mange pendant 12 heures par jour ! À ma naissance, je pesais à peine 100 grammes, autant qu'une pomme." },
    kangourou: { kind: "un kangourou", home: "l'Australie, un pays-continent tout au bout du monde", eats: "de l'herbe et des feuilles", food: "🌱", move: "hop", cry: "Boing !",
      fact: "Je fais des bonds de 8 mètres ! Les bébés kangourous s'appellent des joeys et grandissent dans la poche de leur maman." },
    paresseux: { kind: "un paresseux", home: "les forêts tropicales d'Amérique du Sud", eats: "des feuilles, des bourgeons et des fruits", food: "🍃", move: "slow", cry: "Bâââille…",
      fact: "Je dors jusqu'à 15 heures par jour, la tête en bas ! Je descends de mon arbre une seule fois par semaine." },
    zebre: { kind: "un zèbre", home: "les grandes plaines d'Afrique", eats: "de l'herbe, beaucoup d'herbe", food: "🌾", move: "gallop", cry: "Hiii !",
      fact: "Chaque zèbre a des rayures uniques, comme les empreintes de tes doigts. Il n'y a pas deux zèbres pareils !" },
    flamant: { kind: "un flamant rose", home: "les lacs salés d'Afrique, d'Amérique, et même de Camargue, en France", eats: "de toutes petites crevettes", food: "🦐", move: "wade", cry: "Couac !",
      fact: "Ce sont les crevettes que je mange qui me rendent rose ! Quand j'étais bébé, j'étais tout gris. Et je dors sur une seule patte." },
    dauphin: { kind: "un dauphin", home: "les mers et les océans du monde entier", eats: "des poissons et des calamars", food: "🐟", move: "swim", cry: "Hiii hiii !",
      fact: "Je respire par un trou sur ma tête. Chaque dauphin a son propre sifflement, comme un prénom !" },
    baleine: { kind: "une baleine", home: "les grands océans, des mers glacées aux mers chaudes", eats: "du krill, de minuscules crevettes, des tonnes chaque jour", food: "🦐", move: "swim", cry: "Bloup !",
      fact: "La baleine bleue est le plus grand animal de la Terre, plus longue que trois bus ! Son cœur est gros comme une petite voiture." },
    herisson: { kind: "un hérisson", home: "les jardins et les bois de France et d'Europe", eats: "des insectes, des vers de terre et des limaces", food: "🐛", move: "roll", cry: "Pfff pfff !",
      fact: "J'ai environ 6 000 piquants ! Quand j'ai peur, je me roule en boule, et en hiver je dors pendant des mois." },
    perroquet: { kind: "un perroquet ara", home: "les forêts d'Amérique du Sud", eats: "des graines, des fruits et des noix", food: "🌰", move: "fly", cry: "Coco !",
      fact: "Je peux imiter ta voix ! Certains perroquets vivent plus de 60 ans, peut-être plus longtemps que ton papi." },
    ours: { kind: "un ours brun", home: "les forêts d'Europe, d'Asie et d'Amérique du Nord", eats: "de tout : des baies, du poisson, des racines… et du miel !", food: "🍯", move: "walk", cry: "Grrr !",
      fact: "En hiver, je dors dans ma tanière pendant des mois. Mon nez sent les odeurs sept fois mieux que celui d'un chien !" },
    chameau: { kind: "un chameau", home: "les déserts d'Asie, où il fait chaud le jour et froid la nuit", eats: "des herbes sèches et des plantes piquantes", food: "🌵", move: "walk", cry: "Blooaar !",
      fact: "Mes deux bosses ne sont pas remplies d'eau mais de graisse ! Je peux boire 100 litres d'eau en 10 minutes." }
  };
  Object.assign(FACTS, EXTRA_FACTS);
  ALL.forEach((m) => Object.assign(m.animal, FACTS[m.animal.id] || {}));
  // tous les animaux à gagner (l'animal de chaque méga défi est tiré au hasard parmi ceux qu'on n'a pas encore)
  const ANIMALS = Object.fromEntries(ALL.map((m) => [m.animal.id, m.animal]));

  /* ---------- la voix de chaque animal ----------
     Une voix naturelle différente (France, Belgique, Québec, Suisse) avec son débit et sa hauteur :
     la baleine parle grave et lentement, le perroquet aigu et vite, le paresseux… très… lentement.
     Elles sont ajoutées à audio.cast (config.js) : le moteur de voix les trouve par leur nom. */
  const VOICES = {
    girafe: [["Vivienne", "Denise Online"], 0.95, 1.08], panda: [["Jean Online", "Henri Online"], 0.9, 1.0],
    kangourou: [["Charline Online", "Eloise Online"], 1.2, 1.2], paresseux: [["Gerard Online", "Henri Online"], 0.7, 0.88],
    zebre: [["Antoine Online", "Rémy"], 1.15, 1.08], flamant: [["Denise Online", "Vivienne"], 1.05, 1.25],
    dauphin: [["Eloise Online"], 1.2, 1.38], baleine: [["Thierry Online", "Henri Online"], 0.8, 0.72],
    herisson: [["Fabrice Online", "Rémy"], 1.12, 1.15], perroquet: [["Sylvie Online", "Charline Online"], 1.28, 1.45],
    ours: [["Henri Online", "Gerard Online"], 0.86, 0.78], chameau: [["Gerard Online", "Antoine Online"], 0.9, 0.9],
    manchot: [["Remy Online", "Rémy", "Fabrice Online"], 1.1, 1.2], koala: [["Ariane Online", "Vivienne"], 0.82, 1.05],
    ecureuil: [["Eloise Online", "Charline Online"], 1.3, 1.35], pieuvre: [["Charline Online", "Sylvie Online"], 1.0, 1.1],
    guepard: [["Antoine Online", "Henri Online"], 1.25, 1.0], elephant: [["Thierry Online", "Jean Online"], 0.85, 0.82],
    raton: [["Eloise", "Charline"], 1.05, 1.16], castor: [["Jean", "Henri"], 0.92, 0.93],
    chien: [["Antoine", "Rémy"], 1.13, 1.1], coccinelle: [["Charline", "Vivienne"], 1.15, 1.28],
    blaireau: [["Fabrice", "Thierry"], 0.85, 0.82], loup: [["Rémy", "Henri"], 0.9, 0.9],
    canard: [["Yves", "Gérard"], 1.05, 1.13], "chauve-souris": [["Sylvie", "Ariane"], 0.95, 1.15]
  };
  const castOf = (id) => { const v = VOICES[id] || [[], 1, 1.2]; return { voices: v[0], rate: v[1], pitch: v[2] }; };
  try { const cast = (window.GAME_CONFIG.audio.cast = window.GAME_CONFIG.audio.cast || {}); Object.keys(VOICES).forEach((id) => { if (!cast[id]) cast[id] = castOf(id); }); } catch (e) {}
  const says = (a, text, mood) => { const c = castOf(a.id); return { text, speaker: a.id, mood: mood || "praise", rate: c.rate, pitch: c.pitch }; };

  /* ---------- le cri de chaque animal (synthétisé) : [fréquence, début, durée, forme, volume] ---------- */
  const T = (f, t, d, w, v) => [f, t, d, w || "sine", v || 0.08];
  const CRIES = {
    girafe: [T(330, 0, 0.18, "triangle"), T(294, 0.16, 0.3, "triangle")],
    panda: [T(700, 0, 0.05, "square", 0.04), T(650, 0.12, 0.05, "square", 0.04), T(720, 0.24, 0.05, "square", 0.04), T(520, 0.4, 0.25, "triangle")],
    kangourou: [T(200, 0, 0.12), T(400, 0.08, 0.12), T(800, 0.16, 0.1)],
    paresseux: [T(260, 0, 0.6, "triangle", 0.07), T(220, 0.5, 0.8, "triangle", 0.06), T(196, 1.2, 0.6, "triangle", 0.05)],
    zebre: [T(900, 0, 0.08, "sawtooth", 0.04), T(820, 0.07, 0.08, "sawtooth", 0.04), T(740, 0.14, 0.08, "sawtooth", 0.04), T(660, 0.21, 0.08, "sawtooth", 0.04), T(560, 0.28, 0.2, "sawtooth", 0.035)],
    flamant: [T(520, 0, 0.14, "square", 0.05), T(470, 0.16, 0.2, "square", 0.05)],
    dauphin: [T(1800, 0, 0.06), T(2400, 0.06, 0.06), T(2000, 0.12, 0.06), T(2700, 0.18, 0.08), T(2200, 0.3, 0.06), T(2900, 0.36, 0.1)],
    baleine: [T(150, 0, 0.6, "sine", 0.12), T(120, 0.5, 0.7, "sine", 0.12), T(180, 1.1, 0.8, "sine", 0.1)],
    herisson: [T(1500, 0, 0.03, "square", 0.03), T(1300, 0.08, 0.03, "square", 0.03), T(1600, 0.16, 0.03, "square", 0.03), T(1400, 0.24, 0.03, "square", 0.03)],
    perroquet: [T(900, 0, 0.1, "square", 0.05), T(1250, 0.1, 0.12, "square", 0.05), T(900, 0.3, 0.1, "square", 0.05), T(1250, 0.4, 0.14, "square", 0.05)],
    ours: [T(95, 0, 0.4, "sawtooth", 0.07), T(80, 0.3, 0.5, "sawtooth", 0.07)],
    chameau: [T(160, 0, 0.3, "sawtooth", 0.06), T(130, 0.25, 0.35, "sawtooth", 0.06), T(170, 0.55, 0.3, "sawtooth", 0.05)],
    manchot: [T(600, 0, 0.12, "square", 0.04), T(800, 0.12, 0.12, "square", 0.04), T(600, 0.24, 0.12, "square", 0.04), T(900, 0.36, 0.2, "square", 0.04)],
    koala: [T(110, 0, 0.25, "sawtooth", 0.05), T(140, 0.22, 0.25, "sawtooth", 0.05), T(110, 0.44, 0.3, "sawtooth", 0.05)],
    ecureuil: [T(2200, 0, 0.04), T(2400, 0.06, 0.04), T(2200, 0.12, 0.04), T(2400, 0.18, 0.04), T(2600, 0.24, 0.06)],
    pieuvre: [T(400, 0, 0.1), T(500, 0.1, 0.1), T(350, 0.2, 0.15), T(600, 0.38, 0.2)],
    guepard: [T(1600, 0, 0.08, "triangle"), T(1900, 0.1, 0.12, "triangle")],
    elephant: [T(400, 0, 0.1, "sawtooth", 0.05), T(600, 0.08, 0.15, "sawtooth", 0.06), T(900, 0.2, 0.5, "sawtooth", 0.06)],
    raton: [T(470, 0, 0.1, "triangle", 0.06), T(580, 0.15, 0.12, "triangle", 0.06)],
    castor: [T(240, 0, 0.12, "triangle", 0.08), T(-420, 0.11, 0.3, "sine", 0.05)],
    chien: [T(200, 0, 0.14, "sawtooth", 0.06), T(250, 0.23, 0.13, "sawtooth", 0.06)],
    coccinelle: [T(760, 0, 0.2, "triangle", 0.035), T(820, 0.16, 0.18, "triangle", 0.03)],
    blaireau: [T(110, 0, 0.24, "triangle", 0.07), T(135, 0.27, 0.12, "triangle", 0.06)],
    loup: [T(330, 0, 0.24, "sine", 0.08), T(400, 0.17, 0.42, "sine", 0.08), T(295, 0.48, 0.4, "sine", 0.055)],
    canard: [T(390, 0, 0.14, "square", 0.05), T(330, 0.2, 0.16, "square", 0.05)],
    "chauve-souris": [T(1800, 0, 0.06, "sine", 0.05), T(2100, 0.12, 0.07, "sine", 0.05)]
  };
  // les nouveaux animaux : voix et cri synthétisé
  Object.assign(VOICES, {
    tortue: [["Denise Online", "Vivienne"], 0.75, 0.95], grenouille: [["Charline Online", "Eloise Online"], 1.2, 1.3], phoque: [["Jean Online", "Antoine Online"], 1.05, 1.15],
    lion: [["Henri Online", "Gerard Online"], 0.9, 0.78], hippo: [["Gerard Online", "Thierry Online"], 0.88, 0.8], tigre: [["Antoine Online", "Remy Online"], 1.05, 0.92]
  });
  try { const cast = window.GAME_CONFIG.audio.cast; ["tortue", "grenouille", "phoque", "lion", "hippo", "tigre"].forEach((id) => { if (!cast[id]) cast[id] = castOf(id); }); } catch (e) {}
  Object.assign(CRIES, {
    tortue: [T(180, 0, 0.3, "triangle", 0.06), T(160, 0.4, 0.4, "triangle", 0.05)],
    grenouille: [T(130, 0, 0.12, "sawtooth", 0.06), T(110, 0.14, 0.16, "sawtooth", 0.06), T(130, 0.45, 0.12, "sawtooth", 0.06), T(110, 0.59, 0.16, "sawtooth", 0.06)],
    phoque: [T(500, 0, 0.12, "square", 0.05), T(420, 0.18, 0.14, "square", 0.05), T(520, 0.4, 0.16, "square", 0.05)],
    lion: [T(110, 0, 0.5, "sawtooth", 0.08), T(90, 0.4, 0.7, "sawtooth", 0.07)],
    hippo: [T(150, 0, 0.18, "square", 0.06), T(130, 0.2, 0.18, "square", 0.06), T(120, 0.4, 0.3, "square", 0.05)],
    tigre: [T(140, 0, 0.35, "sawtooth", 0.07), T(220, 0.3, 0.3, "sawtooth", 0.06), T(120, 0.55, 0.5, "sawtooth", 0.06)]
  });

  /* ---------- VRAIS CRIS D'ANIMAUX ----------
     Enregistrements libres de droits venant de Wikimedia Commons, rangés dans media/animaux/
     (auteurs et licences : media/animaux/CREDITS.md). On en joue un extrait de quelques secondes,
     avec un fondu. S'il manque ou ne se lit pas, on joue le cri synthétisé. */
  const SOUNDS = window.ANIMAL_SOUNDS || {};
  let playing = null;
  function realCry(a) {
    const f = SOUNDS[a.id];
    if (!f) return false;
    try {
      if (playing) { playing.pause(); playing = null; }
      const au = new Audio("media/animaux/" + f.file);
      au.volume = f.vol || 0.8;
      if (f.start) au.currentTime = f.start;
      let fell = false;
      const fallback = () => { if (fell) return; fell = true; try { Snd.tune(CRIES[a.id] || []); } catch (e) {} };
      au.addEventListener("error", fallback);
      const p = au.play();
      if (p && p.catch) p.catch(fallback);
      playing = au;
      const len = (f.len || 3) * 1000;
      setTimeout(() => { // fondu de fin
        let v = au.volume;
        const iv = setInterval(() => { v -= 0.08; if (v <= 0) { clearInterval(iv); au.pause(); if (playing === au) playing = null; } else au.volume = v; }, 40);
      }, Math.max(0, len - 500));
      return true;
    } catch (e) { return false; }
  }
  const cry = (a) => { if (Snd.isMuted && Snd.isMuted()) return; if (realCry(a)) return; try { if (CRIES[a.id]) Snd.tune(CRIES[a.id]); } catch (e) {} };
  const firstName = (a) => a.name.split(" ")[0];
  // la présentation complète, dite par l'animal avec sa voix
  const capitalized = (text) => text.charAt(0).toUpperCase() + text.slice(1);
  const intro = (a) => [
    a.hello,
    "Je suis " + a.kind + ". Mon habitat ? " + capitalized(a.home) + ".",
    "Ce que je mange ? " + capitalized(a.eats) + ".",
    "Le savais-tu ? " + a.fact
  ].map((text, i) => ({ ...says(a, text, i === 0 ? "wonder" : "instruction"), key: "mega_animal_" + a.id + "_" + (i + 1) }));
  const card = (a) => '<div class="mg-id"><div class="mg-id-row"><span>🏷️</span><div><small>Je m\'appelle</small><b>' + a.name + "</b></div></div>" +
    '<div class="mg-id-row"><span>🌍</span><div><small>Je viens de</small>' + a.home + "</div></div>" +
    '<div class="mg-id-row"><span>' + a.food + "</span><div><small>Je mange</small>" + a.eats + "</div></div>" +
    '<div class="mg-id-row fact"><span>💡</span><div><small>Le savais-tu ?</small>' + a.fact + "</div></div></div>";
  const classOf = (m) => (MEGAS.cp.includes(m) ? "cp" : "ce2");

  /* ---------- sauvegarde ---------- */
  const book = () => {
    const s = H.state(); const b = (s.megas = s.megas || {}); b.done = b.done || {}; b.zoo = b.zoo || [];
    if (!b.won) { // anciennes sauvegardes : chaque méga défi réussi avait son animal attitré
      b.won = {};
      ALL.forEach((m) => { if (b.done[m.id] > 0 && b.zoo.includes(m.animal.id)) b.won[m.id] = m.animal.id; });
    }
    return b;
  };
  const teacher = (text, mood) => ({ text, speaker: "chouette", mood: mood || "instruction" });
  const plain = (s) => String(s).replace(/<[^>]+>/g, " ").replace(/(\d+)\/(\d+)/g, "$1 sur $2").replace(/= \?/g, " égale combien ?").replace(/×/g, " fois ").replace(/÷/g, " divisé par ").replace(/−/g, " moins ").replace(/cm²/g, " centimètres carrés").replace(/m²/g, " mètres carrés").replace(/\s+/g, " ").trim();
  const problemSpeech = (q) => plain(q.speech || q.text);
  function lessonVoice(m, i) {
    const greeting = i === 0 ? "Bonjour ! Aujourd'hui, une notion de " + m.from + " : " + m.title.toLowerCase() + ". " : "";
    return { ...teacher(greeting + plain(m.lesson[i][1])), key: "mega_lesson_" + m.id + "_" + (i + 1) };
  }

  /* ---------- écran : la liste des méga défis ---------- */
  let cur = null; // { m, phase, slide, ok, q, wrong }
  let showAll = false;
  function show() {
    cur = null; Snd.stop();
    const cls = H.classe(), b = book();
    const list = showAll ? ALL : MEGAS[cls] || MEGAS.cp;
    app.innerHTML = '<div class="screen megas"><header class="bar"><button class="btn-round" data-act="home" aria-label="Accueil">🏠</button><div class="title">🦁 Méga défis</div>' + H.coinPill() + "</header>" +
      '<main class="mg-main"><div class="mg-intro"><span class="mg-intro-ico">🎓</span><p>Des défis <b>de la classe du dessus</b> ! D\'abord <b>📖 une leçon</b> de Professeure Chouette, puis <b>🎯 un entraînement</b>, <b>🧩 les étapes</b> du problème avec un exemple, et enfin <b>🏆 un méga problème</b>. Réussis-le et <b>un animal mystère</b> sort de sa caisse pour rejoindre ton enclos. Lequel ? Surprise !</p></div>' +
      '<div class="mg-list">' + list.map((m, i) => {
        const won = b.done[m.id] > 0, got = ANIMALS[b.won[m.id]];
        return '<button class="mg-card' + (won ? " won" : "") + '" data-mega="' + m.id + '" style="--i:' + i + '">' +
          '<span class="mg-from">Notion de ' + m.from + "</span>" +
          '<span class="mg-ico">' + m.icon + "</span><b>" + m.title + "</b>" +
          '<span class="mg-steps"><i>📖</i><i>🎯</i><i>🧩</i><i>🏆</i></span>' +
          '<span class="mg-prize">' + (won ? (got ? '✅ <span class="mg-animal">' + got.e + "</span> " + got.name : "✅ Réussi !") : '<span class="mg-mystery">❓</span> Animal mystère · +' + PRIZE[classOf(m)] + " 🪙") + "</span></button>";
      }).join("") + "</div>" +
      '<button class="pl-link" data-mg="toggle">' + (showAll ? "Voir seulement les méga défis de ma classe" : "👀 Voir aussi les méga défis des autres classes") + "</button></main></div>";
    Enclos.refresh();
  }

  /* ---------- écran : la leçon ---------- */
  function lessonHTML(m, i) {
    const [title, text, visual] = m.lesson[i], n = m.lesson.length;
    return '<div class="screen mega-play"><header class="bar"><button class="btn-round" data-mg="list" aria-label="Retour">⬅️</button><div class="title">' + m.icon + " " + m.title + "</div>" + H.coinPill() + "</header>" +
      '<main class="mg-play">' + path(0) +
      '<section class="mg-lesson"><div class="mg-teacher">' + H.figure("chouette", "idle") + '<span class="mg-cap">🎓</span><small>Professeure Chouette</small></div>' +
      '<div class="mg-slide"><span class="mg-new">✨ Nouvelle notion · ' + (i + 1) + " / " + n + "</span><h2>" + title + "</h2><p>" + text + '</p><div class="mg-visual">' + visual + "</div>" +
      '<div class="mg-nav">' + (i > 0 ? '<button class="ghost" data-mg="prev">⬅️ Avant</button>' : "") + '<button class="ghost" data-mg="say">🔊 Réécouter</button>' +
      (i < n - 1 ? '<button class="big" data-mg="next">Suivant ➡️</button>' : '<button class="big" data-mg="train">🎯 Je m\'entraîne !</button>') + "</div></div></section></main></div>";
  }
  const path = (k) => '<div class="mg-path">' + [["📖", "Leçon"], ["🎯", "Entraînement"], ["🧩", "Les étapes"], ["🏆", "Méga problème"]].map(([e, t], i) => '<span class="' + (i < k ? "done" : i === k ? "on" : "") + '">' + e + " " + t + "</span>").join('<i>➜</i>') + "</div>";
  function lesson(i) {
    const m = cur.m; cur.phase = "lesson"; cur.slide = i;
    app.innerHTML = lessonHTML(m, i);
    Snd.speak(lessonVoice(m, i));
  }

  /* ---------- écran : l'entraînement ---------- */
  const GOAL = 3;
  function practice() {
    const m = cur.m; cur.phase = "practice"; cur.wrong = 0;
    let q, tries = 0;
    do { q = pick(m.practice)(); tries++; } while (cur.q && q.q === cur.q.q && tries < 10);
    cur.q = q;
    app.innerHTML = '<div class="screen mega-play"><header class="bar"><button class="btn-round" data-mg="list" aria-label="Retour">⬅️</button><div class="title">' + m.icon + " " + m.title + "</div>" + H.coinPill() + "</header>" +
      '<main class="mg-play">' + path(1) + '<section class="mg-train"><div class="mg-score">' + Array.from({ length: GOAL }, (_, i) => '<i class="' + (i < cur.ok ? "on" : "") + '">⭐</i>').join("") + "</div>" +
      '<h2 class="mg-q">' + q.q + "</h2>" + (q.v ? '<div class="mg-visual">' + q.v + "</div>" : "") +
      '<div class="mg-opts">' + q.options.map((o) => '<button class="mg-opt" data-opt="' + o.replace(/"/g, "&quot;") + '">' + o + "</button>").join("") + "</div>" +
      '<div class="mg-tip" hidden></div><div class="mg-nav"><button class="ghost" data-mg="say">🔊 Réécouter</button><button class="ghost" data-mg="relesson">📖 Revoir la leçon</button></div></section></main></div>';
    Snd.speak([teacher(plain(q.q), "instruction")]);
  }
  function answer(btn) {
    const q = cur.q;
    if (!q || btn.disabled) return;
    if (btn.dataset.opt === q.answer) {
      cur.ok++;
      btn.classList.add("good");
      app.querySelectorAll(".mg-opt").forEach((b) => (b.disabled = true));
      Snd.sfx("correct", cur.ok + 1);
      const s = app.querySelectorAll(".mg-score i")[cur.ok - 1]; if (s) s.classList.add("on", "pop");
      if (cur.ok >= GOAL) { Snd.speak(teacher(pick(["Excellent ! Tu as compris la nouvelle notion. Maintenant, je vais te montrer comment résoudre un problème, étape par étape.", "Bravo ! Avant le méga problème, regardons ensemble comment on le résout."]), "praise")); return setTimeout(() => cur && example(), 1800); }
      Snd.speak(teacher(pick(["Bravo !", "Exactement !", "Super, c'est ça !", "Tu as tout compris !"]), "praise"));
      return setTimeout(() => cur && cur.phase === "practice" && practice(), 1300);
    }
    cur.wrong++;
    btn.disabled = true; btn.classList.add("bad");
    Snd.sfx("wrong");
    const tip = app.querySelector(".mg-tip");
    if (cur.wrong >= 2) { // on ne donne pas la réponse : on passe à une autre question
      tip.hidden = false; tip.innerHTML = "💡 " + q.tip + "<br><b>On essaie avec une autre question !</b>";
      Snd.speak([teacher("Pas grave ! " + plain(q.tip), "gentle"), teacher("On essaie avec une autre question.", "gentle")]);
      app.querySelectorAll(".mg-opt").forEach((b) => (b.disabled = true));
      return setTimeout(() => cur && cur.phase === "practice" && practice(), 4200);
    }
    tip.hidden = false; tip.innerHTML = "💡 " + q.tip;
    Snd.speak(teacher("Presque ! " + plain(q.tip), "gentle"));
  }

  /* ---------- 🧩 LES ÉTAPES : un exemple résolu, puis « À toi ! » étape par étape ----------
     Avant le méga problème, l'enfant voit Professeure Chouette résoudre un problème du même modèle
     (autres nombres), en expliquant POURQUOI on fait chaque calcul. Puis il résout lui-même un autre
     problème du même modèle, une étape à la fois, avec de l'aide à chaque étape. */
  const METHOD = '<div class="mg-method"><span>📖 Je lis</span><i>➜</i><span>🔎 Je cherche ce qu\'on demande</span><i>➜</i><span>🧮 Je calcule étape par étape</span><i>➜</i><span>✅ Je vérifie</span></div>';
  const stepsHead = (m, badge) => '<div class="screen mega-play"><header class="bar"><button class="btn-round" data-mg="list" aria-label="Retour">⬅️</button><div class="title">' + m.icon + " " + m.title + "</div>" + H.coinPill() + "</header>" +
    '<main class="mg-play">' + path(2) + '<section class="mg-steps-wrap"><div class="mg-teacher small">' + H.figure("chouette", "idle") + '<span class="mg-cap">🎓</span></div><div class="mg-slide mg-stepcard"><span class="mg-new">' + badge + "</span>";
  const stepLi = (i, why, calc, cls) => '<li class="' + (cls || "") + '"><span class="mg-sn">Étape ' + (i + 1) + '</span><p class="mg-why">' + why + '</p><p class="mg-calc">' + calc.replace(/= \?/, '= <b class="bq-q">?</b>') + "</p></li>";
  const problemBox = (q) => '<div class="mg-ptext">' + q.text + '</div>' +
    (q.visual ? '<div class="mg-visual">' + q.visual + "</div>" : "") +
    '<p class="mg-ask">🔎 <b>Ce qu\'on cherche :</b> ' + questionOf(q.text) + "</p>";
  const resultOf = (q) => N(q.answer) + (q.unit ? " " + q.unit : "");
  function sayProblem() {
    const q = cur.phase === "example" ? cur.ex : cur.gq;
    if (!q) return;
    if (cur.phase === "guided" && cur.gi < q.vals.length) return Snd.speak([teacher(plain(q.why[cur.gi] || "")), teacher(plain(q.hide[cur.gi]))]);
    Snd.speak([teacher(problemSpeech(q))]);
  }

  // 1. l'exemple résolu
  function example() {
    const m = cur.m;
    cur.phase = "example"; cur.ex = window.BonusQuest.build(m.problem); cur.exI = 0;
    if (!cur.ex) return problem();
    renderExample(true);
  }
  function renderExample(first) {
    const m = cur.m, q = cur.ex, n = q.vals.length, k = cur.exI, replay = book().done[m.id] > 0;
    app.innerHTML = stepsHead(m, "👀 Exemple résolu par Professeure Chouette") +
      (first ? METHOD : "") + problemBox(q) +
      '<ol class="mg-stepl">' + q.steps.slice(0, k).map((s, i) => stepLi(i, q.why[i] || "", s, "solved" + (i === k - 1 ? " fresh" : ""))).join("") + "</ol>" +
      (k >= n ? '<div class="mg-result">✅ Réponse : <b>' + resultOf(q) + "</b></div>" +
        '<p class="mg-verify">✔️ Je vérifie : est-ce que ma réponse répond bien à la question ? Est-ce que le nombre est logique ?</p>' : "") +
      '<div class="mg-nav"><button class="ghost" data-mg="say">🔊 Réécouter</button>' +
      (k < n ? '<button class="big" data-mg="exnext">' + (k === 0 ? "Étape 1 ➡️" : "Étape " + (k + 1) + " ➡️") + "</button>" : '<button class="big" data-mg="guided">✏️ À toi, étape par étape !</button>') +
      (replay && k < n ? '<button class="ghost" data-mg="final">⏭️ Passer au méga problème</button>' : "") + "</div></div></section></main></div>";
    if (first) {
      Snd.speak([teacher("Regarde comment on résout ce genre de problème. Une bonne méthode : je lis, je cherche ce qu'on demande, je calcule étape par étape, puis je vérifie."),
        teacher(problemSpeech(q)), teacher("Ce qu'on cherche : " + plain(questionOf(q.text)))]);
    }
  }
  function exampleNext() {
    const q = cur.ex, i = cur.exI++;
    renderExample(false);
    Snd.sfx("pop");
    const segs = [teacher("Étape " + (i + 1) + ". " + plain(q.why[i] || "")), teacher(plain(q.steps[i]))];
    if (cur.exI >= q.vals.length) segs.push(teacher("Et voilà la réponse : " + plain(resultOf(q)) + ". Je vérifie toujours que ma réponse répond bien à la question.", "praise"));
    Snd.speak(segs);
  }

  // 2. à toi : un autre problème du même modèle, une étape à la fois
  function guided() {
    const m = cur.m;
    let q, t = 0;
    do { q = window.BonusQuest.build(m.problem); t++; } while (q && cur.ex && q.text === cur.ex.text && q.visual === cur.ex.visual && t < 20);
    cur.phase = "guided"; cur.gq = q; cur.gi = 0; cur.gw = 0;
    if (!q) return problem();
    renderGuided(true);
  }
  function stepChoices(q, i) {
    const v = q.vals[i], prev = i > 0 ? q.vals[i - 1] : v + 3;
    return choices(N(v), [v + 1, v - 1, v + 10, v - 10, prev, v * 2, v + 2].filter((x) => Number.isInteger(x) && x >= 0 && x !== v).map(N));
  }
  function renderGuided(first) {
    const m = cur.m, q = cur.gq, n = q.vals.length, i = cur.gi;
    const done = i >= n;
    app.innerHTML = stepsHead(m, "✏️ À toi ! Un autre problème, étape par étape") + problemBox(q) +
      '<ol class="mg-stepl">' + q.steps.slice(0, i).map((s, j) => stepLi(j, q.why[j] || "", s, "solved")).join("") +
      (done ? "" : stepLi(i, q.why[i] || "", q.hide[i], "current")) + "</ol>" +
      (done ? '<div class="mg-result">🎉 Tu as trouvé : <b>' + resultOf(q) + "</b></div>" +
        '<p class="mg-verify">Tu sais faire toutes les étapes ! Le méga problème se résout de la même façon. Prends ton papier !</p>' +
        '<div class="mg-nav"><button class="big" data-mg="final">🏆 Au méga problème !</button></div>'
        : '<p class="mg-pick">Quel est le résultat de l\'étape ' + (i + 1) + " ? <small>(calcule sur ton papier)</small></p>" +
          '<div class="mg-opts">' + stepChoices(q, i).map((o) => '<button class="mg-opt" data-opt="' + o + '">' + o + "</button>").join("") + "</div>" +
          '<div class="mg-tip" hidden></div><div class="mg-nav"><button class="ghost" data-mg="say">🔊 Réécouter</button><button class="ghost" data-mg="reexample">👀 Revoir l\'exemple</button></div>') +
      "</div></section></main></div>";
    if (first) Snd.speak([teacher("À toi maintenant ! Voici un autre problème du même genre. On le fait ensemble, une étape à la fois."), teacher(problemSpeech(q)), teacher("Étape 1. " + plain(q.why[0] || ""))]);
  }
  function guidedAnswer(btn) {
    const q = cur.gq, i = cur.gi, n = q.vals.length;
    if (!q || btn.disabled || i >= n) return;
    if (btn.dataset.opt === N(q.vals[i])) {
      btn.classList.add("good");
      app.querySelectorAll(".mg-opt").forEach((b) => (b.disabled = true));
      Snd.sfx("correct", i + 2);
      cur.gi++; cur.gw = 0;
      if (cur.gi >= n) {
        Snd.speak(teacher(pick(["Bravo ! Tu as résolu le problème tout seul, étape par étape ! Tu es prêt pour le méga problème.", "Génial ! Toutes les étapes sont justes. En route pour le méga problème !"]), "praise"));
        return setTimeout(() => cur && cur.phase === "guided" && renderGuided(false), 1100);
      }
      Snd.speak([teacher(pick(["Juste !", "Bravo, c'est ça !", "Exactement !"]), "praise"), teacher("Étape " + (cur.gi + 1) + ". " + plain(q.why[cur.gi] || ""))]);
      return setTimeout(() => cur && cur.phase === "guided" && renderGuided(false), 1100);
    }
    cur.gw++;
    btn.disabled = true; btn.classList.add("bad");
    Snd.sfx("wrong");
    const tip = app.querySelector(".mg-tip");
    tip.hidden = false;
    if (cur.gw === 1) {
      tip.innerHTML = "💡 Relis bien : " + (q.why[i] || "") + "<br>Pose le calcul sur ton papier : <b>" + q.hide[i] + "</b>";
      return Snd.speak(teacher("Presque ! " + plain(q.why[i] || "") + " Pose le calcul sur ton papier.", "gentle"));
    }
    app.querySelectorAll(".mg-opt").forEach((b) => (b.disabled = true));
    if (i < n - 1) { // étape intermédiaire : on montre le calcul pour pouvoir continuer
      tip.innerHTML = "👀 Regarde : <b>" + q.steps[i] + "</b><br>Retiens bien ce calcul, on continue avec ce résultat !" +
        '<div class="mg-nav"><button class="big" data-mg="gnext">Étape suivante ➡️</button></div>';
      return Snd.speak(teacher("Regarde bien : " + plain(q.steps[i]) + ". On continue avec ce résultat.", "gentle"));
    }
    // dernière étape : on ne donne pas la réponse finale
    tip.innerHTML = "💡 Ce n'est pas grave ! Le dernier calcul, tu le referas dans le méga problème : <b>" + q.hide[i] + "</b>" +
      '<div class="mg-nav"><button class="ghost" data-mg="guided">🔁 Un autre problème d\'entraînement</button><button class="big" data-mg="final">🏆 Au méga problème</button></div>';
    Snd.speak(teacher("Ce n'est pas grave. Tu peux t'entraîner sur un autre problème, ou essayer le méga problème.", "gentle"));
  }

  /* ---------- le méga problème ---------- */
  function problem() {
    const m = cur.m, b = book(), first = !(b.done[m.id] > 0), got = ANIMALS[b.won[m.id]];
    cur.phase = "problem";
    app.innerHTML = '<div class="screen mega-play"><header class="bar"><button class="btn-round" data-mg="list" aria-label="Retour">⬅️</button><div class="title">' + m.icon + " " + m.title + "</div>" + H.coinPill() + "</header>" +
      '<main class="mg-play">' + path(3) + '<section class="mg-final"><div class="mg-crate' + (first || !got ? "" : " open") + '"><span>' + (first || !got ? "📦" : got.e) + "</span></div>" +
      "<h2>" + (first ? "Un animal mystère attend dans cette caisse… Qui est-ce ?" : got ? got.name + " t'attend dans ton enclos !" : "Encore un méga problème ?") + "</h2>" +
      "<p>" + (first ? "On entend gratter… Résous le méga problème pour découvrir qui se cache dedans !" : "Tu peux refaire le méga problème pour gagner des pièces.") + "</p>" +
      '<button class="big" data-mg="open">🏆 Ouvrir le méga problème</button></section></main></div>';
    openProblem();
  }
  function openProblem() {
    const m = cur.m, cls = classOf(m), b = book(), first = !(b.done[m.id] > 0), cid = H.cid();
    let won = false, newAnimal = null;
    const ov = window.BonusQuest.open({
      tpl: m.problem, prize: first ? PRIZE[cls] : Math.round(PRIZE[cls] / 2), cid, cls: "mega",
      figureHTML: H.figure(cid, "idle"), title: "MÉGA DÉFI", chest: first ? "📦" : "🏆", badge: "🦁 Méga problème · notion de " + m.from,
      introSay: "Méga défi ! Voici un problème de " + m.from + ". Prends un papier et un crayon, et utilise ce que tu viens d'apprendre !",
      winText: "Tu as réussi le méga défi !", winSay: first ? "Incroyable ! Tu as réussi le méga défi ! Écoute… quelque chose bouge dans la caisse !" : "Encore réussi ! Tu es un champion des méga défis !",
      onWin: (coinsWon) => {
        won = true; H.addCoins(coinsWon); b.done[m.id] = (b.done[m.id] || 0) + 1;
        // l'animal mystère : tiré au hasard parmi ceux qu'on n'a pas encore
        if (first && !b.won[m.id]) { const pool = Object.keys(ANIMALS).filter((id) => !b.zoo.includes(id)); if (pool.length) { const id = pick(pool); b.won[m.id] = id; b.zoo.push(id); b.fresh = id; newAnimal = ANIMALS[id]; } }
        H.persist();
      },
      onClose: () => { if (won && newAnimal) reward(m, newAnimal); else if (won) show(); }
    });
    if (!ov) show();
  }

  /* ---------- la récompense : l'animal sort de sa caisse et se présente ---------- */
  const wait = (ms) => new Promise((r) => setTimeout(r, ms));
  // l'animal parle phrase par phrase, avec sa voix ; la bulle affiche ce qu'il dit (sous-titres)
  let talkId = 0; // une seule présentation à la fois
  async function talk(a, segs, bubble, host) {
    const my = ++talkId;
    for (const s of segs) {
      if (!host.isConnected || my !== talkId) return;
      if (bubble) { bubble.textContent = s.text; bubble.classList.remove("pop"); void bubble.offsetWidth; bubble.classList.add("pop"); }
      host.classList.add("talking");
      await Promise.all([Snd.speak(s), wait(Math.min(5200, 900 + s.text.length * 45))]);
      host.classList.remove("talking");
      if (!host.isConnected || my !== talkId) return;
    }
    if (bubble && host.isConnected && my === talkId) bubble.textContent = a.cry;
  }
  function reward(m, a) {
    cur = null;
    show();
    const ov = document.createElement("div");
    ov.className = "overlay mg-reward";
    ov.innerHTML = '<div class="mg-rw-rays"></div><div class="mg-rw-confetti" aria-hidden="true">' +
      Array.from({ length: 30 }, (_, i) => '<i style="--x:' + ((i * 41) % 100) + "%;--dl:" + ((i * 0.13) % 1.6).toFixed(2) + "s;--h:" + ((i * 47) % 360) + '"></i>').join("") + "</div>" +
      '<div class="mg-rw-stage"><div class="mg-rw-spot"></div><div class="mg-rw-box"><div class="mg-rw-crate">📦</div><div class="mg-rw-animal mv-' + a.move + '"><span>' + a.e + "</span></div>" +
      '<div class="mg-rw-food">' + a.food + '</div></div><div class="mg-rw-podium"></div><div class="mg-rw-bubble">' + a.cry + "</div></div>" +
      '<div class="card mg-rw-card"><span class="mg-new">🎉 Nouvel ami !</span><h2>' + a.name + "</h2>" + card(a) +
      '<div class="mg-nav"><button class="ghost" data-mg="hear" data-animal="' + a.id + '">🔊 Réécouter</button><button class="big" data-mg="enclos">🐾 Le mettre dans mon enclos</button></div></div>';
    app.querySelector(".screen").appendChild(ov);
    Snd.sfx("whoosh");
    [400, 800, 1200].forEach((ms) => setTimeout(() => ov.isConnected && Snd.sfx("crack"), ms));
    setTimeout(() => { if (!ov.isConnected) return; ov.classList.add("out"); Snd.sfx("hatch"); setTimeout(() => ov.isConnected && cry(a), 500); }, reduced() ? 50 : 1600);
    setTimeout(() => ov.isConnected && talk(a, intro(a), ov.querySelector(".mg-rw-bubble"), ov), reduced() ? 100 : 2700);
    // pendant qu'il parle, il fait son numéro : tour sur lui-même, saut, petite danse, il mange
    const star = ov.querySelector(".mg-rw-animal");
    let k = 0;
    const iv = setInterval(() => { if (!ov.isConnected) return clearInterval(iv); if (!reduced()) star.dataset.trick = ["spin", "jump", "wiggle", "eat", ""][k++ % 5]; }, 2000);
  }

  /* ---------- l'ENCLOS : sur le côté de l'écran, les animaux gagnés ----------
     Chaque animal vit sa vie : il se promène à sa façon (bonds, galop, nage, vol, roulade, dandinement…),
     en soulevant de la poussière ou des bulles, mange, dort, danse, fait des câlins à ses voisins
     et pousse son cri. Plus il est bas dans l'enclos, plus il est grand (effet de profondeur).
     La nuit (après 20 h), la lune et les étoiles se lèvent et les animaux dorment plus souvent.
     🔍 agrandit l'enclos ; toucher un animal ouvre sa fiche et il se présente avec sa voix. */
  const Enclos = (function () {
    const host = document.createElement("aside");
    host.className = "enclos";
    host.setAttribute("aria-label", "Mon enclos");
    let key = "", open = true, big = false, timer = null, info = null, lastCry = 0;
    try { const v = localStorage.getItem("ma-enclos-open"); open = v === null ? window.innerWidth > 760 : v === "1"; } catch (e) { open = window.innerWidth > 760; }
    const SHOW_ON = ".screen.home, .screen.map, .screen.megas, .screen.trophies, .screen.flame-modes";
    const SPEED = { walk: 9, gallop: 4, hop: 5, swim: 6, fly: 4, slow: 30, roll: 7, wade: 12, waddle: 14 }; // centièmes de seconde par % parcouru
    const TRAIL = { walk: "💨", gallop: "💨", hop: "💨", roll: "💨", waddle: "❄️", wade: "💧", swim: "🫧", fly: "✨", slow: "🍃" };
    const night = () => { const h = new Date().getHours(); return h >= 20 || h < 7; };
    const zoneOf = (a, water) => a.move === "swim" ? { x: [70, 93], y: [62, 90] } : a.move === "fly" ? { x: [8, 92], y: [22, 55] } :
      a.move === "slow" ? { x: [6, 30], y: [40, 66] } : { x: [8, water ? 60 : 92], y: [42, 88] };
    const depth = (el, y) => { el.style.setProperty("--s", (0.7 + y * 0.0065).toFixed(3)); el.style.zIndex = 2 + Math.round(y); };
    const animals = () => book().zoo.map((id) => ANIMALS[id]).filter(Boolean);
    function render() {
      if (!H) return;
      const b = book(), zoo = animals(), water = zoo.some((a) => a.water), n = night();
      host.classList.toggle("closed", !open);
      host.classList.toggle("big", big && open);
      host.classList.toggle("night", n);
      host.innerHTML = '<div class="enc-head"><button class="enc-toggle" data-enc="toggle" aria-expanded="' + open + '"><span>🐾 Mon enclos</span><b>' + zoo.length + " / " + ALL.length + "</b><i>" + (open ? "▾" : "▸") + "</i></button>" +
        (open ? '<button class="enc-zoom" data-enc="zoom" aria-label="' + (big ? "Réduire l'enclos" : "Agrandir l'enclos") + '">' + (big ? "↘️" : "🔍") + "</button>" : "") + "</div>" +
        '<div class="enc-pen' + (water ? " pond" : "") + '">' +
        '<div class="enc-hills"></div>' + (n ? '<div class="enc-moon">🌙</div><div class="enc-stars">✦ ✧ ✦ ✧ ✦</div>' : '<div class="enc-sun">☀️</div><div class="enc-cloud">☁️</div><div class="enc-cloud c2">☁️</div>') +
        '<div class="enc-path"></div>' + (water ? '<div class="enc-water"><i></i><i></i><span class="enc-lily">🪷</span></div>' : "") +
        '<div class="enc-tree">🌳</div><div class="enc-tree t2">🌴</div><div class="enc-hut">🛖</div><div class="enc-rock">🪨</div><div class="enc-deco d1">🌼</div><div class="enc-deco d2">🌷</div><div class="enc-deco d3">🍄</div><div class="enc-deco d4">🌱</div>' +
        (n ? '<div class="enc-firefly">✨</div>' : '<div class="enc-butterfly">🦋</div><div class="enc-butterfly b2">🦋</div>') +
        (zoo.length ? zoo.map((a, i) => {
          const z = zoneOf(a, water), x = z.x[0] + ((i * 37) % (z.x[1] - z.x[0])), y = z.y[0] + ((i * 23) % (z.y[1] - z.y[0]));
          return '<button class="enc-animal mv-' + a.move + (a.id === b.fresh ? " fresh" : "") + '" data-enc-animal="' + a.id + '" style="left:' + x + "%;top:" + y + "%;--s:" + (0.7 + y * 0.0065).toFixed(3) + ";z-index:" + (2 + Math.round(y)) + '" aria-label="' + a.name + '">' +
            '<span class="enc-shadow"></span><span class="enc-dir"><span class="enc-body">' + a.e + '</span></span><span class="enc-emote"></span></button>';
        }).join("") : '<p class="enc-empty">Réussis un <b>méga défi</b> pour accueillir ton premier animal !</p>') +
        '</div><div class="enc-fence"></div><div class="enc-info" hidden></div>';
      if (b.fresh) { const id = b.fresh; delete b.fresh; H.persist(); setTimeout(() => { const el = host.querySelector('[data-enc-animal="' + id + '"]'); if (el) el.classList.remove("fresh"); }, 2600); }
      startLife();
    }
    /* ----- la vie de l'enclos ----- */
    const busy = new Map();
    function emote(el, txt, ms) {
      const e = el.querySelector(".enc-emote");
      if (!e) return;
      e.textContent = txt; e.classList.remove("show"); void e.offsetWidth; e.classList.add("show");
      clearTimeout(e._t); e._t = setTimeout(() => e.classList.remove("show"), ms || 1800);
    }
    // petites traces derrière l'animal : poussière, bulles, flocons, étincelles
    function puff(el, ch) {
      const pen = host.querySelector(".enc-pen");
      if (!pen) return;
      const p = document.createElement("span");
      p.className = "enc-puff";
      p.textContent = ch;
      p.style.left = el.style.left; p.style.top = "calc(" + el.style.top + " + 10px)";
      p.style.setProperty("--dx", (el.classList.contains("right") ? -1 : 1) * (6 + Math.random() * 10) + "px");
      pen.appendChild(p);
      setTimeout(() => p.remove(), 800);
    }
    function act(el, a, cls, ms, em) {
      el.classList.add(cls); if (em) emote(el, em, ms);
      busy.set(a.id, Date.now() + ms);
      setTimeout(() => el.classList.remove(cls), ms);
    }
    function move(el, a, water) {
      const z = zoneOf(a, water), x0 = parseFloat(el.style.left), y0 = parseFloat(el.style.top);
      const x = z.x[0] + Math.random() * (z.x[1] - z.x[0]), y = z.y[0] + Math.random() * (z.y[1] - z.y[0]);
      const ms = Math.max(700, Math.hypot(x - x0, y - y0) * SPEED[a.move] * 10);
      el.style.setProperty("--t", ms + "ms");
      el.classList.toggle("right", x > x0);
      el.classList.add("moving");
      el.style.left = x.toFixed(1) + "%"; el.style.top = y.toFixed(1) + "%";
      depth(el, y);
      busy.set(a.id, Date.now() + ms + 200);
      clearInterval(el._tr);
      el._tr = setInterval(() => { if (!el.isConnected || !el.classList.contains("moving")) return clearInterval(el._tr); puff(el, TRAIL[a.move] || "💨"); }, a.move === "slow" ? 900 : 280);
      clearTimeout(el._mv); el._mv = setTimeout(() => { el.classList.remove("moving"); clearInterval(el._tr); }, ms);
    }
    const dist = (p, q) => Math.hypot(parseFloat(p.style.left) - parseFloat(q.style.left), parseFloat(p.style.top) - parseFloat(q.style.top));
    function life() {
      if (!host.isConnected || !open) return;
      const zoo = animals(), water = zoo.some((a) => a.water), now = Date.now(), n = night();
      const els = [...host.querySelectorAll(".enc-animal")];
      els.forEach((el) => {
        const a = zoo.find((x) => x.id === el.dataset.encAnimal);
        if (!a || (busy.get(a.id) || 0) > now || el.classList.contains("fresh")) return;
        const r = Math.random();
        if (n && r < 0.35) return act(el, a, "sleep", 6000, "💤");
        if (r < 0.42) return move(el, a, water);
        if (r < 0.56) return act(el, a, "eat", 2400, a.food);
        if (r < 0.63) return act(el, a, "sleep", a.move === "slow" ? 5000 : 3200, "💤");
        if (r < 0.74) { act(el, a, "trick", 1500, a.move === "swim" ? "💦" : a.move === "fly" ? "🎶" : "✨"); if (a.move === "swim") setTimeout(() => el.isConnected && [0, 1, 2].forEach(() => puff(el, "💦")), 1100); return; }
        if (r < 0.82) return act(el, a, "dance", 2000, "🎵");
        if (r < 0.9) { // un câlin au voisin le plus proche
          const other = els.filter((o) => o !== el).sort((p, q) => dist(p, el) - dist(q, el))[0];
          if (other) { act(el, a, "dance", 1600, "❤️"); emote(other, "❤️", 1600); }
          return;
        }
        act(el, a, "talk", 1600, a.cry);
        // son cri, de temps en temps seulement, et jamais par-dessus une voix
        if (now - lastCry > 12000 && !Snd.isSpeaking() && !document.querySelector(".screen.game")) { lastCry = now; cry(a); }
      });
    }
    function startLife() {
      clearInterval(timer);
      if (reduced()) return;
      timer = setInterval(life, 900);
      setTimeout(life, 300);
    }
    /* ----- la fiche de l'animal ----- */
    function showInfo(a) {
      const box = host.querySelector(".enc-info");
      if (!box) return;
      info = a.id;
      box.hidden = false;
      box.innerHTML = '<div class="enc-info-head"><span class="enc-info-pic mv-' + a.move + '"><span>' + a.e + "</span></span><b>" + a.name + '</b><button data-enc="close" aria-label="Fermer">✖</button></div>' +
        '<p class="enc-say"></p>' + card(a) + '<button class="ghost" data-enc="hear">🔊 Écouter ' + firstName(a) + "</button>";
    }
    function present(a) {
      const box = host.querySelector(".enc-info");
      cry(a);
      setTimeout(() => box && !box.hidden && talk(a, intro(a), box.querySelector(".enc-say"), box), 500);
    }
    function refresh() {
      if (!H) return;
      const vis = !!app.querySelector(SHOW_ON) && !!(window.Players.current && window.Players.current());
      document.body.classList.toggle("has-enclos", vis);
      document.body.classList.toggle("enclos-closed", !open);
      if (!vis) { if (host.isConnected) { host.remove(); clearInterval(timer); } return; }
      if (!host.isConnected) { document.body.appendChild(host); startLife(); }
      const b = book(), k = ((window.Players.current() || {}).id || "") + ":" + b.zoo.join(",") + ":" + open + ":" + big + ":" + night();
      if (k !== key) { key = k; render(); }
    }
    host.addEventListener("click", (e) => {
      const t = e.target.closest("button");
      if (!t) return;
      if (t.dataset.enc === "toggle") { open = !open; if (!open) big = false; try { localStorage.setItem("ma-enclos-open", open ? "1" : "0"); } catch (err) {} key = ""; Snd.sfx("tap"); return refresh(); }
      if (t.dataset.enc === "zoom") { big = !big; key = ""; Snd.sfx(big ? "rise" : "pop"); return refresh(); }
      if (t.dataset.enc === "close") { host.querySelector(".enc-info").hidden = true; info = null; talkId++; Snd.stop(); return Snd.sfx("pop"); }
      if (t.dataset.enc === "hear") { const a = ANIMALS[info]; return a && (Snd.stop(), present(a)); }
      const a = t.dataset.encAnimal && ANIMALS[t.dataset.encAnimal];
      if (a) {
        t.classList.remove("hop"); void t.offsetWidth; t.classList.add("hop");
        emote(t, "💖", 1400);
        busy.set(a.id, Date.now() + 2500);
        Snd.stop();
        showInfo(a);
        present(a);
      }
    });
    // clic sur le fond assombri de l'enclos agrandi : on le réduit
    document.addEventListener("click", (e) => { if (big && host.isConnected && !e.composedPath().includes(host)) { big = false; key = ""; refresh(); } });
    new MutationObserver(() => refresh()).observe(app, { childList: true });
    return { refresh, host };
  })();

  /* ---------- clics ---------- */
  app.addEventListener("click", (e) => {
    const b = e.target.closest("button");
    if (!b || !H || b.closest(".bonus-ov")) return;
    if (b.dataset.mega) { cur = { m: byId[b.dataset.mega], ok: 0, q: null }; Snd.sfx("tap"); return lesson(0); }
    if (b.dataset.opt !== undefined && cur && cur.phase === "practice") return answer(b);
    if (b.dataset.opt !== undefined && cur && cur.phase === "guided") return guidedAnswer(b);
    switch (b.dataset.mg) {
      case "list": Snd.sfx("tap"); return show();
      case "toggle": showAll = !showAll; Snd.sfx("tap"); return show();
      case "next": Snd.sfx("tap"); return lesson(cur.slide + 1);
      case "prev": Snd.sfx("tap"); return lesson(cur.slide - 1);
      case "say": if (cur.phase === "example" || cur.phase === "guided") return sayProblem();
        return cur.phase === "lesson" ? Snd.speak(lessonVoice(cur.m, cur.slide)) : Snd.speak(teacher(plain(cur.q.q)));
      case "train": Snd.sfx("levelup"); cur.ok = 0; cur.q = null; return practice();
      case "exnext": return exampleNext();
      case "guided": Snd.sfx("levelup"); return guided();
      case "reexample": Snd.sfx("tap"); cur.exI = cur.ex ? cur.ex.vals.length : 0; cur.phase = "example"; return renderExample(false);
      case "gnext": cur.gi++; cur.gw = 0; Snd.sfx("tap"); renderGuided(false); return Snd.speak(teacher("Étape " + (cur.gi + 1) + ". " + plain(cur.gq.why[cur.gi] || "")));
      case "final": Snd.sfx("levelup"); return problem();
      case "relesson": Snd.sfx("tap"); return lesson(0);
      case "open": Snd.sfx("tap"); return openProblem();
      case "hear": { const x = ANIMALS[b.dataset.animal], ov = b.closest(".mg-reward"); Snd.stop(); return x && talk(x, intro(x), ov && ov.querySelector(".mg-rw-bubble"), ov || app); }
      case "enclos": {
        const ov = b.closest(".mg-reward"); if (ov) ov.remove();
        Snd.sfx("sparkle"); Enclos.refresh();
        if (Enclos.host.classList.contains("closed")) Enclos.host.querySelector("[data-enc=toggle]")?.click();
        return;
      }
    }
  });

  return {
    init(hooks) { H = hooks; Enclos.refresh(); },
    show, MEGAS, ALL, byId, PRIZE, current: () => cur,
    voiceLines: () => ALL.flatMap((m) => m.lesson.map((_, i) => lessonVoice(m, i)).concat(intro(m.animal))),
    refresh: () => Enclos.refresh()
  };
})();
