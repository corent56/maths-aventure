/* =====================================================================
   COMPAGNONS D'AVENTURE (en plus de Flammèche, défini dans adventure.js)
   Chaque dessin réutilise les classes SVG du dragon (dragon-body, dragon-head,
   dragon-eyes, dragon-pupils, dragon-mouth, dragon-arm, dragon-wing…) : il hérite
   donc de toutes ses animations (respiration, clignement, regard, parole, salut,
   saut de joie) et de ses trois formes (form-0, form-1, form-2).
   Pour ajouter un compagnon : FlameAdventure.register("id", { ... }) sur ce modèle.
   ===================================================================== */
(function () {
  const A = window.FlameAdventure;
  // Voix du navigateur : chaque compagnon a son timbre (hauteur / débit).
  const voiced = (voice) => (text, key, mood) => Object.assign({ text, key, mood: mood || "instruction" }, voice);

  // Médaille et étincelles communes (affichées à la forme Expert).
  const MEDAL = '<g class="dragon-medal"><path d="M138 181 L151 203 L165 181" fill="none" stroke="#e29a5b" stroke-width="8"/><path d="M151 197 L155 205 L165 207 L158 214 L159 223 L151 218 L143 223 L144 214 L137 207 L147 205 Z" fill="#ffce56" stroke="#b77d29" stroke-width="2"/></g>';
  const MAGIC = '<g class="dragon-magic" fill="#ffcc62"><path d="M35 66 l4 9 10 3-10 4-4 10-3-10-9-4 9-3Z"/><path d="M252 42 l3 7 8 3-8 3-3 8-3-8-7-3 7-3Z"/><path d="M246 211 l3 6 7 3-7 3-3 7-3-7-6-3 6-3Z"/></g>';

  /* ---------------- Comète la chouette ---------------- */
  function owl(tier, mood) {
    return '<svg class="dragon companion-owl form-' + tier + '" data-mood="' + (mood || "idle") + '" viewBox="0 0 300 280" role="img" aria-label="Comète, petite chouette souriante">' +
      '<ellipse class="dragon-shadow" cx="150" cy="254" rx="78" ry="12" fill="#1f2450" opacity=".16"/>' +
      '<g class="dragon-body" stroke="#2f2a5c" stroke-width="4" stroke-linejoin="round" stroke-linecap="round">' +
      '<g class="dragon-tail"><path d="M132 238 L120 266 L141 252 L150 270 L159 252 L180 266 L168 238 Z" fill="var(--dragon-wing)"/></g>' +
      '<g class="dragon-wing wing-left"><path d="M114 160 Q66 168 64 222 Q80 212 86 232 Q96 214 104 228 Q110 206 120 206 Z" fill="var(--dragon-wing)"/>' +
      '<path d="M110 176 Q86 186 80 210 M112 192 Q96 200 94 218" fill="none" stroke="#fff" stroke-opacity=".45" stroke-width="3"/></g>' +
      '<g class="dragon-wing wing-right"><path d="M186 160 Q234 168 236 222 Q220 212 214 232 Q204 214 196 228 Q190 206 180 206 Z" fill="var(--dragon-wing)"/>' +
      '<path d="M190 176 Q214 186 220 210 M188 192 Q204 200 206 218" fill="none" stroke="#fff" stroke-opacity=".45" stroke-width="3"/></g>' +
      '<path d="M106 150 Q88 192 100 226 Q112 252 150 252 Q188 252 200 226 Q212 192 194 150 Z" fill="var(--dragon-skin)"/>' +
      '<ellipse cx="150" cy="212" rx="36" ry="35" fill="#f5efff" stroke="none"/>' +
      '<path d="M132 200 l6 6 6-6 M156 200 l6 6 6-6 M144 214 l6 6 6-6 M132 228 l6 6 6-6 M156 228 l6 6 6-6" fill="none" stroke="#c9b9ee" stroke-width="2.5"/>' +
      '<path d="M126 248 l-6 10 M133 250 l0 11 M140 248 l6 10 M160 248 l-6 10 M167 250 l0 11 M174 248 l6 10" stroke="#f2a13b" stroke-width="5"/>' +
      '<path class="dragon-arm arm-left" d="M112 182 Q88 190 94 210 Q104 214 116 202" fill="var(--dragon-wing)"/>' +
      '<path class="dragon-arm arm-right" d="M188 182 Q212 190 206 210 Q196 214 184 202" fill="var(--dragon-wing)"/>' +
      '<g class="dragon-head">' +
      '<path d="M100 92 L90 48 L128 76 Z M200 92 L210 48 L172 76 Z" fill="var(--dragon-wing)"/>' +
      '<path d="M88 124 Q86 70 150 66 Q214 70 212 124 Q214 178 150 182 Q86 178 88 124 Z" fill="var(--dragon-skin)"/>' +
      '<path d="M114 80 Q150 70 186 80" fill="none" stroke="#fff" stroke-opacity=".5" stroke-width="5"/>' +
      '<circle cx="122" cy="122" r="30" fill="#f5efff" stroke="none"/><circle cx="178" cy="122" r="30" fill="#f5efff" stroke="none"/>' +
      '<g class="dragon-eyes"><circle cx="122" cy="122" r="19" fill="#fffdf5" stroke-width="3"/><circle cx="178" cy="122" r="19" fill="#fffdf5" stroke-width="3"/>' +
      '<g class="dragon-pupils" stroke="none" fill="#2a2350"><circle cx="124" cy="125" r="10"/><circle cx="176" cy="125" r="10"/>' +
      '<circle cx="127" cy="120" r="3.5" fill="#fff"/><circle cx="179" cy="120" r="3.5" fill="#fff"/></g></g>' +
      '<path class="dragon-brows" d="M100 90 Q120 82 140 92 M160 92 Q180 82 200 90" fill="none" stroke-width="3"/>' +
      '<ellipse cx="98" cy="156" rx="11" ry="6" fill="#ffb1c8" stroke="none" opacity=".8"/><ellipse cx="202" cy="156" rx="11" ry="6" fill="#ffb1c8" stroke="none" opacity=".8"/>' +
      '<path d="M140 146 L160 146 L150 162 Z" fill="#f7b14b" stroke-width="3"/>' +
      '<path class="dragon-smile" d="M134 168 Q150 178 166 168" fill="none" stroke-width="3"/>' +
      '<g class="dragon-mouth"><path d="M138 166 Q150 172 162 166 Q160 181 150 181 Q140 181 138 166" fill="#643c4e" stroke-width="2"/></g>' +
      '<!--outfit-head--></g>' +
      '<g class="comp-extra comp-scarf"><path d="M106 170 Q150 192 194 170 L196 184 Q150 208 104 184 Z" fill="#ff8fa3"/><path d="M172 188 L184 218 L170 214 L162 192 Z" fill="#ff8fa3"/></g>' +
      MEDAL + '</g>' + MAGIC + '</svg>';
  }

  /* ---------------- Plouf la loutre ---------------- */
  function otter(tier, mood) {
    return '<svg class="dragon companion-otter form-' + tier + '" data-mood="' + (mood || "idle") + '" viewBox="0 0 300 280" role="img" aria-label="Plouf, petite loutre souriante">' +
      '<ellipse class="dragon-shadow" cx="150" cy="254" rx="82" ry="12" fill="#1d4a5c" opacity=".15"/>' +
      '<g class="dragon-body" stroke="#4a3426" stroke-width="4" stroke-linejoin="round" stroke-linecap="round">' +
      '<g class="dragon-tail"><path d="M192 236 Q246 246 266 206 Q274 188 262 184 Q252 216 198 214 Z" fill="var(--dragon-wing)"/></g>' +
      '<path d="M108 152 Q90 194 100 228 Q110 252 150 252 Q190 252 200 228 Q210 194 192 152 Z" fill="var(--dragon-skin)"/>' +
      '<ellipse cx="150" cy="210" rx="34" ry="37" fill="#f6e6cc" stroke="none"/>' +
      '<ellipse cx="116" cy="246" rx="22" ry="10" fill="var(--comp-dark)"/><ellipse cx="184" cy="246" rx="22" ry="10" fill="var(--comp-dark)"/>' +
      '<path class="dragon-arm arm-left" d="M110 180 Q82 188 92 210 Q102 216 116 202" fill="var(--dragon-skin)"/>' +
      '<path class="dragon-arm arm-right" d="M190 180 Q218 188 208 210 Q198 216 184 202" fill="var(--dragon-skin)"/>' +
      '<g class="dragon-head">' +
      '<circle cx="100" cy="88" r="15" fill="var(--comp-dark)"/><circle cx="200" cy="88" r="15" fill="var(--comp-dark)"/>' +
      '<circle cx="100" cy="88" r="7" fill="#f6c9b5" stroke="none"/><circle cx="200" cy="88" r="7" fill="#f6c9b5" stroke="none"/>' +
      '<path d="M90 122 Q90 72 150 70 Q210 72 210 122 Q212 172 150 178 Q88 172 90 122 Z" fill="var(--dragon-skin)"/>' +
      '<ellipse cx="150" cy="146" rx="38" ry="26" fill="#f6e6cc" stroke="none"/>' +
      '<g class="dragon-eyes"><ellipse cx="122" cy="114" rx="13" ry="15" fill="#fffdf5" stroke="none"/><ellipse cx="178" cy="114" rx="13" ry="15" fill="#fffdf5" stroke="none"/>' +
      '<g class="dragon-pupils" stroke="none" fill="#2b1e17"><ellipse cx="124" cy="117" rx="7.5" ry="9"/><ellipse cx="176" cy="117" rx="7.5" ry="9"/>' +
      '<circle cx="126" cy="113" r="2.8" fill="#fff"/><circle cx="178" cy="113" r="2.8" fill="#fff"/></g></g>' +
      '<path class="dragon-brows" d="M108 94 Q121 88 134 94 M166 94 Q179 88 192 94" fill="none" stroke-width="3"/>' +
      '<ellipse cx="108" cy="142" rx="9" ry="5" fill="#ffb1a0" stroke="none" opacity=".8"/><ellipse cx="192" cy="142" rx="9" ry="5" fill="#ffb1a0" stroke="none" opacity=".8"/>' +
      '<path d="M118 140 L92 134 M118 148 L90 150 M182 140 L208 134 M182 148 L210 150" stroke-width="2"/>' +
      '<ellipse cx="150" cy="134" rx="11" ry="8" fill="#3b2a20" stroke="none"/><path d="M150 142 L150 150" stroke-width="3"/>' +
      '<path class="dragon-smile" d="M134 150 Q142 160 150 150 Q158 160 166 150" fill="none" stroke-width="3"/>' +
      '<g class="dragon-mouth"><path d="M138 152 Q150 158 162 152 Q160 168 150 168 Q140 168 138 152" fill="#643c4e" stroke-width="2"/></g>' +
      '<g class="comp-extra comp-goggles"><path d="M92 92 Q150 74 208 92" fill="none" stroke="#2f6f8f" stroke-width="5"/>' +
      '<circle cx="130" cy="84" r="13" fill="#bfeaff" stroke="#2f6f8f" stroke-width="4"/><circle cx="170" cy="84" r="13" fill="#bfeaff" stroke="#2f6f8f" stroke-width="4"/>' +
      '<path d="M124 80 l6 -4 M164 80 l6 -4" stroke="#fff" stroke-width="3"/></g>' +
      '<!--outfit-head--></g>' + MEDAL + '</g>' + MAGIC + '</svg>';
  }

  /* ---------------- Brindille le renard ---------------- */
  function fox(tier, mood) {
    return '<svg class="dragon companion-fox form-' + tier + '" data-mood="' + (mood || "idle") + '" viewBox="0 0 300 280" role="img" aria-label="Brindille, petit renard souriant">' +
      '<ellipse class="dragon-shadow" cx="150" cy="254" rx="82" ry="12" fill="#5a3418" opacity=".15"/>' +
      '<g class="dragon-body" stroke="#5a2f17" stroke-width="4" stroke-linejoin="round" stroke-linecap="round">' +
      '<g class="dragon-tail"><path d="M190 230 Q252 236 262 180 Q266 160 252 150 Q246 196 196 206 Z" fill="var(--dragon-skin)"/>' +
      '<path d="M247 160 Q252 148 260 156 Q266 172 259 184 Q250 176 247 160 Z" fill="#fff8ee" stroke-width="3"/></g>' +
      '<path d="M108 152 Q90 194 100 228 Q110 252 150 252 Q190 252 200 228 Q210 194 192 152 Z" fill="var(--dragon-skin)"/>' +
      '<ellipse cx="150" cy="210" rx="32" ry="36" fill="#fff8ee" stroke="none"/>' +
      '<ellipse cx="116" cy="246" rx="22" ry="10" fill="var(--comp-dark)"/><ellipse cx="184" cy="246" rx="22" ry="10" fill="var(--comp-dark)"/>' +
      '<path class="dragon-arm arm-left" d="M110 180 Q82 188 92 210 Q102 216 116 202" fill="var(--comp-dark)"/>' +
      '<path class="dragon-arm arm-right" d="M190 180 Q218 188 208 210 Q198 216 184 202" fill="var(--comp-dark)"/>' +
      '<g class="dragon-head">' +
      '<path d="M98 98 L90 42 L136 76 Z M202 98 L210 42 L164 76 Z" fill="var(--dragon-skin)"/>' +
      '<path d="M103 88 L98 58 L124 77 Z M197 88 L202 58 L176 77 Z" fill="#fff1e0" stroke="none"/>' +
      '<path d="M88 118 Q90 72 150 70 Q210 72 212 118 Q216 150 196 164 Q174 182 150 184 Q126 182 104 164 Q84 150 88 118 Z" fill="var(--dragon-skin)"/>' +
      '<path d="M100 138 Q126 130 150 150 Q174 130 200 138 Q188 178 150 182 Q112 178 100 138 Z" fill="#fff8ee" stroke="none"/>' +
      '<g class="dragon-eyes"><ellipse cx="124" cy="116" rx="12" ry="14" fill="#fffdf5" stroke="none"/><ellipse cx="176" cy="116" rx="12" ry="14" fill="#fffdf5" stroke="none"/>' +
      '<g class="dragon-pupils" stroke="none" fill="#2b1e17"><ellipse cx="126" cy="119" rx="7" ry="9"/><ellipse cx="174" cy="119" rx="7" ry="9"/>' +
      '<circle cx="128" cy="115" r="2.8" fill="#fff"/><circle cx="176" cy="115" r="2.8" fill="#fff"/></g></g>' +
      '<path class="dragon-brows" d="M110 96 Q123 90 136 96 M164 96 Q177 90 190 96" fill="none" stroke-width="3"/>' +
      '<ellipse cx="112" cy="152" rx="9" ry="5" fill="#ffb1a0" stroke="none" opacity=".85"/><ellipse cx="188" cy="152" rx="9" ry="5" fill="#ffb1a0" stroke="none" opacity=".85"/>' +
      '<ellipse cx="150" cy="150" rx="9" ry="6.5" fill="#2b1e17" stroke="none"/>' +
      '<path class="dragon-smile" d="M138 162 Q150 172 162 162" fill="none" stroke-width="3"/>' +
      '<g class="dragon-mouth"><path d="M140 160 Q150 166 160 160 Q158 176 150 176 Q142 176 140 160" fill="#643c4e" stroke-width="2"/></g>' +
      '<g class="comp-extra comp-flowers" stroke-width="2">' +
      '<circle cx="116" cy="80" r="9" fill="#ff8fc7"/><circle cx="116" cy="80" r="3.5" fill="#ffd84d" stroke="none"/>' +
      '<circle cx="150" cy="72" r="10" fill="#9ad0ff"/><circle cx="150" cy="72" r="4" fill="#ffd84d" stroke="none"/>' +
      '<circle cx="184" cy="80" r="9" fill="#c8a2ff"/><circle cx="184" cy="80" r="3.5" fill="#ffd84d" stroke="none"/>' +
      '<path d="M126 77 l6 -2 M139 73 l-4 -1 M161 73 l4 -1 M174 77 l-6 -2" stroke="#5aa05a" stroke-width="4"/></g>' +
      '<!--outfit-head--></g>' + MEDAL + '</g>' + MAGIC + '</svg>';
  }

  /* ---------------- Déclarations ---------------- */
  const owlLine = voiced({ pitch: 1.35, rate: 0.88 });
  A.register("chouette", {
    name: "Comète", fullName: "Comète la chouette", species: "la chouette", emoji: "🦉", rewardId: "chouette",
    eggColor: "#cfc6f5", paw: "#a995dc", sceneClass: "scene-foret", sceneName: "La forêt étoilée de Comète",
    sceneTitle: "LA FORÊT ÉTOILÉE", sceneTagline: "Chaque calcul allume une étoile",
    tagline: "Une chouette sage qui aime les étoiles",
    greeting: owlLine("Hou hou ! C'est moi, Comète la chouette. On part à l'aventure ?", "owl_greeting", "wonder"),
    evolution: ["Une nouvelle amie dans la forêt étoilée", "Des ailes bleu nuit et une écharpe douce", "Des ailes dorées et une médaille d'étoile"],
    draw: owl,
    lines: {
      intro: owlLine("Hou hou ! Moi, c'est Comète. On compte les étoiles ensemble ?", "owl_intro", "wonder"),
      praise: [
        owlLine("Hou hou ! Bravo, tu as trouvé !", "owl_praise_0", "praise"),
        owlLine("Tes calculs brillent comme des étoiles !", "owl_praise_1", "praise"),
        owlLine("Bien vu ! Même la lune est impressionnée !", "owl_praise_2", "praise"),
        owlLine("Super ! Mon œuf se met à scintiller !", "owl_praise_3", "praise")
      ],
      streak: owlLine("Trois réussites d'affilée ! Mes plumes en frissonnent !", "owl_streak", "praise"),
      retry: owlLine("Doucement… La nuit est longue, on a tout notre temps. Regardons ensemble.", "owl_retry", "gentle"),
      thinking: owlLine("Je t'écoute réfléchir… Prends ton temps.", "owl_think", "instruction"),
      suspense: owlLine("Chut… Tu entends ? L'œuf bouge sous les étoiles !", "owl_suspense", "suspense"),
      peek: owlLine("Une petite plume… Encore un effort !", "owl_peek", "wonder"),
      done: [
        owlLine("Hou hou ! C'est moi, Comète ! Grâce à toi, mon œuf s'est ouvert sous les étoiles !", "owl_done_0", "wonder"),
        owlLine("Regarde ! Mes ailes ont pris la couleur de la nuit !", "owl_done_1", "wonder"),
        owlLine("Mes ailes brillent comme une étoile filante ! Merci, mon ami !", "owl_done_2", "wonder")
      ]
    },
    modeLines: {
      cpplus: owlLine("Bienvenue dans la forêt étoilée ! On cherche des astuces pour calculer jusqu'à cent ?", "owl_intro_cpplus", "wonder"),
      ce2: owlLine("Hou hou ! Calculs, tables et partages t'attendent sous les étoiles. Prêt ?", "owl_intro_ce2", "wonder"),
      retry: owlLine("Pas de souci. Je vais t'éclairer avec une astuce, étape par étape.", "owl_strategy_retry", "gentle"),
      praise: [
        owlLine("Bien raisonné ! Tu es une vraie chouette du calcul !", "owl_strategy_praise_0", "praise"),
        owlLine("Exact ! Ton esprit brille dans la nuit !", "owl_strategy_praise_1", "praise"),
        owlLine("Bravo ! Ce défi n'a pas résisté à ta sagesse !", "owl_strategy_praise_2", "praise"),
        owlLine("Tu as trouvé ! On forme une équipe lumineuse !", "owl_strategy_praise_3", "praise")
      ]
    }
  });

  const otterLine = voiced({ pitch: 1.2, rate: 1.04 });
  A.register("loutre", {
    name: "Plouf", fullName: "Plouf la loutre", species: "la loutre", emoji: "🦦", rewardId: "loutre",
    eggColor: "#bfe6f2", paw: "#c0916a", sceneClass: "scene-riviere", sceneName: "La rivière de Plouf",
    sceneTitle: "LA RIVIÈRE CHANTANTE", sceneTagline: "On plonge dans les calculs !",
    tagline: "Une loutre joyeuse qui adore nager",
    greeting: otterLine("Plouf ! C'est moi, Plouf la loutre. On plonge dans l'aventure ?", "otter_greeting", "wonder"),
    evolution: ["Une nouvelle amie au bord de la rivière", "Des lunettes de plongée et une queue bleue", "Une queue dorée et une médaille de champion"],
    draw: otter,
    lines: {
      intro: otterLine("Plouf ! Moi, c'est Plouf. Tu viens jouer avec les nombres au bord de l'eau ?", "otter_intro", "wonder"),
      praise: [
        otterLine("Splash ! Bien joué !", "otter_praise_0", "praise"),
        otterLine("Bravo ! Ça mérite un grand plongeon !", "otter_praise_1", "praise"),
        otterLine("Tu as trouvé ! Tape dans ma patte !", "otter_praise_2", "praise"),
        otterLine("Génial ! Mon œuf fait des bulles !", "otter_praise_3", "praise")
      ],
      streak: otterLine("Trois réussites à la suite ! Je fais des pirouettes dans l'eau !", "otter_streak", "praise"),
      retry: otterLine("Pas de panique, on nage doucement. Regardons ensemble.", "otter_retry", "gentle"),
      thinking: otterLine("À toi ! Je flotte tranquillement pendant que tu réfléchis.", "otter_think", "instruction"),
      suspense: otterLine("Oh ! Tu entends ? Ça fait des bulles dans l'œuf !", "otter_suspense", "suspense"),
      peek: otterLine("Une petite moustache… Encore un effort !", "otter_peek", "wonder"),
      done: [
        otterLine("Plouf ! C'est moi, Plouf la loutre ! Grâce à toi, mon œuf s'est ouvert au bord de la rivière !", "otter_done_0", "wonder"),
        otterLine("Regarde mes lunettes de plongée ! Je peux nager encore plus vite !", "otter_done_1", "wonder"),
        otterLine("Ma queue brille comme un trésor ! Tu es un champion !", "otter_done_2", "wonder")
      ]
    },
    modeLines: {
      cpplus: otterLine("Bienvenue à la rivière ! On plonge dans les calculs jusqu'à cent ?", "otter_intro_cpplus", "wonder"),
      ce2: otterLine("Plouf ! Retenues, tables et partages… On saute dans l'aventure CE2 ?", "otter_intro_ce2", "wonder"),
      retry: otterLine("On ne coule pas ! Je te montre une astuce, étape par étape.", "otter_strategy_retry", "gentle"),
      praise: [
        otterLine("Splash ! Tu as trouvé la bonne astuce !", "otter_strategy_praise_0", "praise"),
        otterLine("Exact ! Tu nages comme un poisson dans les calculs !", "otter_strategy_praise_1", "praise"),
        otterLine("Bravo ! Ce défi a pris l'eau !", "otter_strategy_praise_2", "praise"),
        otterLine("Tu as trouvé ! On fait une super équipe !", "otter_strategy_praise_3", "praise")
      ]
    }
  });

  const foxLine = voiced({ pitch: 1.12, rate: 1.08 });
  A.register("renard", {
    name: "Brindille", fullName: "Brindille le renard", species: "le renard", emoji: "🦊", rewardId: "renard",
    eggColor: "#ffd3a8", paw: "#f08a3c", sceneClass: "scene-automne", sceneName: "Le bois d'automne de Brindille",
    sceneTitle: "LE BOIS D'AUTOMNE", sceneTagline: "Chaque calcul fait tomber une feuille d'or",
    tagline: "Un renard rusé qui a du flair",
    greeting: foxLine("Salut ! Moi, c'est Brindille le renard. On file à l'aventure ?", "fox_greeting", "wonder"),
    evolution: ["Un nouvel ami dans le bois d'automne", "Une couronne de fleurs toute neuve", "Un pelage doré et une médaille de champion"],
    draw: fox,
    lines: {
      intro: foxLine("Salut ! Moi, c'est Brindille. Tu viens chasser les nombres avec moi ?", "fox_intro", "wonder"),
      praise: [
        foxLine("Bien joué, rusé comme un renard !", "fox_praise_0", "praise"),
        foxLine("Hop ! Encore une bonne réponse !", "fox_praise_1", "praise"),
        foxLine("Bravo ! Ma queue remue de joie !", "fox_praise_2", "praise"),
        foxLine("Génial ! Mon œuf se met à rouler !", "fox_praise_3", "praise")
      ],
      streak: foxLine("Trois réussites d'affilée ! Tu es plus rapide que le vent !", "fox_streak", "praise"),
      retry: foxLine("Pas grave ! Même les renards se trompent. Cherchons ensemble.", "fox_retry", "gentle"),
      thinking: foxLine("Je te laisse flairer la bonne réponse…", "fox_think", "instruction"),
      suspense: foxLine("Oh ! Tu entends ? L'œuf gratte de l'intérieur !", "fox_suspense", "suspense"),
      peek: foxLine("Une petite oreille pointue… Encore un effort !", "fox_peek", "wonder"),
      done: [
        foxLine("Salut ! C'est moi, Brindille ! Grâce à toi, mon œuf s'est ouvert dans les feuilles !", "fox_done_0", "wonder"),
        foxLine("Regarde ma couronne de fleurs ! Elle a poussé grâce à toi !", "fox_done_1", "wonder"),
        foxLine("Mon pelage brille comme l'automne doré ! Tu es un vrai champion !", "fox_done_2", "wonder")
      ]
    },
    modeLines: {
      cpplus: foxLine("Bienvenue dans le bois d'automne ! On trouve des astuces pour calculer jusqu'à cent ?", "fox_intro_cpplus", "wonder"),
      ce2: foxLine("Salut ! Tables, retenues et partages… On relève le défi CE2 ?", "fox_intro_ce2", "wonder"),
      retry: foxLine("On ne lâche rien ! Je te montre une astuce, étape par étape.", "fox_strategy_retry", "gentle"),
      praise: [
        foxLine("Rusé ! Tu as trouvé la bonne stratégie !", "fox_strategy_praise_0", "praise"),
        foxLine("Exact ! Tu as du flair pour les calculs !", "fox_strategy_praise_1", "praise"),
        foxLine("Bravo ! Ce défi n'a pas résisté !", "fox_strategy_praise_2", "praise"),
        foxLine("Tu as trouvé ! On fait une super équipe !", "fox_strategy_praise_3", "praise")
      ]
    }
  });

  /* ---------------- Un compagnon par niveau ----------------
     Le niveau « défis » de chaque mode reste celui de Flammèche (sauvegardes inchangées).
     Un niveau absent de cette liste garde Flammèche. */
  const LEVEL_COMPANIONS = {
    "flame-cpplus-additions": "chouette",
    "flame-cpplus-soustractions": "loutre",
    "flame-cpplus-complements": "renard",
    "flame-ce2-retenues": "loutre",
    "flame-ce2-tables": "renard",
    "flame-ce2-partages": "chouette"
  };
  (window.GAME_CONFIG.flameModes || []).forEach((mode) => mode.levels.forEach((level) => {
    const c = A.companions[LEVEL_COMPANIONS[level.id]];
    if (!c) { if (level.reward && level.reward.type === "dragon") level.reward.badge = "🐲"; return; }
    level.adventure = c.id;
    level.reward = { id: c.rewardId, name: c.fullName, type: "companion", companion: c.id, badge: c.emoji, eggColor: c.eggColor };
  }));
})();
