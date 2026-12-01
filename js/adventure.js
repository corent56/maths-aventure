/* Flammèche : dessins vectoriels, réactions et manipulation des additions.
   Tout reste local, sans dépendance ni serveur. */
window.FlameAdventure = (function () {
  const reduced = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const lines = {
    intro: { text: "Coucou ! Moi, c'est Flammèche. Tu viens compter avec moi ?", key: "flame_intro", mood: "wonder" },
    praise: [
      { text: "Oui ! Tu as réuni les deux groupes !", key: "flame_praise_0", mood: "praise" },
      { text: "Bien joué ! Mon œuf se réveille !", key: "flame_praise_1", mood: "praise" },
      { text: "Tu as trouvé ! Tape dans ma patte !", key: "flame_praise_2", mood: "praise" },
      { text: "Bravo ! On fait une belle équipe !", key: "flame_praise_3", mood: "praise" }
    ],
    streak: { text: "Trois réussites à la suite ! Mes ailes en frétillent !", key: "flame_streak", mood: "praise" },
    retry: { text: "On prend notre temps. Regarde, on peut compter ensemble.", key: "flame_retry", mood: "gentle" },
    thinking: { text: "À toi de jouer. Je te laisse réfléchir !", key: "flame_think", mood: "instruction" },
    suspense: { text: "Oh… Tu entends ? Quelque chose bouge dans l'œuf !", key: "flame_suspense", mood: "suspense" },
    peek: { text: "Une petite patte… Encore un effort !", key: "flame_peek", mood: "wonder" },
    done: [
      { text: "Coucou ! C'est moi, Flammèche ! Grâce à toi, la magie de mon œuf s'est réveillée !", key: "flame_done_0", mood: "wonder" },
      { text: "Waouh ! Regarde mes nouvelles ailes ! Elles ont grandi grâce à toi !", key: "flame_done_1", mood: "wonder" },
      { text: "Oh ! Mes ailes brillent comme le soleil ! Tu es un formidable compagnon d'aventure !", key: "flame_done_2", mood: "wonder" }
    ]
  };

  function dragon(tier, mood) {
    return '<svg class="dragon form-' + tier + '" data-mood="' + (mood || "idle") + '" viewBox="0 0 300 280" role="img" aria-label="Flammèche, petit dragon souriant">' +
      '<ellipse class="dragon-shadow" cx="150" cy="252" rx="83" ry="13" fill="#244c3e" opacity=".15"/>' +
      '<g class="dragon-body" stroke="#24534b" stroke-width="4" stroke-linejoin="round" stroke-linecap="round">' +
      '<g class="dragon-tail"><path d="M194 216 Q252 230 259 180 Q281 229 235 242 Q208 248 184 235" fill="var(--dragon-skin)"/>' +
      '<path d="M259 184 Q244 167 262 151 Q263 167 274 173 Z" fill="var(--dragon-wing)" stroke="none"/></g>' +
      '<g class="dragon-wing wing-left"><path d="M114 169 Q59 98 29 129 Q51 144 45 172 Q68 158 73 194 Q94 173 112 195 Z" fill="var(--dragon-wing)"/>' +
      '<path d="M107 179 L52 138 M107 179 L66 169" fill="none" stroke="#c67d46" stroke-width="3"/></g>' +
      '<g class="dragon-wing wing-right"><path d="M185 165 Q229 88 271 116 Q247 137 254 162 Q226 150 224 186 Q203 171 188 192 Z" fill="var(--dragon-wing)"/>' +
      '<path d="M191 176 L250 127 M191 176 L237 159" fill="none" stroke="#c67d46" stroke-width="3"/></g>' +
      '<path d="M111 156 Q91 174 97 222 Q102 248 147 248 Q197 248 203 221 Q210 175 181 155 Z" fill="var(--dragon-skin)"/>' +
      '<ellipse cx="151" cy="208" rx="34" ry="37" fill="#ffedbc" stroke="none"/>' +
      '<path d="M128 213 Q151 220 175 213 M129 226 Q151 233 172 226" fill="none" stroke="#e8ce8e" stroke-width="2"/>' +
      '<ellipse cx="113" cy="244" rx="24" ry="12" fill="var(--dragon-skin)"/><ellipse cx="184" cy="244" rx="24" ry="12" fill="var(--dragon-skin)"/>' +
      '<path d="M103 246 L103 250 M114 247 L114 253 M179 247 L179 252 M190 245 L190 250" stroke="#fff5d8" stroke-width="4"/>' +
      '<path class="dragon-arm arm-left" d="M108 182 Q78 187 89 209 Q99 216 115 202" fill="var(--dragon-skin)"/>' +
      '<path class="dragon-arm arm-right" d="M189 182 Q216 182 209 204 Q200 214 186 200" fill="var(--dragon-skin)"/>' +
      '<g class="dragon-head"><path d="M101 92 Q80 75 93 53 Q105 64 113 78 M177 80 Q191 54 204 58 Q207 83 190 97" fill="var(--dragon-wing)"/>' +
      '<path d="M117 79 Q115 54 127 44 L140 74 M153 72 Q158 45 172 44 L173 81" fill="#ffedbc"/>' +
      '<path d="M90 103 Q94 70 143 72 Q198 68 209 111 L212 132 Q232 141 219 165 Q206 184 156 180 Q101 186 85 162 Q74 147 88 135 Z" fill="var(--dragon-skin)"/>' +
      '<path d="M104 94 Q118 82 135 87" fill="none" stroke="#b2eed1" stroke-width="6"/>' +
      '<g class="dragon-eyes"><ellipse cx="119" cy="121" rx="15" ry="20" fill="#fffdf5" stroke="none"/><ellipse cx="181" cy="119" rx="15" ry="20" fill="#fffdf5" stroke="none"/>' +
      '<g class="dragon-pupils" stroke="none" fill="#203f40"><ellipse cx="123" cy="124" rx="8" ry="12"/><ellipse cx="178" cy="122" rx="8" ry="12"/>' +
      '<circle cx="125" cy="119" r="3" fill="white"/><circle cx="180" cy="117" r="3" fill="white"/></g></g>' +
      '<path class="dragon-brows" d="M104 99 Q117 91 129 97 M169 95 Q181 88 194 96" fill="none" stroke-width="3"/>' +
      '<ellipse cx="102" cy="150" rx="12" ry="7" fill="#ffb1a0" stroke="none" opacity=".8"/><ellipse cx="199" cy="147" rx="12" ry="7" fill="#ffb1a0" stroke="none" opacity=".8"/>' +
      '<path d="M137 148 Q153 154 170 146" fill="none" stroke-width="3"/><circle cx="142" cy="145" r="2" fill="#24534b" stroke="none"/><circle cx="165" cy="143" r="2" fill="#24534b" stroke="none"/>' +
      '<path class="dragon-smile" d="M132 163 Q153 179 178 160" fill="none" stroke-width="3"/>' +
      '<g class="dragon-mouth"><path d="M136 162 Q155 168 176 160 Q175 182 155 182 Q140 182 136 162" fill="#643c4e" stroke-width="2"/><path d="M145 178 Q155 169 168 177" fill="#ff9d9e" stroke="none"/></g>' +
      '<g class="dragon-fin" fill="var(--dragon-wing)" stroke-width="3"><path d="M137 72 L144 57 L153 71 L163 59 L169 75"/></g><!--outfit-head--></g>' +
      '<g class="dragon-medal"><path d="M138 181 L151 203 L165 181" fill="none" stroke="#e29a5b" stroke-width="8"/><path d="M151 197 L155 205 L165 207 L158 214 L159 223 L151 218 L143 223 L144 214 L137 207 L147 205 Z" fill="#ffce56" stroke="#b77d29" stroke-width="2"/></g>' +
      '</g><g class="dragon-magic" fill="#ffcc62"><path d="M35 66 l4 9 10 3-10 4-4 10-3-10-9-4 9-3Z"/><path d="M252 42 l3 7 8 3-8 3-3 8-3-8-7-3 7-3Z"/><path d="M246 211 l3 6 7 3-7 3-3 7-3-7-6-3 6-3Z"/></g></svg>';
  }

  /* ---------- Compagnons ----------
     Chaque compagnon fournit son dessin (mêmes classes SVG que le dragon, donc mêmes
     animations), son décor, ses répliques et ses trois formes d'évolution.
     Les autres compagnons sont déclarés dans js/companions.js. */
  const companions = {};
  let active = "flammeche";
  function register(id, def) { companions[id] = Object.assign({ id }, def); return companions[id]; }
  register("flammeche", {
    name: "Flammèche", fullName: "Flammèche le dragon", species: "le dragon", emoji: "🐲", rewardId: "dragon",
    eggColor: "#a8e6a3", paw: "#7dc5a2", sceneClass: "scene-clairiere", sceneName: "La clairière de Flammèche",
    sceneTitle: "LA CLAIRIÈRE MAGIQUE", sceneTagline: "Un petit calcul, un grand pouvoir",
    tagline: "Un petit dragon qui adore compter",
    greeting: { text: "Coucou ! Moi, c'est Flammèche. On part à l'aventure ?", key: "flame_greeting", mood: "wonder" },
    evolution: ["Un nouvel ami dans la clairière", "De grandes ailes couleur de ciel", "Des ailes dorées et une médaille magique"],
    draw: dragon, lines, modeLines: null
  });
  const comp = (id) => companions[id] || companions.flammeche;
  const use = (id) => { if (companions[id]) active = id; return companions[active]; };
  // Habillage (boutique) : le moteur fournit une fonction (svg, idCompagnon, tenueForcée?) -> svg habillé.
  let dresser = null;
  const setDresser = (fn) => { dresser = fn; };
  const dressed = (c, svg, outfit) => (dresser ? dresser(svg, c.id, outfit) : svg);
  const figure = (id, tier, mood, outfit) => dressed(comp(id), comp(id).draw(tier, mood), outfit);

  function stage(tier, egg, label, schoolMode) {
    const c = comp(active);
    return '<section class="flame-scene ' + c.sceneClass + '" aria-label="' + c.sceneName + '" style="--paw:' + c.paw + '">' +
      '<div class="flame-scene-title"><span>' + c.sceneTitle + (schoolMode ? ' · ' + label : '') + '</span><b>' + c.sceneTagline + '</b></div>' +
      '<div class="flame-cloud cloud-one"></div><div class="flame-cloud cloud-two"></div><div class="flame-sun"></div>' +
      '<div class="flame-hill hill-back"></div><div class="flame-hill hill-front"></div>' +
      '<div class="flame-character">' + dressed(c, c.draw(tier, "idle")) + '</div>' +
      '<div class="flame-egg-wrap">' + egg + '<span class="flame-egg-label">L’œuf magique</span></div>' +
      '<div class="flame-grass" aria-hidden="true">✦ <span>✿</span> ✦ <span>✿</span></div>' +
      '<div class="flame-dialogue"><span class="flame-speaker">' + c.name.toUpperCase() + '</span><p id="flame-line" aria-live="polite">On fait équipe ?</p></div>' +
      '<span class="flame-progress" id="flame-progress"></span></section>';
  }

  function apples(a, b) {
    let n = 0;
    const group = (count, cls) => '<div class="apple-group ' + cls + '">' + Array.from({ length: count }, () => {
      const i = n++;
      return '<span class="math-apple" data-count="' + (i + 1) + '" style="--i:' + i + '"><svg viewBox="0 0 40 44" aria-hidden="true"><path d="M21 12 Q19 5 24 2" fill="none" stroke="#68513a" stroke-width="3" stroke-linecap="round"/><path d="M23 10 Q24 1 34 5 Q32 13 23 10" fill="#559260"/><path d="M20 14 C2 3 0 28 11 38 Q17 43 20 39 Q26 43 32 37 C44 22 34 3 20 14Z" fill="var(--apple-color)"/><path d="M11 18 Q7 22 10 28" stroke="white" opacity=".6" stroke-width="3" fill="none" stroke-linecap="round"/></svg><small>' + (i + 1) + '</small></span>';
    }).join("") + '</div>';
    return '<div class="apple-workshop" role="group" aria-label="' + a + ' pommes et encore ' + b + ' pommes"><div class="apple-groups">' +
      group(a, "apple-red") + '<b class="apple-plus" aria-hidden="true">+</b>' + group(b, "apple-gold") + '</div>' +
      '<p class="apple-caption">Deux groupes… combien en tout ?</p></div>';
  }

  function react(mood, text) {
    const scene = document.querySelector(".flame-scene");
    if (!scene) return;
    scene.querySelector(".dragon").dataset.mood = mood;
    if (text) scene.querySelector("#flame-line").textContent = text;
    scene.dataset.mood = mood;
  }

  async function joinApples(host) {
    if (host.classList.contains("joined")) return;
    const apples = [...host.querySelectorAll(".math-apple")];
    const positions = apples.map((apple) => apple.getBoundingClientRect());
    host.classList.add("joined");
    if (reduced()) return;
    await Promise.all(apples.map((apple, i) => {
      const next = apple.getBoundingClientRect(), from = positions[i];
      return apple.animate([
        { transform: "translate(" + (from.left - next.left) + "px," + (from.top - next.top) + "px) scale(" + (from.width / next.width) + ")" },
        { transform: "none" }
      ], { duration: 550, easing: "cubic-bezier(.22,1,.36,1)" }).finished.catch(() => {});
    }));
  }

  // Les mots, les pommes et les sons partagent la même séquence annulable.
  async function countTogether(ex, valid) {
    const host = document.querySelector(".apple-workshop");
    if (!host) return;
    await joinApples(host);
    if (!valid() || !host.isConnected) return;
    host.classList.add("counting");
    host.querySelector(".apple-caption").textContent = "Touche chaque pomme avec ton regard…";
    const apples = [...host.querySelectorAll(".math-apple")];
    for (let i = 0; i < apples.length; i++) {
      if (!valid() || !host.isConnected) return;
      apples.forEach((apple) => apple.classList.remove("counted"));
      apples[i].classList.add("counted");
      host.querySelector(".apple-caption").textContent = String(i + 1);
      await window.GameAudio.speak({ text: String(i + 1), key: "flame_number_" + (i + 1), mood: "gentle" });
      if (valid()) await new Promise((resolve) => setTimeout(resolve, reduced() ? 30 : 150));
    }
    if (valid() && host.isConnected) {
      host.classList.remove("counting");
      host.classList.add("count-finished");
      host.querySelector(".apple-caption").textContent = ex.terms[0] + " + " + ex.terms[1] + " = " + ex.answer + " pommes !";
      react("happy", "Les deux groupes réunis font " + ex.answer + " pommes. À toi !");
    }
  }

  function explanationHTML(ex) {
    return '<div class="calculation-workshop" role="group" aria-label="Les étapes du calcul"><span class="calculation-topic">' + ex.topic + '</span>' + ex.steps.map((step, i) =>
      '<div class="calculation-step" style="--step:' + i + '"><span>' + (i + 1) + '</span><div><small>' + step[0] + '</small><b>' + step[1] + '</b></div></div>'
    ).join("") + '<p class="calculation-caption" role="status">Cherchons une stratégie ensemble.</p></div>';
  }

  async function explain(ex, valid) {
    const host = document.querySelector(".calculation-workshop");
    if (!host || !valid()) return;
    host.classList.add("explaining");
    await window.GameAudio.speak({ text: ex.hint, key: ex.helpAudioKey, mood: "gentle" });
    if (valid() && host.isConnected) {
      host.classList.remove("explaining");
      host.classList.add("explained");
      host.querySelector(".calculation-caption").textContent = "À toi ! Reprends ces étapes pour répondre.";
      react("happy", "Tu peux maintenant essayer avec cette astuce !");
    }
  }

  window.addEventListener("game-voice", (e) => {
    const caption = document.getElementById("flame-line");
    if (caption && e.detail.active && e.detail.text) caption.textContent = e.detail.text;
    document.querySelectorAll(".flame-scene .dragon, .reward-media .dragon").forEach((el) => el.classList.toggle("talking", e.detail.active));
    document.querySelectorAll('[data-act="listen"]').forEach((el) => el.classList.toggle("speaking", e.detail.active));
  });
  const api = { dragon, figure, setDresser, register, use, stage, apples, react, joinApples, countTogether, explanationHTML, explain, reduced, companions };
  // lines / modeLines suivent le compagnon actif ; l'affectation reste réservée à Flammèche (compatibilité).
  Object.defineProperty(api, "lines", { enumerable: true, get: () => comp(active).lines, set: (v) => { companions.flammeche.lines = v; } });
  Object.defineProperty(api, "modeLines", { enumerable: true, get: () => comp(active).modeLines || companions.flammeche.modeLines, set: (v) => { companions.flammeche.modeLines = v; } });
  api.current = () => comp(active);
  return api;
})();
