/* =====================================================================
   DÉFIS — deux parcours (Défis CP et Défis CE2), toutes les épreuves ouvertes,
   qui rapportent plus de pièces que les niveaux normaux. Chaque parcours a une
   « classe » : l'accueil montre les défis de la classe du joueur.
   - Défis chronométrés ⏱️ : timer (secondes), coinPerAnswer (pièces par
     bonne réponse), recordBonus (bonus quand on bat son record).
     medals = [bronze, argent, or, diamant] : bonnes réponses pour chaque médaille.
   - Défis difficiles 🧩 : problèmes en plusieurs étapes ; coins = pièces
     gagnées la première fois par difficulté, replayCoins = en rejouant.
   ===================================================================== */
(function () {
  const T = window.EXERCISE_TYPES;
  const { pick } = window.GAME_UTILS;

  /* Type « mix » : mélange plusieurs types d'exercices. params.items = [{ type, params }] */
  T.mix = function (p) {
    const it = pick(p.items);
    return T[it.type](Object.assign({}, it.params));
  };

  const pb = (text, a, b, c, formula, hint) => ({ text, a, b, c, formula, hint });

  /* =============================== DÉFIS CP =============================== */
  window.GAME_CONFIG.profiles.push({
    id: "defis-cp",
    classe: "cp",
    label: "Défis CP",
    avatar: "🏆",
    color: "#f2a900",
    allOpen: true,   // toutes les épreuves sont ouvertes
    levels: [
      /* ---------- chronométré : calculs ---------- */
      {
        id: "defi-sprint-cp", title: "Sprint du CP", icon: "⏱️", type: "mix",
        timer: 60, coinPerAnswer: 2, recordBonus: 10, medals: [4, 8, 12, 16], goal: 999, input: "choices", choices: 4,
        params: { items: [
          { type: "addition", params: { maxSum: 20, minTerm: 1 } },
          { type: "subtraction", params: { maxStart: 20, minTerm: 1 } },
          { type: "complement", params: { target: 10 } }
        ] },
        reward: { id: "chrono-eclair", name: "L'éclair du sprint", type: "emoji", src: "⚡", eggColor: "#ffe08a" }
      },
      /* ---------- problèmes : le petit marché ---------- */
      {
        id: "defi-cp-marche", title: "Le petit marché", icon: "🛒", type: "problem", goal: 5, input: "numpad",
        coins: [25, 40, 60], replayCoins: 8,
        reward: { id: "panier-fruits", name: "Le panier de fruits", type: "emoji", src: "🧺", eggColor: "#ffd9a0" },
        tiers: [
          { desc: "Jusqu'à 10 €", params: { templates: [
            pb("Tu as {a} €. Tu achètes une sucette à {b} €. Combien te reste-t-il ?", [5, 10], [1, 4], [0, 0], "a-b", "Tu dépenses : on enlève. {a} moins {b}."),
            pb("Une pomme coûte {a} € et une banane coûte {b} €. Combien coûtent les deux ?", [1, 5], [1, 4], [0, 0], "a+b", "Les deux ensemble : on ajoute {a} et {b}."),
            pb("Léa a {a} €. Mamie lui donne {b} €. Combien a-t-elle maintenant ?", [2, 6], [1, 4], [0, 0], "a+b", "Mamie lui donne : on ajoute.")
          ] } },
          { desc: "Jusqu'à 20 €", params: { templates: [
            pb("Tu as {a} €. Tu achètes un livre à {b} €. Combien te reste-t-il ?", [12, 20], [3, 9], [0, 0], "a-b", "Pars de {a} et recule de {b}."),
            pb("Un ballon coûte {a} € et une corde à sauter coûte {b} €. Combien pour les deux ?", [6, 12], [3, 8], [0, 0], "a+b", "Ajoute {a} et {b}."),
            pb("Tom a {a} pièces de 2 €. Combien d'euros a-t-il ?", [3, 9], [0, 0], [0, 0], "2*a", "Compte de 2 en 2, {a} fois.")
          ] } },
          { desc: "Problèmes en deux étapes", params: { templates: [
            pb("Tu as {a} €. Tu achètes une glace à {b} € et un jus à {c} €. Combien te reste-t-il ?", [10, 20], [2, 5], [1, 4], "a-b-c", "Enlève d'abord {b}, puis enlève {c}."),
            pb("Tom a {a} pièces de 1 € et {b} pièces de 2 €. Combien d'euros a-t-il ?", [1, 6], [1, 5], [0, 0], "a+2*b", "Les pièces de 2 € : compte de 2 en 2. Puis ajoute les pièces de 1 €."),
            pb("Un cahier coûte {a} €. Combien coûtent 2 cahiers et un stylo à {b} € ?", [2, 6], [1, 3], [0, 0], "2*a+b", "2 cahiers : {a} + {a}. Puis ajoute le stylo.")
          ] } }
        ]
      },
      /* ---------- chronométré : nombres ---------- */
      {
        id: "defi-sprint-nombres", title: "Sprint des nombres", icon: "⏱️", type: "mix",
        timer: 60, coinPerAnswer: 2, recordBonus: 10, medals: [4, 8, 12, 16], goal: 999, input: "choices", choices: 4,
        params: { items: [
          { type: "neighbor", params: { min: 1, max: 50, modes: ["after", "before", "between"] } },
          { type: "double", params: { mode: "double", max: 10 } },
          { type: "compare", params: { min: 0, max: 50, mode: "biggest", count: 3 } }
        ] },
        reward: { id: "chrono-fusee", name: "La fusée des nombres", type: "emoji", src: "🚀", eggColor: "#d6dcff" }
      },
      /* ---------- problèmes : les devinettes ---------- */
      {
        id: "defi-cp-enigmes", title: "Les devinettes", icon: "🔮", type: "problem", goal: 5, input: "numpad",
        coins: [25, 40, 60], replayCoins: 8,
        reward: { id: "baguette", name: "La baguette magique", type: "emoji", src: "🪄", eggColor: "#d3c2ff" },
        tiers: [
          { desc: "Avant, après, plus", params: { templates: [
            pb("Je suis le nombre qui vient juste après {a}. Qui suis-je ?", [5, 30], [0, 0], [0, 0], "a+1", "Juste après : un de plus."),
            pb("Je suis le nombre qui vient juste avant {a}. Qui suis-je ?", [6, 30], [0, 0], [0, 0], "a-1", "Juste avant : un de moins."),
            pb("Je pense à un nombre. Si j'ajoute {a}, j'obtiens {b}. Quel est mon nombre ?", [1, 5], [6, 10], [0, 0], "b-a", "Fais le chemin à l'envers : {b} moins {a}.")
          ] } },
          { desc: "Doubles et âges", params: { templates: [
            pb("Je pense à un nombre. Si j'ajoute {a}, j'obtiens {b}. Quel est mon nombre ?", [2, 9], [10, 20], [0, 0], "b-a", "Fais le chemin à l'envers : {b} moins {a}."),
            pb("Le double de mon nombre est {a}. Quel est mon nombre ?", [4, 20], [0, 0], [0, 0], "a/2", "Quel nombre plus lui-même fait {a} ?"),
            pb("J'ai {a} ans. Ma sœur a {b} ans de plus que moi. Quel âge a-t-elle ?", [5, 8], [1, 5], [0, 0], "a+b", "De plus : on ajoute {b} à {a}.")
          ] } },
          { desc: "Les devinettes des champions", params: { templates: [
            pb("Je pense à un nombre. J'enlève {a} et j'obtiens {b}. Quel est mon nombre ?", [2, 9], [5, 15], [0, 0], "a+b", "Fais le chemin à l'envers : {b} plus {a}."),
            pb("J'ai {a} dizaines et {b} unités. Quel nombre suis-je ?", [2, 9], [0, 9], [0, 0], "10*a+b", "{a} dizaines, c'est {a}0. Puis ajoute {b}."),
            pb("Combien de pattes ont {a} poules ?", [2, 9], [0, 0], [0, 0], "2*a", "Une poule a 2 pattes : compte de 2 en 2.")
          ] } }
        ]
      },
      /* ---------- problèmes : la ferme ---------- */
      {
        id: "defi-cp-ferme", title: "Les problèmes de la ferme", icon: "🐮", type: "problem", goal: 5, input: "numpad",
        coins: [25, 40, 60], replayCoins: 8,
        reward: { id: "tracteur", name: "Le tracteur d'or", type: "emoji", src: "🚜", eggColor: "#c8f7a8" },
        tiers: [
          { desc: "Ajouter et enlever", params: { templates: [
            pb("Il y a {a} vaches dans le pré et {b} dans l'étable. Combien de vaches en tout ?", [1, 6], [1, 4], [0, 0], "a+b", "En tout : on ajoute."),
            pb("La poule a pondu {a} œufs. Le fermier en ramasse {b}. Combien en reste-t-il ?", [5, 10], [1, 4], [0, 0], "a-b", "Il en ramasse : on enlève."),
            pb("Il y a {a} lapins. {b} vont se cacher. Combien en voit-on encore ?", [6, 10], [1, 5], [0, 0], "a-b", "Ils se cachent : on enlève {b}.")
          ] } },
          { desc: "Pattes et moitiés", params: { templates: [
            pb("Il y a {a} poules. Chacune a 2 pattes. Combien de pattes en tout ?", [2, 9], [0, 0], [0, 0], "2*a", "Compte de 2 en 2, {a} fois."),
            pb("Le fermier a {a} carottes. Il en donne la moitié aux lapins. Combien en donne-t-il ?", [4, 20], [0, 0], [0, 0], "a/2", "La moitié : partage {a} en deux parts égales."),
            pb("{a} moutons sont dans le pré. {b} autres arrivent. Combien de moutons maintenant ?", [8, 15], [2, 5], [0, 0], "a+b", "Ils arrivent : on ajoute.")
          ] } },
          { desc: "Les problèmes du fermier", params: { templates: [
            pb("Il y a {a} paniers de {b} pommes. Combien de pommes en tout ?", [2, 4], [2, 5], [0, 0], "a*b", "Ajoute {b} pommes, {a} fois."),
            pb("Il y a {a} poules et {b} vaches. Combien de pattes en tout ?", [1, 4], [1, 3], [0, 0], "2*a+4*b", "Une poule a 2 pattes, une vache en a 4."),
            pb("Le fermier a {a} œufs. Il en vend {b}, puis la poule en pond {c}. Combien en a-t-il ?", [8, 15], [2, 6], [1, 5], "a-b+c", "Enlève d'abord {b}, puis ajoute {c}.")
          ] } }
        ]
      },
      /* ---------- ordres de grandeur : choisir sans tout calculer ---------- */
      {
        id: "defi-cp-estimation", title: "À peu près combien ?", icon: "🎯", type: "estimate", goal: 6, input: "choices", choices: 4,
        coins: [25, 40, 60], replayCoins: 8,
        reward: { id: "boussole", name: "La boussole magique", type: "emoji", src: "🧭", eggColor: "#c5f6fa" },
        beyond: { desc: "Des centaines, réponses très proches (CE1)", params: { ops: ["+", "−"], min: 102, max: 499, close: 2 } },
        tiers: [
          { desc: "29 + 41, c'est à peu près…", params: { ops: ["+"], min: 11, max: 49, story: 0.2 } },
          { desc: "Additions et soustractions : élimine les réponses trop loin", params: { ops: ["+", "−"], min: 12, max: 99, story: 0.4, close: 1 } },
          { desc: "Avec des paquets : 19 × 3, réponses proches", params: { ops: ["+", "−", "×"], min: 21, max: 99, minA: 11, maxA: 29, minB: 2, maxB: 5, story: 0.5, close: 1 } }
        ]
      },
      /* ---------- chronométré : doubles et compléments ---------- */
      {
        id: "defi-sprint-doubles", title: "Sprint des doubles", icon: "⏱️", type: "mix",
        timer: 60, coinPerAnswer: 2, recordBonus: 10, medals: [4, 8, 12, 16], goal: 999, input: "choices", choices: 4,
        params: { items: [
          { type: "double", params: { mode: "both", max: 10 } },
          { type: "complement", params: { target: 10 } },
          { type: "mental", params: { modes: ["plus10"], max: 100 } }
        ] },
        reward: { id: "chrono-toupie", name: "La toupie turbo", type: "emoji", src: "🌀", eggColor: "#c5f6fa" }
      },
      /* ---------- chronométré : l'heure et les jours ---------- */
      {
        id: "defi-sprint-horloge", title: "Sprint de l'horloge", icon: "⏱️", type: "mix",
        timer: 60, coinPerAnswer: 2, recordBonus: 10, medals: [3, 6, 9, 12], goal: 999, input: "choices", choices: 4,
        params: { items: [
          { type: "clock", params: { step: 60 } },
          { type: "clock", params: { step: 30 } },
          { type: "calendar", params: { modes: ["after", "before"] } }
        ] },
        reward: { id: "chrono-coucou", name: "Le coucou de l'horloge", type: "emoji", src: "🕰️", eggColor: "#ffe8cc" }
      },
      /* ---------- formes, solides et repérage ---------- */
      {
        id: "defi-cp-geometre", title: "Le petit géomètre", icon: "📐", type: "mix", goal: 6, input: "choices", choices: 4,
        coins: [25, 40, 60], replayCoins: 8,
        reward: { id: "equerre", name: "L'équerre d'or", type: "emoji", src: "📐", eggColor: "#fff3bf" },
        tiers: [
          { desc: "Côtés, formes et solides", params: { items: [
            { type: "shapes", params: { modes: ["sides", "name"], shapes: ["carré", "rectangle", "triangle", "losange", "pentagone", "hexagone"] } },
            { type: "solids", params: { modes: ["name", "rolls"] } }] } },
          { desc: "Et se repérer sur un quadrillage", params: { items: [
            { type: "shapes", params: { modes: ["count", "sides"], shapes: ["carré", "rectangle", "triangle", "losange", "pentagone", "hexagone"] } },
            { type: "grid", params: { modes: ["side", "find"], size: 4, dirs: ["droite", "gauche", "haut", "bas"] } }] } },
          { desc: "Faces du cube et chemins", params: { items: [
            { type: "solids", params: { modes: ["count", "face"], solids: ["cube", "pavé"] } },
            { type: "grid", params: { modes: ["move", "locate"], size: 5 } }] } }
        ]
      },
      /* ---------- casse-têtes ---------- */
      {
        id: "defi-cp-casse-tete", title: "Les casse-têtes", icon: "🧩", type: "problem", goal: 5, input: "numpad",
        coins: [25, 40, 60], replayCoins: 8,
        reward: { id: "puzzle", name: "La pièce de puzzle magique", type: "emoji", src: "🧩", eggColor: "#d3f9d8" },
        tiers: [
          { desc: "Pattes, mains et billes", params: { templates: [
            pb("Dans la ferme, il y a {a} poules. Une poule a 2 pattes. Combien de pattes en tout ?", [2, 6], [0, 0], [0, 0], "a*2", "Compte de 2 en 2, {a} fois."),
            pb("Léa a {a} billes. Tom en a {b} de plus qu'elle. Combien de billes a Tom ?", [5, 20], [2, 9], [0, 0], "a+b", "De plus : on ajoute {b} à {a}."),
            pb("Il y a {a} enfants dans la ronde. Chaque enfant a 2 mains. Combien de mains ?", [3, 9], [0, 0], [0, 0], "a*2", "Compte les mains de 2 en 2.")
          ] } },
          { desc: "Poules et lapins, l'escargot", params: { templates: [
            pb("Dans la ferme, il y a {a} poules et {b} lapins. Combien de pattes en tout ?", [1, 4], [1, 3], [0, 0], "a*2+b*4", "Une poule a 2 pattes, un lapin en a 4. Compte les poules, puis les lapins."),
            pb("J'ai {a} pièces de 2 € et {b} billets de 5 €. Combien d'euros ai-je ?", [1, 4], [1, 3], [0, 0], "a*2+b*5", "Les pièces : de 2 en 2. Les billets : de 5 en 5. Puis ajoute."),
            pb("Un escargot monte de {a} cm le jour et glisse de {b} cm la nuit. Où est-il après 2 jours et 2 nuits ?", [5, 9], [1, 4], [0, 0], "2*(a-b)", "Un jour et une nuit : il monte de {a}, puis redescend de {b}. Et cela 2 fois.")
          ] } },
          { desc: "Doigts, manèges et moitiés", params: { templates: [
            pb("{a} enfants ont chacun 2 mains de 5 doigts. Combien de doigts en tout ?", [2, 6], [0, 0], [0, 0], "a*10", "Une main : 5 doigts. Deux mains : 10 doigts. Compte de 10 en 10."),
            pb("Sur le manège, il y a {a} chevaux et {b} voitures de 4 places. Un cheval porte 1 enfant. Combien d'enfants au maximum ?", [4, 9], [2, 4], [0, 0], "a+b*4", "Les voitures : compte de 4 en 4. Puis ajoute les chevaux."),
            pb("Max a {a} images. Il en donne la moitié à sa sœur, puis il en gagne {b}. Combien en a-t-il ?", [10, 30], [2, 9], [0, 0], "a/2+b", "D'abord la moitié de {a}, puis ajoute {b}.")
          ] } }
        ]
      }

    ]
  });

  /* =============================== DÉFIS CE2 =============================== */
  window.GAME_CONFIG.profiles.push({
    id: "defis-ce2",
    classe: "ce2",
    label: "Défis CE2",
    avatar: "🏆",
    color: "#e08a00",
    allOpen: true,
    levels: [
      /* ---------- problèmes : le marché ---------- */
      {
        id: "defi-marche", title: "Les problèmes du marché", icon: "🛒", type: "problem", goal: 5, input: "numpad",
        coins: [30, 50, 80], replayCoins: 10,
        reward: { id: "panier-or", name: "Le panier d'or", type: "emoji", src: "🧺", eggColor: "#ffd9a0" },
        tiers: [
          { desc: "Monnaie jusqu'à 20 €", params: { templates: [
            pb("Tu as {a} €. Tu achètes une glace à {b} € et un ballon à {c} €. Combien te reste-t-il ?", [12, 20], [2, 5], [2, 6], "a-b-c", "Enlève d'abord {b}, puis enlève {c}."),
            pb("Un livre coûte {a} €. Un jeu coûte {b} € de plus que le livre. Combien coûtent les deux ensemble ?", [4, 8], [2, 5], [0, 0], "a+a+b", "Le jeu coûte {a} + {b}. Ajoute ensuite le prix du livre."),
            pb("Léo a {a} pièces de 2 €. Combien d'euros a-t-il ?", [3, 9], [0, 0], [0, 0], "2*a", "C'est {a} fois 2.")
          ] } },
          { desc: "Monnaie jusqu'à 50 €", params: { templates: [
            pb("Maman achète {a} paquets de gâteaux à {b} € chacun. Elle paie avec un billet de 50 €. Combien lui rend-on ?", [2, 5], [3, 8], [0, 0], "50-a*b", "Calcule d'abord {a} fois {b}, puis enlève à 50."),
            pb("Trois amis partagent une pizza qui coûte {a} €. Combien paie chacun ?", [12, 36], [0, 0], [0, 0], "a/3", "Partage {a} en 3 parts égales."),
            pb("Un cahier coûte {a} € et un stylo {b} €. Combien coûtent {c} cahiers et un stylo ?", [2, 5], [1, 3], [2, 5], "a*c+b", "{c} fois {a}, puis ajoute {b}.")
          ] } },
          { desc: "Grands problèmes d'argent", params: { templates: [
            pb("Tu as {a} €. Tu achètes {b} BD à {c} € chacune. Combien te reste-t-il ?", [50, 100], [2, 5], [6, 12], "a-b*c", "D'abord {b} fois {c}, puis enlève le résultat à {a}."),
            pb("Un vélo coûte {a} €. Tu as déjà {b} € et tu gagnes {c} € par semaine. Combien de semaines faut-il encore ?", [60, 120], [10, 40], [5, 10], "(a-b)/c", "Cherche ce qui manque : {a} − {b}. Puis combien de fois {c} ?"),
            pb("Le boulanger vend {a} croissants à 1 € et {b} pains à 2 €. Combien gagne-t-il ?", [10, 40], [5, 20], [0, 0], "a+2*b", "Les pains : {b} fois 2. Puis ajoute les croissants.")
          ] } }
        ]
      },
      /* ---------- chronométré : tables ---------- */
      {
        id: "defi-sprint-tables", title: "Sprint des tables", icon: "⏱️", type: "multiplication",
        timer: 60, coinPerAnswer: 3, recordBonus: 15, medals: [5, 10, 15, 20], goal: 999, input: "choices", choices: 4,
        params: { tables: [2, 3, 4, 5, 6, 7, 8, 9], minFactor: 2, maxFactor: 10 },
        reward: { id: "chrono-bolide", name: "Le bolide des tables", type: "emoji", src: "🏎️", eggColor: "#ffc2c2" }
      },
      /* ---------- problèmes : les énigmes ---------- */
      {
        id: "defi-enigmes", title: "Les énigmes de nombres", icon: "🔮", type: "problem", goal: 5, input: "numpad",
        coins: [30, 50, 80], replayCoins: 10,
        reward: { id: "boule-cristal", name: "La boule de cristal", type: "emoji", src: "🔮", eggColor: "#d3c2ff" },
        tiers: [
          { desc: "Je pense à un nombre…", params: { templates: [
            pb("Je pense à un nombre. Si j'ajoute {a}, j'obtiens {b}. Quel est mon nombre ?", [2, 9], [10, 20], [0, 0], "b-a", "Fais le chemin à l'envers : {b} moins {a}."),
            pb("Le double de mon nombre est {a}. Quel est mon nombre ?", [4, 20], [0, 0], [0, 0], "a/2", "Quel nombre plus lui-même fait {a} ?"),
            pb("J'ai {a} ans. Mon frère a {b} ans de moins que moi. Quel âge a-t-il ?", [8, 14], [2, 6], [0, 0], "a-b", "De moins : on enlève {b} à {a}.")
          ] } },
          { desc: "Énigmes en deux étapes", params: { templates: [
            pb("Je pense à un nombre. Je le multiplie par {a} et j'obtiens {b}. Quel est mon nombre ?", [2, 5], [10, 50], [0, 0], "b/a", "Cherche dans la table de {a} : {a} fois combien font {b} ?"),
            pb("Je pense à un nombre. J'enlève {a}, puis j'ajoute {b}, et j'obtiens {c}. Quel était mon nombre ?", [3, 9], [2, 8], [10, 30], "c-b+a", "Fais tout à l'envers : enlève {b} à {c}, puis ajoute {a}."),
            pb("Combien de pattes ont {a} chats et {b} poules ?", [2, 6], [2, 6], [0, 0], "4*a+2*b", "Un chat a 4 pattes, une poule en a 2.")
          ] } },
          { desc: "Les énigmes des champions", params: { templates: [
            pb("Je pense à un nombre. Je le double puis j'ajoute {a} : j'obtiens {b}. Quel est mon nombre ?", [2, 10], [20, 60], [0, 0], "(b-a)/2", "Enlève d'abord {a} à {b}, puis prends la moitié."),
            pb("Dans une ferme, il y a {a} vaches et {b} canards. Combien de pattes en tout ?", [3, 9], [4, 12], [0, 0], "4*a+2*b", "Vaches : 4 pattes. Canards : 2 pattes."),
            pb("Il y a {a} vélos et {b} voitures dans la rue. Combien de roues en tout ?", [3, 9], [2, 6], [0, 0], "2*a+4*b", "Un vélo a 2 roues, une voiture en a 4.")
          ] } }
        ]
      },
      /* ---------- problèmes : le zoo ---------- */
      {
        id: "defi-zoo", title: "Le grand défi du zoo", icon: "🦓", type: "problem", goal: 5, input: "numpad",
        coins: [30, 50, 80], replayCoins: 10,
        reward: { id: "trophee-zoo", name: "Le trophée du zoo", type: "emoji", src: "🏆", eggColor: "#c8f7a8" },
        tiers: [
          { desc: "Groupes et partages", params: { templates: [
            pb("Au zoo, il y a {a} cages de {b} singes. Combien de singes en tout ?", [2, 5], [2, 5], [0, 0], "a*b", "C'est {a} groupes de {b}."),
            pb("Le gardien donne {a} bananes à chacun des {b} singes. Combien de bananes en tout ?", [2, 5], [2, 6], [0, 0], "a*b", "{b} singes, {a} bananes chacun."),
            pb("{a} pingouins se rangent en {b} groupes égaux. Combien de pingouins par groupe ?", [6, 20], [2, 3], [0, 0], "a/b", "Partage {a} en {b} parts égales.")
          ] } },
          { desc: "Multiplications au zoo", params: { templates: [
            pb("Le zoo a {a} enclos de {b} zèbres. Puis {c} zèbres arrivent. Combien de zèbres maintenant ?", [3, 6], [3, 8], [2, 9], "a*b+c", "D'abord {a} fois {b}, puis ajoute {c}."),
            pb("Un éléphant mange {a} kg de foin par jour. Combien en mange-t-il en {b} jours ?", [5, 9], [3, 7], [0, 0], "a*b", "C'est {b} fois {a}."),
            pb("{a} enfants visitent le zoo en groupes de {b}. Combien de groupes ?", [20, 60], [4, 6], [0, 0], "a/b", "Combien de fois {b} dans {a} ?")
          ] } },
          { desc: "Les problèmes du directeur", params: { templates: [
            pb("Un billet adulte coûte {a} €. Un billet enfant coûte la moitié. Combien paient {b} adultes et {c} enfants ?", [6, 12], [2, 4], [2, 4], "b*a+c*a/2", "Adultes : {b} fois {a}. Enfants : {c} fois la moitié de {a}."),
            pb("Les {a} lions mangent chacun {b} kg de viande par jour. Combien en une semaine de 7 jours ?", [2, 4], [3, 6], [0, 0], "a*b*7", "Un jour : {a} fois {b}. Puis 7 fois plus."),
            pb("Il y a {a} oiseaux. Un tiers s'envole. Combien en reste-t-il ?", [12, 45], [0, 0], [0, 0], "a-a/3", "Un tiers, c'est {a} partagé en 3. Enlève-le à {a}.")
          ] } }
        ]
      },
      /* ---------- chronométré : marathon ---------- */
      {
        id: "defi-marathon", title: "Marathon du calcul", icon: "⏱️", type: "mix",
        timer: 90, coinPerAnswer: 4, recordBonus: 20, medals: [4, 8, 12, 16], goal: 999, input: "numpad",
        params: { items: [
          { type: "addsub", params: { ops: ["+", "-"], min: 11, max: 69, maxResult: 99 } },
          { type: "missing", params: { max: 50, ops: ["+", "-"] } },
          { type: "multiplication", params: { tables: [2, 3, 4, 5], minFactor: 2, maxFactor: 10 } }
        ] },
        reward: { id: "medaille-marathon", name: "La médaille du marathon", type: "emoji", src: "🏅", eggColor: "#b8d8ff" }
      },
      /* ---------- problèmes : le temps ---------- */
      {
        id: "defi-temps", title: "Les problèmes du temps", icon: "⌛", type: "problem", goal: 5, input: "numpad",
        coins: [30, 50, 80], replayCoins: 10,
        reward: { id: "sablier", name: "Le sablier magique", type: "emoji", src: "⌛", eggColor: "#ffe2a0" },
        tiers: [
          { desc: "Heures et semaines", params: { templates: [
            pb("Le dessin animé commence à {a} h et dure {b} heures. À quelle heure finit-il ?", [8, 14], [2, 4], [0, 0], "a+b", "Avance de {b} heures à partir de {a} h."),
            pb("Il est {a} h. Quelle heure sera-t-il dans {b} heures ?", [7, 15], [2, 6], [0, 0], "a+b", "Ajoute {b} à {a}."),
            pb("Une semaine dure 7 jours. Combien de jours dans {a} semaines ?", [2, 4], [0, 0], [0, 0], "7*a", "C'est {a} fois 7.")
          ] } },
          { desc: "Minutes et durées", params: { templates: [
            pb("Combien de minutes dans {a} heures ?", [2, 5], [0, 0], [0, 0], "60*a", "Une heure, c'est 60 minutes."),
            pb("Le gâteau doit cuire {a} minutes. Il est au four depuis {b} minutes. Combien de minutes reste-t-il ?", [30, 60], [10, 25], [0, 0], "a-b", "Enlève {b} à {a}."),
            pb("Le train part à {a} h et arrive à {b} h. Combien d'heures dure le voyage ?", [7, 12], [13, 20], [0, 0], "b-a", "Compte de {a} h jusqu'à {b} h.")
          ] } },
          { desc: "Les casse-tête du temps", params: { templates: [
            pb("Combien de minutes dans {a} heures et {b} minutes ?", [1, 3], [10, 50], [0, 0], "60*a+b", "{a} fois 60, puis ajoute {b}."),
            pb("Léa lit {a} pages par jour. Combien de jours lui faut-il pour lire un livre de {b} pages ?", [5, 10], [40, 100], [0, 0], "b/a", "Combien de fois {a} dans {b} ?"),
            pb("Un film dure {a} minutes. Il commence à 14 h. Combien de minutes après 15 h finit-il ?", [70, 110], [0, 0], [0, 0], "a-60", "De 14 h à 15 h, il passe 60 minutes.")
          ] } }
        ]
      },
      /* ---------- ordres de grandeur : choisir sans tout calculer ---------- */
      {
        id: "defi-estimation", title: "Les ordres de grandeur", icon: "🎯", type: "estimate", goal: 6, input: "choices", choices: 4,
        coins: [30, 50, 80], replayCoins: 10,
        reward: { id: "longue-vue", name: "La longue-vue", type: "emoji", src: "🔭", eggColor: "#d0bfff" },
        beyond: { desc: "Très proches, avec des dizaines de milliers (CM1)", params: { ops: ["+", "−", "×", "÷"], min: 10500, max: 89999, minA: 102, maxA: 999, minB: 12, maxB: 89, minQ: 101, maxQ: 999, close: 2 } },
        tiers: [
          { desc: "398 + 512, c'est à peu près…", params: { ops: ["+", "−"], min: 102, max: 899, story: 0.3 } },
          { desc: "48 × 21 et des milliers : réponses plus proches", params: { ops: ["+", "−", "×"], min: 1002, max: 8999, minA: 12, maxA: 98, minB: 11, maxB: 49, story: 0.4, close: 1 } },
          { desc: "Réponses très proches : arrondis finement !", params: { close: 2,  ops: ["×", "÷", "+", "−"], min: 1205, max: 9899, minA: 102, maxA: 989, minB: 3, maxB: 9, minQ: 21, maxQ: 199, story: 0.5 } }
        ]
      },
      /* ---------- chronométré : calcul malin ---------- */
      {
        id: "defi-sprint-mental", title: "Sprint du calcul malin", icon: "⏱️", type: "mix",
        timer: 60, coinPerAnswer: 3, recordBonus: 15, medals: [4, 8, 12, 16], goal: 999, input: "choices", choices: 4,
        params: { items: [
          { type: "mental", params: { modes: ["near", "add2"], max: 100 } },
          { type: "mental", params: { modes: ["x10", "x100", "div10"] } },
          { type: "mental", params: { modes: ["tensU", "sub2"], max: 100 } }
        ] },
        reward: { id: "chrono-cerveau", name: "Le cerveau éclair", type: "emoji", src: "🧠", eggColor: "#ffdeeb" }
      },
      /* ---------- angles, symétrie, solides, périmètre ---------- */
      {
        id: "defi-geometre", title: "Le grand géomètre", icon: "📐", type: "mix", goal: 6, input: "choices", choices: 4,
        coins: [30, 50, 80], replayCoins: 10,
        reward: { id: "diamant-formes", name: "Le diamant des formes", type: "emoji", src: "💠", eggColor: "#d0ebff" },
        tiers: [
          { desc: "Angles droits, figures, solides", params: { items: [
            { type: "geometry", params: { modes: ["right", "draw"] } },
            { type: "solids", params: { modes: ["count", "face"], solids: ["cube", "pavé"] } }] } },
          { desc: "Qui suis-je ? Périmètre, quadrillage", params: { items: [
            { type: "geometry", params: { modes: ["riddle", "symmetric"] } },
            { type: "perimeter", params: { modes: ["rect", "sides"], max: 12 } },
            { type: "grid", params: { modes: ["move", "locate"], size: 5 } }] } },
          { desc: "Axes de symétrie, côté manquant", params: { items: [
            { type: "geometry", params: { modes: ["axes", "mirror"] } },
            { type: "perimeter", params: { modes: ["missing", "rect"], max: 15 } },
            { type: "solids", params: { modes: ["count"], solids: ["cube", "pavé", "pyramide"] } }] } }
        ]
      },
      /* ---------- casse-têtes ---------- */
      {
        id: "defi-casse-tete", title: "Les casse-têtes", icon: "🧩", type: "problem", goal: 5, input: "numpad",
        coins: [30, 50, 80], replayCoins: 10,
        reward: { id: "de-enigmes", name: "Le dé des énigmes", type: "emoji", src: "🎲", eggColor: "#e5dbff" },
        tiers: [
          { desc: "Pattes, âges et escargot", params: { templates: [
            pb("Dans un pré, il y a {a} vaches et {b} poules. Combien de pattes en tout ?", [3, 9], [4, 12], [0, 0], "a*4+b*2", "Une vache a 4 pattes, une poule 2. Calcule chaque groupe, puis ajoute."),
            pb("Tom a {a} ans. Son père a 4 fois son âge. Combien d'années ont-ils à eux deux ?", [6, 10], [0, 0], [0, 0], "a+4*a", "D'abord l'âge du père : 4 fois {a}. Puis ajoute l'âge de Tom."),
            pb("Un escargot est au fond d'un puits de {a} m. Le jour, il monte de 3 m ; la nuit, il glisse de 2 m. Au bout de combien de jours atteint-il le bord ?", [5, 10], [0, 0], [0, 0], "a-2", "Il gagne 1 m par jour et nuit… mais le dernier jour, il monte de 3 m d'un coup et sort avant de glisser !")
          ] } },
          { desc: "Roues, chaises et billes", params: { templates: [
            pb("Au parc, on compte {a} tricycles et {b} vélos. Combien de roues en tout ?", [3, 9], [3, 9], [0, 0], "a*3+b*2", "Un tricycle a 3 roues, un vélo 2. Calcule chaque groupe, puis ajoute."),
            pb("Une salle a {a} rangées de {b} chaises. {c} chaises sont vides. Combien de personnes sont assises ?", [6, 12], [8, 15], [5, 20], "a*b-c", "D'abord toutes les chaises : {a} fois {b}. Puis enlève les vides."),
            pb("Léa a 3 fois plus de billes que Zoé. Zoé en a {a}. Combien en ont-elles à elles deux ?", [8, 25], [0, 0], [0, 0], "a*4", "Léa en a 3 fois {a}. Puis ajoute les billes de Zoé.")
          ] } },
          { desc: "Têtes et pattes, train, achats", params: { templates: [
            pb("Un fermier a des poules et des lapins : {a} têtes en tout, dont {b} lapins. Combien de pattes ?", [12, 25], [3, 10], [0, 0], "(a-b)*2+b*4", "Les poules : {a} − {b}. Une poule a 2 pattes, un lapin 4."),
            pb("Un train a {a} wagons de {b} places. Au départ, {c} places sont libres. À la gare, 25 personnes descendent. Combien de personnes restent dans le train ?", [4, 8], [30, 60], [10, 40], "a*b-c-25", "Les places : {a} fois {b}. Les voyageurs : enlève les places libres. Puis enlève ceux qui descendent."),
            pb("Avec {a} €, Hugo garde 2 € pour un stylo et achète des cahiers à 3 € avec tout le reste. Combien de cahiers achète-t-il ?", [11, 41], [0, 0], [0, 0], "(a-2)/3", "Enlève d'abord les 2 € du stylo, puis cherche combien de fois 3 dans ce qui reste.")
          ] } }
        ]
      },
      /* ---------- mesures et durées ---------- */
      {
        id: "defi-labo-mesures", title: "Le labo des mesures", icon: "🧪", type: "mix", goal: 6, input: "numpad",
        coins: [30, 50, 80], replayCoins: 10,
        reward: { id: "balance-or", name: "La balance d'or", type: "emoji", src: "⚖️", eggColor: "#fff3bf" },
        tiers: [
          { desc: "Convertir : m, cm, kg, g, L, cL", params: { items: [
            { type: "units", params: { modes: ["convert"], families: ["long", "mass", "vol"], max: 9 } },
            { type: "units", params: { modes: ["choose"], families: ["long", "mass", "vol", "time"] } }] } },
          { desc: "2 m 35 cm = ? cm, et les durées", params: { items: [
            { type: "units", params: { modes: ["convert", "compare"], families: ["long", "mass", "vol", "money"], compound: true } },
            { type: "clock", params: { step: 5, later: [20, 35, 50, 90], laterOnly: true } }] } },
          { desc: "Dans tous les sens, et le périmètre", params: { items: [
            { type: "units", params: { modes: ["convert", "compare"], families: ["long", "mass", "vol", "time", "money"], compound: true, reverse: true } },
            { type: "perimeter", params: { modes: ["missing", "rect"], max: 15 } }] } }
        ]
      }

    ]
  });
})();
