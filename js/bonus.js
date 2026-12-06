/* =====================================================================
   QUESTION BONUS — en fin d'étape, un problème en plusieurs étapes qui
   rapporte plus de pièces. Il faut prendre son temps (et un papier !).
   - BonusQuest.make(classe, domaine, difficulté) : tire un problème
   - BonusQuest.open(opts) : l'écran animé (coffre, brouillon, coups de pouce)
   Problèmes : v = nombres tirés au hasard, let = nombres calculés,
   steps = [texte de l'étape, calcul] (s1, s2… = résultats des étapes),
   check = condition à respecter. La réponse est le résultat de la dernière étape.
   ===================================================================== */
window.BonusQuest = (function () {
  const Snd = window.GameAudio;
  const { ri, pick, nf } = window.GAME_UTILS;
  const reduced = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  /* ---------- la banque de problèmes ---------- */
  const B = (dom, lvl, text, v, steps, extra) => Object.assign({ dom, lvl, text, v, steps }, extra || {});
  const BANK = {
    cp: [
      B("calcul", 1, "Léo a {a} billes. Il en gagne {b}, puis il en donne {c} à sa sœur. Combien de billes a-t-il maintenant ?",
        { a: [5, 20], b: [3, 10], c: [2, 8] }, [["Il en gagne {b} : {a} + {b} = {s1}", "a+b"], ["Il en donne {c} : {s1} − {c} = {s2}", "s1-c"]], { unit: "billes" }),
      B("calcul", 1, "Dans le bus, il y a {a} enfants. À l'arrêt, {b} enfants descendent et {c} enfants montent. Combien d'enfants y a-t-il dans le bus ?",
        { a: [10, 25], b: [2, 8], c: [3, 9] }, [["{b} descendent : {a} − {b} = {s1}", "a-b"], ["{c} montent : {s1} + {c} = {s2}", "s1+c"]], { unit: "enfants" }),
      B("calcul", 3, "Lina a {a} images. Elle en gagne {b} le matin et {c} l'après-midi. Elle veut en avoir 60. Combien lui en manque-t-il ?",
        { a: [15, 30], b: [5, 12], c: [4, 11] }, [["Le matin : {a} + {b} = {s1}", "a+b"], ["L'après-midi : {s1} + {c} = {s2}", "s1+c"], ["Pour aller jusqu'à 60 : 60 − {s2} = {s3}", "60-s2"]], { check: "s2<60", unit: "images" }),
      B("monnaie", 1, "Zoé a {a} € dans sa tirelire. Mamie lui donne un billet de 10 € et une pièce de 2 €. Combien d'euros a-t-elle maintenant ?",
        { a: [3, 30] }, [["Le billet : {a} + 10 = {s1}", "a+10"], ["La pièce : {s1} + 2 = {s2}", "s1+2"]], { unit: "€" }),
      B("monnaie", 2, "Un livre coûte {a} € et un jeu coûte {b} €. Tom a 50 €. S'il achète les deux, combien d'euros lui restera-t-il ?",
        { a: [8, 20], b: [5, 20] }, [["Les deux ensemble : {a} + {b} = {s1}", "a+b"], ["Ce qui reste : 50 − {s1} = {s2}", "50-s1"]], { unit: "€" }),
      B("monnaie", 3, "Au marché, une pomme coûte 2 €. Sam achète {a} pommes et une salade à {b} €. Il paie avec un billet de 20 €. Combien lui rend-on ?",
        { a: [2, 4], b: [1, 5] }, [["Les pommes : 2 € par pomme, {a} pommes → {s1} €", "a*2"], ["Avec la salade : {s1} + {b} = {s2}", "s1+b"], ["La monnaie : 20 − {s2} = {s3}", "20-s2"]], { unit: "€" }),
      B("nombres", 2, "Je pense à un nombre. J'ajoute 10, puis j'enlève {b}. Je trouve {r}. Quel est mon nombre ?",
        { n: [5, 40], b: [2, 9] }, [["On remet les {b} enlevés : {r} + {b} = {s1}", "r+b"], ["On enlève les 10 ajoutés : {s1} − 10 = {s2}", "s1-10"]], { let: { r: "n+10-b" } }),
      B("nombres", 2, "Je suis un nombre. Mon chiffre des dizaines est {d}. Mon chiffre des unités est le double de {u}. Qui suis-je ?",
        { d: [2, 9], u: [1, 4] }, [["Les unités : le double de {u}, c'est {s1}", "u*2"], ["{d} dizaines et {s1} unités : {s2}", "d*10+s1"]]),
      B("nombres", 3, "Je suis entre 30 et 90. On me trouve en comptant de 10 en 10 à partir de {a}. Mon chiffre des dizaines est {d}. Qui suis-je ?",
        { a: [1, 9], d: [3, 8] }, [["De 10 en 10 depuis {a}, le chiffre des unités reste {a}", "a"], ["Avec {d} dizaines : {d} dizaines et {a} unités = {s2}", "d*10+a"]]),
      B("multi", 2, "Il y a {a} boîtes de {b} crayons, et encore {c} crayons tout seuls. Combien de crayons y a-t-il en tout ?",
        { a: [2, 4], b: [2, 5], c: [1, 6] }, [["Dans les boîtes : on compte {b} par {b}, {a} fois → {s1}", "a*b"], ["Avec les crayons seuls : {s1} + {c} = {s2}", "s1+c"]], { unit: "crayons" }),
      B("multi", 2, "{a} enfants se partagent {t} bonbons, autant chacun. Puis chaque enfant en mange {c}. Combien de bonbons reste-t-il à chaque enfant ?",
        { a: [2, 4], q: [3, 6], c: [1, 2] }, [["Le partage : {t} bonbons pour {a} enfants → {s1} chacun", "q"], ["Chacun en mange {c} : {s1} − {c} = {s2}", "q-c"]], { let: { t: "a*q" }, unit: "bonbons" }),
      B("multi", 3, "Pour la fête, on met {b} chaises autour de chaque table. Il y a {a} tables, et {c} enfants sont déjà assis. Combien de chaises sont libres ?",
        { a: [2, 4], b: [3, 5], c: [2, 8] }, [["Toutes les chaises : {b} par table, {a} tables → {s1}", "a*b"], ["Les chaises libres : {s1} − {c} = {s2}", "s1-c"]], { check: "c<s1", unit: "chaises" }),
      B("temps", 2, "Une semaine a 7 jours. Combien de jours y a-t-il dans {a} semaines et {b} jours ?",
        { a: [2, 3], b: [1, 6] }, [["{a} semaines : on compte 7 par 7 → {s1} jours", "a*7"], ["Et encore {b} jours : {s1} + {b} = {s2}", "s1+b"]], { unit: "jours" }),
      B("temps", 2, "Le dessin animé dure {a} minutes. Léa en a regardé {b} minutes hier et {c} minutes aujourd'hui. Combien de minutes lui reste-t-il à regarder ?",
        { a: [40, 60], b: [10, 20], c: [5, 15] }, [["Déjà regardé : {b} + {c} = {s1}", "b+c"], ["Il reste : {a} − {s1} = {s2}", "a-s1"]], { unit: "minutes" }),
      B("mesures", 1, "Un ruban mesure {a} cm. On en coupe {b} cm, puis encore {c} cm. Combien mesure le morceau qui reste ?",
        { a: [30, 60], b: [5, 12], c: [5, 12] }, [["Première coupe : {a} − {b} = {s1}", "a-b"], ["Deuxième coupe : {s1} − {c} = {s2}", "s1-c"]], { unit: "cm" }),
      B("mesures", 2, "Sur la balance, une pomme pèse autant que {a} cubes, et une poire autant que {b} cubes. Combien de cubes faut-il pour 2 pommes et 1 poire ?",
        { a: [3, 7], b: [2, 6] }, [["2 pommes : {a} + {a} = {s1} cubes", "a+a"], ["Avec la poire : {s1} + {b} = {s2}", "s1+b"]], { unit: "cubes" }),
      B("geo", 1, "Le robot avance de {a} cases vers la droite, puis encore de {b} cases. Ensuite, il recule de {c} cases. À combien de cases est-il de son départ ?",
        { a: [3, 8], b: [2, 6], c: [1, 5] }, [["Il avance : {a} + {b} = {s1}", "a+b"], ["Il recule : {s1} − {c} = {s2}", "s1-c"]], { unit: "cases" }),
      B("geo", 3, "Un carré a 4 côtés et un triangle a 3 côtés. Combien de côtés y a-t-il en tout pour {a} carrés et {b} triangles ?",
        { a: [1, 3], b: [1, 3] }, [["Les carrés : 4 par carré, {a} carrés → {s1}", "a*4"], ["Les triangles : 3 par triangle, {b} triangles → {s2}", "b*3"], ["En tout : {s1} + {s2} = {s3}", "s1+s2"]], { unit: "côtés" }),
      B("donnees", 2, "Pour la fête, on a compté {a} ballons rouges, {b} ballons bleus et {c} ballons jaunes. {d} ballons éclatent. Combien de ballons reste-t-il ?",
        { a: [5, 15], b: [4, 12], c: [3, 10], d: [2, 6] }, [["Tous les ballons : {a} + {b} + {c} = {s1}", "a+b+c"], ["Après les éclatés : {s1} − {d} = {s2}", "s1-d"]], { unit: "ballons" }),
      B("fractions", 2, "Papa a {t} bonbons. Il en donne la moitié à Léo. Puis Léo donne la moitié des siens à sa sœur. Combien de bonbons a la sœur ?",
        { k: [2, 6] }, [["La moitié de {t} : {s1}", "t/2"], ["La moitié de {s1} : {s2}", "s1/2"]], { let: { t: "k*4" }, unit: "bonbons" }),
      B("fractions", 3, "Une pizza est coupée en 4 parts égales. Il y a {a} pizzas. Léo mange 1 part et ses copains mangent {b} parts. Combien de parts reste-t-il ?",
        { a: [2, 3], b: [2, 5] }, [["Toutes les parts : 4 par pizza, {a} pizzas → {s1}", "a*4"], ["Les parts mangées : 1 + {b} = {s2}", "1+b"], ["Il reste : {s1} − {s2} = {s3}", "s1-s2"]], { unit: "parts" })
    ],
    ce2: [
      B("calcul", 1, "Un fermier récolte {a} pommes le lundi et {b} pommes le mardi. Il en vend {c}. Combien de pommes lui reste-t-il ?",
        { a: [120, 350], b: [80, 260], c: [90, 300] }, [["Toute la récolte : {a} + {b} = {s1}", "a+b"], ["Après la vente : {s1} − {c} = {s2}", "s1-c"]], { unit: "pommes" }),
      B("calcul", 2, "Une école a {a} élèves. {b} élèves sont au musée et {c} élèves sont au stade. Combien d'élèves restent à l'école ?",
        { a: [250, 480], b: [40, 90], c: [30, 80] }, [["Partis en sortie : {b} + {c} = {s1}", "b+c"], ["Restés à l'école : {a} − {s1} = {s2}", "a-s1"]], { unit: "élèves" }),
      B("nombres", 2, "Je suis un nombre à 3 chiffres. Mon chiffre des centaines est {c}. Mon chiffre des dizaines est le double de celui des centaines. Mon chiffre des unités est {c} + {u}. Qui suis-je ?",
        { c: [1, 4], u: [1, 5] }, [["Les dizaines : le double de {c} = {s1}", "c*2"], ["Les unités : {c} + {u} = {s2}", "c+u"], ["Le nombre : {c} centaines, {s1} dizaines, {s2} unités = {s3}", "c*100+s1*10+s2"]], { check: "s2<10" }),
      B("nombres", 3, "Je pense à un nombre. Je le multiplie par {m}, puis j'ajoute {b}. Je trouve {r}. Quel est mon nombre ?",
        { n: [3, 12], m: [2, 5], b: [4, 19] }, [["On enlève les {b} ajoutés : {r} − {b} = {s1}", "r-b"], ["On divise par {m} : {s1} ÷ {m} = {s2}", "s1/m"]], { let: { r: "n*m+b" } }),
      B("multi", 1, "Une usine fabrique {a} jouets par jour. Elle travaille {d} jours, puis livre {c} jouets. Combien de jouets lui reste-t-il ?",
        { a: [12, 45], d: [3, 6], c: [20, 90] }, [["Fabriqués : {a} × {d} = {s1}", "a*d"], ["Après la livraison : {s1} − {c} = {s2}", "s1-c"]], { check: "c<s1", unit: "jouets" }),
      B("multi", 3, "Une boîte contient {b} rangées de {c} chocolats. Papa achète {a} boîtes. Les enfants mangent {d} chocolats. Combien de chocolats reste-t-il ?",
        { a: [2, 4], b: [2, 4], c: [4, 6], d: [5, 15] }, [["Une boîte : {b} × {c} = {s1}", "b*c"], ["{a} boîtes : {s1} × {a} = {s2}", "s1*a"], ["Après le goûter : {s2} − {d} = {s3}", "s2-d"]], { unit: "chocolats" }),
      B("multi", 3, "{n} enfants partent en sortie. Chaque minibus a {p} places. Combien faut-il de minibus pour emmener tout le monde ?",
        { p: [6, 9], q: [3, 7], r: [1, 5] }, [["{n} ÷ {p} : {q} minibus pleins, et il reste {r} enfants", "q"], ["Il faut un minibus de plus pour les {r} enfants : {q} + 1 = {s2}", "q+1"]], { let: { n: "p*q+r" }, check: "r<p", unit: "minibus" }),
      B("multi", 2, "Les gâteaux sont vendus par paquets de {b}. Un paquet coûte {c} €. Combien faut-il payer pour {a} gâteaux ?",
        { b: [4, 6], k: [3, 7], c: [2, 5] }, [["Le nombre de paquets : {a} ÷ {b} = {s1}", "a/b"], ["Le prix : {s1} × {c} = {s2}", "s1*c"]], { let: { a: "b*k" }, unit: "€" }),
      B("monnaie", 2, "Jade a un billet de 50 €. Elle achète {a} cahiers à {b} € et un stylo à {c} €. Combien lui rend-on ?",
        { a: [2, 5], b: [3, 6], c: [2, 9] }, [["Les cahiers : {a} × {b} = {s1}", "a*b"], ["Avec le stylo : {s1} + {c} = {s2}", "s1+c"], ["La monnaie : 50 − {s2} = {s3}", "50-s2"]], { check: "s2<50", unit: "€" }),
      B("monnaie", 3, "Au spectacle, on vend {a} billets enfant à 5 € et {b} billets adulte à 8 €. Combien d'argent gagne-t-on ?",
        { a: [12, 40], b: [8, 25] }, [["Billets enfant : {a} × 5 = {s1}", "a*5"], ["Billets adulte : {b} × 8 = {s2}", "b*8"], ["En tout : {s1} + {s2} = {s3}", "s1+s2"]], { unit: "€" }),
      B("monnaie", 2, "Une baguette coûte 1 € 20 c. Combien de centimes faut-il pour {a} baguettes ?",
        { a: [2, 5] }, [["1 € 20 c = 120 centimes", "120"], ["{a} baguettes : 120 × {a} = {s2}", "120*a"]], { unit: "centimes" }),
      B("temps", 1, "Un gâteau cuit {a} h {b} min. Combien de minutes cela fait-il en tout ?",
        { a: [1, 2], b: [5, 45] }, [["{a} h = {a} × 60 = {s1} minutes", "a*60"], ["Avec les {b} minutes : {s1} + {b} = {s2}", "s1+b"]], { unit: "minutes" }),
      B("temps", 2, "La récréation dure 15 minutes. Il y en a 2 par jour, et l'école a lieu {d} jours par semaine. Combien de minutes de récréation par semaine ?",
        { d: [4, 5] }, [["Par jour : 15 × 2 = {s1} minutes", "30"], ["Par semaine : {s1} × {d} = {s2}", "30*d"]], { unit: "minutes" }),
      B("temps", 3, "Le livre de Lou a {n} pages. Elle en a déjà lu {b}. Elle lit {a} pages par jour. En combien de jours aura-t-elle fini ?",
        { a: [5, 12], k: [3, 8], b: [10, 40] }, [["Pages à lire : {n} − {b} = {s1}", "n-b"], ["Nombre de jours : {s1} ÷ {a} = {s2}", "s1/a"]], { let: { n: "b+a*k" }, unit: "jours" }),
      B("mesures", 2, "Une bouteille contient 1 L, c'est-à-dire 100 cL. On remplit {a} verres de {b} cL. Combien de cL reste-t-il dans la bouteille ?",
        { a: [2, 4], b: [15, 25] }, [["Les verres : {a} × {b} = {s1} cL", "a*b"], ["Ce qui reste : 100 − {s1} = {s2}", "100-s1"]], { check: "s1<100", unit: "cL" }),
      B("mesures", 2, "Un sac de farine pèse {a} kg. Maman utilise {b} g pour un gâteau. Combien de grammes de farine reste-t-il ?",
        { a: [1, 3], b: [150, 750] }, [["{a} kg = {s1} g", "a*1000"], ["Après le gâteau : {s1} − {b} = {s2}", "s1-b"]], { unit: "g" }),
      B("mesures", 1, "Le chemin de l'école mesure {a} m. Lucas fait l'aller et le retour {d} fois par jour. Combien de mètres marche-t-il par jour ?",
        { a: [120, 450], d: [2, 3] }, [["Un aller-retour : {a} + {a} = {s1}", "a*2"], ["Dans la journée : {s1} × {d} = {s2}", "s1*d"]], { unit: "m" }),
      B("geo", 2, "Un jardin rectangulaire mesure {L} m de long et {l} m de large. On l'entoure d'une clôture, sauf le portail de 2 m. Combien de mètres de clôture faut-il ?",
        { L: [8, 25], l: [4, 15] }, [["Une longueur et une largeur : {L} + {l} = {s1}", "L+l"], ["Le tour du jardin : {s1} × 2 = {s2}", "s1*2"], ["Sans le portail : {s2} − 2 = {s3}", "s2-2"]], { unit: "m" }),
      B("geo", 3, "Un carré a un périmètre de {p} cm. On colle 2 de ces carrés côte à côte pour faire un rectangle. Quel est le périmètre du rectangle ?",
        { c: [2, 9] }, [["Le côté du carré : {p} ÷ 4 = {s1} cm", "p/4"], ["Le rectangle : {s2} cm de long et {s1} cm de large", "s1*2"], ["Son périmètre : ({s2} + {s1}) × 2 = {s3}", "(s2+s1)*2"]], { let: { p: "c*4" }, unit: "cm" }),
      B("donnees", 1, "Dans un sondage, {a} élèves préfèrent le foot, {b} le basket et {c} la danse. Il y a {n} élèves en tout. Combien n'ont pas répondu ?",
        { a: [20, 45], b: [10, 30], c: [10, 30], n: [90, 140] }, [["Ceux qui ont répondu : {a} + {b} + {c} = {s1}", "a+b+c"], ["Pas de réponse : {n} − {s1} = {s2}", "n-s1"]], { check: "s1<n", unit: "élèves" }),
      B("fractions", 2, "Les 3/4 d'une classe de {n} élèves vont à la piscine. Combien d'élèves restent en classe ?",
        { k: [5, 8] }, [["Un quart de {n} : {n} ÷ 4 = {s1}", "n/4"], ["Les 3/4 : {s1} × 3 = {s2}", "s1*3"], ["Restés en classe : {n} − {s2} = {s3}", "n-s2"]], { let: { n: "k*4" }, unit: "élèves" }),
      B("fractions", 3, "Mamie a {n} billes. Elle en donne le quart à Léo et le tiers à Zoé. Combien de billes lui reste-t-il ?",
        { k: [2, 6] }, [["Le quart de {n} : {s1}", "n/4"], ["Le tiers de {n} : {s2}", "n/3"], ["Il reste : {n} − {s1} − {s2} = {s3}", "n-s1-s2"]], { let: { n: "k*12" }, unit: "billes" })
    ]
  };

  // Domaine de maths d'une étape, d'après son type d'exercice
  const DOMAIN = {
    count: "nombres", dictation: "nombres", neighbor: "nombres", compare: "nombres", frame: "nombres", numberline: "nombres", placevalue: "nombres", sequence: "nombres", pattern: "nombres",
    addition: "calcul", subtraction: "calcul", complement: "calcul", addsub: "calcul", missing: "calcul", mental: "calcul", double: "calcul", problem: "calcul",
    multiplication: "multi", groups: "multi", bigmul: "multi", division: "multi", divrest: "multi",
    money: "monnaie", clock: "temps", calendar: "temps", measure: "mesures", units: "mesures", perimeter: "geo",
    shapes: "geo", solids: "geo", grid: "geo", geometry: "geo", chart: "donnees", fraction: "fractions", estimate: "calcul"
  };
  const domainOf = (level) => {
    if (level.type === "mix") { const it = ((level.params || {}).items || [])[0]; return it ? DOMAIN[it.type] || "calcul" : "calcul"; }
    return DOMAIN[level.type] || "calcul";
  };

  const evalX = (expr, v) => {
    if (!/^[a-zA-Z0-9_+\-*/%() .<>=!&|]+$/.test(expr)) return NaN;
    const keys = Object.keys(v);
    try { return Function(...keys, '"use strict"; return (' + expr + ");")(...keys.map((k) => v[k])); } catch (e) { return NaN; }
  };
  // {R:a} : le nombre a en chiffres romains (méga défi des chiffres romains)
  const roman = (n) => { if (typeof n !== "number") return n; let s = ""; [[1000, "M"], [900, "CM"], [500, "D"], [400, "CD"], [100, "C"], [90, "XC"], [50, "L"], [40, "XL"], [10, "X"], [9, "IX"], [5, "V"], [4, "IV"], [1, "I"]].forEach(([v, r]) => { while (n >= v) { s += r; n -= v; } }); return s; };
  const fill = (s, v) => String(s).replace(/\{(R:)?(\w+)\}/g, (m, r, k) => (k in v ? (r ? roman(v[k]) : nf(v[k])) : m));
  const planVals = (v, n, j, ref) => {
    const o = Object.assign({}, v);
    for (let k = 1; k <= n; k++) o["s" + k] = k - 1 < j ? ref(k) : k - 1 === j ? "?" : "…";
    return o;
  };
  function build(tpl) {
    for (let i = 0; i < 400; i++) {
      const v = {};
      let ok = true;
      Object.entries(tpl.v).forEach(([k, r]) => (v[k] = Array.isArray(r) ? ri(r[0], r[1]) : r));
      Object.entries(tpl.let || {}).forEach(([k, e]) => { v[k] = evalX(e, v); if (!Number.isInteger(v[k]) || v[k] < 0) ok = false; });
      if (!ok) continue;
      tpl.steps.forEach(([, e], j) => { const x = evalX(e, v); v["s" + (j + 1)] = x; if (!Number.isInteger(x) || x < 0) ok = false; });
      if (!ok || (tpl.check && !evalX(tpl.check, v))) continue;
      const last = "s" + tpl.steps.length, hidden = Object.assign({}, v, { [last]: "?" });
      return { text: fill(tpl.text, v), speech: tpl.speech && fill(tpl.speech, v), visual: tpl.visual && fill(tpl.visual, v),
        steps: tpl.steps.map(([s]) => fill(s, v)), guide: tpl.steps.map(([s], i) => fill(s, i === tpl.steps.length - 1 ? hidden : v)), answer: v["s" + tpl.steps.length], unit: tpl.unit || "", dom: tpl.dom,
        // pour s'entraîner étape par étape (méga défis) : le résultat de chaque étape, chaque étape avec son résultat caché, et pourquoi on la fait
        vals: tpl.steps.map((_, j) => v["s" + (j + 1)]),
        hide: tpl.steps.map(([s], j) => fill(s, Object.assign({}, v, { ["s" + (j + 1)]: "?" }))),
        // le découpage sans aucun résultat : les résultats des étapes d'avant deviennent « résultat de l'étape k »
        plan: tpl.steps.map(([s], j) => fill(s, planVals(v, tpl.steps.length, j, (k) => '<b class="bq-ref">résultat de l\'étape ' + k + "</b>"))),
        planSay: tpl.steps.map(([s], j) => fill(s, planVals(v, tpl.steps.length, j, (k) => "le résultat de l'étape " + k))),
        why: (tpl.explain || []).map((s) => fill(s, v)) };
    }
    return null;
  }
  // Difficulté 0 → problèmes de niveau 1 ; 1 → 1-2 ; 2 → 2-3. Même domaine si possible.
  function make(classe, dom, tier) {
    const bank = BANK[classe] || BANK.cp;
    const lo = Math.max(1, tier), hi = Math.min(3, tier + 1);
    const inLvl = (b) => b.lvl >= lo && b.lvl <= hi;
    const pools = [bank.filter((b) => b.dom === dom && inLvl(b)), bank.filter((b) => b.dom === dom), bank.filter(inLvl), bank];
    for (const pool of pools) if (pool.length) { const q = build(pick(pool)); if (q) return q; }
    return null;
  }

  /* ---------- l'écran du bonus ---------- */
  let open_ = null;
  function letters(t) { return t.split("").map((c, i) => '<span style="--i:' + i + '">' + (c === " " ? "&nbsp;" : c) + "</span>").join(""); }
  function coinRain(host, n) {
    if (reduced()) return;
    const r = host.getBoundingClientRect();
    for (let i = 0; i < n; i++) {
      const c = document.createElement("span");
      c.className = "bq-coin";
      c.textContent = "🪙";
      c.style.left = r.left + r.width / 2 + "px";
      c.style.top = r.top + r.height / 2 + "px";
      c.style.setProperty("--dx", (Math.random() * 360 - 180).toFixed(0) + "px");
      c.style.setProperty("--dy", (-120 - Math.random() * 220).toFixed(0) + "px");
      c.style.setProperty("--rot", (Math.random() * 720 - 360).toFixed(0) + "deg");
      c.style.animationDelay = (i * 0.035).toFixed(2) + "s";
      document.body.appendChild(c);
      setTimeout(() => c.remove(), 2200);
    }
  }

  /* opts : { classe, level, tier, prize, figureHTML, cid, onWin(coins), onClose() } */
  function open(opts) {
    const scr = document.querySelector("#app .screen");
    if (!scr || open_) return;
    // opts.q : problème déjà prêt ; opts.tpl : modèle à tirer (méga défis) ; sinon selon l'étape
    const q = opts.q || (opts.tpl ? build(opts.tpl) : make(opts.classe, domainOf(opts.level), opts.tier));
    if (!q) return;
    api.last = q; // la question en cours (utile aux vérifications)
    const base = opts.prize;
    let prize = base, hints = 0, tries = 0, typed = "", over = false;
    const ov = document.createElement("div");
    ov.className = "overlay bonus-ov";
    ov.innerHTML =
      '<div class="bq-intro" aria-hidden="true"><div class="bq-rays"></div><div class="bq-chest">' + (opts.chest || "🎁") + '</div><h2 class="bq-title">' + letters(opts.title || "QUESTION BONUS") + "</h2></div>" +
      '<div class="card bq-card' + (opts.cls ? " " + opts.cls : "") + '">' +
      '<div class="bq-head"><span class="bq-badge">' + (opts.badge || "🧠 Défi en plusieurs étapes") + '</span><span class="bq-prize">+<b>' + prize + "</b> 🪙</span></div>" +
      '<div class="bq-tip"><span class="bq-pencil">📝</span><span>Prends un <b>papier</b> et un <b>crayon</b> : il y a plusieurs étapes. Prends ton temps !</span></div>' +
      '<div class="bq-body"><div class="bq-buddy">' + (opts.figureHTML || "") + '</div><p class="bq-text">' + q.text + "</p></div>" +
      (q.visual ? '<div class="bq-visual">' + q.visual + '</div>' : "") +
      '<ol class="bq-steps"></ol>' +
      '<div class="bq-answer"><div class="display bq-display">?</div>' + (q.unit ? '<span class="bq-unit">' + q.unit + "</span>" : "") + "</div>" +
      '<p class="bq-tries"></p>' +
      '<div class="keys bq-keys">' + [1, 2, 3, 4, 5, 6, 7, 8, 9].map((d) => '<button data-bk="' + d + '">' + d + "</button>").join("") +
      '<button data-bk="del" class="k-del" aria-label="Effacer">⌫</button><button data-bk="0">0</button><button data-bk="ok" class="k-ok" aria-label="Valider">✔</button></div>' +
      '<div class="bq-tools"><button class="bq-tool" data-bq="listen">🔊 Réécouter</button><button class="bq-tool" data-bq="hint">💡 Un coup de pouce</button>' +
      '<button class="bq-tool" data-bq="draft">✏️ Brouillon</button><button class="bq-tool ghost" data-bq="skip">Plus tard</button></div>' +
      '<div class="bq-draft" hidden><canvas></canvas><div class="bq-draft-bar"><span>✏️ Écris tes calculs ici</span><button class="bq-tool" data-bq="clear">🧽 Effacer</button></div></div>' +
      "</div>";
    scr.appendChild(ov);
    open_ = ov;
    const $ = (s) => ov.querySelector(s);
    const disp = $(".bq-display");
    const say = (t) => t.replace(/−/g, "moins").replace(/×/g, "fois").replace(/÷/g, "divisé par").replace(/= \?/g, "égale combien ?");
    const narration = { text: q.speech || q.text, mood: "instruction" };
    const speakProblem = () => Snd.speak(narration);

    // 1. le coffre tombe, tremble, s'ouvre, puis la question monte
    Snd.sfx("whoosh");
    setTimeout(() => ov.isConnected && Snd.sfx("crack"), 650);
    setTimeout(() => ov.isConnected && Snd.tune([[523, 0, 0.15, "square", 0.05], [659, 0.12, 0.15, "square", 0.05], [784, 0.24, 0.15, "square", 0.05], [1047, 0.36, 0.5, "triangle", 0.09], [1319, 0.5, 0.6, "triangle", 0.06]]), 1000);
    setTimeout(() => {
      if (!ov.isConnected) return;
      ov.classList.add("show-card");
      Snd.speak([{ text: opts.introSay || "Question bonus ! Prends un papier et un crayon, c'est un défi en plusieurs étapes.", speaker: opts.cid, mood: "wonder" }, narration]);
    }, reduced() ? 50 : 2100);

    // 2. le brouillon : on écrit avec le doigt ou la souris
    const canvas = $("canvas");
    let ctx = null, drawing = false;
    function setupCanvas() {
      const w = canvas.parentElement.clientWidth || 300;
      canvas.width = w * 2; canvas.height = 340;
      canvas.style.width = w + "px"; canvas.style.height = "170px";
      ctx = canvas.getContext("2d");
      ctx.lineWidth = 5; ctx.lineCap = "round"; ctx.lineJoin = "round"; ctx.strokeStyle = "#2d3250";
    }
    const pos = (e) => { const r = canvas.getBoundingClientRect(); return [(e.clientX - r.left) * (canvas.width / r.width), (e.clientY - r.top) * (canvas.height / r.height)]; };
    canvas.addEventListener("pointerdown", (e) => { drawing = true; canvas.setPointerCapture(e.pointerId); const [x, y] = pos(e); ctx.beginPath(); ctx.moveTo(x, y); e.preventDefault(); });
    canvas.addEventListener("pointermove", (e) => { if (!drawing) return; const [x, y] = pos(e); ctx.lineTo(x, y); ctx.stroke(); e.preventDefault(); });
    ["pointerup", "pointercancel"].forEach((n) => canvas.addEventListener(n, () => { drawing = false; }));
    canvas.style.touchAction = "none";

    function setPrize(v) {
      prize = v;
      const b = $(".bq-prize b");
      b.textContent = v;
      b.parentElement.classList.remove("drop"); void b.offsetWidth; b.parentElement.classList.add("drop");
    }
    function showStep(i, cls, text) {
      const li = document.createElement("li");
      li.className = cls || "";
      li.innerHTML = '<span class="bq-n">Étape ' + (i + 1) + "</span> " + (text || q.steps[i]).replace(/= \?/, '= <b class="bq-q">?</b>');
      $(".bq-steps").appendChild(li);
      return li;
    }
    function close() {
      document.removeEventListener("keydown", onKeyDown, true);
      ov.classList.add("closing");
      Snd.stop();
      setTimeout(() => ov.remove(), 300);
      open_ = null;
      if (opts.onClose) opts.onClose(over && tries >= 0 ? "done" : "skip");
    }
    function win() {
      over = true;
      disp.classList.add("good");
      ov.classList.add("won");
      Snd.sfx("correct", 6);
      [0, 90, 180, 270, 360, 450, 540].forEach((ms) => setTimeout(() => ov.isConnected && Snd.sfx("coin"), 300 + ms));
      setTimeout(() => ov.isConnected && Snd.sfx("medal"), 900);
      coinRain($(".bq-prize"), 26);
      const fig = $(".bq-buddy .dragon");
      if (fig && window.Celebrate) window.Celebrate.dance(fig, opts.cid, 0, false);
      if (planMode) { $(".bq-steps").innerHTML = ""; hints = 0; }
      const lastLi = ov.querySelector(".bq-steps li.last");
      if (lastLi) { lastLi.className = "solved"; lastLi.innerHTML = '<span class="bq-n">Étape ' + q.steps.length + "</span> " + q.steps[q.steps.length - 1]; }
      q.steps.forEach((s, i) => { if (i >= hints) setTimeout(() => ov.isConnected && showStep(i, "solved"), 500 + (i - hints) * 450); });
      $(".bq-keys").remove();
      $(".bq-tools").innerHTML = '<button class="big bq-done" data-bq="close">Youpi ! +' + prize + " 🪙</button>";
      $(".bq-tries").innerHTML = '<span class="bq-bravo">🎉 Bravo ! ' + (opts.winText || "Tu as résolu la question bonus !") + "</span>";
      opts.onWin && opts.onWin(prize, true);
      Snd.speak({ text: (opts.winSay || "Incroyable ! Tu as résolu la question bonus !") + " Tu gagnes " + prize + " pièces !", speaker: opts.cid, mood: "praise" });
    }
    let guided = false;
    /* ----- mode « découpage » (méga défis) : on explique comment découper le problème,
       étape par étape, sans jamais donner le résultat d'un calcul intermédiaire ----- */
    const planMode = !!(opts.plan && q.plan && q.why && q.why.length === q.steps.length);
    if (planMode) $('[data-bq="hint"]').innerHTML = "🧭 Comment découper ?";
    const planLi = (i) => ov.querySelector('.bq-steps li[data-i="' + i + '"]');
    function showPlan() {
      const list = $(".bq-steps");
      list.innerHTML = '<p class="bq-plan-head">🧭 Ce problème se fait en <b>' + q.steps.length + " étapes</b>. Fais chaque calcul sur ton papier :</p>" +
        q.why.map((w, i) => '<li class="plan" data-i="' + i + '"><span class="bq-n">Étape ' + (i + 1) + '</span> <span class="bq-why">' + w + "</span></li>").join("");
    }
    function showCalc(i) {
      const li = planLi(i);
      if (!li || li.querySelector(".bq-calc")) return;
      const c = document.createElement("span");
      c.className = "bq-calc";
      c.innerHTML = "✏️ " + q.plan[i].replace(/= \?/, '= <b class="bq-q">?</b>');
      li.appendChild(c);
    }
    const calcSay = (i) => "Étape " + (i + 1) + ". " + say(q.planSay[i]);
    function planHint(b) {
      const n = q.steps.length;
      if (hints === 0) {
        showPlan(); hints = 1;
        Snd.speak([{ text: "Voici comment découper le problème. Il y a " + n + " étapes.", speaker: opts.cid, mood: "gentle" }]
          .concat(q.why.map((w, i) => ({ text: "Étape " + (i + 1) + ". " + w, mood: "gentle" }))));
        b.innerHTML = "✏️ Le calcul de l'étape 1";
      } else {
        const i = hints - 1;
        showCalc(i); hints++;
        Snd.speak({ text: calcSay(i) + ". C'est toi qui fais le calcul !", speaker: opts.cid, mood: "gentle" });
        if (hints <= n) b.innerHTML = "✏️ Le calcul de l'étape " + hints;
        else b.disabled = true;
      }
      setPrize(Math.max(Math.round(base * 0.4), prize - Math.round(base * 0.12)));
      Snd.sfx("sparkle");
    }
    function planGuide() {
      guided = true;
      if (hints === 0) showPlan();
      q.steps.forEach((_, i) => setTimeout(() => ov.isConnected && showCalc(i), 300 + i * 500));
      hints = q.steps.length + 1;
      setPrize(Math.max(3, Math.round(base * 0.3)));
      const hb = ov.querySelector('[data-bq="hint"]'); if (hb) hb.disabled = true;
      $(".bq-tries").textContent = "Voici comment découper le problème. Les calculs, c'est toi qui les fais, une étape après l'autre !";
      Snd.speak([{ text: "On va découper le problème ensemble. Je te dis quoi calculer, et c'est toi qui calcules !", speaker: opts.cid, mood: "gentle" }]
        .concat(q.steps.map((_, i) => ({ text: calcSay(i), mood: "gentle" }))));
    }
    function guide() {
      if (planMode) return planGuide();
      guided = true;
      $(".bq-steps").innerHTML = "";
      hints = q.steps.length;
      q.guide.forEach((s, i) => setTimeout(() => ov.isConnected && showStep(i, i === q.guide.length - 1 ? "last" : "hint", s), 300 + i * 700));
      setPrize(Math.max(3, Math.round(base * 0.3)));
      const hb = ov.querySelector('[data-bq="hint"]'); if (hb) hb.disabled = true;
      $(".bq-tries").textContent = "Voici toutes les étapes… sauf le résultat ! Fais le dernier calcul toi-même.";
      Snd.speak([{ text: "Regarde, je te montre toutes les étapes. Le dernier calcul, c'est toi qui le fais !", speaker: opts.cid, mood: "gentle" }]
        .concat(q.guide.map((s) => ({ text: say(s), mood: "gentle" }))));
    }
    function submit() {
      if (over || typed === "") return;
      if (parseInt(typed, 10) === q.answer) return win();
      tries++;
      Snd.sfx("wrong");
      disp.classList.remove("bad"); void disp.offsetWidth; disp.classList.add("bad");
      typed = "";
      setTimeout(() => { if (!over) { disp.textContent = "?"; disp.classList.remove("bad"); } }, 700);
      if (tries === 3 && !guided) return setTimeout(() => ov.isConnected && guide(), 800);
      if (guided) { $(".bq-tries").textContent = "Pas encore… Refais le dernier calcul sur ton papier, tu y es presque !"; return; }
      $(".bq-tries").textContent = "Pas tout à fait… Encore " + (3 - tries) + " essai" + (3 - tries > 1 ? "s" : "") + ". Vérifie chaque étape sur ton papier !";
      Snd.speak({ text: pick(["Presque ! Vérifie tes étapes sur ton papier.", "Hmm, une petite erreur s'est cachée quelque part. Relis bien !", "Pas tout à fait. Tu peux demander un coup de pouce !"]), speaker: opts.cid, mood: "gentle" });
    }
    function key(k) {
      if (over) return;
      if (k === "ok") return submit();
      if (k === "del") typed = typed.slice(0, -1);
      else if (typed.length < 6) typed += k;
      Snd.sfx("tap");
      disp.textContent = typed === "" ? "?" : typed;
    }
    function onKeyDown(e) {
      if (!open_ || over) return;
      if (/^[0-9]$/.test(e.key)) key(e.key);
      else if (e.key === "Backspace") key("del");
      else if (e.key === "Enter") key("ok");
      else return;
      e.preventDefault(); e.stopPropagation();
    }
    document.addEventListener("keydown", onKeyDown, true);

    ov.addEventListener("click", (e) => {
      const b = e.target.closest("button");
      if (!b) return;
      e.stopPropagation(); // le moteur ne doit pas réagir aux boutons du bonus
      if (b.dataset.bk) return key(b.dataset.bk);
      switch (b.dataset.bq) {
        case "listen": return speakProblem();
        case "hint":
          if (planMode) { if (!over && hints <= q.steps.length) planHint(b); return; }
          if (over || hints >= q.steps.length - 1) { b.disabled = true; return; }
          showStep(hints++, "hint");
          setPrize(Math.max(Math.round(base * 0.4), prize - Math.round(base * 0.2)));
          Snd.sfx("sparkle");
          Snd.speak({ text: say(q.steps[hints - 1]), speaker: opts.cid, mood: "gentle" });
          if (hints >= q.steps.length - 1) b.disabled = true;
          return;
        case "draft": {
          const d = $(".bq-draft");
          d.hidden = !d.hidden;
          if (!d.hidden && !ctx) setupCanvas();
          Snd.sfx("pop");
          return;
        }
        case "clear": if (ctx) ctx.clearRect(0, 0, canvas.width, canvas.height); Snd.sfx("swish"); return;
        case "skip": case "close": return close();
      }
    });
    return ov;
  }

  const api = { make, build, open, domainOf, BANK, isOpen: () => !!open_, last: null };
  return api;
})();
