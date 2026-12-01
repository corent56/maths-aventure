/* Deux parcours autonomes. Les banques sont déterministes pour fournir une voix
   complète hors ligne à chaque question et à chaque explication. */
(function () {
  const A = window.FlameAdventure;
  const line = (text, key, mood) => ({ text, key, mood: mood || "instruction" });
  A.modeLines = {
    cpplus: line("Prêt pour le CP plus plus ? On va chercher des astuces pour calculer jusqu'à cent !", "flame_intro_cpplus", "wonder"),
    ce2: line("Bienvenue dans mon aventure CE2 ! Calculs, tables et partages… On relève le défi ensemble ?", "flame_intro_ce2", "wonder"),
    retry: line("On prend notre temps. Je vais te montrer une astuce, étape par étape.", "flame_strategy_retry", "gentle"),
    praise: [
      line("Bien joué ! Tu as trouvé la bonne stratégie !", "flame_strategy_praise_0", "praise"),
      line("Exact ! Tu fais grandir tes pouvoirs de calcul !", "flame_strategy_praise_1", "praise"),
      line("Bravo ! Ce défi ne t'a pas résisté !", "flame_strategy_praise_2", "praise"),
      line("Tu as trouvé ! On forme une super équipe !", "flame_strategy_praise_3", "praise")
    ]
  };

  function add(a, b) {
    const result = a + b, tens = Math.floor(b / 10) * 10, units = b % 10;
    let steps, hint;
    const bridge = 10 - a % 10;
    if (b < 10 && a % 10 && b > bridge) {
      steps = [["Va jusqu'à la dizaine", `${a} + ${bridge} = ${a + bridge}`], ["Ajoute ce qui reste", `${a + bridge} + ${b - bridge} = ${result}`]];
      hint = `Ajoute d'abord ${bridge} à ${a} pour atteindre ${a + bridge}. Puis ajoute les ${b - bridge} qui restent. Tu obtiens ${result}.`;
    } else if (tens && units) {
      steps = [["Ajoute les dizaines", `${a} + ${tens} = ${a + tens}`], ["Puis les unités", `${a + tens} + ${units} = ${result}`]];
      hint = `Décompose ${b} en ${tens} plus ${units}. ${a} plus ${tens} font ${a + tens}. Ajoute encore ${units} : tu obtiens ${result}.`;
    } else {
      steps = [["Avance sur la ligne des nombres", `${a} + ${b} = ${result}`]];
      hint = `Pars de ${a} et avance de ${b}. Tu arrives à ${result}.`;
    }
    return { prompt: `${a} + ${b} = ?`, speech: `Combien font ${a} plus ${b} ?`, answer: result, steps, hint, kind: "addition", topic: "Addition", terms: [a, b], operation: "+" };
  }

  function subtract(a, b) {
    const result = a - b, tens = Math.floor(b / 10) * 10, units = b % 10;
    const steps = tens && units ? [["Enlève les dizaines", `${a} − ${tens} = ${a - tens}`], ["Puis les unités", `${a - tens} − ${units} = ${result}`]] : [["Recule sur la ligne des nombres", `${a} − ${b} = ${result}`]];
    const hint = tens && units ? `Décompose ${b} en ${tens} plus ${units}. Enlève d'abord ${tens} à ${a} : il reste ${a - tens}. Puis enlève ${units}. Il reste ${result}.` : `Pars de ${a} et recule de ${b}. Tu arrives à ${result}.`;
    return { prompt: `${a} − ${b} = ?`, speech: `Combien font ${a} moins ${b} ?`, answer: result, steps, hint, kind: "subtraction", topic: "Soustraction", terms: [a, b], operation: "−" };
  }

  function complement(a, target) {
    const answer = target - a, bridge = Math.min(answer, 10 - a % 10);
    const steps = [["Rejoins la prochaine dizaine", `${a} + ${bridge} = ${a + bridge}`]];
    if (answer > bridge) steps.push(["Puis rejoins l'arrivée", `${a + bridge} + ${answer - bridge} = ${target}`]);
    steps.push(["Réunis tes deux sauts", answer > bridge ? `${bridge} + ${answer - bridge} = ${answer}` : `${a} + ${answer} = ${target}`]);
    const hint = `Cherche combien il manque pour aller de ${a} à ${target}. Avance de ${bridge}` + (answer > bridge ? `, puis de ${answer - bridge}. Les deux sauts font ${answer}` : `. Tu arrives à ${target}`) + `. Le nombre manquant est ${answer}.`;
    return { prompt: `${a} + ? = ${target}`, speech: `Combien faut-il ajouter à ${a} pour faire ${target} ?`, answer, steps, hint, kind: "complement", topic: "Nombre manquant", terms: [a, target], operation: "?" };
  }

  function multiply(a, b) {
    const answer = a * b;
    const steps = [["Repère les groupes", `${a} groupes de ${b}`], ["Additionne les groupes", `${Array(a).fill(b).join(" + ")} = ${answer}`], ["Retrouve la multiplication", `${a} × ${b} = ${answer}`]];
    const hint = `${a} fois ${b}, c'est ${a} groupes de ${b}. Tu peux additionner ${b}, ${a} fois. Le résultat est ${answer}.`;
    return { prompt: `${a} × ${b} = ?`, speech: `Combien font ${a} fois ${b} ?`, answer, steps, hint, kind: "multiplication", topic: "Table de multiplication", terms: [a, b], operation: "×" };
  }

  function divide(divisor, quotient) {
    const total = divisor * quotient;
    const steps = [["Transforme le partage", `${divisor} × ? = ${total}`], ["Cherche dans la table", `${divisor} × ${quotient} = ${total}`], ["Vérifie chaque part", `${total} ÷ ${divisor} = ${quotient}`]];
    const hint = `Pour partager ${total} en ${divisor} parts, cherche ${divisor} fois combien font ${total}. ${divisor} fois ${quotient} font ${total}. Chaque part contient ${quotient}.`;
    return { prompt: `${total} ÷ ${divisor} = ?`, speech: `Combien font ${total} divisé par ${divisor} ?`, answer: quotient, steps, hint, kind: "division", topic: "Partage", terms: [total, divisor], operation: "÷" };
  }

  function twoSteps(k) {
    const a = 3 + k % 6, b = 4 + k % 5, c = 2 + k % 7;
    if (k % 2) {
      const start = 25 + k * 3, gain = 12 + k, loss = 7 + k;
      return { prompt: `${start} + ${gain} − ${loss} = ?`, speech: `Calcule ${start} plus ${gain}, puis retire ${loss}.`, answer: start + gain - loss,
        steps: [["Calcule d'abord la somme", `${start} + ${gain} = ${start + gain}`], ["Puis enlève ce qui part", `${start + gain} − ${loss} = ${start + gain - loss}`]],
        hint: `Commence par ${start} plus ${gain} : tu obtiens ${start + gain}. Puis enlève ${loss}. Il reste ${start + gain - loss}.`, kind: "twoSteps", topic: "Deux étapes", terms: [start, gain, loss], operation: "+−" };
    }
    return { prompt: `${a} × ${b} + ${c} = ?`, speech: `Calcule ${a} fois ${b}, puis ajoute ${c}.`, answer: a * b + c,
      steps: [["La multiplication d'abord", `${a} × ${b} = ${a * b}`], ["Puis l'addition", `${a * b} + ${c} = ${a * b + c}`]],
      hint: `Fais d'abord la multiplication. ${a} fois ${b} font ${a * b}. Puis ajoute ${c}. Tu obtiens ${a * b + c}.`, kind: "twoSteps", topic: "Deux étapes", terms: [a, b, c], operation: "×+" };
  }

  const banks = { cpplus: [], ce2: [] };
  for (const mode of Object.keys(banks)) for (let tier = 0; tier < 3; tier++) {
    const bank = [];
    for (let i = 0; i < 24; i++) {
      const k = Math.floor(i / 3), task = i % 3;
      let ex;
      if (mode === "cpplus") {
        if (task === 0) {
          const a = tier === 0 ? 6 + k : tier === 1 ? 18 + 3 * k : 38 + 4 * k;
          const b = tier === 0 ? 2 + k % 5 : tier === 1 ? 7 + k % 4 : 13 + k;
          ex = add(a, b);
        } else if (task === 1) ex = subtract([16 + k % 5, 25 + 3 * k, 52 + 5 * k][tier], [3 + k, 7 + k, 12 + 3 * k][tier]);
        else ex = complement([3 + 2 * k, 12 + 4 * k, 23 + 8 * k][tier], [20, 50, 100][tier]);
      } else {
        if (task === 0) {
          const a = tier === 0 ? 10 * (2 + k % 4) + 8 : 100 * (2 + k % 4) + 10 * (2 + k % 6) + 8;
          const b = tier === 0 ? 10 * (1 + k % 2) + 7 : 100 * (1 + k % 2) + 17;
          ex = k % 2 ? subtract(a - 6, b) : add(a, b);
        } else if (task === 1) ex = tier === 2 ? twoSteps(k) : multiply((tier === 0 ? [2, 3, 4, 5] : [2, 3, 4, 5, 6, 7, 8, 9])[k % (tier === 0 ? 4 : 8)], 2 + k);
        else ex = divide((tier === 0 ? [2, 5, 10] : [2, 3, 4, 5, 6, 7, 8, 9])[k % (tier === 0 ? 3 : 8)], 2 + (k * 3) % 9);
      }
      ex.key = `flame_${mode}_${tier}_${i}`;
      ex.audioKey = ex.key;
      ex.helpAudioKey = ex.key + "_help";
      ex.schoolMode = mode;
      ex.maxChoice = mode === "cpplus" ? [20, 50, 100][tier] : 999;
      ex.distractors = [ex.answer + 1, ex.answer - 1, ex.answer + 10, ex.answer - 10];
      ex.long = ex.kind === "twoSteps" || ex.prompt.length > 14;
      bank.push(ex);
    }
    banks[mode].push(bank);
  }

  A.modeBanks = banks;

  function themedLevel(mode, id, title, icon, kinds, descriptions, bankTiers, focus) {
    return {
      id: `flame-${mode}-${id}`, title, icon, type: "flameChallenge", adventure: "flammeche", schoolMode: mode,
      reward: { id: "dragon", name: "Flammèche le dragon", type: "dragon", eggColor: mode === "cpplus" ? "#a8e6a3" : "#b8d8ff" },
      tiers: descriptions.map((desc, tier) => {
        const input = mode === "cpplus" && tier === 0 ? { input: "choices", choices: 4 } : { input: "numpad" };
        return {
          ...input, desc, goal: tier === 2 ? 8 : 6,
          params: { schoolMode: mode, bankTier: bankTiers[tier], kinds, focus: tier === 2 ? focus : undefined }
        };
      })
    };
  }

  window.GAME_CONFIG.flameModes = [
    { id: "flame-cpplus", mode: "cpplus", label: "CP++", avatar: "🌿", color: "#417b65", description: "Des astuces pour aller jusqu'à 100", details: "Additions, soustractions et nombres manquants", levels: [
      { id: "flame-cpplus-calculs", title: "Les défis CP++", icon: "🌿", type: "flameChallenge", adventure: "flammeche", schoolMode: "cpplus", reward: { id: "dragon", name: "Flammèche le dragon", type: "dragon", eggColor: "#a8e6a3" }, tiers: [
        { desc: "Additions, soustractions et compléments à 20", goal: 6, input: "choices", choices: 4, params: { schoolMode: "cpplus", bankTier: 0 } },
        { desc: "Calcule et trouve le nombre manquant jusqu'à 50", goal: 6, input: "numpad", params: { bankTier: 1 } },
        { desc: "Des astuces de calcul jusqu'à 100", goal: 8, params: { bankTier: 2 } }
      ] },
      themedLevel("cpplus", "additions", "Le sentier des additions", "➕", ["addition"],
        ["Additionne jusqu'à 20", "Passe à la dizaine suivante pour additionner jusqu'à 50", "Additionne des nombres à deux chiffres jusqu'à 100"], [0, 1, 2]),
      themedLevel("cpplus", "soustractions", "Le pont des soustractions", "➖", ["subtraction"],
        ["Soustrais jusqu'à 20", "Soustrais des unités jusqu'à 50", "Soustrais des dizaines et des unités jusqu'à 100"], [0, 1, 2]),
      themedLevel("cpplus", "complements", "Les nombres cachés", "🔎", ["complement"],
        ["Trouve ce qui manque pour faire 20", "Trouve ce qui manque pour faire 50", "Trouve ce qui manque pour faire 100"], [0, 1, 2])
    ] },
    { id: "flame-ce2", mode: "ce2", label: "CE2", avatar: "⚡", color: "#527aa2", description: "Relève les défis du calcul", details: "Retenues, tables, partages et calculs en deux étapes", levels: [
      { id: "flame-ce2-calculs", title: "Les défis CE2", icon: "⚡", type: "flameChallenge", adventure: "flammeche", schoolMode: "ce2", reward: { id: "dragon", name: "Flammèche le dragon", type: "dragon", eggColor: "#b8d8ff" }, tiers: [
        { desc: "Calculs à retenue jusqu'à 100, tables de 2 à 5 et partages", goal: 6, input: "numpad", params: { schoolMode: "ce2", bankTier: 0 } },
        { desc: "Calculs jusqu'à 1000, tables et divisions de 2 à 9", goal: 6, params: { bankTier: 1 } },
        { desc: "Calculs en deux étapes, retenues et divisions", goal: 8, params: { bankTier: 2 } }
      ] },
      themedLevel("ce2", "retenues", "La tour des retenues", "🏰", ["addition", "subtraction"],
        ["Alterne additions et soustractions jusqu'à 100", "Calcule avec des centaines jusqu'à 1 000", "Entraîne-toi aux soustractions avec échanges jusqu'à 1 000"], [0, 1, 2], "subtraction"),
      themedLevel("ce2", "tables", "La forge des tables", "✖️", ["multiplication"],
        ["Révise les tables de 2 à 5", "Mélange les tables de 2 à 9", "Entraîne-toi aux tables de 6 à 9"], [0, 1, 1], "upperTables"),
      themedLevel("ce2", "partages", "La grotte des partages", "💎", ["division"],
        ["Partage en 2, 5 ou 10 parts", "Partage en 2 à 9 parts", "Partage en 6 à 9 parts"], [0, 1, 2], "upperTables")
    ] }
  ];

  window.EXERCISE_TYPES.flameChallenge = function (params) {
    const bank = banks[params.schoolMode][params.bankTier];
    if (params.kinds) {
      const kind = params.focus === "subtraction" ? "subtraction" : params.kinds[(params.questionIndex || 0) % params.kinds.length];
      let questions = bank.filter((ex) => ex.kind === kind);
      if (params.focus === "upperTables") {
        const factorIndex = kind === "division" ? 1 : 0;
        questions = questions.filter((ex) => ex.terms[factorIndex] >= 6);
      }
      return Object.assign({}, window.GAME_UTILS.pick(questions));
    }
    // Chaque série alterne ses trois familles, quelle que soit la question tirée.
    const family = (params.questionIndex || 0) % 3;
    let choices = bank.filter((ex, i) => i % 3 === family);
    if (params.schoolMode === "ce2" && family === 0) {
      const kind = Math.floor((params.questionIndex || 0) / 3) % 2 ? "subtraction" : "addition";
      choices = choices.filter((ex) => ex.kind === kind);
    }
    return Object.assign({}, window.GAME_UTILS.pick(choices));
  };
})();
