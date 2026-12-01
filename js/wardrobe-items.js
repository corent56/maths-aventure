/* =====================================================================
   BOUTIQUE — la grande collection (s'ajoute à js/wardrobe.js)
   Chaque objet : { id, slot, name, price, svg(a), behind?(a), hold?, view? }
   Dessins autour du point d'accroche (voir les conventions dans wardrobe.js) :
   head = bas du chapeau · face = entre les yeux · ears = lobe · neck = cou ·
   body = milieu du ventre · feet = pied droit · hand = patte · back = dos ·
   pet = sol, à côté du pied droit · aura = centre du compagnon.
   Classes animées (css/shop-plus.css) : w-float, w-bob, w-boing, w-flicker,
   w-twinkle, w-blink, w-spin, w-swing, w-flap, w-rise, w-fall, w-hue, w-swim, w-pulse.
   ===================================================================== */
(function () {
  const W = window.Wardrobe;

  /* ---------- petits outils ---------- */
  const star = (x, y, s, fill, cls, delay) => '<path class="' + (cls || "") + '" style="animation-delay:' + (delay || 0) + 's" transform="translate(' + x + " " + y + ") scale(" + s + ')" d="M0 -8 l2.4 5 5.6 .8-4 3.9 1 5.5-5-2.6-5 2.6 1-5.5-4-3.9 5.6-.8z" fill="' + (fill || "#ffd34d") + '" stroke="#b77d29" stroke-width="1.5"/>';
  const heartP = (x, y, s, fill, cls, delay) => '<path class="' + (cls || "") + '" style="animation-delay:' + (delay || 0) + 's" transform="translate(' + x + " " + y + ") scale(" + s + ')" d="M0 10 C-17 -1 -13 -16 0 -8 C13 -16 17 -1 0 10 Z" fill="' + (fill || "#ff6fa8") + '" stroke-width="2"/>';
  const flower = (x, y, petal, r) => {
    r = r || 5;
    let s = "";
    for (let i = 0; i < 5; i++) { const a = (i / 5) * Math.PI * 2; s += '<circle cx="' + (x + Math.cos(a) * r).toFixed(1) + '" cy="' + (y + Math.sin(a) * r).toFixed(1) + '" r="' + (r * 0.8).toFixed(1) + '" fill="' + petal + '" stroke-width="1.5"/>'; }
    return s + '<circle cx="' + x + '" cy="' + y + '" r="' + (r * 0.6).toFixed(1) + '" fill="#ffd23f" stroke-width="1.5"/>';
  };
  const eye = (x, y, r) => '<circle cx="' + x + '" cy="' + y + '" r="' + (r || 2.4) + '" fill="#2d3250" stroke="none"/>';
  const glasses = (lens) => (a) => {
    const dx = a[2], r = a[3];
    return lens(-dx, r, -1) + lens(dx, r, 1) +
      '<path d="M' + (-dx + r) + ' -2 Q0 -10 ' + (dx - r) + ' -2" fill="none" stroke-width="4"/>' +
      '<path d="M' + (-dx - r) + ' -4 l-14 -4 M' + (dx + r) + ' -4 l14 -4" fill="none" stroke-width="4"/>';
  };
  const medal = (ribbon, disc, rim, inner) =>
    '<path d="M-14 -6 L-2 24 L4 24 L-6 -6 Z" fill="' + ribbon[0] + '" stroke-width="2"/><path d="M14 -6 L2 24 L-4 24 L6 -6 Z" fill="' + ribbon[1] + '" stroke-width="2"/>' +
    '<circle cx="0" cy="34" r="14" fill="' + disc + '" stroke="' + rim + '" stroke-width="3"/>' + inner;
  const BODY = "M-40 -48 Q-58 -6 -50 22 Q-46 34 -30 36 L30 36 Q46 34 50 22 Q58 -6 40 -48 Q0 -38 -40 -48 Z";
  const suit = (fill, extra) => '<path d="' + BODY + '" fill="' + fill + '"/>' + (extra || "");
  const shoe = (top, sole, extra) => '<path d="M-26 5 Q-28 -12 -8 -13 Q14 -14 26 -2 Q30 8 22 12 L-22 12 Q-28 10 -26 5 Z" fill="' + top + '"/><path d="M-26 7 L27 7 L24 13 L-24 13 Q-27 11 -26 7 Z" fill="' + sole + '" stroke-width="2"/>' + (extra || "");
  // particules d'effets : [x, y] autour du compagnon, avec un décalage d'animation
  const scatter = (pts, draw, cls, dur) => pts.map((p, i) => '<g class="' + cls + '" style="animation-delay:-' + ((i * (dur || 3)) / pts.length).toFixed(2) + "s;animation-duration:" + (dur || 3) + 's"><g transform="translate(' + p[0] + " " + p[1] + ')">' + draw(i) + "</g></g>").join("");
  const RING = [[-110, -60], [-95, 40], [-70, -115], [100, -80], [112, 30], [80, 100], [-40, 110], [20, -128], [-120, 100], [120, -10]];
  const note = (fill) => '<path d="M0 0 L0 -18 L10 -22 L10 -6" fill="none" stroke="' + fill + '" stroke-width="3"/><ellipse cx="-3" cy="1" rx="5" ry="4" fill="' + fill + '" stroke="none"/><ellipse cx="7" cy="-4" rx="5" ry="4" fill="' + fill + '" stroke="none"/>';
  const flake = '<path d="M0 -9 L0 9 M-8 -4.5 L8 4.5 M-8 4.5 L8 -4.5" stroke="#9fd8ff" stroke-width="2.5"/><path d="M-3 -7 L0 -4 L3 -7 M-3 7 L0 4 L3 7" fill="none" stroke="#9fd8ff" stroke-width="1.5"/>';
  const bolt = (fill) => '<path d="M2 -14 L-6 2 L0 2 L-3 14 L7 -3 L1 -3 Z" fill="' + (fill || "#ffd23f") + '" stroke="#b77d29" stroke-width="1.5"/>';
  const leaf = (fill) => '<path d="M0 -8 Q9 -2 0 9 Q-9 -2 0 -8 Z" fill="' + fill + '" stroke="#8a4b17" stroke-width="1.5"/><path d="M0 -6 L0 7" stroke="#8a4b17" stroke-width="1"/>';
  const CONF = ["#ff6b6b", "#ffd43b", "#4dabf7", "#69db7c", "#cc5de8", "#ff922b"];

  W.add([
    /* =========================== CHAPEAUX =========================== */
    { id: "bandeau-ninja", slot: "head", name: "Bandeau de ninja", price: 20,
      svg: () => '<rect x="-42" y="-12" width="84" height="12" rx="4" fill="#e03131"/><path d="M38 -8 Q58 -2 62 14 M38 -4 Q50 8 46 20" fill="none" stroke="#e03131" stroke-width="6"/><circle cx="0" cy="-6" r="5" fill="#fff" stroke-width="2"/>' },
    { id: "casque-chantier", slot: "head", name: "Casque de chantier", price: 25,
      svg: () => '<path d="M-40 2 Q-38 -40 0 -42 Q38 -40 40 2 Z" fill="#ffd23f"/><path d="M-48 2 L48 2 L44 9 L-44 9 Z" fill="#f2b705"/><path d="M0 -42 L0 2 M-17 -37 L-14 2 M17 -37 L14 2" stroke="#e0a800" stroke-width="3"/>' },
    { id: "couronne-fleurs", slot: "head", name: "Couronne de fleurs", price: 25,
      svg: () => [-36, -18, 0, 18, 36].map((x, i) => flower(x, -6 - (36 - Math.abs(x)) * 0.18, ["#ff8fc7", "#b197fc", "#fff", "#ffa94d", "#74c0fc"][i], 6)).join("") },
    { id: "bonnet-grenouille", slot: "head", name: "Bonnet grenouille", price: 30,
      svg: () => '<path d="M-40 2 Q-40 -40 0 -42 Q40 -40 40 2 Z" fill="#69db7c"/><circle cx="-18" cy="-40" r="12" fill="#69db7c"/><circle cx="18" cy="-40" r="12" fill="#69db7c"/><circle cx="-18" cy="-41" r="7" fill="#fff" stroke-width="2"/><circle cx="18" cy="-41" r="7" fill="#fff" stroke-width="2"/>' + eye(-17, -40, 3.5) + eye(19, -40, 3.5) +
        '<path d="M-18 -16 Q0 -6 18 -16" fill="none" stroke="#2b8a3e" stroke-width="3"/><rect x="-43" y="-6" width="86" height="12" rx="6" fill="#40c057"/>' },
    { id: "chapeau-cowboy", slot: "head", name: "Chapeau de cow-boy", price: 30,
      svg: () => '<path d="M-58 -2 Q-56 10 0 8 Q56 10 58 -2 Q40 -10 0 -6 Q-40 -10 -58 -2 Z" fill="#a0652d"/><path d="M-28 -4 Q-34 -42 -14 -44 Q0 -34 14 -44 Q34 -42 28 -4 Z" fill="#b97a3c"/><path d="M-29 -12 Q0 -4 29 -12" stroke="#5a3415" stroke-width="5" fill="none"/>' + star(0, -10, 0.7) },
    { id: "antennes", slot: "head", name: "Antennes de martien", price: 35,
      svg: () => '<g class="w-boing"><path d="M-14 0 Q-20 -30 -28 -46" fill="none" stroke-width="4"/><circle cx="-28" cy="-50" r="7" fill="#7ae582"/></g><g class="w-boing d2"><path d="M14 0 Q20 -30 28 -46" fill="none" stroke-width="4"/><circle cx="28" cy="-50" r="7" fill="#7ae582"/></g><path d="M-26 2 Q0 -10 26 2" fill="none" stroke="#2d3250" stroke-width="6"/>' },
    { id: "chapeau-pirate", slot: "head", name: "Chapeau de pirate", price: 40,
      svg: () => '<path d="M-52 0 Q-42 -48 0 -40 Q42 -48 52 0 Q0 -12 -52 0 Z" fill="#2d2d3a"/><path d="M-50 -1 Q0 -12 50 -1" fill="none" stroke="#ffd34d" stroke-width="3"/><circle cx="0" cy="-24" r="8" fill="#fff" stroke="none"/><path d="M-9 -13 L9 -6 M9 -13 L-9 -6" stroke="#fff" stroke-width="3"/>' + eye(-3, -25, 2) + eye(3, -25, 2) },
    { id: "casque-viking", slot: "head", name: "Casque de viking", price: 45,
      svg: () => '<path d="M-36 -18 Q-64 -20 -62 -60 Q-52 -36 -32 -34 Z M36 -18 Q64 -20 62 -60 Q52 -36 32 -34 Z" fill="#fff4dc"/><path d="M-38 2 Q-38 -40 0 -42 Q38 -40 38 2 Z" fill="#9aa6b2"/><rect x="-41" y="-7" width="82" height="11" rx="4" fill="#7a8591"/>' +
        [-28, -14, 0, 14, 28].map((x) => '<circle cx="' + x + '" cy="-1.5" r="2.5" fill="#dfe4ea" stroke-width="1"/>').join("") + '<path d="M0 -42 L0 -8" stroke="#7a8591" stroke-width="6"/>' },
    { id: "chapeau-gateau", slot: "head", name: "Chapeau gâteau d'anniversaire", price: 50,
      svg: () => '<rect x="-30" y="-24" width="60" height="26" rx="6" fill="#ffd1dc"/><path d="M-30 -18 Q-22 -9 -15 -18 Q-7 -9 0 -18 Q7 -9 15 -18 Q22 -9 30 -18 L30 -24 L-30 -24 Z" fill="#fff"/><circle cx="-18" cy="-27" r="4" fill="#e63950" stroke-width="1.5"/><circle cx="18" cy="-27" r="4" fill="#e63950" stroke-width="1.5"/>' +
        '<rect x="-3" y="-44" width="6" height="18" fill="#7fb3ff"/><path class="w-flicker" d="M0 -60 Q8 -50 0 -44 Q-8 -50 0 -60 Z" fill="#ffb400" stroke="#ff6b00" stroke-width="1.5"/>' },
    { id: "chapeau-sapin", slot: "head", name: "Chapeau sapin de Noël", price: 55,
      svg: () => '<path d="M-36 2 L0 -30 L36 2 Z M-28 -18 L0 -50 L28 -18 Z M-20 -38 L0 -68 L20 -38 Z" fill="#2f9e44"/>' +
        [[-18, -6, "#ff6b6b"], [14, -10, "#4dabf7"], [-8, -30, "#ffd43b"], [10, -36, "#cc5de8"], [0, -52, "#ff922b"]].map((p, i) => '<circle class="w-blink" style="animation-delay:' + i * 0.3 + 's" cx="' + p[0] + '" cy="' + p[1] + '" r="4" fill="' + p[2] + '" stroke-width="1.5"/>').join("") + star(0, -72, 1) },
    { id: "corne-licorne", slot: "head", name: "Corne de licorne", price: 65,
      svg: () => '<path d="M-30 2 Q-42 -16 -24 -20 Q-16 -6 -13 2 Z M30 2 Q42 -16 24 -20 Q16 -6 13 2 Z" fill="#ffb3d9"/><path d="M-12 0 L0 -66 L12 0 Z" fill="#fff0fb"/><path d="M-9 -12 L9 -18 M-7 -27 L7 -33 M-5 -42 L5 -47" stroke="#ff8fc7" stroke-width="3"/>' +
        star(-22, -46, 0.6, "#fff", "w-twinkle") + star(24, -40, 0.5, "#fff", "w-twinkle", 0.7) },
    { id: "nid-oiseau", slot: "head", name: "Nid avec un oisillon", price: 75,
      svg: () => '<g class="w-bob"><circle cx="0" cy="-30" r="13" fill="#ffe066"/><path d="M9 -32 L18 -29 L9 -26 Z" fill="#ff922b" stroke-width="2"/>' + eye(4, -34, 2.2) + '<path d="M-6 -42 L-2 -46 L0 -41" fill="none" stroke-width="2"/></g>' +
        '<path d="M-42 0 Q-44 -24 0 -24 Q44 -24 42 0 Q0 10 -42 0 Z" fill="#a9743a"/><path d="M-38 -12 Q0 -3 38 -13 M-36 -5 Q0 4 36 -7 M-30 -18 L-20 -10 M20 -18 L28 -9" fill="none" stroke="#6e4720" stroke-width="2.5"/>' },
    { id: "aureole", slot: "head", name: "Auréole d'ange", price: 110,
      svg: () => '<g class="w-float"><ellipse cx="0" cy="-26" rx="34" ry="9" fill="none" stroke="#f5b700" stroke-width="8"/><ellipse cx="0" cy="-26" rx="34" ry="9" fill="none" stroke="#fff6bf" stroke-width="3"/></g>' + star(-38, -36, 0.5, "#fff6bf", "w-twinkle") + star(40, -20, 0.45, "#fff6bf", "w-twinkle", 0.8) },
    { id: "couronne-arc-en-ciel", slot: "head", name: "Couronne arc-en-ciel", price: 130,
      svg: () => '<g class="w-hue"><path d="M-38 2 L-42 -40 L-20 -18 L0 -50 L20 -18 L42 -40 L38 2 Z" fill="#ff8fc7" stroke="#b5179e"/><path d="M-38 -4 L38 -4" stroke="#fff" stroke-opacity=".6" stroke-width="3"/></g>' +
        [[-40, -44], [0, -54], [40, -44]].map((p, i) => '<circle class="w-twinkle" style="animation-delay:' + i * 0.4 + 's" cx="' + p[0] + '" cy="' + p[1] + '" r="5" fill="#fff" stroke="#a5d8ff" stroke-width="2"/>').join("") },

    /* =========================== LUNETTES ET VISAGE =========================== */
    { id: "nez-clown", slot: "face", name: "Nez de clown", price: 15,
      svg: (a) => '<circle cx="0" cy="' + (a[3] * 0.9 + 8).toFixed(1) + '" r="9" fill="#e03131"/><circle cx="-3" cy="' + (a[3] * 0.9 + 5).toFixed(1) + '" r="2.5" fill="#fff" stroke="none"/>' },
    { id: "moustache", slot: "face", name: "Moustache de gentleman", price: 20,
      svg: (a) => '<path transform="translate(0 ' + (a[3] + 22).toFixed(1) + ')" d="M0 0 Q-10 -8 -22 -2 Q-34 4 -40 -7 Q-36 10 -20 10 Q-8 10 0 2 Q8 10 20 10 Q36 10 40 -7 Q34 4 22 -2 Q10 -8 0 0 Z" fill="#5a3415"/>' },
    { id: "lunettes-3d", slot: "face", name: "Lunettes 3D", price: 25,
      svg: glasses((x, r, side) => '<rect x="' + (x - r) + '" y="' + (-r * 0.8) + '" width="' + 2 * r + '" height="' + 1.6 * r + '" rx="4" fill="' + (side < 0 ? "#ff4d4d" : "#4dabf7") + '" fill-opacity=".75" stroke-width="4"/>') },
    { id: "monocle", slot: "face", name: "Monocle chic", price: 30,
      svg: (a) => '<circle cx="' + a[2] + '" cy="0" r="' + a[3] + '" fill="#fff" fill-opacity=".25" stroke="#b77d29" stroke-width="4"/><path d="M' + (a[2] + a[3] * 0.7) + " " + (a[3] * 0.7) + " Q" + (a[2] + a[3] + 12) + " 40 " + (a[2] + 4) + ' 62" fill="none" stroke="#b77d29" stroke-width="2" stroke-dasharray="3 3"/>' },
    { id: "groucho", slot: "face", name: "Lunettes-nez-moustache", price: 30,
      svg: (a) => glasses((x, r) => '<circle cx="' + x + '" cy="0" r="' + r + '" fill="#fff" fill-opacity=".2" stroke-width="5"/>')(a) +
        '<path d="M' + (-a[2] - a[3]) + " " + (-a[3] - 4) + " Q" + (-a[2]) + " " + (-a[3] - 12) + " " + (-a[2] + a[3]) + " " + (-a[3] - 4) + " M" + (a[2] - a[3]) + " " + (-a[3] - 4) + " Q" + a[2] + " " + (-a[3] - 12) + " " + (a[2] + a[3]) + " " + (-a[3] - 4) + '" fill="none" stroke-width="6"/>' +
        '<path d="M-6 ' + (a[3] * 0.4) + " Q0 " + (a[3] + 14) + " 8 " + (a[3] + 10) + " Q12 " + (a[3] + 4) + " 4 " + (a[3] * 0.4) + '" fill="#ffc9a8"/>' +
        '<path transform="translate(0 ' + (a[3] + 18) + ')" d="M0 0 Q-12 -6 -22 0 Q-26 8 -14 8 Q-6 8 0 3 Q6 8 14 8 Q26 8 22 0 Q12 -6 0 0 Z" fill="#2d2d3a"/>' },
    { id: "masque-heros", slot: "face", name: "Masque de super-héros", price: 35,
      svg: (a) => { const dx = a[2], r = a[3], w = dx + r + 12;
        return '<path fill-rule="evenodd" fill="#e03131" d="M' + -w + " -6 Q0 " + (-r - 12) + " " + w + " -6 Q" + (w - 4) + " " + (r + 6) + " 0 " + r + " Q" + (-w + 4) + " " + (r + 6) + " " + -w + " -6 Z " +
          "M" + (-dx - r * 0.75) + " 0 a" + r * 0.75 + " " + r * 0.6 + " 0 1 0 " + r * 1.5 + " 0 a" + r * 0.75 + " " + r * 0.6 + " 0 1 0 " + -r * 1.5 + " 0 Z " +
          "M" + (dx - r * 0.75) + " 0 a" + r * 0.75 + " " + r * 0.6 + " 0 1 0 " + r * 1.5 + " 0 a" + r * 0.75 + " " + r * 0.6 + " 0 1 0 " + -r * 1.5 + ' 0 Z"/>' +
          '<path d="M' + w + " -4 Q" + (w + 20) + " 4 " + (w + 22) + " 20 M" + w + " 0 Q" + (w + 12) + " 12 " + (w + 8) + ' 26" fill="none" stroke="#e03131" stroke-width="5"/>'; } },
    { id: "lunettes-savant", slot: "face", name: "Lunettes de savant fou", price: 35,
      svg: glasses((x, r) => '<circle cx="' + x + '" cy="0" r="' + (r + 2) + '" fill="#e7f5ff" stroke-width="5"/><g class="w-spin" style="transform-origin:' + x + 'px 0px"><path d="M' + x + " 0 m-" + r * 0.2 + " 0 a" + r * 0.2 + " " + r * 0.2 + " 0 1 1 " + r * 0.4 + " 0 a" + r * 0.45 + " " + r * 0.45 + " 0 1 1 -" + r * 0.9 + " 0 a" + r * 0.7 + " " + r * 0.7 + ' 0 1 1 ' + r * 1.4 + ' 0" fill="none" stroke="#4dabf7" stroke-width="2"/></g>') },
    { id: "lunettes-etoiles", slot: "face", name: "Lunettes étoiles de star", price: 40,
      svg: glasses((x, r) => star(x, 0, r / 7.5, "#ffd34d")) },
    { id: "masque-ski", slot: "face", name: "Masque de ski", price: 45,
      svg: (a) => { const w = a[2] + a[3] + 6, h = a[3] + 2;
        return '<path d="M' + (-w - 16) + ' -4 L' + (w + 16) + ' -4" stroke="#2d3250" stroke-width="7"/><rect x="' + -w + '" y="' + -h + '" width="' + 2 * w + '" height="' + 2 * h + '" rx="' + h + '" fill="#ff922b" stroke-width="5"/>' +
          '<rect x="' + (-w + 6) + '" y="' + (-h + 5) + '" width="' + (2 * w - 12) + '" height="' + (2 * h - 10) + '" rx="' + (h - 5) + '" fill="#a5d8ff" stroke="none" opacity=".85"/><path d="M' + (-w + 14) + " " + (-h + 9) + " l14 0" + '" stroke="#fff" stroke-width="3"/>'; } },
    { id: "lunettes-arc-en-ciel", slot: "face", name: "Lunettes arc-en-ciel", price: 65,
      svg: glasses((x, r) => '<g class="w-hue"><circle cx="' + x + '" cy="0" r="' + r + '" fill="#ff6b6b" fill-opacity=".7" stroke-width="4"/><circle cx="' + x + '" cy="0" r="' + r * 0.55 + '" fill="#ffd43b" fill-opacity=".8" stroke="none"/></g>') },

    /* =========================== BOUCLES D'OREILLES =========================== */
    { id: "boucles-fraises", slot: "ears", name: "Boucles fraises", price: 20,
      svg: () => '<path d="M0 0 L0 5" stroke-width="2"/><path d="M-7 9 Q0 4 7 9 Q8 18 0 24 Q-8 18 -7 9 Z" fill="#e63950" stroke-width="2"/><path d="M-5 8 L0 5 L5 8" fill="#40c057" stroke-width="1.5"/><circle cx="-2" cy="14" r="1" fill="#ffd43b" stroke="none"/><circle cx="2" cy="18" r="1" fill="#ffd43b" stroke="none"/>' },
    { id: "boucles-poissons", slot: "ears", name: "Boucles poissons", price: 25,
      svg: () => '<path d="M0 0 L0 6" stroke-width="2"/><g class="w-swing"><path d="M-7 14 Q0 6 8 14 Q0 22 -7 14 Z M8 14 L14 9 L14 19 Z" fill="#ff922b" stroke-width="2"/>' + eye(-3, 13, 1.3) + "</g>" },
    { id: "boucles-eclairs", slot: "ears", name: "Boucles éclairs", price: 30,
      svg: () => '<path d="M0 0 L0 4" stroke-width="2"/><g transform="translate(0 15)">' + bolt() + "</g>" },
    { id: "boucles-notes", slot: "ears", name: "Boucles notes de musique", price: 30,
      svg: () => '<path d="M0 0 L0 4" stroke-width="2"/><g class="w-swing"><g transform="translate(-4 22)">' + note("#7048e8") + "</g></g>" },
    { id: "boucles-plumes", slot: "ears", name: "Boucles plumes", price: 35,
      svg: () => '<path d="M0 0 L0 5" stroke-width="2"/><g class="w-swing"><path d="M0 6 Q10 14 4 30 Q-6 18 0 6 Z" fill="#4dabf7" stroke-width="1.5"/><path d="M1 8 Q3 18 3 28" fill="none" stroke="#1c7ed6" stroke-width="1.2"/></g>' },
    { id: "boucles-lunes", slot: "ears", name: "Boucles lunes", price: 40,
      svg: () => '<path d="M0 0 L0 5" stroke-width="2"/><path d="M2 7 A9 9 0 1 0 2 25 A7 7 0 1 1 2 7 Z" fill="#ffe066" stroke="#b77d29" stroke-width="1.5"/>' + star(9, 10, 0.35, "#fff", "w-twinkle") },
    { id: "boucles-diamants", slot: "ears", name: "Boucles diamants", price: 70,
      svg: () => '<path d="M0 0 L0 5" stroke-width="2"/><path d="M-7 10 L7 10 L10 14 L0 26 L-10 14 Z" fill="#c5f6fa" stroke="#3bc9db" stroke-width="2"/><path d="M-10 14 L10 14 M-3 10 L0 26 L3 10" fill="none" stroke="#3bc9db" stroke-width="1"/>' + star(8, 8, 0.4, "#fff", "w-twinkle") },

    /* =========================== AUTOUR DU COU =========================== */
    { id: "cravate", slot: "neck", name: "Cravate de banquier", price: 20,
      svg: () => '<path d="M-7 -2 L7 -2 L5 8 L-5 8 Z" fill="#1971c2"/><path d="M-5 8 L5 8 L10 44 L0 54 L-10 44 Z" fill="#1971c2"/><path d="M-4 18 L6 14 M-6 30 L8 25 M-7 42 L8 37" stroke="#74c0fc" stroke-width="3"/>' },
    { id: "bandana", slot: "neck", name: "Bandana de cow-boy", price: 20,
      svg: () => '<path d="M-40 -6 Q0 8 40 -6 L0 34 Z" fill="#e03131"/>' + [[-14, 4], [10, 4], [-2, 16], [0, 0]].map((p) => '<circle cx="' + p[0] + '" cy="' + p[1] + '" r="2.4" fill="#fff" stroke="none"/>').join("") },
    { id: "collier-bonbons", slot: "neck", name: "Collier de bonbons", price: 25,
      svg: () => [-4, -3, -2, -1, 0, 1, 2, 3, 4].map((i) => '<circle cx="' + i * 10 + '" cy="' + (12 - i * i * 0.9).toFixed(1) + '" r="5" fill="' + CONF[(i + 4) % CONF.length] + '" stroke-width="2"/>').join("") },
    { id: "sifflet", slot: "neck", name: "Sifflet d'arbitre", price: 25,
      svg: () => '<path d="M-30 -6 Q0 30 30 -6" fill="none" stroke="#e03131" stroke-width="3"/><g transform="translate(0 22)"><rect x="-10" y="-5" width="20" height="12" rx="6" fill="#adb5bd"/><rect x="8" y="-4" width="10" height="6" rx="2" fill="#adb5bd"/><circle cx="-3" cy="1" r="2.5" fill="#495057" stroke="none"/></g>' },
    { id: "collier-hawaien", slot: "neck", name: "Collier hawaïen", price: 30,
      svg: () => [-4, -3, -2, -1, 0, 1, 2, 3, 4].map((i) => flower(i * 11, 14 - i * i * 1.1, ["#ff8fc7", "#ffa94d", "#fff", "#b197fc", "#ff6b6b"][(i + 4) % 5], 4.5)).join("") },
    { id: "cloche-vache", slot: "neck", name: "Cloche de vache", price: 30,
      svg: () => '<path d="M-44 -8 Q0 16 44 -8" fill="none" stroke="#8d5524" stroke-width="7"/><g class="w-swing"><path d="M-11 12 L11 12 L15 36 L-15 36 Z" fill="#ffd34d" stroke="#b77d29"/><circle cx="0" cy="38" r="4" fill="#b77d29" stroke-width="1.5"/></g>' },
    { id: "pendentif-coeur", slot: "neck", name: "Pendentif cœur", price: 35,
      svg: () => '<path d="M-34 -6 Q0 30 34 -6" fill="none" stroke="#ffd34d" stroke-width="2.5"/>' + heartP(0, 28, 1, "#ff6fa8", "w-pulse") },
    { id: "chronometre", slot: "neck", name: "Chronomètre de champion", price: 40,
      svg: () => '<path d="M-30 -6 Q0 22 30 -6" fill="none" stroke="#2d3250" stroke-width="3"/><g transform="translate(0 32)"><rect x="-4" y="-21" width="8" height="6" rx="2" fill="#adb5bd" stroke-width="2"/><circle r="15" fill="#fff" stroke-width="3"/>' +
        '<g class="w-spin" style="animation-duration:4s"><path d="M0 0 L0 -11" stroke="#e03131" stroke-width="2.5"/></g><circle r="2" fill="#2d3250" stroke="none"/></g>' },
    { id: "echarpe-arc-en-ciel", slot: "neck", name: "Écharpe arc-en-ciel", price: 45,
      svg: () => '<path d="M-48 -10 Q0 14 48 -10 L50 6 Q0 32 -50 6 Z" fill="#ff8787"/><path d="M-49 -2 Q0 23 49 -2" fill="none" stroke="#ffd43b" stroke-width="5"/><path d="M-22 12 L-30 52 L-12 52 L-6 16 Z" fill="#74c0fc"/><path d="M-26 26 L-10 24 M-28 38 L-11 36" stroke="#b197fc" stroke-width="5"/><path d="M-30 52 L-30 58 M-24 52 L-24 58 M-18 52 L-18 58 M-12 52 L-12 58" stroke-width="2"/>' },
    { id: "medaille-calcul", slot: "neck", name: "Médaille du roi du calcul", price: 90,
      svg: () => medal(["#7048e8", "#e64980"], "#ffd34d", "#b77d29", '<text x="0" y="39" font-size="12" font-weight="900" text-anchor="middle" fill="#8a5a00" stroke="none" font-family="inherit">+×</text>') + star(14, 22, 0.45, "#fff", "w-twinkle") },

    /* =========================== TENUES =========================== */
    { id: "tshirt-maths", slot: "body", name: "Tee-shirt « J'aime les maths »", price: 25,
      svg: () => '<path d="M-40 -48 Q-56 -10 -52 14 L52 14 Q56 -10 40 -48 Q0 -38 -40 -48 Z" fill="#fff3bf"/>' + heartP(-14, -18, 0.7, "#e64980") + '<text x="8" y="-12" font-size="12" font-weight="900" text-anchor="middle" fill="#1971c2" stroke="none" font-family="inherit">1+1=2</text>' },
    { id: "maillot-foot", slot: "body", name: "Maillot de foot n° 10", price: 30,
      svg: () => '<path d="M-40 -48 Q-56 -10 -52 12 L52 12 Q56 -10 40 -48 Q0 -38 -40 -48 Z" fill="#1c7ed6"/><path d="M-40 -48 Q-56 -10 -52 12 L-36 12 Q-42 -16 -30 -44 Z M40 -48 Q56 -10 52 12 L36 12 Q42 -16 30 -44 Z" fill="#fff"/>' +
        '<text x="0" y="0" font-size="22" font-weight="900" text-anchor="middle" fill="#fff" stroke="none" font-family="inherit">10</text><path d="M-52 12 L52 12 Q54 30 46 36 L-46 36 Q-54 30 -52 12 Z" fill="#fff"/>' },
    { id: "pyjama-etoiles", slot: "body", name: "Pyjama étoilé", price: 30,
      svg: () => suit("#5c7cfa", [[-24, -24], [18, -28], [-30, 10], [6, 2], [32, 14], [-10, 26], [24, 28]].map((p, i) => i % 3 ? star(p[0], p[1], 0.6, "#ffe066") : '<path transform="translate(' + p[0] + " " + p[1] + ')" d="M2 -6 A6 6 0 1 0 2 6 A4.5 4.5 0 1 1 2 -6 Z" fill="#ffe066" stroke="none"/>').join("")) },
    { id: "gilet-sauvetage", slot: "body", name: "Gilet de sauvetage", price: 30,
      svg: () => '<path d="M-40 -48 L-14 -40 L-12 30 L-44 30 Q-56 -6 -40 -48 Z M40 -48 L14 -40 L12 30 L44 30 Q56 -6 40 -48 Z" fill="#ff922b"/><path d="M-46 -6 L46 -6 M-46 12 L46 12" stroke="#fff" stroke-width="4"/><rect x="-6" y="-10" width="12" height="8" rx="2" fill="#2d3250" stroke-width="1.5"/>' },
    { id: "tutu", slot: "body", name: "Tutu de danseuse", price: 35,
      svg: () => '<path d="M-40 -48 Q-50 -20 -44 -2 L44 -2 Q50 -20 40 -48 Q0 -38 -40 -48 Z" fill="#ffc9de"/><path d="M-62 14 Q-50 -6 -44 -4 L44 -4 Q50 -6 62 14 Q50 8 44 18 Q36 6 26 18 Q18 6 8 18 Q0 6 -8 18 Q-18 6 -26 18 Q-36 6 -44 18 Q-50 8 -62 14 Z" fill="#ff8fc7" fill-opacity=".9"/>' +
        star(0, -24, 0.7, "#fff") },
    { id: "kimono-judo", slot: "body", name: "Kimono de judo", price: 40,
      svg: () => suit("#f8f9fa", '<path d="M-24 -44 L10 0 M24 -44 L-10 0" stroke="#ced4da" stroke-width="6"/><rect x="-50" y="2" width="100" height="10" rx="3" fill="#2d2d3a"/><path d="M-6 12 L-12 30 M6 12 L12 30" stroke="#2d2d3a" stroke-width="7"/>') },
    { id: "blouse-savant", slot: "body", name: "Blouse de scientifique", price: 40,
      svg: () => suit("#fff", '<path d="M-18 -44 L0 -14 L18 -44" fill="none" stroke="#ced4da" stroke-width="4"/><path d="M0 -14 L0 36" stroke="#ced4da" stroke-width="2"/><rect x="18" y="-14" width="18" height="16" rx="2" fill="#f1f3f5" stroke-width="2"/><path d="M22 -20 L22 -8 M28 -22 L28 -8" stroke="#e03131" stroke-width="3"/><path d="M33 -19 L33 -8" stroke="#1971c2" stroke-width="3"/>' +
        '<g transform="translate(-24 6)"><path d="M-5 -10 L5 -10 L8 8 L-8 8 Z" fill="#69db7c" stroke-width="2"/><circle class="w-rise" cx="0" cy="-14" r="2.5" fill="#b2f2bb" stroke="none"/></g>') },
    { id: "pull-noel", slot: "body", name: "Pull de Noël", price: 45,
      svg: () => suit("#c92a2a", '<path d="M-50 -10 L50 -10" stroke="#fff" stroke-width="5" stroke-dasharray="6 6"/><path d="M-12 30 L0 6 L12 30 Z" fill="#2f9e44" stroke-width="2"/><g transform="translate(-28 16)">' + flake + '</g><g transform="translate(28 16)">' + flake + "</g>" + star(0, 4, 0.5)) },
    { id: "costume-heros", slot: "body", name: "Costume de super-héros", price: 55,
      svg: () => suit("#1c7ed6", '<path d="M-20 -30 L20 -30 L24 -8 L0 8 L-24 -8 Z" fill="#ffd43b"/><g transform="translate(0 -14) scale(1.2)">' + bolt("#e03131") + '</g><rect x="-50" y="12" width="100" height="8" fill="#e03131" stroke-width="2"/>') },
    { id: "smoking", slot: "body", name: "Smoking de gala", price: 55,
      svg: () => suit("#212529", '<path d="M-16 -42 L0 10 L16 -42 Z" fill="#fff"/><path d="M-12 -40 L-4 -22 L-22 -18 Z M12 -40 L4 -22 L22 -18 Z" fill="#343a40" stroke-width="1.5"/><path d="M0 -36 L-10 -42 L-10 -30 Z M0 -36 L10 -42 L10 -30 Z" fill="#e03131" stroke-width="1.5"/><circle cx="0" cy="-16" r="2" fill="#2d3250" stroke="none"/><circle cx="0" cy="-6" r="2" fill="#2d3250" stroke="none"/><path d="M24 -10 L36 -12" stroke="#fff" stroke-width="3"/>') },
    { id: "robe-princesse", slot: "body", name: "Robe de princesse", price: 75,
      svg: () => '<path d="M-34 -48 Q0 -38 34 -48 L40 -12 Q70 28 64 40 L-64 40 Q-70 28 -40 -12 Z" fill="#b197fc"/><path d="M-40 -12 Q0 -2 40 -12" fill="none" stroke="#ffd43b" stroke-width="5"/><path d="M-50 22 Q-25 30 0 22 Q25 30 50 22" fill="none" stroke="#e5dbff" stroke-width="4"/>' +
        [[-30, 8], [22, 4], [-8, 28], [40, 30], [-44, 32]].map((p, i) => star(p[0], p[1], 0.55, "#fff", "w-twinkle", i * 0.3)).join("") },
    { id: "armure", slot: "body", name: "Armure de chevalier", price: 85,
      svg: () => suit("#ced4da", '<path d="M-40 -48 Q0 -38 40 -48 L36 -26 Q0 -16 -36 -26 Z" fill="#adb5bd"/><path d="M-50 0 Q0 10 50 0 M-48 16 Q0 26 48 16" fill="none" stroke="#868e96" stroke-width="3"/>' +
        '<path d="M-14 -16 L14 -16 L14 4 Q0 16 -14 4 Z" fill="#e03131" stroke-width="2"/><path d="M0 -14 L0 8 M-10 -6 L10 -6" stroke="#ffd43b" stroke-width="3"/>' + [[-40, -36], [40, -36], [-44, 26], [44, 26]].map((p) => '<circle cx="' + p[0] + '" cy="' + p[1] + '" r="2.5" fill="#f8f9fa" stroke-width="1"/>').join("")) },
    { id: "combinaison-astronaute", slot: "body", name: "Combinaison d'astronaute", price: 120,
      svg: () => suit("#f1f3f5", '<rect x="-22" y="-26" width="44" height="30" rx="5" fill="#495057" stroke-width="2"/>' +
        [[-12, -16, "#ff6b6b"], [0, -16, "#ffd43b"], [12, -16, "#69db7c"], [-12, -6, "#4dabf7"], [0, -6, "#cc5de8"], [12, -6, "#ff922b"]].map((p, i) => '<circle class="w-blink" style="animation-delay:' + i * 0.25 + 's" cx="' + p[0] + '" cy="' + p[1] + '" r="3.5" fill="' + p[2] + '" stroke="none"/>').join("") +
        '<path d="M-50 14 L50 14" stroke="#4dabf7" stroke-width="6"/><circle cx="-30" cy="-36" r="7" fill="#1c7ed6" stroke-width="2"/>' + star(-30, -36, 0.4, "#fff")) },

    /* =========================== CHAUSSURES =========================== */
    { id: "tongs", slot: "feet", name: "Tongs de plage", price: 15,
      svg: () => '<path d="M-24 8 Q-26 2 -10 2 L22 2 Q30 4 28 10 L-22 12 Z" fill="#ffd43b"/><path d="M8 2 L-2 -8 M8 2 L16 -8" stroke="#e64980" stroke-width="4"/>' + flower(8, -2, "#ff8fc7", 3) },
    { id: "chaussures-clown", slot: "feet", name: "Chaussures de clown", price: 25,
      svg: () => '<path d="M-26 6 Q-28 -12 -6 -12 Q18 -12 34 -6 Q48 0 44 10 L-24 12 Q-28 10 -26 6 Z" fill="#e03131"/><path d="M-26 8 L46 8 L44 13 L-24 13 Z" fill="#ffd43b" stroke-width="2"/><circle cx="-6" cy="-10" r="4" fill="#4dabf7" stroke-width="1.5"/>' },
    { id: "crampons", slot: "feet", name: "Chaussures de foot", price: 30,
      svg: () => shoe("#2d2d3a", "#2d2d3a", '<path d="M-8 -12 Q4 -2 22 -2" fill="none" stroke="#69db7c" stroke-width="4"/><path d="M-18 13 L-18 17 M-6 13 L-6 17 M6 13 L6 17 M18 13 L18 17" stroke-width="3"/>') },
    { id: "chaussons-lapin", slot: "feet", name: "Chaussons lapin", price: 35,
      svg: () => '<path d="M-2 -10 Q-8 -36 0 -38 Q6 -36 4 -10 Z M8 -10 Q8 -34 16 -34 Q20 -30 12 -9 Z" fill="#ffc9de"/>' + shoe("#ffdeeb", "#ffc9de", eye(14, -3, 2) + eye(4, -4, 2) + '<circle cx="22" cy="2" r="2.5" fill="#ff8fc7" stroke="none"/>') },
    { id: "bottes-cowboy", slot: "feet", name: "Bottes de cow-boy", price: 40,
      svg: () => '<path d="M-20 -28 L8 -28 L10 -4 Q26 -2 27 8 L26 13 L-22 13 Z" fill="#a0652d"/><path d="M-22 7 L27 7 L26 13 L-22 13 Z" fill="#5a3415" stroke-width="2"/><path d="M-12 -20 Q-4 -12 0 -22" fill="none" stroke="#ffd43b" stroke-width="2"/>' + star(-26, 4, 0.5, "#dee2e6") },
    { id: "baskets-lumineuses", slot: "feet", name: "Baskets lumineuses", price: 45,
      svg: () => shoe("#fff", "#495057", '<path d="M-10 -9 L2 2 M0 -11 L12 0" stroke="#cc5de8" stroke-width="3"/>' +
        [-18, -8, 2, 12].map((x, i) => '<circle class="w-blink" style="animation-delay:' + i * 0.2 + 's" cx="' + x + '" cy="10" r="2.6" fill="' + CONF[i] + '" stroke="none"/>').join("")) },
    { id: "patins-roulettes", slot: "feet", name: "Patins à roulettes", price: 50,
      svg: () => '<path d="M-20 -24 L8 -24 L10 -4 Q26 -2 26 6 L-22 6 Z" fill="#ff8fc7"/><path d="M-6 -20 L2 -14 M-6 -12 L2 -6" stroke="#fff" stroke-width="2.5"/><rect x="-24" y="5" width="52" height="6" rx="3" fill="#868e96" stroke-width="2"/>' +
        [-14, 16].map((x) => '<g class="w-spin" style="transform-origin:' + x + 'px 17px"><circle cx="' + x + '" cy="17" r="6" fill="#ffd43b" stroke-width="2"/><path d="M' + (x - 4) + " 17 L" + (x + 4) + ' 17" stroke-width="1.5"/></g>').join("") },
    { id: "bottes-sept-lieues", slot: "feet", name: "Bottes de sept lieues", price: 100,
      svg: () => '<g class="w-flap" style="transform-origin:-14px -20px"><path d="M-14 -20 Q-40 -40 -42 -16 Q-30 -22 -14 -12 Z" fill="#fff" stroke="#adb5bd" stroke-width="2"/></g>' +
        '<path d="M-20 -26 L8 -26 L10 -4 Q26 -2 27 8 L26 13 L-22 13 Z" fill="#7048e8"/><path d="M-22 7 L27 7 L26 13 L-22 13 Z" fill="#3b2b8f" stroke-width="2"/>' + star(-6, -14, 0.6, "#ffe066", "w-twinkle") + star(14, 0, 0.4, "#ffe066", "w-twinkle", 0.6) },

    /* =========================== DANS LA MAIN =========================== */
    { id: "crayon-geant", slot: "hand", hold: "arm", view: "-26 -96 70 112", name: "Crayon géant", price: 20,
      svg: () => '<g transform="rotate(20)"><rect x="-6" y="-80" width="12" height="76" fill="#ffd43b"/><path d="M-6 -80 L0 -94 L6 -80 Z" fill="#ffe8cc"/><path d="M-2 -90 L0 -94 L2 -90 Z" fill="#2d3250"/><rect x="-6" y="-8" width="12" height="8" fill="#ff8fc7"/><path d="M-6 -12 L6 -12" stroke="#adb5bd" stroke-width="4"/></g>' },
    { id: "ballon-baudruche", slot: "hand", hold: "arm", view: "-40 -150 90 166", name: "Ballon qui flotte", price: 20,
      svg: () => '<path d="M0 0 Q-8 -30 4 -60 Q12 -80 4 -96" fill="none" stroke="#868e96" stroke-width="1.5"/><g class="w-float"><path d="M4 -96 Q-24 -102 -22 -128 Q-18 -148 4 -148 Q26 -148 30 -128 Q32 -102 4 -96 Z" fill="#ff6b6b"/><path d="M-8 -136 Q-6 -142 0 -142" fill="none" stroke="#fff" stroke-width="3"/><path d="M0 -96 L4 -92 L8 -96" fill="#ff6b6b" stroke-width="2"/></g>' },
    { id: "tasse-chocolat", slot: "hand", hold: "arm", view: "-30 -66 60 76", name: "Chocolat chaud", price: 20,
      svg: () => '<path d="M-14 -24 L14 -24 L12 6 L-12 6 Z" fill="#fff"/><path d="M14 -18 Q24 -16 22 -6 Q20 0 13 -2" fill="none" stroke-width="3"/><path d="M-13 -20 L13 -20" stroke="#8d5524" stroke-width="4"/>' +
        [-6, 2, 10].map((x, i) => '<path class="w-rise" style="animation-delay:' + i * 0.5 + 's" d="M' + x + " -30 Q" + (x - 4) + " -38 " + x + " -44 Q" + (x + 4) + " -50 " + x + ' -56" fill="none" stroke="#ced4da" stroke-width="2.5"/>').join("") },
    { id: "sucette-geante", slot: "hand", hold: "arm", view: "-34 -96 70 106", name: "Sucette géante", price: 25,
      svg: () => '<path d="M0 0 L0 -52" stroke="#fff" stroke-width="5"/><g class="w-spin" style="transform-origin:0px -70px;animation-duration:6s"><circle cx="0" cy="-70" r="20" fill="#ff8fc7"/><path d="M0 -70 m-3 0 a3 3 0 1 1 6 0 a7 7 0 1 1 -14 0 a11 11 0 1 1 22 0 a15 15 0 1 1 -30 0" fill="none" stroke="#fff" stroke-width="3"/></g>' },
    { id: "ballon-foot", slot: "hand", hold: "arm", view: "-26 -50 52 56", name: "Ballon de foot", price: 25,
      svg: () => '<circle cx="0" cy="-22" r="18" fill="#fff"/><path d="M0 -30 L7 -25 L4 -17 L-4 -17 L-7 -25 Z" fill="#2d2d3a" stroke-width="1.5"/><path d="M0 -30 L0 -40 M7 -25 L16 -28 M4 -17 L10 -9 M-4 -17 L-10 -9 M-7 -25 L-16 -28" stroke-width="1.5"/>' },
    { id: "barbe-a-papa", slot: "hand", hold: "arm", view: "-34 -92 70 100", name: "Barbe à papa", price: 25,
      svg: () => '<path d="M0 0 L0 -44" stroke="#f1f3f5" stroke-width="5"/><path d="M0 -44 Q-30 -48 -24 -66 Q-30 -86 -8 -86 Q4 -96 16 -84 Q34 -80 26 -62 Q30 -46 0 -44 Z" fill="#ffc9de"/><path d="M-12 -70 Q0 -76 12 -66" fill="none" stroke="#fff" stroke-width="3"/>' },
    { id: "epee-mousse", slot: "hand", hold: "arm", view: "-26 -110 80 122", name: "Épée en mousse", price: 30,
      svg: () => '<g transform="rotate(25)"><rect x="-4" y="-10" width="8" height="18" rx="3" fill="#7048e8"/><rect x="-14" y="-14" width="28" height="6" rx="3" fill="#ffd43b"/><path d="M-6 -14 L-6 -88 L0 -98 L6 -88 L6 -14 Z" fill="#74c0fc"/><path d="M0 -20 L0 -88" stroke="#a5d8ff" stroke-width="2"/></g>' },
    { id: "livre-maths", slot: "hand", hold: "arm", view: "-30 -58 60 66", name: "Livre de maths magique", price: 30,
      svg: () => '<path d="M-22 -40 L0 -34 L22 -40 L22 0 L0 6 L-22 0 Z" fill="#fff"/><path d="M0 -34 L0 6" stroke-width="2"/><text x="-11" y="-14" font-size="10" font-weight="900" text-anchor="middle" fill="#1971c2" stroke="none" font-family="inherit">2+2</text><text x="11" y="-14" font-size="10" font-weight="900" text-anchor="middle" fill="#e64980" stroke="none" font-family="inherit">=4</text>' +
        star(14, -46, 0.45, "#ffd43b", "w-twinkle") + star(-14, -50, 0.35, "#ffd43b", "w-twinkle", 0.5) },
    { id: "bouquet-fleurs", slot: "hand", hold: "arm", view: "-34 -70 68 80", name: "Bouquet de fleurs", price: 30,
      svg: () => '<path d="M-4 0 L-10 -36 M0 0 L0 -42 M4 0 L12 -34" stroke="#2f9e44" stroke-width="3"/>' + flower(-12, -42, "#ff8fc7", 6) + flower(0, -50, "#fff", 6) + flower(14, -40, "#ffa94d", 6) + '<path d="M-10 -6 L10 -6 L6 6 L-6 6 Z" fill="#74c0fc"/>' },
    { id: "parapluie", slot: "hand", hold: "arm", view: "-56 -110 112 120", name: "Parapluie à pois", price: 35,
      svg: () => '<path d="M0 0 L0 -70" stroke-width="3"/><path d="M0 4 Q0 10 -6 10" fill="none" stroke-width="3"/><path d="M-46 -70 Q-40 -104 0 -106 Q40 -104 46 -70 Q38 -78 30 -70 Q22 -78 15 -70 Q8 -78 0 -70 Q-8 -78 -15 -70 Q-22 -78 -30 -70 Q-38 -78 -46 -70 Z" fill="#e64980"/>' +
        [[-26, -86], [0, -94], [24, -84], [-10, -78], [12, -78]].map((p) => '<circle cx="' + p[0] + '" cy="' + p[1] + '" r="3.5" fill="#fff" stroke="none"/>').join("") },
    { id: "drapeau-pirate", slot: "hand", hold: "arm", view: "-14 -104 70 114", name: "Drapeau de pirate", price: 35,
      svg: () => '<path d="M0 0 L0 -96" stroke="#8d5524" stroke-width="4"/><g class="w-swing" style="transform-origin:0px -92px"><path d="M0 -94 Q22 -102 46 -92 L46 -60 Q22 -70 0 -62 Z" fill="#2d2d3a"/><circle cx="22" cy="-80" r="7" fill="#fff" stroke="none"/><path d="M14 -68 L30 -64 M30 -70 L14 -62" stroke="#fff" stroke-width="2.5"/></g>' },
    { id: "lampe-torche", slot: "hand", hold: "arm", view: "-30 -140 90 150", name: "Lampe torche", price: 35,
      svg: () => '<path class="w-pulse" d="M-6 -38 L-34 -136 L52 -136 L6 -38 Z" fill="#fff3bf" fill-opacity=".55" stroke="none"/><rect x="-6" y="-38" width="12" height="40" rx="4" fill="#495057"/><path d="M-9 -44 L9 -44 L6 -36 L-6 -36 Z" fill="#adb5bd"/><circle cx="0" cy="-18" r="2.5" fill="#e03131" stroke="none"/>' },
    { id: "baguette-magique", slot: "hand", hold: "arm", view: "-40 -104 90 112", name: "Baguette magique", price: 55,
      svg: () => '<g transform="rotate(18)"><rect x="-3" y="-66" width="6" height="66" rx="3" fill="#2d2d3a"/><rect x="-3" y="-66" width="6" height="10" fill="#fff" stroke="none"/>' + star(0, -76, 1.4, "#ffd43b", "w-pulse") + "</g>" +
        star(-26, -86, 0.5, "#fff", "w-twinkle") + star(30, -96, 0.5, "#fff", "w-twinkle", 0.4) + star(36, -60, 0.4, "#fff", "w-twinkle", 0.8) },
    { id: "trophee-or", slot: "hand", hold: "arm", view: "-34 -70 68 78", name: "Trophée en or", price: 75,
      svg: () => '<path d="M-18 -58 L18 -58 Q18 -30 0 -26 Q-18 -30 -18 -58 Z" fill="#ffd34d" stroke="#b77d29"/><path d="M-18 -52 Q-30 -52 -26 -40 Q-22 -34 -14 -36 M18 -52 Q30 -52 26 -40 Q22 -34 14 -36" fill="none" stroke="#b77d29" stroke-width="3"/>' +
        '<rect x="-4" y="-26" width="8" height="12" fill="#ffd34d" stroke="#b77d29"/><rect x="-14" y="-14" width="28" height="10" rx="2" fill="#8d5524"/>' + star(0, -44, 0.7, "#fff", "w-twinkle") },

    /* =========================== DANS LE DOS =========================== */
    { id: "sac-a-dos", slot: "back", name: "Sac à dos d'aventurier", price: 25,
      svg: () => '<rect x="-66" y="-38" width="26" height="54" rx="9" fill="#e8590c"/><rect x="40" y="-38" width="26" height="54" rx="9" fill="#e8590c"/><rect x="-62" y="-10" width="18" height="14" rx="4" fill="#ff922b" stroke-width="2"/><rect x="44" y="-10" width="18" height="14" rx="4" fill="#ff922b" stroke-width="2"/><path d="M-40 -32 L40 -32" stroke="#a9743a" stroke-width="5"/>' },
    { id: "carapace-tortue", slot: "back", name: "Carapace de tortue", price: 40,
      svg: () => '<ellipse cx="0" cy="0" rx="64" ry="52" fill="#2f9e44"/><path d="M0 -52 L0 52 M-64 0 L64 0 M-42 -38 L42 38 M42 -38 L-42 38" stroke="#1e6b30" stroke-width="3"/><ellipse cx="0" cy="0" rx="26" ry="20" fill="#51cf66" stroke="#1e6b30" stroke-width="3"/>' },
    { id: "ailes-chauve-souris", slot: "back", name: "Ailes de chauve-souris", price: 40,
      svg: () => '<g class="w-flap" style="transform-origin:-18px -20px"><path d="M-18 -20 Q-70 -80 -110 -40 Q-96 -36 -94 -22 Q-80 -28 -72 -14 Q-56 -22 -48 -6 Q-36 -16 -18 -4 Z" fill="#5f3dc4"/></g>' +
        '<g class="w-flap r" style="transform-origin:18px -20px"><path d="M18 -20 Q70 -80 110 -40 Q96 -36 94 -22 Q80 -28 72 -14 Q56 -22 48 -6 Q36 -16 18 -4 Z" fill="#5f3dc4"/></g>' },
    { id: "cape-vampire", slot: "back", name: "Cape de vampire", price: 45,
      svg: () => '<path d="M-44 -60 L-56 -86 L-30 -64 Z M44 -60 L56 -86 L30 -64 Z" fill="#c92a2a"/><path d="M-42 -58 Q-76 20 -64 56 Q-40 46 -24 58 Q0 46 24 58 Q40 46 64 56 Q76 20 42 -58 Z" fill="#212529"/><path d="M-36 -50 Q-58 10 -50 44 M36 -50 Q58 10 50 44" fill="none" stroke="#c92a2a" stroke-width="5"/>' },
    { id: "hotte-noel", slot: "back", name: "Hotte de cadeaux", price: 50,
      svg: () => '<path d="M14 -40 Q66 -60 70 0 Q72 40 34 44 Q10 30 14 -40 Z" fill="#c92a2a"/><rect x="24" y="-70" width="20" height="20" rx="2" fill="#4dabf7"/><path d="M34 -70 L34 -50 M24 -60 L44 -60" stroke="#ffd43b" stroke-width="3"/><rect x="44" y="-62" width="16" height="16" rx="2" fill="#69db7c"/><path d="M52 -62 L52 -46" stroke="#ff8fc7" stroke-width="3"/>' },
    { id: "ailes-papillon", slot: "back", name: "Ailes de papillon", price: 55,
      svg: () => '<g class="w-flap" style="transform-origin:-16px -14px"><path d="M-16 -14 Q-80 -96 -110 -46 Q-114 -6 -20 -4 Z" fill="#ff922b"/><path d="M-18 0 Q-86 16 -78 56 Q-44 58 -16 8 Z" fill="#ffd43b"/><circle cx="-74" cy="-44" r="10" fill="#fff" stroke-width="2"/><circle cx="-56" cy="30" r="7" fill="#fff" stroke-width="2"/></g>' +
        '<g class="w-flap r" style="transform-origin:16px -14px"><path d="M16 -14 Q80 -96 110 -46 Q114 -6 20 -4 Z" fill="#ff922b"/><path d="M18 0 Q86 16 78 56 Q44 58 16 8 Z" fill="#ffd43b"/><circle cx="74" cy="-44" r="10" fill="#fff" stroke-width="2"/><circle cx="56" cy="30" r="7" fill="#fff" stroke-width="2"/></g>' },
    { id: "bouquet-ballons", slot: "back", name: "Bouquet de ballons", price: 60,
      svg: () => '<path d="M30 -20 Q40 -70 20 -110 M30 -20 Q50 -70 60 -100 M30 -20 Q60 -60 90 -80" fill="none" stroke="#868e96" stroke-width="1.5"/>' +
        [[20, -126, "#ff6b6b", 0], [62, -116, "#4dabf7", 0.5], [94, -94, "#ffd43b", 1]].map((b) => '<g class="w-float" style="animation-delay:' + b[3] + 's"><ellipse cx="' + b[0] + '" cy="' + b[1] + '" rx="16" ry="20" fill="' + b[2] + '"/><path d="M' + (b[0] - 6) + " " + (b[1] - 8) + " q3 -5 8 -5" + '" fill="none" stroke="#fff" stroke-width="2.5"/></g>').join("") },
    { id: "ailes-ange", slot: "back", name: "Ailes d'ange", price: 65,
      svg: () => '<g class="w-flap" style="transform-origin:-16px -20px"><path d="M-16 -20 Q-60 -90 -120 -70 Q-104 -56 -112 -40 Q-90 -40 -96 -20 Q-70 -24 -72 -4 Q-46 -12 -16 0 Z" fill="#fff" stroke="#ced4da"/></g>' +
        '<g class="w-flap r" style="transform-origin:16px -20px"><path d="M16 -20 Q60 -90 120 -70 Q104 -56 112 -40 Q90 -40 96 -20 Q70 -24 72 -4 Q46 -12 16 0 Z" fill="#fff" stroke="#ced4da"/></g>' },
    { id: "jetpack", slot: "back", name: "Jetpack de fusée", price: 90,
      svg: () => '<rect x="-72" y="-44" width="26" height="58" rx="11" fill="#adb5bd"/><rect x="46" y="-44" width="26" height="58" rx="11" fill="#adb5bd"/><path d="M-72 -26 L-46 -26 M46 -26 L72 -26" stroke="#e03131" stroke-width="5"/><path d="M-59 -44 L-59 -56 M59 -44 L59 -56" stroke-width="4"/>' +
        [-59, 59].map((x) => '<path class="w-flicker" d="M' + (x - 9) + " 16 Q" + x + " 60 " + (x + 9) + ' 16 Z" fill="#ffa94d" stroke="#ff6b00" stroke-width="2"/><path class="w-flicker d2" d="M' + (x - 5) + " 16 Q" + x + " 40 " + (x + 5) + ' 16 Z" fill="#ffe066" stroke="none"/>').join("") },
    { id: "ailes-dragon-or", slot: "back", name: "Ailes de dragon dorées", price: 120,
      svg: () => '<g class="w-flap" style="transform-origin:-18px -24px"><path d="M-18 -24 Q-60 -110 -124 -84 L-104 -66 L-116 -46 L-92 -40 L-98 -16 L-70 -16 Q-50 -6 -18 -2 Z" fill="#ffd34d" stroke="#b77d29"/><path d="M-30 -30 L-100 -70 M-36 -18 L-92 -40" stroke="#b77d29" stroke-width="2"/></g>' +
        '<g class="w-flap r" style="transform-origin:18px -24px"><path d="M18 -24 Q60 -110 124 -84 L104 -66 L116 -46 L92 -40 L98 -16 L70 -16 Q50 -6 18 -2 Z" fill="#ffd34d" stroke="#b77d29"/><path d="M30 -30 L100 -70 M36 -18 L92 -40" stroke="#b77d29" stroke-width="2"/></g>' +
        star(-90, -60, 0.6, "#fff", "w-twinkle") + star(84, -70, 0.6, "#fff", "w-twinkle", 0.6) },

    /* =========================== PETITS AMIS =========================== */
    { id: "pet-coccinelle", slot: "pet", name: "Coccinelle", price: 20,
      svg: () => '<g class="w-bob"><circle cx="-9" cy="-10" r="5" fill="#2d2d3a"/><path d="M-6 -2 Q-6 -20 6 -20 Q18 -20 18 -2 Z" fill="#e03131"/><path d="M6 -20 L6 -2" stroke-width="2"/><circle cx="1" cy="-12" r="2" fill="#2d2d3a" stroke="none"/><circle cx="12" cy="-10" r="2" fill="#2d2d3a" stroke="none"/><circle cx="-10" cy="-11" r="1.2" fill="#fff" stroke="none"/></g>' },
    { id: "pet-escargot", slot: "pet", name: "Escargot Turbo", price: 20,
      svg: () => '<g class="w-bob" style="animation-duration:2.6s"><path d="M-20 0 Q-22 -8 -10 -8 L14 -6 Q20 -4 18 0 Z" fill="#ffd8a8"/><path d="M-14 -8 L-18 -20 M-8 -8 L-8 -20" stroke-width="2"/><circle cx="-18" cy="-21" r="2" fill="#2d3250" stroke="none"/><circle cx="-8" cy="-21" r="2" fill="#2d3250" stroke="none"/>' +
        '<circle cx="4" cy="-14" r="11" fill="#e8590c"/><path d="M4 -14 m-2 0 a2 2 0 1 1 4 0 a5 5 0 1 1 -10 0 a8 8 0 1 1 16 0" fill="none" stroke="#ffd8a8" stroke-width="2"/></g>' },
    { id: "pet-poussin", slot: "pet", name: "Poussin", price: 25,
      svg: () => '<g class="w-bob"><ellipse cx="0" cy="-12" rx="13" ry="12" fill="#ffe066"/><circle cx="2" cy="-28" r="9" fill="#ffe066"/>' + eye(5, -30, 1.8) + '<path d="M10 -28 L16 -26 L10 -24 Z" fill="#ff922b" stroke-width="1.5"/><path d="M-4 0 L-6 4 M4 0 L6 4" stroke="#ff922b" stroke-width="2"/><path d="M-12 -14 Q-18 -10 -12 -6" fill="none" stroke-width="2"/></g>' },
    { id: "pet-tortue", slot: "pet", name: "Petite tortue", price: 30,
      svg: () => '<g class="w-bob" style="animation-duration:3s"><circle cx="16" cy="-10" r="6" fill="#8ce99a"/>' + eye(18, -12, 1.6) + '<path d="M-18 -2 Q-18 -24 0 -24 Q18 -24 18 -2 Z" fill="#2f9e44"/><path d="M-10 -20 L-4 -10 L6 -10 L12 -20 M-4 -10 L-8 -2 M6 -10 L10 -2" fill="none" stroke="#1e6b30" stroke-width="2"/><path d="M-14 0 L-16 4 M12 0 L14 4" stroke="#8ce99a" stroke-width="5"/></g>' },
    { id: "pet-hamster", slot: "pet", name: "Hamster", price: 35,
      svg: () => '<g class="w-bob"><ellipse cx="0" cy="-14" rx="17" ry="14" fill="#ffc078"/><ellipse cx="2" cy="-10" rx="10" ry="8" fill="#fff4e6" stroke="none"/><circle cx="-10" cy="-27" r="5" fill="#ffc078"/><circle cx="10" cy="-27" r="5" fill="#ffc078"/>' + eye(-5, -18, 2) + eye(7, -18, 2) +
        '<circle cx="1" cy="-13" r="2" fill="#e64980" stroke="none"/><circle cx="-12" cy="-12" r="3" fill="#ffa8a8" stroke="none" opacity=".7"/><circle cx="14" cy="-12" r="3" fill="#ffa8a8" stroke="none" opacity=".7"/></g>' },
    { id: "pet-chaton", slot: "pet", name: "Chaton", price: 40,
      svg: () => '<path class="w-swing" style="transform-origin:12px -6px" d="M12 -6 Q28 -10 24 -30" fill="none" stroke="#ffa94d" stroke-width="5"/><g class="w-bob"><ellipse cx="0" cy="-10" rx="14" ry="11" fill="#ffa94d"/><circle cx="-2" cy="-26" r="11" fill="#ffa94d"/><path d="M-12 -32 L-10 -42 L-4 -35 Z M8 -32 L6 -42 L0 -35 Z" fill="#ffa94d"/>' +
        eye(-6, -27, 1.8) + eye(2, -27, 1.8) + '<path d="M-4 -22 L-2 -20 L0 -22" fill="none" stroke-width="1.5"/><path d="M-8 -30 L-6 -26 M4 -30 L6 -26" stroke="#e8590c" stroke-width="2"/></g>' },
    { id: "pet-pingouin", slot: "pet", name: "Pingouin", price: 40,
      svg: () => '<g class="w-bob"><ellipse cx="0" cy="-18" rx="13" ry="18" fill="#2d2d3a"/><ellipse cx="0" cy="-14" rx="8" ry="12" fill="#fff" stroke="none"/>' + '<circle cx="-4" cy="-28" r="3" fill="#fff" stroke="none"/><circle cx="4" cy="-28" r="3" fill="#fff" stroke="none"/>' + eye(-4, -28, 1.5) + eye(4, -28, 1.5) +
        '<path d="M-3 -24 L0 -20 L3 -24 Z" fill="#ff922b" stroke-width="1"/><path d="M-6 0 L-8 2 L-2 2 Z M6 0 L8 2 L2 2 Z" fill="#ff922b" stroke-width="1.5"/></g>' },
    { id: "pet-bocal", slot: "pet", name: "Poisson rouge en bocal", price: 45,
      svg: () => '<path d="M-14 -40 L14 -40 Q30 -26 24 -8 Q18 2 0 2 Q-18 2 -24 -8 Q-30 -26 -14 -40 Z" fill="#d0ebff" fill-opacity=".75"/><path d="M-24 -20 Q0 -24 24 -20" fill="none" stroke="#74c0fc" stroke-width="2"/>' +
        '<g class="w-swim"><path d="M-8 -12 Q0 -20 8 -12 Q0 -4 -8 -12 Z M8 -12 L14 -17 L14 -7 Z" fill="#ff922b" stroke-width="1.5"/>' + eye(-3, -13, 1.2) + "</g>" + '<circle class="w-rise" cx="4" cy="-24" r="2" fill="#fff" stroke="#74c0fc" stroke-width="1"/>' },
    { id: "pet-fantome", slot: "pet", name: "Petit fantôme gentil", price: 55,
      svg: () => '<g class="w-float"><path d="M-14 -4 Q-16 -40 0 -40 Q16 -40 14 -4 L9 -9 L4 -3 L0 -9 L-4 -3 L-9 -9 Z" fill="#f8f9fa" fill-opacity=".92"/>' + eye(-5, -26, 2.4) + eye(5, -26, 2.4) +
        '<ellipse cx="0" cy="-18" rx="3" ry="4" fill="#2d3250" stroke="none"/><circle cx="-10" cy="-20" r="2.5" fill="#ffa8a8" stroke="none" opacity=".7"/><circle cx="10" cy="-20" r="2.5" fill="#ffa8a8" stroke="none" opacity=".7"/></g>' },
    { id: "pet-robot", slot: "pet", name: "Mini-robot", price: 60,
      svg: () => '<g class="w-bob"><rect x="-12" y="-20" width="24" height="18" rx="4" fill="#adb5bd"/><rect x="-10" y="-38" width="20" height="16" rx="4" fill="#ced4da"/><rect x="-7" y="-34" width="14" height="8" rx="2" fill="#2d3250" stroke="none"/>' +
        '<circle class="w-blink" cx="-3" cy="-30" r="2" fill="#69db7c" stroke="none"/><circle class="w-blink" style="animation-delay:.4s" cx="3" cy="-30" r="2" fill="#69db7c" stroke="none"/><path d="M0 -38 L0 -45" stroke-width="2"/><circle class="w-blink" cx="0" cy="-47" r="3" fill="#ff6b6b" stroke-width="1.5"/>' +
        '<circle cx="-7" cy="0" r="4" fill="#495057"/><circle cx="7" cy="0" r="4" fill="#495057"/><path d="M-4 -12 L4 -12" stroke="#4dabf7" stroke-width="3"/></g>' },
    { id: "pet-mini-dragon", slot: "pet", name: "Bébé dragon", price: 90,
      svg: () => '<g class="w-bob"><path d="M-14 -16 Q-26 -30 -18 -36 Q-12 -26 -8 -20 Z" fill="#b2f2bb"/><ellipse cx="0" cy="-12" rx="13" ry="11" fill="#63e6be"/><circle cx="6" cy="-28" r="10" fill="#63e6be"/><path d="M0 -36 L2 -42 L6 -37 L9 -43 L11 -36" fill="#ffd43b" stroke-width="1.5"/>' +
        eye(9, -30, 1.8) + '<path d="M-12 -6 Q-26 -2 -24 6" fill="none" stroke="#63e6be" stroke-width="5"/><path class="w-flicker" d="M16 -26 Q26 -30 30 -24 Q24 -22 16 -24 Z" fill="#ffa94d" stroke="#ff6b00" stroke-width="1"/></g>' },
    { id: "pet-mini-licorne", slot: "pet", name: "Mini-licorne", price: 130,
      svg: () => '<g class="w-bob"><ellipse cx="-2" cy="-14" rx="15" ry="10" fill="#fff"/><path d="M-12 -6 L-12 2 M-4 -6 L-4 2 M4 -6 L4 2 M10 -8 L10 2" stroke-width="3"/><path d="M8 -18 Q12 -34 20 -36 Q26 -32 22 -24 Q16 -20 12 -14 Z" fill="#fff"/>' +
        '<path d="M18 -36 L22 -50 L23 -35 Z" fill="#ffd43b" stroke-width="1.5"/>' + eye(19, -30, 1.6) + '<path class="w-hue" d="M10 -34 Q2 -30 4 -20 Q-2 -26 -4 -16 M-16 -16 Q-26 -14 -24 -2" fill="none" stroke="#ff8fc7" stroke-width="4"/></g>' +
        star(-20, -38, 0.45, "#fff", "w-twinkle") + star(26, -50, 0.4, "#fff", "w-twinkle", 0.5) },

    /* =========================== EFFETS MAGIQUES =========================== */
    { id: "aura-paillettes", slot: "aura", name: "Paillettes", price: 30,
      svg: () => RING.map((p, i) => star(p[0], p[1], 0.7, ["#ffd43b", "#fff", "#ff8fc7"][i % 3], "w-twinkle", (i * 0.37) % 2)).join("") },
    { id: "aura-feuilles", slot: "aura", name: "Feuilles d'automne", price: 35,
      svg: () => scatter([[-100, -120], [-40, -130], [30, -125], [90, -110], [-70, -100], [60, -105]], (i) => leaf(["#ff922b", "#e8590c", "#ffd43b", "#c92a2a"][i % 4]), "w-fall", 5) },
    { id: "aura-coeurs", slot: "aura", name: "Pluie de cœurs", price: 35,
      svg: () => scatter([[-100, 80], [-60, 110], [70, 100], [110, 70], [-20, 120], [30, 115]], (i) => heartP(0, 0, 0.9, ["#ff6fa8", "#ff8787", "#f783ac"][i % 3]), "w-rise", 3.5) },
    { id: "aura-bulles", slot: "aura", name: "Bulles de savon", price: 35,
      svg: () => scatter([[-110, 90], [-70, 120], [80, 110], [115, 80], [-30, 125], [40, 120], [0, 100]], (i) => '<circle r="' + (6 + (i % 3) * 3) + '" fill="#e7f5ff" fill-opacity=".5" stroke="#74c0fc" stroke-width="1.5"/><path d="M-3 -3 q2 -2 4 -2" stroke="#fff" stroke-width="2" fill="none"/>', "w-rise", 4) },
    { id: "aura-notes", slot: "aura", name: "Notes de musique", price: 40,
      svg: () => scatter([[-100, 40], [100, 30], [-80, 100], [90, 100], [-110, -30], [110, -40]], (i) => note(["#7048e8", "#1c7ed6", "#e64980"][i % 3]), "w-rise", 3) },
    { id: "aura-flocons", slot: "aura", name: "Flocons de neige", price: 40,
      svg: () => scatter([[-110, -120], [-60, -130], [0, -135], [60, -128], [110, -118], [-90, -100], [90, -105]], () => flake, "w-fall", 4.5) },
    { id: "aura-confettis", slot: "aura", name: "Pluie de confettis", price: 45,
      svg: () => scatter(Array.from({ length: 10 }, (_, i) => [-120 + i * 26, -130 - (i % 3) * 8]), (i) => '<rect x="-3" y="-5" width="6" height="10" rx="1" fill="' + CONF[i % CONF.length] + '" stroke="none" transform="rotate(' + i * 37 + ')"/>', "w-fall", 3.5) },
    { id: "aura-lucioles", slot: "aura", name: "Lucioles", price: 50,
      svg: () => RING.map((p, i) => '<circle class="w-glow" style="animation-delay:' + ((i * 0.53) % 3).toFixed(2) + 's" cx="' + p[0] * 0.95 + '" cy="' + p[1] * 0.9 + '" r="4" fill="#ffe066" stroke="none"/>').join("") },
    { id: "aura-eclairs", slot: "aura", name: "Éclairs d'énergie", price: 55,
      svg: () => [[-115, -40], [110, -60], [-95, 70], [105, 60]].map((p, i) => '<g class="w-zap" style="animation-delay:' + i * 0.35 + 's" transform="translate(' + p[0] + " " + p[1] + ') scale(1.6)">' + bolt() + "</g>").join("") },
    { id: "aura-arc-en-ciel", slot: "aura", name: "Arc-en-ciel", price: 70,
      behind: () => '<g class="w-pulse" opacity=".85">' + ["#ff6b6b", "#ffa94d", "#ffd43b", "#69db7c", "#4dabf7", "#9775fa"].map((c, i) => '<path d="M' + (-140 + i * 9) + " 120 A" + (140 - i * 9) + " " + (140 - i * 9) + " 0 0 1 " + (140 - i * 9) + ' 120" fill="none" stroke="' + c + '" stroke-width="9"/>').join("") + "</g>",
      svg: () => '<g transform="translate(-128 118)"><circle r="14" fill="#fff" stroke="none"/><circle cx="12" cy="4" r="11" fill="#fff" stroke="none"/></g><g transform="translate(128 118)"><circle r="14" fill="#fff" stroke="none"/><circle cx="-12" cy="4" r="11" fill="#fff" stroke="none"/></g>' },
    { id: "aura-halo-or", slot: "aura", name: "Halo doré", price: 80,
      behind: () => '<circle class="w-pulse" r="125" fill="#ffe066" fill-opacity=".35" stroke="none"/><circle class="w-pulse d2" r="100" fill="#fff3bf" fill-opacity=".5" stroke="none"/>',
      svg: () => RING.slice(0, 6).map((p, i) => star(p[0], p[1], 0.55, "#ffd43b", "w-twinkle", i * 0.3)).join("") },
    { id: "aura-etoiles-filantes", slot: "aura", name: "Étoiles filantes", price: 120,
      behind: () => '<circle r="128" fill="#3b2b8f" fill-opacity=".18" stroke="none"/>',
      svg: () => scatter([[-120, -110], [-40, -130], [40, -125], [-100, -60]], () => '<path d="M0 0 L-40 -16" stroke="#fff3bf" stroke-width="3" stroke-linecap="round" opacity=".8"/>' + star(0, 0, 0.9, "#ffe066"), "w-shoot", 2.6) +
        RING.map((p, i) => star(p[0], p[1], 0.4, "#fff", "w-twinkle", (i * 0.29) % 2)).join("") }
  ]);
})();
