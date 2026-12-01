/* =====================================================================
   MATHS AVENTURE — CONFIGURATION
   Tout le contenu du jeu est ici : profils, niveaux, difficulté, textes,
   récompenses, audio. Aucun besoin de toucher au moteur (engine.js).
   (Fichier .js plutôt que .json pour que le jeu s'ouvre en double-clic,
   sans serveur : fetch() d'un JSON est bloqué en file://.)
   ===================================================================== */
window.GAME_CONFIG = {

  storageKey: "maths-aventure-v1",   // garder la même clé conserve la progression existante

  /* ---------- AUDIO / VOIX OFF ---------- */
  audio: {
    // "webspeech" : synthèse du navigateur (prototype, zéro dépendance)
    // "files"     : fichiers pré-générés  -> filesBasePath + <audioKey> + filesExt
    // "api"       : API TTS (ElevenLabs, OpenAI… via votre proxy) -> apiEndpoint
    provider: "webspeech",
    // Les fichiers du pilote sont prioritaires, même avec le fournisseur Web Speech.
    recordedManifest: {},
    moods: {
      instruction: { rate: 0.92, pitch: 1.03 },
      praise: { rate: 1.03, pitch: 1.13 },
      gentle: { rate: 0.88, pitch: 1.02 },
      suspense: { rate: 0.85, pitch: 0.98 },
      wonder: { rate: 0.94, pitch: 1.12 }
    },
    /* La troupe : une voix naturelle par personnage (voix « Natural » de Microsoft Edge).
       voices : noms essayés dans l'ordre ; rate / pitch : débit et hauteur (1 = normal).
       Sans voix naturelle (autre navigateur, pas d'internet) : MP3 enregistrés puis voix du système. */
    cast: {
      narrateur: { voices: ["Denise Online", "Vivienne"], rate: 1, pitch: 1 },              // la conteuse, claire et chaleureuse
      flammeche: { voices: ["Eloise Online", "Eloise"], rate: 1.05, pitch: 1.1 },           // petite dragonne pétillante
      chouette: { voices: ["Ariane Online", "Vivienne", "Charline Online"], rate: 0.94, pitch: 1.08 }, // Comète, chouette savante (accent suisse)
      loutre: { voices: ["Sylvie Online", "Charline Online"], rate: 1.12, pitch: 1.15 },    // Plouf, loutre québécoise toute excitée
      renard: { voices: ["Rémy", "Henri Online", "Antoine Online"], rate: 1.08, pitch: 1.12 } // Brindille, renard farceur
    },
    lang: "fr-FR",
    rate: 0.9,
    pitch: 1.1,
    preferredVoices: ["Google français", "Amélie", "Audrey", "Thomas", "Denise", "Hortense"],
    filesBasePath: "media/audio/",
    filesExt: ".mp3",
    apiEndpoint: "",            // POST {text, lang} -> réponse audio (mp3/wav)
    sfx: true,                  // bruitages synthétiques
    sfxFiles: {}                // ex: { correct: "media/sfx/correct.mp3", hatch: "media/sfx/hatch.mp3" }
  },

  /* ---------- RÈGLES GÉNÉRALES ---------- */
  gameplay: {
    maxWrongBeforeReveal: 3,    // clavier numérique : après N essais, on montre les étapes (sans le résultat) ; 2 essais de plus et on passe à une autre
    nextDelayMs: 1400,          // pause après une bonne réponse
    crackStages: 6,             // nombre de fissures dessinées sur l'œuf
    comboSteps: [2, 5, 10],      // séries de bonnes réponses d'affilée fêtées (puis une fête tous les 5 après la dernière)
    shopMinutes: 15,            // temps de boutique autorisé par heure (0 = pas de limite)
    shopWindowMinutes: 60,      // durée de la fenêtre : elle démarre à la première visite de la boutique
    unlockAll: false            // true = mode parent : tous les niveaux et toutes les difficultés ouverts
  },

  /* ---------- PALIERS DE DIFFICULTÉ ----------
     Chaque niveau peut se jouer en 3 difficultés. La 1re débloque le niveau
     suivant ; chaque difficulté débloque la suivante du même niveau.
     eggColor : couleur de l'œuf (null = couleur de la récompense)
     aura     : effet sur la créature dans l'album ("silver", "gold") */
  difficulties: [
    { label: "Facile", icon: "🌱", eggColor: null },
    { label: "Moyen",  icon: "🔥", eggColor: "#dfe7f1", aura: "silver" },
    { label: "Expert", icon: "🏆", eggColor: "#ffd34d", aura: "gold" }
  ],

  /* ---------- TEXTES (affichés et/ou lus) ---------- */
  texts: {
    appTitle: "Maths Aventure",
    chooseProfile: "Qui joue aujourd'hui ?",
    mapIntro: "Choisis une étape sur le chemin !",
    chooseTier: "Choisis ta difficulté !",
    praise: ["Bravo !", "Super !", "Génial !", "Bien joué !", "Excellent !", "Magnifique !",
      "Waouh ! Quel cerveau !", "Tu calcules plus vite qu'une fusée en pyjama !", "Même mon doudou est impressionné !",
      "Champion du monde des maths !", "Ding ding ding ! Bonne réponse !", "Ton cerveau fait des étincelles !"],
    retry: [
      "Presque ! Essaie encore.",
      "Ce n'est pas grave, on réessaie.",
      "Pas tout à fait. Tu vas y arriver !",
      "Oups ! Mon cerveau a fait pareil ce matin. On réessaie ?",
      "Raté… mais les erreurs, ça fait pousser les neurones !",
      "Hop, on rembobine et on recommence !"
    ],
    /* Petites phrases rigolotes du compagnon de route, chacun avec sa personnalité */
    quips: {
      flammeche: {
        praise: ["Bravo ! Ça chauffe dans ma tête de dragon !", "Youpi ! Je crache des étincelles de joie !", "Trop fort ! Tu mérites une médaille en écailles !", "Génial ! Mes ailes font la danse du feu !"],
        retry: ["Oups ! J'ai soufflé trop fort sur les chiffres. On réessaie ?", "Même les dragons se trompent. Allez, encore une fois !"],
        poke: ["Hihi ! Ça chatouille mes écailles !", "Attention, je vais éternuer du feu !", "Encore un calcul ? Je suis tout chaud !"]
      },
      chouette: {
        praise: ["Hou hou ! Quelle chouette réponse !", "Par mes plumes, c'est parfait !", "Même la lune applaudit !", "Bravo ! Tu es plus sage qu'une vieille chouette !"],
        retry: ["Hou… presque ! Ouvre bien tes yeux de chouette.", "Pas grave, même les chouettes se trompent la nuit."],
        poke: ["Hou hou ! Qui me chatouille ?", "Doucement, tu ébouriffes mes plumes !", "Tu sais que je dors le jour, normalement ?"]
      },
      loutre: {
        praise: ["Plouf ! En plein dans le mille !", "Splendide ! Je fais une roulade dans l'eau !", "Ça glisse tout seul, bravo !", "Bravo ! Je tape dans mes pattes de joie !"],
        retry: ["Oups ! Ce calcul a glissé comme un poisson. On le rattrape ?", "Pas de panique, on replonge !"],
        poke: ["Hihi ! Mes moustaches frétillent !", "Splash ! Tu m'as éclaboussée !", "On va nager après les calculs ?"]
      },
      renard: {
        praise: ["Malin comme un renard !", "Hop hop hop, bien joué !", "Ma queue frétille de bonheur !", "Rusé ! Tu as tout compris !"],
        retry: ["Hé hé, ce calcul a voulu te piéger ! On recommence ?", "Presque ! Même les renards ratent parfois une poule."],
        poke: ["Hé ! Ne tire pas ma queue !", "Chut… je prépare une farce !", "Tu veux voir mon tour de magie ? Plus tard !"]
      }
    },
    streak: "Série de {n} ! 🔥",
    reveal: "La réponse était {answer}. On en essaie une autre !",
    levelDone: "Bravo ! L'œuf a éclos ! Tu as découvert {reward} !",
    tierDone: "Incroyable ! {reward} gagne une étoile {tier} !",
    hatchTitle: "L'œuf a éclos !",
    tierTitle: "Niveau {tier} réussi !",
    discovered: "Tu as découvert",
    powered: "Ton ami devient plus fort",
    continueBtn: "Continuer l'aventure",
    nextLevelBtn: "Étape suivante",
    harderBtn: "Essayer en {tier}",
    albumBtn: "Mon album",
    albumTitle: "Mon album",
    albumEmpty: "Fais éclore des œufs pour remplir ton album !",
    albumNew: "Nouveau !",
    albumUp: "Plus fort !",
    reset: "Réinitialiser la progression",
    resetConfirm: "Appuie encore pour confirmer",
    listen: "Réécouter",
    locked: "Termine d'abord la difficulté précédente"
  },

  /* ---------- PROFILS ET PARCOURS ----------
     Un niveau :
       id      : identifiant unique (sert à la sauvegarde — ne pas le changer)
       title   : nom affiché
       icon    : emoji sur la carte
       type    : type d'exercice (voir js/exercises.js)
       reward  : { id, name, type: "emoji" | "image" | "video", src, thumb?, eggColor? }
       tiers   : les 3 difficultés. Chaque palier HÉRITE du précédent : on ne
                 réécrit que ce qui change. "params" est fusionné clé par clé.
                 { desc, params, goal, input, choices }
                   desc    : petite description affichée au choix de difficulté
                   goal    : nombre de bonnes réponses pour faire éclore l'œuf
                   input   : "choices" (boutons) ou "numpad" (clavier numérique)
                   choices : nombre de boutons si input = "choices"
     (Un niveau sans "tiers" mais avec params/goal/input directement reste valide :
      il n'a alors qu'une seule difficulté.)
  ------------------------------------------- */
  profiles: [
    /* ================================ CP ================================ */
    {
      id: "cp",
      label: "CP",
      avatar: "🦊",
      color: "#ff9f43",
      levels: [
        {
          id: "cp-compter", title: "Je compte", icon: "🍎", type: "count",
          reward: { id: "poussin", name: "Pilou le poussin", type: "emoji", src: "🐥", eggColor: "#ffe08a" },
          beyond: { desc: "Compter jusqu'à 30, avec des intrus", params: { min: 12, max: 30, mixed: true } },
          tiers: [
            { desc: "Jusqu'à 10", goal: 5, input: "choices", choices: 4,
              params: { min: 1, max: 10, items: [
                { emoji: "🍎", name: "pommes" }, { emoji: "⭐", name: "étoiles" }, { emoji: "🐟", name: "poissons" },
                { emoji: "🎈", name: "ballons" }, { emoji: "🐞", name: "coccinelles" }] } },
            { desc: "Jusqu'à 20", goal: 6, params: { min: 8, max: 20 } },
            { desc: "Attention aux intrus !", goal: 6, input: "numpad", params: { min: 4, max: 15, mixed: true } }
          ]
        },
        {
          id: "cp-dictee", title: "Nombres dictés", icon: "👂", type: "dictation",
          reward: { id: "lapin", name: "Pompon le lapin", type: "emoji", src: "🐰", eggColor: "#ffe3f1" },
          beyond: { desc: "Lire les nombres jusqu'à 199 (CE1)", params: { min: 90, max: 199, written: true } },
          tiers: [
            { desc: "Écoute, jusqu'à 20", goal: 5, input: "choices", choices: 4, params: { min: 0, max: 20 } },
            { desc: "Écoute, jusqu'à 69, au clavier", goal: 6, input: "numpad", params: { min: 20, max: 69 } },
            { desc: "Lis les nombres en lettres jusqu'à 99", goal: 6, input: "choices", params: { min: 60, max: 99, written: true } }
          ]
        },
        {
          id: "cp-avant-apres", title: "Avant, après", icon: "🚂", type: "neighbor",
          reward: { id: "ecureuil", name: "Noisette l'écureuil", type: "emoji", src: "🐿️", eggColor: "#f5d0a9" },
          beyond: { desc: "Jusqu'à 200 (CE1)", params: { max: 200, tensCross: true } },
          tiers: [
            { desc: "Juste après, jusqu'à 20", goal: 5, input: "choices", choices: 4, params: { min: 0, max: 20, modes: ["after"] } },
            { desc: "Avant, après, entre, jusqu'à 50", goal: 6, params: { max: 50, modes: ["after", "before", "between"] } },
            { desc: "Les passages de dizaine, jusqu'à 100", goal: 8, input: "numpad", params: { max: 100, tensCross: true } }
          ]
        },
        {
          id: "cp-comparer", title: "Plus grand, plus petit", icon: "🐊", type: "compare",
          reward: { id: "grenouille", name: "Gribouille la grenouille", type: "emoji", src: "🐸", eggColor: "#c9f2a5" },
          beyond: { desc: "Les signes < > = jusqu'à 500 (CE1)", params: { min: 100, max: 500, mode: "signs", close: true } },
          tiers: [
            { desc: "Le plus grand de 2 nombres", goal: 5, input: "choices", params: { min: 0, max: 10, mode: "biggest", count: 2 } },
            { desc: "Plus grand ou plus petit, jusqu'à 20", goal: 6, params: { max: 20, mode: "mix", count: 3 } },
            { desc: "Les signes < > = jusqu'à 100", goal: 8, params: { max: 100, mode: "signs", close: true } }
          ]
        },
        {
          id: "cp-ranger", title: "Ranger et encadrer", icon: "🪜", type: "frame",
          reward: { id: "kangourou", name: "Hop le kangourou", type: "emoji", src: "🦘", eggColor: "#f5d6a8" },
          beyond: { desc: "Arrondir à la dizaine (CE1)", params: { modes: ["frame", "round"], max: 100, unit: 10 } },
          tiers: [
            { desc: "Ranger jusqu'à 20", goal: 5, input: "choices", choices: 4, params: { min: 0, max: 20, modes: ["order"] } },
            { desc: "Ranger jusqu'à 100", goal: 6, params: { max: 100 } },
            { desc: "Entre quelles dizaines ?", goal: 6, params: { modes: ["order", "frame"], unit: 10 } }
          ]
        },
        {
          id: "cp-droite", title: "La droite des nombres", icon: "📍", type: "numberline",
          reward: { id: "flamant", name: "Rosie le flamant", type: "emoji", src: "🦩", eggColor: "#ffc6dd" },
          beyond: { desc: "De 0 à 1000, de 100 en 100 (CE1)", params: { min: 0, max: 1000, tick: 100, labelEvery: 500 } },
          tiers: [
            { desc: "De 0 à 10", goal: 5, input: "choices", choices: 4, params: { min: 0, max: 10, tick: 1, labelEvery: 5 } },
            { desc: "De 0 à 20", goal: 6, params: { max: 20, labelEvery: 10 } },
            { desc: "De 0 à 100, de 10 en 10", goal: 6, input: "numpad", params: { max: 100, tick: 10, labelEvery: 50 } }
          ]
        },
        {
          id: "cp-additions", title: "Petites additions", icon: "➕", type: "addition", adventure: "flammeche",
          reward: { id: "dragon", name: "Flammèche le dragon", type: "dragon", src: "🐲", eggColor: "#a8e6a3" },
          tiers: [
            { desc: "Jusqu'à 10, avec des pommes", goal: 6, input: "choices", choices: 4, params: { maxSum: 10, minTerm: 1, showDots: true, animatedApples: true } },
            { desc: "Jusqu'à 20, avec des pommes", goal: 6, params: { maxSum: 20, minTerm: 2 } },
            { desc: "Jusqu'à 20, sans aide, au clavier", goal: 8, input: "numpad", params: { maxSum: 20, minTerm: 3, showDots: false } }
          ]
        },
        {
          id: "cp-motifs", title: "Les algorithmes", icon: "🔁", type: "pattern",
          reward: { id: "abeille", name: "Zaza l'abeille", type: "emoji", src: "🐝", eggColor: "#fff1a8" },
          beyond: { desc: "Motifs à 4 dessins", params: { patterns: ["ABCD", "AABBC", "ABCCB"], missingAnywhere: true, shown: 12 } },
          tiers: [
            { desc: "Motifs à 2 dessins", goal: 5, params: { patterns: ["AB"] } },
            { desc: "Motifs à 3 dessins", goal: 6, params: { patterns: ["ABC", "AAB", "ABB"] } },
            { desc: "Motifs longs, un dessin caché", goal: 6, params: { patterns: ["AABC", "ABCB", "ABBC", "AABB"], missingAnywhere: true, shown: 10 } }
          ]
        },
        {
          id: "cp-soustractions", title: "Petites soustractions", icon: "➖", type: "subtraction",
          reward: { id: "panda", name: "Bambou le panda", type: "emoji", src: "🐼", eggColor: "#d8f0ff" },
          beyond: { desc: "Jusqu'à 50 (CE1)", params: { maxStart: 50, minTerm: 5, showDots: false } },
          tiers: [
            { desc: "Jusqu'à 10, avec des points", goal: 6, input: "choices", choices: 4, params: { maxStart: 10, minTerm: 1, showDots: true } },
            { desc: "Jusqu'à 20, avec des points", goal: 6, params: { maxStart: 20, minTerm: 2 } },
            { desc: "Jusqu'à 20, sans aide, au clavier", goal: 8, input: "numpad", params: { showDots: false, minTerm: 3 } }
          ]
        },
        {
          id: "cp-formes", title: "Les formes", icon: "🔷", type: "shapes",
          reward: { id: "herisson", name: "Piquant le hérisson", type: "emoji", src: "🦔", eggColor: "#e8d3b8" },
          beyond: { desc: "Toutes les formes, tous les côtés", params: { modes: ["sides", "count", "name"], shapes: ["carré", "rectangle", "triangle", "losange", "pentagone", "hexagone", "rond"] } },
          tiers: [
            { desc: "Reconnaître les formes", goal: 5, params: { modes: ["name"], shapes: ["carré", "rectangle", "triangle", "rond"] } },
            { desc: "Compter les formes cachées", goal: 6, input: "choices", choices: 4, params: { modes: ["count", "name"], shapes: ["carré", "rectangle", "triangle", "rond", "losange"] } },
            { desc: "Compter les côtés", goal: 6, params: { modes: ["sides", "count"], shapes: ["carré", "rectangle", "triangle", "losange", "pentagone", "hexagone"] } }
          ]
        },
        {
          id: "cp-solides", title: "Les solides", icon: "🧊", type: "solids",
          reward: { id: "vache", name: "Meuh la vache", type: "emoji", src: "🐮", eggColor: "#f1f3f5" },
          beyond: { desc: "Les faces du cube et du pavé (CE1)", params: { modes: ["name", "face", "count"], solids: ["cube", "pavé", "pyramide", "cylindre"] } },
          tiers: [
            { desc: "Cube, boule, cylindre, pavé", goal: 5, params: { modes: ["name"], solids: ["cube", "boule", "cylindre", "pavé"] } },
            { desc: "Il roule ou pas ?", goal: 6, params: { modes: ["name", "rolls"], solids: ["cube", "boule", "cylindre", "pavé", "cône"] } },
            { desc: "Tous les solides", goal: 6, params: { solids: ["cube", "boule", "cylindre", "pavé", "cône", "pyramide"] } }
          ]
        },
        {
          id: "cp-complements", title: "Compléments à 10", icon: "🔟", type: "complement",
          reward: { id: "licorne", name: "Étoile la licorne", type: "emoji", src: "🦄", eggColor: "#f7b6e6" },
          beyond: { desc: "Compléments à 100 par dizaines (CE1)", params: { target: 100, step: 10 } },
          tiers: [
            { desc: "À 10, avec la boîte", goal: 6, input: "choices", choices: 4, params: { target: 10 } },
            { desc: "À 10, au clavier", goal: 8, input: "numpad" },
            { desc: "À 20", goal: 8, params: { target: 20 } }
          ]
        },
        {
          id: "cp-jours", title: "Les jours de la semaine", icon: "📅", type: "calendar",
          reward: { id: "koala", name: "Doudou le koala", type: "emoji", src: "🐨", eggColor: "#d9dee8" },
          beyond: { desc: "Dans 4, 5 ou 6 jours", params: { modes: ["inDays", "ago"], maxDays: 6 } },
          tiers: [
            { desc: "Le jour d'après, avec la semaine", goal: 5, params: { modes: ["after"], showWeek: true } },
            { desc: "Avant ou après, sans aide", goal: 6, params: { modes: ["after", "before"], showWeek: false } },
            { desc: "Dans 2 ou 3 jours, il y a 2 ou 3 jours", goal: 6, params: { modes: ["inDays", "ago"] } }
          ]
        },
        {
          id: "cp-heure", title: "Lire l'heure", icon: "🕐", type: "clock",
          reward: { id: "coq", name: "Cocorico le coq", type: "emoji", src: "🐓", eggColor: "#ffe3b3" },
          beyond: { desc: "Les quarts d'heure (CE1)", params: { step: 15, later: [15, 30, 60] } },
          tiers: [
            { desc: "Les heures pile", goal: 5, input: "choices", params: { step: 60 } },
            { desc: "Les heures et demie", goal: 6, params: { step: 30 } },
            { desc: "Dans une heure, dans une demi-heure", goal: 6, params: { step: 30, later: [60, 120, 30] } }
          ]
        },
        {
          id: "cp-doubles", title: "Doubles et moitiés", icon: "👯", type: "double",
          reward: { id: "pieuvre", name: "Pieuvrette", type: "emoji", src: "🐙", eggColor: "#ffc2c2" },
          beyond: { desc: "Doubles et moitiés jusqu'à 50 (CE1)", params: { mode: "both", max: 25 } },
          tiers: [
            { desc: "Doubles jusqu'à 5", goal: 5, input: "choices", choices: 4, params: { mode: "double", max: 5 } },
            { desc: "Doubles jusqu'à 10", goal: 6, params: { max: 10 } },
            { desc: "Doubles et moitiés", goal: 8, input: "numpad", params: { mode: "both", max: 10 } }
          ]
        },
        {
          id: "cp-dizaines", title: "Dizaines et unités", icon: "🧱", type: "placevalue",
          reward: { id: "lion", name: "Rugi le lion", type: "emoji", src: "🦁", eggColor: "#ffd9a0" },
          beyond: { desc: "Centaines, dizaines, unités (CE1)", params: { min: 100, max: 299, modes: ["compose", "tens", "hundreds"], showBlocks: true } },
          tiers: [
            { desc: "Avec les barres, jusqu'à 59", goal: 5, input: "choices", choices: 4, params: { min: 11, max: 59, modes: ["compose"], showBlocks: true } },
            { desc: "Dizaines ou unités, jusqu'à 99", goal: 6, params: { max: 99, modes: ["compose", "tens", "units"] } },
            { desc: "Sans les barres, dans le désordre", goal: 8, input: "numpad", params: { modes: ["compose"], showBlocks: false, shuffle: true } }
          ]
        },
        {
          id: "cp-calcul-100", title: "Calculer jusqu'à 100", icon: "🧮", type: "mental",
          reward: { id: "singe", name: "Malice le singe", type: "emoji", src: "🐒", eggColor: "#e8c9a0" },
          beyond: { desc: "32 + 25, 38 + 27, 68 − 25 (CE1)", params: { modes: ["add2", "add2c", "sub2"] } },
          tiers: [
            { desc: "Avec les dizaines : 30 + 20, 47 + 10", goal: 6, input: "choices", choices: 4, params: { modes: ["tens", "plus10"], max: 100 } },
            { desc: "47 + 30, 85 − 40", goal: 6, params: { modes: ["tensU", "plus10"] } },
            { desc: "Passer la dizaine : 8 + 5, 27 + 6", goal: 8, input: "numpad", params: { modes: ["bridge", "tensU"] } }
          ]
        },
        {
          id: "cp-monnaie", title: "La monnaie", icon: "💶", type: "money",
          reward: { id: "cochon", name: "Tirelire le cochon", type: "emoji", src: "🐷", eggColor: "#ffd1dc" },
          beyond: { desc: "Jusqu'à 100 € avec le billet de 50 €", params: { values: [1, 2, 5, 10, 20, 50], min: 30, max: 100 } },
          tiers: [
            { desc: "Pièces de 1 € et 2 €, jusqu'à 10 €", goal: 5, input: "choices", choices: 4, params: { values: [1, 2], min: 3, max: 10, maxItems: 5 } },
            { desc: "Avec des billets de 5 € et 10 €, jusqu'à 20 €", goal: 6, params: { values: [1, 2, 5, 10], min: 6, max: 20 } },
            { desc: "Jusqu'à 50 €, tout mélangé", goal: 6, input: "numpad", params: { values: [1, 2, 5, 10, 20], min: 15, max: 50, sorted: false, maxItems: 7 } }
          ]
        },
        {
          id: "cp-groupes", title: "Groupes et partages", icon: "🧺", type: "groups",
          reward: { id: "mouton", name: "Frisette le mouton", type: "emoji", src: "🐑", eggColor: "#f8f9fa" },
          beyond: { desc: "Le signe × (CE1)", params: { modes: ["times", "groups", "share"], maxGroups: 5, maxPer: 6 } },
          tiers: [
            { desc: "Des paquets : combien en tout ?", goal: 5, input: "choices", choices: 4, params: { modes: ["groups"], maxGroups: 3, maxPer: 4 } },
            { desc: "Partager équitablement", goal: 6, params: { modes: ["groups", "share"], maxGroups: 4, maxPer: 5 } },
            { desc: "Faire des paquets, au clavier", goal: 6, input: "numpad", params: { modes: ["groups", "share", "count"], maxGroups: 5 } }
          ]
        },
        {
          id: "cp-fractions", title: "Moitié et quart", icon: "🍕", type: "fraction",
          reward: { id: "souris", name: "Gruyère la souris", type: "emoji", src: "🐭", eggColor: "#fff3bf" },
          beyond: { desc: "Écrire 1/2, 1/4, 3/4 (CE2)", params: { modes: ["read", "of"], dens: [2, 3, 4], maxQ: 5 } },
          tiers: [
            { desc: "Des parts égales ?", goal: 5, params: { modes: ["equal", "name"], dens: [2, 4] } },
            { desc: "Moitié, tiers, quart", goal: 6, params: { modes: ["name", "equal"], dens: [2, 3, 4] } },
            { desc: "La moitié de…, le quart de…", goal: 6, input: "choices", choices: 4, params: { modes: ["of", "name"], dens: [2, 4], maxQ: 5 } }
          ]
        },
        {
          id: "cp-suites", title: "Les suites de nombres", icon: "🐾", type: "sequence",
          reward: { id: "dauphin", name: "Splash le dauphin", type: "emoji", src: "🐬", eggColor: "#a8e4ff" },
          beyond: { desc: "De 10 en 10, de 100 en 100 (CE1)", params: { steps: [5, 10, 100], max: 1000, direction: "both", missingAnywhere: true } },
          tiers: [
            { desc: "De 1 en 1, jusqu'à 20", goal: 5, input: "choices", choices: 4, params: { steps: [1], min: 0, max: 20, direction: "up" } },
            { desc: "De 1 en 1 ou 2 en 2, dans les deux sens", goal: 6, params: { steps: [1, 2], max: 30, direction: "both", missingAnywhere: true } },
            { desc: "De 2, 5 ou 10, jusqu'à 100", goal: 8, input: "numpad", params: { steps: [2, 5, 10], max: 100 } }
          ]
        },
        {
          id: "cp-mesures", title: "Mesurer", icon: "📏", type: "measure",
          reward: { id: "girafe", name: "Grande-Patte la girafe", type: "emoji", src: "🦒", eggColor: "#ffe2a0" },
          beyond: { desc: "Comparer sur une grande règle", params: { cells: 16, maxLen: 15, compare: true, offset: true } },
          tiers: [
            { desc: "Compter les carreaux", goal: 5, input: "choices", choices: 4, params: { cells: 10, maxLen: 8 } },
            { desc: "Il ne commence pas au bord !", goal: 6, params: { cells: 12, maxLen: 9, offset: true } },
            { desc: "Comparer deux longueurs", goal: 6, params: { cells: 12, maxLen: 11, compare: true } }
          ]
        },
        {
          id: "cp-masses", title: "Lourd et léger", icon: "⚖️", type: "units",
          reward: { id: "hippo", name: "Gros-Câlin l'hippopotame", type: "emoji", src: "🦛", eggColor: "#dcd3f5" },
          beyond: { desc: "1 m = 100 cm, 1 kg = 1000 g (CE1)", params: { modes: ["choose", "convert"], families: ["long", "mass"], only: null, max: 5 } },
          tiers: [
            { desc: "Le plus lourd, le plus léger", goal: 5, params: { modes: ["balance"] } },
            { desc: "Autant que combien de cubes ?", goal: 6, input: "choices", choices: 4, params: { modes: ["balance", "balanceCount"], maxCount: 6 } },
            { desc: "Quelle unité : cm, m, g ou kg ?", goal: 6, params: { modes: ["balanceCount", "choose"], families: ["long", "mass"], only: ["cm", "m", "g", "kg"], maxCount: 9 } }
          ]
        },
        {
          id: "cp-reperage", title: "Se repérer", icon: "🧭", type: "grid",
          reward: { id: "hamster", name: "Grignote le hamster", type: "emoji", src: "🐹", eggColor: "#ffe8cc" },
          beyond: { desc: "Suivre un chemin (CE1)", params: { modes: ["move", "locate"], size: 5 } },
          tiers: [
            { desc: "À droite, à gauche", goal: 5, params: { modes: ["side"], size: 3, dirs: ["droite", "gauche"] } },
            { desc: "Au-dessus, en dessous", goal: 6, params: { size: 4, dirs: ["droite", "gauche", "haut", "bas"] } },
            { desc: "Les cases : B2, C3…", goal: 6, params: { modes: ["find", "locate", "side"] } }
          ]
        },
        {
          id: "cp-donnees", title: "Tableaux et graphiques", icon: "📊", type: "chart",
          reward: { id: "coccinelle", name: "Pois la coccinelle", type: "emoji", src: "🐞", eggColor: "#ffc9c9" },
          beyond: { desc: "Graphique en barres (CE1)", params: { kind: "bars", scale: 2, maxSteps: 8, modes: ["read", "diff", "total"] } },
          tiers: [
            { desc: "Lire un tableau", goal: 5, input: "choices", choices: 4, params: { kind: "table", modes: ["read", "most"], maxSteps: 9 } },
            { desc: "Lire des dessins", goal: 6, params: { kind: "picto", modes: ["read", "most", "least"], maxSteps: 7 } },
            { desc: "Combien de plus ? En tout ?", goal: 6, params: { kind: "picto", modes: ["read", "diff", "total"] } }
          ]
        },
        {
          id: "cp-problemes", title: "Petits problèmes", icon: "🧸", type: "problem",
          reward: { id: "ourson", name: "Caramel l'ourson", type: "emoji", src: "🐻", eggColor: "#f0c999" },
          beyond: { desc: "Problèmes jusqu'à 50, et des paquets (CE1)", params: { templates: [
              { text: "Léo a {a} billes. Il en gagne {b}. Combien de billes a-t-il ?", a: [15, 35], b: [5, 14], op: "+", hint: "Il en gagne : on ajoute. {a} plus {b}." },
              { text: "Il y a {a} enfants dans la cour. {b} rentrent en classe. Combien en reste-t-il ?", a: [25, 50], b: [5, 19], op: "-", hint: "Ils rentrent : on enlève. {a} moins {b}." },
              { text: "Maman achète {a} boîtes de {b} œufs. Combien d'œufs en tout ?", a: [2, 4], b: [2, 5], op: "*", hint: "{a} boîtes de {b} : compte {b} par {b}." },
              { text: "Sam a {a} images. Il en veut 50. Combien lui en manque-t-il ?", a: [30, 48], b: [0, 0], formula: "50-a", hint: "Avance de {a} jusqu'à 50." }
            ] } },
          tiers: [
            { desc: "Jusqu'à 10", goal: 5, input: "choices", choices: 4, params: { templates: [
              { text: "Léo a {a} pommes. On lui en donne {b}. Combien de pommes a-t-il ?", a: [1, 6], b: [1, 4], op: "+", hint: "On lui en donne : on ajoute. {a} plus {b}." },
              { text: "Il y a {a} canards sur la mare. {b} s'en vont. Combien en reste-t-il ?", a: [4, 10], b: [2, 3], op: "-", hint: "Ils s'en vont : on enlève. {a} moins {b}." },
              { text: "Emma a {a} bonbons rouges et {b} bonbons verts. Combien de bonbons en tout ?", a: [1, 5], b: [1, 5], op: "+", hint: "En tout : on ajoute. {a} plus {b}." }
            ] } },
            { desc: "Jusqu'à 20", goal: 6, params: { templates: [
              { text: "Léo a {a} billes. Il en gagne {b}. Combien de billes a-t-il ?", a: [6, 12], b: [3, 8], op: "+", hint: "Il en gagne : on ajoute. {a} plus {b}." },
              { text: "Dans le bus, il y a {a} enfants. {b} descendent. Combien en reste-t-il ?", a: [11, 20], b: [2, 9], op: "-", hint: "Ils descendent : on enlève. {a} moins {b}." },
              { text: "Sam a {a} images. Il en veut 20. Combien lui en manque-t-il ?", a: [10, 18], b: [0, 0], formula: "20-a", hint: "Avance de {a} jusqu'à 20." }
            ] } },
            { desc: "Jusqu'à 20, au clavier", goal: 6, input: "numpad" }
          ]
        }
      ]
    },

    /* =============================== CE2 =============================== */
    {
      id: "ce2",
      label: "CE2",
      avatar: "🦉",
      color: "#54a0ff",
      levels: [
        {
          id: "ce2-nombres", title: "Nombres jusqu'à 1000", icon: "🏛️", type: "placevalue",
          reward: { id: "elephant", name: "Trompette l'éléphant", type: "emoji", src: "🐘", eggColor: "#d6dcff" },
          beyond: { desc: "Jusqu'à 10 000", params: { min: 1000, max: 9999, showBlocks: false } },
          tiers: [
            { desc: "Avec les blocs", goal: 5, input: "choices", choices: 4, params: { min: 101, max: 999, modes: ["compose"], showBlocks: true } },
            { desc: "Centaines, dizaines, unités", goal: 6, params: { modes: ["compose", "hundreds", "tens", "units"] } },
            { desc: "Sans les blocs, dans le désordre", goal: 8, input: "numpad", params: { modes: ["compose"], showBlocks: false, shuffle: true } }
          ]
        },
        {
          id: "ce2-milliers", title: "Nombres jusqu'à 10 000", icon: "🏰", type: "placevalue",
          reward: { id: "diplo", name: "Diplo le diplodocus", type: "emoji", src: "🦕", eggColor: "#c3fae8" },
          beyond: { desc: "Jusqu'à 99 999 (CM1)", params: { min: 10000, max: 99999 } },
          tiers: [
            { desc: "Milliers, centaines, dizaines, unités", goal: 5, input: "choices", choices: 4, params: { min: 1000, max: 9999, modes: ["compose"], showBlocks: false } },
            { desc: "Le chiffre des milliers, des centaines…", goal: 6, params: { modes: ["compose", "thousands", "hundreds", "tens"] } },
            { desc: "Dans le désordre, au clavier", goal: 8, input: "numpad", params: { modes: ["compose"], shuffle: true } }
          ]
        },
        {
          id: "ce2-lettres", title: "Les nombres en lettres", icon: "✍️", type: "dictation",
          reward: { id: "cygne", name: "Plume le cygne", type: "emoji", src: "🦢", eggColor: "#f1f3f5" },
          beyond: { desc: "Jusqu'à 99 999 (CM1)", params: { written: true, min: 10000, max: 99999 } },
          tiers: [
            { desc: "Écoute, jusqu'à 1000", goal: 5, input: "numpad", params: { min: 100, max: 999 } },
            { desc: "Lis, jusqu'à 1000", goal: 6, input: "choices", choices: 4, params: { written: true } },
            { desc: "Lis, jusqu'à 10 000", goal: 6, params: { written: true, min: 1000, max: 9999 } }
          ]
        },
        {
          id: "ce2-comparer", title: "Comparer les nombres", icon: "🐊", type: "compare",
          reward: { id: "cameleon", name: "Caméléo", type: "emoji", src: "🦎", eggColor: "#c4f5c4" },
          beyond: { desc: "Jusqu'à 10 000", params: { min: 1000, max: 9999 } },
          tiers: [
            { desc: "Les signes < > = jusqu'à 100", goal: 6, input: "choices", params: { min: 10, max: 100, mode: "signs" } },
            { desc: "Jusqu'à 1000", goal: 8, params: { min: 100, max: 999, close: true } },
            { desc: "Le plus grand ou le plus petit parmi 4", goal: 8, params: { mode: ["biggest", "smallest"], count: 4, close: true } }
          ]
        },
        {
          id: "ce2-encadrer", title: "Ranger, encadrer, arrondir", icon: "🔢", type: "frame",
          reward: { id: "guepard", name: "Éclair le guépard", type: "emoji", src: "🐆", eggColor: "#ffec99" },
          beyond: { desc: "Avec les milliers", params: { min: 1000, max: 9999, units: [100, 1000], modes: ["round", "frame", "order"] } },
          tiers: [
            { desc: "Ranger jusqu'à 1000", goal: 5, input: "choices", choices: 4, params: { min: 100, max: 999, modes: ["order"] } },
            { desc: "Entre quelles centaines ?", goal: 6, params: { modes: ["order", "frame"], unit: 100 } },
            { desc: "Arrondir à la dizaine, à la centaine", goal: 6, params: { modes: ["round", "frame"], units: [10, 100] } }
          ]
        },
        {
          id: "ce2-droite", title: "La droite graduée", icon: "📍", type: "numberline",
          reward: { id: "zebre", name: "Zébulon le zèbre", type: "emoji", src: "🦓", eggColor: "#e9ecef" },
          beyond: { desc: "De 2 en 2, de 5 en 5, n'importe où", params: { min: 0, max: 50, tick: 5, labelEvery: 25, slide: 40, slideStep: 25 } },
          tiers: [
            { desc: "De 0 à 1000, de 100 en 100", goal: 5, input: "choices", choices: 4, params: { min: 0, max: 1000, tick: 100, labelEvery: 500 } },
            { desc: "De 10 en 10, entre deux centaines", goal: 6, params: { min: 0, max: 100, tick: 10, labelEvery: 50, slide: 9, slideStep: 100 } },
            { desc: "De 0 à 10 000", goal: 6, input: "numpad", params: { min: 0, max: 10000, tick: 1000, labelEvery: 5000, slide: 0 } }
          ]
        },
        {
          id: "ce2-retenue", title: "Calculs à retenue", icon: "🧮", type: "addsub",
          reward: { id: "aigle", name: "Fulgur l'aigle", type: "emoji", src: "🦅", eggColor: "#ffb38a" },
          beyond: { desc: "Avec des milliers (CM1)", params: { min: 1005, max: 4999, maxResult: 9999 } },
          tiers: [
            { desc: "Additions jusqu'à 100", goal: 6, input: "numpad", params: { ops: ["+"], min: 12, max: 69, maxResult: 99, forceCarry: true } },
            { desc: "Additions et soustractions", goal: 6, params: { ops: ["+", "-"] } },
            { desc: "Avec des centaines", goal: 8, params: { min: 105, max: 899, maxResult: 999 } }
          ]
        },
        {
          id: "ce2-mental", title: "Calcul malin", icon: "🧠", type: "mental",
          reward: { id: "requin", name: "Requinou", type: "emoji", src: "🦈", eggColor: "#d0ebff" },
          beyond: { desc: "× 20, × 50 (CM1)", params: { modes: ["x20", "x100", "near"], max: 1000 } },
          tiers: [
            { desc: "+ 9, + 11, + 19…", goal: 6, input: "numpad", params: { modes: ["near", "add2"], max: 100 } },
            { desc: "× 10, × 100, ÷ 10", goal: 6, params: { modes: ["x10", "x100", "div10"] } },
            { desc: "Tout mélangé", goal: 8, params: { modes: ["near", "add2c", "sub2", "x10", "x100"], max: 200 } }
          ]
        },
        {
          id: "ce2-manquant", title: "Le nombre manquant", icon: "❓", type: "missing",
          reward: { id: "manchot", name: "Pingo le manchot", type: "emoji", src: "🐧", eggColor: "#e0f0ff" },
          beyond: { desc: "Jusqu'à 1000", params: { max: 1000 } },
          tiers: [
            { desc: "Additions jusqu'à 20", goal: 6, input: "choices", choices: 4, params: { max: 20, ops: ["+"] } },
            { desc: "+ et − jusqu'à 50", goal: 6, input: "numpad", params: { max: 50, ops: ["+", "-"] } },
            { desc: "+ et − jusqu'à 100", goal: 8, params: { max: 100 } }
          ]
        },
        {
          id: "ce2-tables", title: "Tables ×2 à ×5", icon: "✖️", type: "multiplication",
          reward: { id: "robot", name: "Bip le robot", type: "emoji", src: "🤖", eggColor: "#b8d8ff" },
          beyond: { desc: "Jusqu'à × 12", params: { maxFactor: 12 } },
          tiers: [
            { desc: "Tables de 2, 5 et 10", goal: 8, input: "choices", choices: 4, params: { tables: [2, 5, 10], minFactor: 1, maxFactor: 10 } },
            { desc: "Tables de 2, 3, 4 et 5", goal: 8, params: { tables: [2, 3, 4, 5] } },
            { desc: "Tables de 2 à 5, au clavier", goal: 10, input: "numpad" }
          ]
        },
        {
          id: "ce2-doubles", title: "Doubles et moitiés", icon: "👯", type: "double",
          reward: { id: "papillon", name: "Papillonne", type: "emoji", src: "🦋", eggColor: "#ffd6f5" },
          beyond: { desc: "Jusqu'à 500", params: { max: 500 } },
          tiers: [
            { desc: "Jusqu'à 20", goal: 6, input: "choices", choices: 4, params: { mode: "both", max: 20 } },
            { desc: "Jusqu'à 50", goal: 6, input: "numpad", params: { max: 50 } },
            { desc: "Jusqu'à 100", goal: 8, params: { max: 100 } }
          ]
        },
        {
          id: "ce2-heure", title: "Lire l'heure", icon: "🕒", type: "clock",
          reward: { id: "tortue", name: "Tic-Tac la tortue", type: "emoji", src: "🐢", eggColor: "#b5f5d0" },
          beyond: { desc: "À la minute près, et les durées", params: { step: 1, later: [15, 30, 45, 75] } },
          tiers: [
            { desc: "Heures pile et demies", goal: 5, input: "choices", params: { step: 30 } },
            { desc: "Les quarts d'heure", goal: 6, params: { step: 15 } },
            { desc: "Toutes les 5 minutes, l'après-midi", goal: 8, params: { step: 5, afternoon: true } }
          ]
        },
        {
          id: "ce2-durees", title: "Les durées", icon: "⏳", type: "mix",
          reward: { id: "escargot", name: "Turbo l'escargot", type: "emoji", src: "🐌", eggColor: "#e6fcf5" },
          beyond: { desc: "Heures, minutes, secondes dans tous les sens", params: { items: [
            { type: "units", params: { modes: ["convert", "compare"], families: ["time"], compound: true, reverse: true, max: 9 } },
            { type: "clock", params: { step: 1, later: [17, 38, 55, 125], laterOnly: true, afternoon: true } }] } },
          tiers: [
            { desc: "Quelle heure sera-t-il dans… ?", goal: 5, input: "choices", params: { items: [{ type: "clock", params: { step: 15, later: [30, 60, 15, 45], laterOnly: true } }] } },
            { desc: "1 h = 60 min, 1 min = 60 s", goal: 6, input: "numpad", params: { items: [
              { type: "units", params: { modes: ["convert"], families: ["time"], max: 5 } },
              { type: "clock", params: { step: 5, later: [20, 35, 50, 90], laterOnly: true } }] } },
            { desc: "1 h 15 min = ? min", goal: 6, params: { items: [
              { type: "units", params: { modes: ["convert", "compare"], families: ["time"], compound: true, max: 4 } },
              { type: "clock", params: { step: 5, later: [25, 45, 80, 105], laterOnly: true, afternoon: true } }] } }
          ]
        },
        {
          id: "ce2-tables-2", title: "Tables ×6 à ×9", icon: "🎯", type: "multiplication",
          reward: { id: "dino", name: "Rex le dino", type: "emoji", src: "🦖", eggColor: "#c8f7a8" },
          beyond: { desc: "Jusqu'à × 12", params: { maxFactor: 12 } },
          tiers: [
            { desc: "Tables de 6 et 7", goal: 8, input: "choices", choices: 4, params: { tables: [6, 7], minFactor: 1, maxFactor: 10 } },
            { desc: "Tables de 6, 7, 8 et 9", goal: 8, params: { tables: [6, 7, 8, 9] } },
            { desc: "Toutes les tables, au clavier", goal: 12, input: "numpad", params: { tables: [2, 3, 4, 5, 6, 7, 8, 9], minFactor: 2 } }
          ]
        },
        {
          id: "ce2-multi", title: "Multiplier un grand nombre", icon: "🏗️", type: "bigmul",
          reward: { id: "crabe", name: "Pince le crabe", type: "emoji", src: "🦀", eggColor: "#ffc9c9" },
          beyond: { desc: "Par 7, 8, 9, et des milliers (CM1)", params: { minA: 120, maxA: 1999, bs: [6, 7, 8, 9] } },
          tiers: [
            { desc: "Petits nombres : 23 × 2", goal: 5, input: "numpad", params: { minA: 11, maxA: 44, bs: [2, 3] } },
            { desc: "Avec retenue : 47 × 4", goal: 6, params: { minA: 15, maxA: 99, bs: [3, 4, 5] } },
            { desc: "Des centaines : 236 × 3", goal: 6, params: { minA: 102, maxA: 499, bs: [2, 3, 4, 5, 6], decomp: false } }
          ]
        },
        {
          id: "ce2-partages", title: "Partages", icon: "🍕", type: "division",
          reward: { id: "baleine", name: "Bulle la baleine", type: "emoji", src: "🐳", eggColor: "#9fd8ff" },
          beyond: { desc: "Grands partages (CM1)", params: { maxQuotient: 15 } },
          tiers: [
            { desc: "Partager en 2, 5 ou 10", goal: 6, input: "choices", choices: 4, params: { divisors: [2, 5, 10], maxQuotient: 10, story: 0.6 } },
            { desc: "Partager en 2, 3, 4 ou 5", goal: 6, params: { divisors: [2, 3, 4, 5], story: 0.4 } },
            { desc: "Divisions de 2 à 9, au clavier", goal: 8, input: "numpad", params: { divisors: [2, 3, 4, 5, 6, 7, 8, 9], story: 0.2 } }
          ]
        },
        {
          id: "ce2-reste", title: "Division et reste", icon: "🥚", type: "divrest",
          reward: { id: "dinde", name: "Glouglou la dinde", type: "emoji", src: "🦃", eggColor: "#ffe8cc" },
          beyond: { desc: "Grands nombres (CM1)", params: { divisors: [6, 7, 8, 9], maxQuotient: 20 } },
          tiers: [
            { desc: "Combien de paquets ?", goal: 5, input: "numpad", params: { divisors: [2, 5, 10], maxQuotient: 9, ask: ["q"], story: 1 } },
            { desc: "Et combien reste-t-il ?", goal: 6, params: { divisors: [2, 3, 4, 5], ask: ["q", "r"], story: 0.8 } },
            { desc: "Avec toutes les tables", goal: 6, params: { divisors: [3, 4, 6, 7, 8, 9], story: 0.6 } }
          ]
        },
        {
          id: "ce2-fractions", title: "Les fractions", icon: "🍰", type: "fraction",
          reward: { id: "tigre", name: "Tigrou le tigre", type: "emoji", src: "🐯", eggColor: "#ffd8a8" },
          beyond: { desc: "Plus grand que 1, les 3/4 de… (CM1)", params: { modes: ["of", "line", "unit"], nonUnit: true, dens: [2, 3, 4, 5, 10] } },
          tiers: [
            { desc: "Lire une fraction", goal: 5, input: "choices", choices: 4, params: { modes: ["read", "unit"], dens: [2, 3, 4] } },
            { desc: "Comparer des fractions", goal: 6, params: { modes: ["read", "compare"], dens: [2, 3, 4, 6, 8] } },
            { desc: "Fraction d'une quantité, droite graduée", goal: 6, params: { modes: ["of", "line", "compare"], notation: true, maxQ: 6 } }
          ]
        },
        {
          id: "ce2-suites", title: "Suites de nombres", icon: "🐾", type: "sequence",
          reward: { id: "perroquet", name: "Coco le perroquet", type: "emoji", src: "🦜", eggColor: "#ffe08a" },
          beyond: { desc: "De 250, 500 ou 1000", params: { steps: [9, 250, 500, 1000], max: 10000 } },
          tiers: [
            { desc: "De 5 en 5, de 10 en 10", goal: 6, input: "choices", choices: 4, params: { steps: [5, 10], min: 0, max: 200, direction: "up" } },
            { desc: "De 2, 25 ou 100, dans les deux sens", goal: 6, params: { steps: [2, 25, 100], max: 1000, direction: "both", missingAnywhere: true } },
            { desc: "Suites difficiles, au clavier", goal: 8, input: "numpad", params: { steps: [3, 4, 6, 50] } }
          ]
        },
        {
          id: "ce2-mesures", title: "Mesures et unités", icon: "📏", type: "units",
          reward: { id: "croco", name: "Croco le mesureur", type: "emoji", src: "🐊", eggColor: "#d3f9d8" },
          beyond: { desc: "Dans les deux sens : 3000 g = ? kg", params: { modes: ["convert", "compare"], families: ["long", "mass", "vol", "money"], compound: true, reverse: true } },
          tiers: [
            { desc: "Quelle unité choisir ?", goal: 5, params: { modes: ["choose"], families: ["long", "mass", "vol"] } },
            { desc: "1 m = 100 cm, 1 kg = 1000 g", goal: 6, input: "numpad", params: { modes: ["convert", "choose"], max: 9 } },
            { desc: "Comparer : 2 m ou 150 cm ?", goal: 6, params: { modes: ["convert", "compare"], families: ["long", "mass", "vol", "money"], compound: true } }
          ]
        },
        {
          id: "ce2-perimetre", title: "Le périmètre", icon: "🔲", type: "perimeter",
          reward: { id: "serpent", name: "Ruban le serpent", type: "emoji", src: "🐍", eggColor: "#d8f5a2" },
          beyond: { desc: "Retrouver un côté (CM1)", params: { modes: ["missing", "rect"], max: 15 } },
          tiers: [
            { desc: "Compter le tour en carreaux", goal: 5, input: "choices", choices: 4, params: { modes: ["grid"], lshape: 0 } },
            { desc: "Additionner les côtés", goal: 6, input: "numpad", params: { modes: ["grid", "sides"], lshape: 0.4, max: 9 } },
            { desc: "Le rectangle et le carré", goal: 6, params: { modes: ["rect", "sides"], max: 12 } }
          ]
        },
        {
          id: "ce2-geometrie", title: "Angles et symétrie", icon: "📐", type: "geometry",
          reward: { id: "paon", name: "Paon-Paon le paon", type: "emoji", src: "🦚", eggColor: "#c5f6fa" },
          beyond: { desc: "Les axes de symétrie (CM1)", params: { modes: ["axes", "mirror"] } },
          tiers: [
            { desc: "L'angle droit, les figures", goal: 5, params: { modes: ["right", "draw"] } },
            { desc: "Qui suis-je ?", goal: 6, params: { modes: ["riddle", "draw", "right"] } },
            { desc: "La symétrie", goal: 6, params: { modes: ["symmetric", "mirror", "riddle"] } }
          ]
        },
        {
          id: "ce2-solides", title: "Les solides", icon: "🧊", type: "solids",
          reward: { id: "ours-polaire", name: "Banquise l'ours polaire", type: "emoji", src: "🐻‍❄️", eggColor: "#e7f5ff" },
          beyond: { desc: "Tout compter, même ce qui est caché", params: { modes: ["count"], solids: ["cube", "pavé", "pyramide"] } },
          tiers: [
            { desc: "Reconnaître les solides", goal: 5, params: { modes: ["name", "face"] } },
            { desc: "Faces, sommets, arêtes du cube", goal: 6, input: "choices", choices: 4, params: { modes: ["count", "face"], solids: ["cube", "pavé"] } },
            { desc: "Et la pyramide", goal: 6, params: { modes: ["count", "name"], solids: ["cube", "pavé", "pyramide", "cylindre", "cône", "boule"] } }
          ]
        },
        {
          id: "ce2-reperage", title: "Le quadrillage", icon: "🗺️", type: "grid",
          reward: { id: "chameau", name: "Caravane le chameau", type: "emoji", src: "🐫", eggColor: "#ffe8cc" },
          beyond: { desc: "Déplacements plus longs", params: { modes: ["move"], size: 6, maxStep: 4 } },
          tiers: [
            { desc: "Les cases : C4, A2…", goal: 5, params: { modes: ["find", "locate"], size: 5 } },
            { desc: "Suivre un déplacement", goal: 6, params: { modes: ["move", "locate"] } },
            { desc: "Grand quadrillage", goal: 6, params: { modes: ["move", "find", "locate"], size: 6, maxStep: 3 } }
          ]
        },
        {
          id: "ce2-donnees", title: "Tableaux et graphiques", icon: "📊", type: "chart",
          reward: { id: "fourmi", name: "Fourmi la compteuse", type: "emoji", src: "🐜", eggColor: "#ffe3e3" },
          beyond: { desc: "Graduations de 25 en 25", params: { kind: "bars", scale: 25, maxSteps: 8, modes: ["read", "diff", "total"] } },
          tiers: [
            { desc: "Lire un graphique en barres", goal: 5, input: "choices", choices: 4, params: { kind: "bars", scale: 2, maxSteps: 8, modes: ["read", "most", "least"] } },
            { desc: "1 dessin = 5", goal: 6, input: "numpad", params: { kind: "picto", scale: 5, maxSteps: 6, modes: ["read", "diff", "total"] } },
            { desc: "Graduations de 10 en 10", goal: 6, params: { kind: "bars", scale: 10, maxSteps: 9 } }
          ]
        },
        {
          id: "ce2-problemes", title: "Petits problèmes", icon: "🧩", type: "problem",
          reward: { id: "fusee", name: "La fusée Comète", type: "emoji", src: "🚀", eggColor: "#d3c2ff" },
          beyond: { desc: "Problèmes à trois étapes (CM1)", params: { templates: [
              { text: "Un fermier a {a} poules. Chaque poule pond {b} œufs par semaine. Il vend {c} œufs. Combien d'œufs lui reste-t-il ?", a: [4, 9], b: [3, 6], c: [5, 20], formula: "a*b-c", hint: "D'abord {a} fois {b}, puis enlève {c}." },
              { text: "Un cinéma a {a} rangées de {b} sièges. {c} sièges sont cassés. Combien de spectateurs peuvent s'asseoir ?", a: [8, 15], b: [10, 20], c: [3, 12], formula: "a*b-c", hint: "D'abord le nombre de sièges : {a} fois {b}. Puis enlève {c}." },
              { text: "Léa achète {a} cahiers à {b} € et un sac à {c} €. Elle paie avec un billet de 100 €. Combien lui rend-on ?", a: [2, 5], b: [3, 8], c: [15, 40], formula: "100-a*b-c", hint: "Prix total : {a} fois {b}, plus {c}. Puis enlève ce total de 100." },
              { text: "{a} enfants se partagent {b} paquets de {c} images. Combien d'images chacun reçoit-il ?", a: [2, 6], b: [2, 6], c: [6, 12], formula: "b*c/a", hint: "D'abord toutes les images : {b} fois {c}. Puis partage entre {a}." }
            ] } },
          tiers: [
            { desc: "Une seule opération", goal: 5, input: "numpad", params: {
              // {a}, {b}, {c} sont tirés au hasard dans les bornes ; op : "+", "-", "*", "/" ou formula : "a-b-c"…
              templates: [
                { text: "Lina a {a} billes. Elle en gagne {b}. Combien de billes a-t-elle maintenant ?",
                  a: [12, 40], b: [5, 19], op: "+", hint: "Elle en gagne : on ajoute. Calcule {a} plus {b}." },
                { text: "Il y a {a} oiseaux sur un fil. {b} s'envolent. Combien en reste-t-il ?",
                  a: [20, 50], b: [4, 18], op: "-", hint: "Ils s'envolent : on enlève. Calcule {a} moins {b}." },
                { text: "Tom range ses crayons dans {a} boîtes de {b} crayons. Combien de crayons a-t-il en tout ?",
                  a: [2, 9], b: [2, 5], op: "*", hint: "C'est {a} fois {b}." },
                { text: "Un livre a {a} pages. Zoé en a déjà lu {b}. Combien de pages lui reste-t-il à lire ?",
                  a: [30, 80], b: [11, 29], op: "-", hint: "Cherche ce qui reste : {a} moins {b}." },
                { text: "Noé a {a} ans. Sa grande sœur a {b} ans de plus que lui. Quel âge a sa sœur ?",
                  a: [6, 12], b: [2, 9], op: "+", hint: "De plus : on ajoute {b} à {a}." }
              ] } },
            { desc: "Avec des multiplications et des partages", goal: 6, params: {
              templates: [
                { text: "Un paquet contient {b} gâteaux. Maman achète {a} paquets. Combien de gâteaux en tout ?",
                  a: [3, 9], b: [4, 9], op: "*", hint: "{a} paquets de {b} : c'est {a} fois {b}." },
                { text: "La maîtresse partage {a} feutres entre {b} tables. Combien de feutres par table ?",
                  a: [12, 60], b: [2, 6], op: "/", hint: "On partage : {b} fois combien font {a} ?" },
                { text: "Un magasin avait {a} ballons. Il en vend {b}. Combien en reste-t-il ?",
                  a: [120, 500], b: [30, 99], op: "-", hint: "Il en vend : on enlève. {a} moins {b}." },
                { text: "Dans l'école, il y a {a} filles et {b} garçons. Combien d'élèves en tout ?",
                  a: [80, 250], b: [80, 250], op: "+", hint: "En tout : on ajoute {a} et {b}." }
              ] } },
            { desc: "Problèmes en deux étapes", goal: 6, params: {
              templates: [
                { text: "Jade a {a} €. Elle achète un livre à {b} € et un stylo à {c} €. Combien lui reste-t-il ?",
                  a: [20, 50], b: [5, 15], c: [2, 6], formula: "a-b-c", hint: "Enlève d'abord {b}, puis enlève {c}." },
                { text: "Hugo a {a} cartes. Il en gagne {b} puis en perd {c}. Combien de cartes a-t-il ?",
                  a: [20, 60], b: [5, 25], c: [3, 20], formula: "a+b-c", hint: "Ajoute d'abord {b}, puis enlève {c}." },
                { text: "Il y a {a} rangées de {b} chaises, et on ajoute {c} chaises. Combien de chaises en tout ?",
                  a: [3, 8], b: [4, 9], c: [2, 9], formula: "a*b+c", hint: "D'abord {a} fois {b}, puis ajoute {c}." },
                { text: "Papa achète {a} boîtes de {b} œufs. Il en casse {c}. Combien d'œufs reste-t-il ?",
                  a: [2, 5], b: [6, 6], c: [1, 5], formula: "a*b-c", hint: "D'abord {a} fois {b}, puis enlève {c}." }
              ] } }
          ]
        }
      ]
    }
  ]
};
