/* =====================================================================
   GARDE-ROBE — catalogue de la boutique et habillage des compagnons.
   - SLOTS     : les emplacements (un objet par emplacement).
   - ITEMS     : les objets à acheter (prix en pièces 🪙).
   - RARITIES  : les niveaux d'objets (Commun, Rare, Légendaire), selon le prix.
   - ANCHORS   : où poser chaque emplacement sur chaque compagnon
                 (coordonnées du dessin 300 × 280).
   - REWARDS   : pièces gagnées en réussissant une épreuve.
   Pour ajouter un objet : une ligne dans ITEMS, avec son dessin en SVG
   autour de l'origine (0, 0) du point d'accroche.
   ===================================================================== */
window.Wardrobe = (function () {
  const REWARDS = { firstTime: [10, 20, 30], replay: 5 };   // Facile, Moyen, Expert ; puis rejouer

  const SLOTS = [
    { id: "head", label: "Chapeaux", icon: "🎩" },
    { id: "face", label: "Lunettes", icon: "👓" },
    { id: "ears", label: "Oreilles", icon: "💎" },
    { id: "neck", label: "Cou", icon: "🏅" },
    { id: "body", label: "Tenues", icon: "👕" },
    { id: "feet", label: "Chaussures", icon: "👟" },
    { id: "hand", label: "Dans la main", icon: "🎾" },
    { id: "back", label: "Dos", icon: "🦸" },
    { id: "pet", label: "Petits amis", icon: "🐾" },
    { id: "aura", label: "Effets magiques", icon: "✨" }
  ];

  // Niveaux d'objets : ils se voient sur les cartes de la boutique.
  const RARITIES = [
    { id: "commun", label: "Commun", min: 0 },
    { id: "rare", label: "Rare ★", min: 35 },
    { id: "legendaire", label: "Légendaire ★★", min: 60 },
    { id: "mythique", label: "Mythique ★★★", min: 100 }
  ];
  const rarityOf = (it) => RARITIES.filter((r) => it.price >= r.min).pop();

  /* Points d'accroche par compagnon :
     head [x, y] bas du chapeau · face [x, y, demi-écart des yeux, taille du verre] · ears [[x, y], [x, y]]
     neck [x, y] · body [x, y, largeur] · feet [[x, y], [x, y], taille] · hand [x, y] patte droite · back [x, y] */
  const ANCHORS = {
    flammeche: { head: [150, 72], face: [150, 120, 31, 20], ears: [[88, 156], [214, 158]], neck: [150, 182], body: [148, 202, 0.95], feet: [[113, 244], [184, 244], 1], hand: [204, 206], back: [150, 205], pet: [256, 268, 1.35], aura: [150, 150] },
    chouette: { head: [150, 70], face: [150, 122, 28, 22], ears: [[90, 142], [210, 142]], neck: [150, 184], body: [150, 204, 1], feet: [[133, 252], [167, 252], 0.7], hand: [200, 208], back: [150, 205], pet: [256, 268, 1.35], aura: [150, 150] },
    loutre: { head: [150, 74], face: [150, 114, 28, 17], ears: [[100, 103], [200, 103]], neck: [150, 178], body: [150, 204, 1], feet: [[116, 246], [184, 246], 1], hand: [204, 208], back: [150, 205], pet: [256, 268, 1.35], aura: [150, 150] },
    renard: { head: [150, 74], face: [150, 116, 26, 16], ears: [[97, 100], [203, 100]], neck: [150, 184], body: [150, 204, 1], feet: [[116, 246], [184, 246], 1], hand: [204, 208], back: [150, 205], pet: [256, 268, 1.35], aura: [150, 150] }
  };

  /* ---------- petits outils de dessin ---------- */
  const glasses = (lens) => (a) => {
    const dx = a[2], r = a[3];
    return lens(-dx, r) + lens(dx, r) +
      '<path d="M' + (-dx + r) + ' -2 Q0 -10 ' + (dx - r) + ' -2" fill="none" stroke-width="4"/>' +
      '<path d="M' + (-dx - r) + ' -4 l-14 -4 M' + (dx + r) + ' -4 l14 -4" fill="none" stroke-width="4"/>';
  };
  const heart = (x, r) => '<path transform="translate(' + x + ' 0) scale(' + (r / 12).toFixed(2) + ')" d="M0 10 C-17 -1 -13 -16 0 -8 C13 -16 17 -1 0 10 Z" fill="#ff6fa8" fill-opacity=".9" stroke-width="3"/>';
  const star = (x, y, s, fill) => '<path transform="translate(' + x + " " + y + ") scale(" + s + ')" d="M0 -8 l2.4 5 5.6 .8-4 3.9 1 5.5-5-2.6-5 2.6 1-5.5-4-3.9 5.6-.8z" fill="' + (fill || "#ffd34d") + '" stroke="#b77d29" stroke-width="1.5"/>';
  const medal = (ribbon, disc, rim, inner) =>
    '<path d="M-14 -6 L-2 24 L4 24 L-6 -6 Z" fill="' + ribbon[0] + '" stroke-width="2"/><path d="M14 -6 L2 24 L-4 24 L6 -6 Z" fill="' + ribbon[1] + '" stroke-width="2"/>' +
    '<circle cx="0" cy="34" r="14" fill="' + disc + '" stroke="' + rim + '" stroke-width="3"/><circle cx="0" cy="34" r="9" fill="none" stroke="' + rim + '" stroke-opacity=".5" stroke-width="2"/>' + inner;
  const num = (n, color) => '<text x="0" y="39.5" font-size="14" font-weight="900" text-anchor="middle" fill="' + color + '" stroke="none" font-family="inherit">' + n + "</text>";
  const ball = (x, y, r) => '<circle cx="' + x + '" cy="' + y + '" r="' + r + '" fill="#e2f04a" stroke-width="2"/><path d="M' + (x - r + 2) + " " + (y - 2) + " Q" + x + " " + (y + r / 2) + " " + (x + r - 2) + " " + (y - 2) + '" fill="none" stroke="#fff" stroke-width="2"/>';
  const shoeBase = (top, sole, extra) => '<path d="M-26 5 Q-28 -12 -8 -13 Q14 -14 26 -2 Q30 8 22 12 L-22 12 Q-28 10 -26 5 Z" fill="' + top + '"/><path d="M-26 7 L27 7 L24 13 L-24 13 Q-27 11 -26 7 Z" fill="' + sole + '" stroke-width="2"/>' + (extra || "");
  const BODY = "M-40 -48 Q-58 -6 -50 22 Q-46 34 -30 36 L30 36 Q46 34 50 22 Q58 -6 40 -48 Q0 -38 -40 -48 Z";

  const ITEMS = [
    /* ---- chapeaux ---- */
    { id: "noeud-rose", slot: "head", name: "Grand nœud rose", price: 15,
      svg: () => '<path d="M0 -10 L-32 -28 L-30 8 Z M0 -10 L32 -28 L30 8 Z" fill="#ff7fb2"/><circle cx="0" cy="-10" r="8" fill="#ff4f92"/>' },
    { id: "chapeau-fete", slot: "head", name: "Chapeau de fête", price: 20,
      svg: () => '<path d="M-24 2 L2 -62 L26 2 Z" fill="#ff9f43"/><path d="M-15 -20 L19 -20 M-9 -36 L13 -36" stroke="#fff" stroke-width="5"/><circle cx="2" cy="-64" r="7" fill="#ff4f92"/><path d="M-30 2 Q2 10 32 2" fill="none" stroke="#4d96ff" stroke-width="5"/>' },
    { id: "casquette", slot: "head", name: "Casquette rouge", price: 20,
      svg: () => '<path d="M-38 2 Q-38 -38 0 -40 Q38 -38 38 2 Z" fill="#e74c3c"/><path d="M14 0 Q52 -4 68 6 Q44 14 12 6 Z" fill="#c0392b"/><circle cx="0" cy="-40" r="5" fill="#c0392b"/>' },
    { id: "bonnet", slot: "head", name: "Bonnet à pompon", price: 25,
      svg: () => '<path d="M-40 2 Q-40 -46 0 -48 Q40 -46 40 2 Z" fill="#4d96ff"/><path d="M-20 -40 L-20 0 M0 -46 L0 0 M20 -40 L20 0" stroke="#7fb3ff" stroke-width="5"/><rect x="-43" y="-8" width="86" height="15" rx="7" fill="#2f6fd1"/><circle cx="0" cy="-52" r="11" fill="#fff"/>' },
    { id: "toque", slot: "head", name: "Toque de chef", price: 30,
      svg: () => '<rect x="-30" y="-20" width="60" height="22" rx="4" fill="#fff"/><path d="M-30 -18 Q-52 -34 -36 -52 Q-26 -70 -6 -60 Q6 -78 24 -62 Q46 -64 42 -42 Q54 -28 30 -18 Z" fill="#fff"/><path d="M-14 -20 L-14 0 M0 -20 L0 0 M14 -20 L14 0" stroke="#d9dee8" stroke-width="2"/>' },
    { id: "casquette-helice", slot: "head", name: "Casquette à hélice", price: 35,
      svg: () => '<path d="M-38 2 Q-38 -38 0 -40 Q38 -38 38 2 Z" fill="#ffd23f"/><path d="M-38 2 Q-38 -38 0 -40 L0 2 Z" fill="#4d96ff"/><path d="M-14 0 Q-52 -4 -66 6 Q-42 14 -12 6 Z" fill="#e74c3c"/><path d="M0 -40 L0 -52" stroke-width="4"/>' +
        '<g class="propeller"><path d="M0 -54 Q-16 -62 -30 -54 Q-16 -48 0 -54 Q16 -60 30 -54 Q16 -48 0 -54 Z" fill="#e74c3c"/><circle cx="0" cy="-54" r="4" fill="#2d3250"/></g>' },
    { id: "haut-de-forme", slot: "head", name: "Chapeau haut-de-forme", price: 40,
      svg: () => '<rect x="-27" y="-58" width="54" height="56" rx="6" fill="#2d2d3a"/><rect x="-27" y="-20" width="54" height="10" fill="#e74c3c"/><rect x="-42" y="-6" width="84" height="11" rx="5" fill="#2d2d3a"/>' },
    { id: "chapeau-magicien", slot: "head", name: "Chapeau de magicien", price: 55,
      svg: () => '<path d="M-28 -2 L6 -84 L30 -2 Z" fill="#6c4bc2"/><path d="M-48 2 Q0 -14 48 2 Q0 16 -48 2 Z" fill="#5b3fa0"/>' + star(4, -42, 1) + '<circle cx="-8" cy="-22" r="3" fill="#ffd34d" stroke="none"/><circle cx="16" cy="-16" r="2.5" fill="#ffd34d" stroke="none"/>' },
    { id: "casque-pasteque", slot: "head", name: "Casque pastèque", price: 60,
      svg: () => '<path d="M-44 4 Q-44 -52 0 -54 Q44 -52 44 4 Z" fill="#3fa34d"/><path d="M-30 -36 Q-26 -14 -30 2 M-10 -50 Q-6 -24 -10 2 M10 -50 Q14 -24 10 2 M30 -36 Q34 -14 30 2" fill="none" stroke="#1f6b2c" stroke-width="4"/>' +
        '<path d="M-46 4 L46 4 Q44 14 0 14 Q-44 14 -46 4 Z" fill="#ff5c6c"/><path d="M-22 8 l2 3 M0 9 l2 3 M22 8 l2 3" stroke="#2d2d3a" stroke-width="3"/>' },
    { id: "couronne", slot: "head", name: "Couronne royale", price: 80,
      svg: () => '<path d="M-36 2 L-40 -38 L-18 -18 L0 -46 L18 -18 L40 -38 L36 2 Z" fill="#ffd34d" stroke="#b77d29"/><circle cx="0" cy="-14" r="6" fill="#e74c3c" stroke-width="2"/><circle cx="-22" cy="-9" r="4.5" fill="#4d96ff" stroke-width="2"/><circle cx="22" cy="-9" r="4.5" fill="#2ecc71" stroke-width="2"/>' },

    /* ---- lunettes ---- */
    { id: "lunettes-rondes", slot: "face", name: "Lunettes rondes", price: 20,
      svg: glasses((x, r) => '<circle cx="' + x + '" cy="0" r="' + r + '" fill="#fff" fill-opacity=".25" stroke-width="4"/>') },
    { id: "lunettes-soleil", slot: "face", name: "Lunettes de soleil", price: 30,
      svg: glasses((x, r) => '<circle cx="' + x + '" cy="0" r="' + r + '" fill="#1d1d2b" fill-opacity=".9" stroke-width="4"/><path d="M' + (x - r / 2) + " " + (-r / 3) + " l" + (r / 2.5) + " " + (-r / 4) + '" stroke="#fff" stroke-width="3"/>') },
    { id: "lunettes-coeur", slot: "face", name: "Lunettes cœur", price: 35, svg: glasses(heart) },
    { id: "masque-plongee", slot: "face", name: "Masque de plongée", price: 45,
      svg: (a) => '<rect x="' + (-a[2] - a[3] - 4) + '" y="' + (-a[3] - 2) + '" width="' + (2 * (a[2] + a[3] + 4)) + '" height="' + (2 * a[3] + 4) + '" rx="' + (a[3] * 0.9).toFixed(1) + '" fill="#bfeaff" fill-opacity=".55" stroke="#ff7a29" stroke-width="5"/>' +
        '<path d="M' + (a[2] + a[3] + 4) + " 0 L" + (a[2] + a[3] + 16) + " -2 L" + (a[2] + a[3] + 16) + ' -58" fill="none" stroke="#ff7a29" stroke-width="6"/><circle cx="' + (a[2] + a[3] + 16) + '" cy="-60" r="5" fill="#2d3250"/>' },

    /* ---- boucles d'oreilles (une par oreille) ---- */
    { id: "perles", slot: "ears", name: "Boucles perles", price: 15,
      svg: () => '<path d="M0 0 L0 6" stroke-width="2"/><circle cx="0" cy="11" r="5.5" fill="#fffaf0" stroke="#c9b8a8" stroke-width="2"/>' },
    { id: "anneaux", slot: "ears", name: "Anneaux dorés", price: 25,
      svg: () => '<circle cx="0" cy="10" r="9" fill="none" stroke="#b77d29" stroke-width="6"/><circle cx="0" cy="10" r="9" fill="none" stroke="#ffd34d" stroke-width="3"/>' },
    { id: "cerises", slot: "ears", name: "Boucles cerises", price: 30,
      svg: () => '<path d="M0 0 Q-2 8 -6 15 M0 0 Q4 8 7 14" fill="none" stroke="#4a8a3a" stroke-width="2.5"/><circle cx="-6" cy="19" r="5.5" fill="#e63950" stroke-width="2"/><circle cx="7" cy="18" r="5.5" fill="#e63950" stroke-width="2"/>' },
    { id: "etoiles", slot: "ears", name: "Boucles étoiles", price: 45,
      svg: () => '<path d="M0 0 L0 5" stroke-width="2"/>' + star(0, 14, 1.15) },

    /* ---- autour du cou : nœuds, écharpes et médailles ---- */
    { id: "noeud-papillon", slot: "neck", name: "Nœud papillon", price: 15,
      svg: () => '<path d="M0 0 L-26 -13 L-26 13 Z M0 0 L26 -13 L26 13 Z" fill="#e74c3c"/><circle cx="0" cy="0" r="7" fill="#c0392b"/>' },
    { id: "echarpe", slot: "neck", name: "Écharpe rayée", price: 25,
      svg: () => '<path d="M-48 -10 Q0 14 48 -10 L50 6 Q0 32 -50 6 Z" fill="#2ecc71"/><path d="M-22 12 L-30 50 L-12 50 L-6 16 Z" fill="#2ecc71"/><path d="M-26 32 L-11 32 M-28 42 L-12 42 M-30 -2 Q0 16 30 -2" stroke="#fff" stroke-width="4" fill="none"/>' },
    { id: "collier", slot: "neck", name: "Collier de perles", price: 35,
      svg: () => [-4, -3, -2, -1, 0, 1, 2, 3, 4].map((i) => '<circle cx="' + i * 10 + '" cy="' + (12 - i * i * 0.9).toFixed(1) + '" r="5.5" fill="#fffaf0" stroke="#c9b8a8" stroke-width="2"/>').join("") +
        '<circle cx="0" cy="22" r="7" fill="#ff8fc7" stroke="#c9568f" stroke-width="2"/>' },
    { id: "medaille-argent", slot: "neck", name: "Médaille d'argent", price: 35,
      svg: () => medal(["#4d96ff", "#e74c3c"], "#dfe4ea", "#8d99a6", num(2, "#5f6b78")) },
    { id: "medaille-padel", slot: "neck", name: "Médaille du padel", price: 45,
      svg: () => medal(["#2ecc71", "#ffd23f"], "#ffd34d", "#b77d29",
        '<g transform="translate(0 34) rotate(-25)"><ellipse cx="0" cy="-3" rx="5.5" ry="7" fill="#4d96ff" stroke-width="1.5"/><path d="M0 4 L0 10" stroke-width="2.5"/></g>') },
    { id: "medaille-or", slot: "neck", name: "Médaille d'or", price: 60,
      svg: () => medal(["#4d96ff", "#e74c3c"], "#ffd34d", "#b77d29", num(1, "#8a5a00")) },

    /* ---- tenues (sur le corps) ---- */
    { id: "salopette", slot: "body", name: "Salopette en jean", price: 35,
      svg: () => '<path d="M-26 -26 L26 -26 L28 0 L50 4 Q54 26 44 36 L-44 36 Q-54 26 -50 4 L-28 0 Z" fill="#4a7fc1"/><path d="M-26 -26 L-36 -48 M26 -26 L36 -48" stroke="#4a7fc1" stroke-width="8"/>' +
        '<circle cx="-20" cy="-20" r="3.5" fill="#ffd23f" stroke-width="1.5"/><circle cx="20" cy="-20" r="3.5" fill="#ffd23f" stroke-width="1.5"/><rect x="-12" y="-12" width="24" height="16" rx="3" fill="#5b90d4" stroke-width="2"/><path d="M0 12 L0 36" stroke-width="2"/>' },
    { id: "robe-pois", slot: "body", name: "Robe à pois", price: 40,
      svg: () => '<path d="M-36 -48 Q0 -38 36 -48 L44 -10 Q66 28 58 38 L-58 38 Q-66 28 -44 -10 Z" fill="#ff7fb2"/><path d="M-44 -10 Q0 0 44 -10" fill="none" stroke="#ff4f92" stroke-width="4"/>' +
        [[-22, -28], [10, -32], [-30, 10], [0, 8], [30, 6], [-14, 26], [18, 26], [42, 24], [-44, 26]].map((p) => '<circle cx="' + p[0] + '" cy="' + p[1] + '" r="4" fill="#fff" stroke="none"/>').join("") },
    { id: "tenue-padel", slot: "body", name: "Tenue de padel", price: 45,
      svg: () => '<path d="M-40 -48 Q-56 -10 -52 10 L52 10 Q56 -10 40 -48 Q0 -38 -40 -48 Z" fill="#fff"/><path d="M-14 -44 L0 -28 L14 -44" fill="none" stroke="#2f6fd1" stroke-width="4"/><path d="M-50 -6 L50 -6" stroke="#2ecc71" stroke-width="6"/>' +
        '<path d="M-52 10 L52 10 Q54 30 46 36 L6 36 L0 24 L-6 36 L-46 36 Q-54 30 -52 10 Z" fill="#2f6fd1"/><text x="0" y="4" font-size="16" font-weight="900" text-anchor="middle" fill="#2f6fd1" stroke="none" font-family="inherit">7</text>' },
    { id: "combinaison-surf", slot: "body", name: "Combinaison de surf", price: 60,
      svg: () => '<path d="' + BODY + '" fill="#263248"/><path d="M-50 -2 Q-44 20 -40 34 M50 -2 Q44 20 40 34" fill="none" stroke="#3ad1e0" stroke-width="7"/>' +
        '<path d="M-34 -44 Q-40 -20 -30 -4 M34 -44 Q40 -20 30 -4" fill="none" stroke="#ff7a29" stroke-width="5"/><path d="M0 -40 L0 20" stroke="#9aa6bd" stroke-width="2.5" stroke-dasharray="3 3"/>' },

    /* ---- chaussures (une par pied ; dessinées pour le pied droit) ---- */
    { id: "bottes-pluie", slot: "feet", name: "Bottes de pluie", price: 25,
      svg: () => '<path d="M-20 -22 L8 -22 L10 -4 Q26 -2 27 8 L26 13 L-22 13 Z" fill="#ffd23f"/><path d="M-22 7 L27 7 L26 13 L-22 13 Z" fill="#c99a12" stroke-width="2"/><path d="M-20 -16 L8 -16" stroke="#fff" stroke-opacity=".6" stroke-width="3"/>' },
    { id: "chaussures-ville", slot: "feet", name: "Chaussures de ville", price: 30,
      svg: () => shoeBase("#7a4a2a", "#3b2416", '<path d="M-6 -11 L0 -3 M2 -12 L7 -4" stroke="#e8d3b8" stroke-width="2"/><path d="M10 -7 Q17 -6 21 -1" fill="none" stroke="#fff" stroke-opacity=".5" stroke-width="3"/>') },
    { id: "palmes", slot: "feet", name: "Palmes de plongée", price: 30,
      svg: () => '<path d="M-18 -8 Q0 -14 8 -8 L40 -16 Q52 2 42 22 L8 13 Q-12 15 -18 6 Z" fill="#2ecc71"/><path d="M14 -6 L36 -8 M14 4 L38 8" stroke="#1e9a52" stroke-width="2.5"/>' },
    { id: "chaussures-padel", slot: "feet", name: "Chaussures de padel", price: 35,
      svg: () => shoeBase("#fff", "#2f6fd1", '<path d="M-10 -9 L2 2 M0 -11 L12 0" stroke="#4d96ff" stroke-width="3"/><path d="M-26 7 L27 7" stroke="#ffd23f" stroke-width="2"/>') },
    { id: "talons", slot: "feet", name: "Chaussures à talons", price: 40,
      svg: () => '<path d="M-20 10 L-24 26 L-17 26 L-12 10 Z" fill="#b5223a"/><path d="M-24 4 Q-24 -12 -4 -12 Q16 -12 26 0 Q28 9 19 10 L-22 10 Z" fill="#e63950"/><path d="M-6 -4 Q6 -9 16 -3" fill="none" stroke="#fff" stroke-opacity=".5" stroke-width="3"/>' + star(4, -9, 0.6) },

    /* ---- dans la main ---- */
    { id: "glace", slot: "hand", hold: "arm", view: "-24 -56 48 76", name: "Glace à la fraise", price: 20,
      svg: () => '<path d="M-10 -12 L10 -12 L0 14 Z" fill="#e8b56a"/><path d="M-6 -6 L4 -6 M-3 2 L3 2" stroke="#b9853d" stroke-width="2"/><circle cx="0" cy="-20" r="11" fill="#ff9ec4"/><circle cx="2" cy="-34" r="9" fill="#fff3d6"/><circle cx="4" cy="-46" r="4" fill="#e63950"/>' },
    { id: "boite-balles", slot: "hand", hold: "arm", view: "-26 -54 52 70", name: "Boîte de balles", price: 25,
      svg: () => '<rect x="-12" y="-42" width="24" height="50" rx="6" fill="#e8f4ff" fill-opacity=".9"/>' + ball(0, -30, 9) + ball(0, -13, 9) +
        '<rect x="-13" y="-48" width="26" height="9" rx="3" fill="#2d2d3a"/><rect x="-12" y="-6" width="24" height="12" fill="#2f6fd1" fill-opacity=".85" stroke="none"/><path d="M-12 -42 L-12 8" stroke-opacity=".5"/>' },
    { id: "raquette-padel", slot: "hand", hold: "arm", view: "-24 -82 96 96", name: "Raquette de padel", price: 50,
      svg: () => '<g transform="rotate(38)"><path d="M-4 8 L4 8 L4 -22 L-4 -22 Z" fill="#2d2d3a"/><path d="M-4 -2 L4 -2 M-4 3 L4 3" stroke="#ffd23f" stroke-width="2"/>' +
        '<path d="M-22 -44 Q-24 -82 0 -84 Q24 -82 22 -44 Q20 -24 0 -22 Q-20 -24 -22 -44 Z" fill="#4d96ff"/><path d="M-16 -46 Q-17 -74 0 -76 Q17 -74 16 -46" fill="none" stroke="#ffd23f" stroke-width="3"/>' +
        [[-8, -66], [0, -66], [8, -66], [-11, -56], [-3, -56], [5, -56], [12, -56], [-8, -46], [0, -46], [8, -46], [-4, -36], [4, -36]].map((p) => '<circle cx="' + p[0] + '" cy="' + p[1] + '" r="2.2" fill="#1f4f9c" stroke="none"/>').join("") + "</g>" },
    { id: "planche-surf", slot: "hand", hold: "side", view: "-30 -98 92 164", name: "Planche de surf", price: 70,
      // Portée sous le bras : dessinée derrière la patte, le long du corps.
      svg: () => '<path d="M16 -92 Q38 -64 38 -12 Q38 32 16 50 Q-6 32 -6 -12 Q-6 -64 16 -92 Z" fill="#ff9f43"/><path d="M16 -88 L16 46" stroke="#fff" stroke-width="4"/>' +
        '<path d="M2 -40 Q16 -46 30 -40 L30 -30 Q16 -36 2 -30 Z" fill="#4d96ff" stroke="none"/><path d="M10 44 L16 60 L22 44" fill="#2d3250"/>' },

    /* ---- dans le dos ---- */
    { id: "cape-rouge", slot: "back", name: "Cape de héros", price: 40,
      svg: () => '<path d="M-42 -46 Q-74 20 -62 52 Q0 66 62 52 Q74 20 42 -46 Z" fill="#e74c3c"/>' },
    { id: "cape-etoilee", slot: "back", name: "Cape étoilée", price: 60,
      svg: () => '<path d="M-42 -46 Q-74 20 -62 52 Q0 66 62 52 Q74 20 42 -46 Z" fill="#30407f"/>' +
        [[-52, 20], [52, 14], [-46, 44], [48, 42], [-56, -2], [56, -8]].map((p) => star(p[0], p[1], 0.75)).join("") },
    { id: "ailes-fee", slot: "back", name: "Ailes de fée", price: 70,
      svg: () => '<path d="M-20 -30 Q-96 -96 -112 -20 Q-108 14 -24 -6 Z M20 -30 Q96 -96 112 -20 Q108 14 24 -6 Z" fill="#bfe9ff" fill-opacity=".85" stroke="#7cc3e8"/>' +
        '<path d="M-22 0 Q-80 20 -84 50 Q-50 52 -20 12 Z M22 0 Q80 20 84 50 Q50 52 20 12 Z" fill="#e3c6ff" fill-opacity=".85" stroke="#b58ee0"/>' }
  ];
  const byId = Object.fromEntries(ITEMS.map((it) => [it.id, it]));

  /* Dessin d'un objet placé sur son point d'accroche */
  function render(it, a, drawFn) {
    const g = (x, y, extra, inner) => '<g transform="translate(' + x + " " + y + ")" + (extra || "") + '">' + inner + "</g>";
    let inner;
    if (it.slot === "ears") inner = g(a[0][0], a[0][1], "", it.svg()) + g(a[1][0], a[1][1], "", it.svg());
    else if (it.slot === "feet") inner = g(a[0][0], a[0][1], " scale(" + -a[2] + " " + a[2] + ")", it.svg()) + g(a[1][0], a[1][1], " scale(" + a[2] + ")", it.svg());
    else if (it.slot === "body") inner = g(a[0], a[1], " scale(" + a[2] + " 1)", it.svg());
    else if (it.slot === "pet") inner = g(a[0], a[1], " scale(" + (a[2] || 1) + ")", it.svg(a));
    else inner = g(a[0], a[1], "", (drawFn || it.svg)(a));
    return '<g class="outfit outfit-' + it.slot + " item-" + it.id + '" stroke="#2d3250" stroke-width="3" stroke-linejoin="round" stroke-linecap="round">' + inner + "</g>";
  }

  /* Habille un SVG de compagnon. outfit = { head: idObjet, face: …, ears: …, … } */
  function dress(svg, companion, outfit) {
    if (!outfit) return svg;
    const anchors = ANCHORS[companion] || ANCHORS.flammeche;
    const item = (slot) => { const it = byId[outfit[slot]]; return it && it.slot === slot ? it : null; };
    const piece = (slot) => { const it = item(slot); return it ? render(it, anchors[slot]) : ""; };
    const back = piece("back");
    if (back) svg = svg.replace(/(<g class="dragon-body"[^>]*>)/, "$1" + back);
    // tenue puis chaussures : par-dessus le corps et les pieds, sous les bras et la tête
    const torso = piece("body") + piece("feet");
    if (torso) svg = svg.replace('<path class="dragon-arm arm-left"', torso + '<path class="dragon-arm arm-left"');
    const held = item("hand");
    if (held) {
      const arm = (svg.match(/<path class="dragon-arm arm-right"[^>]*\/>/) || [])[0];
      if (arm) {
        const drawn = render(held, anchors.hand);
        // Tenu dans la patte : il bouge avec le bras. Sous le bras (planche) : il reste le long du corps.
        svg = svg.replace(arm, held.hold === "side" ? drawn + arm
          : '<g class="dragon-arm arm-right">' + drawn + arm.replace('class="dragon-arm arm-right"', 'class="arm-shape"') + "</g>");
      }
    }
    const neck = piece("neck");
    if (neck) svg = svg.replace('<g class="dragon-head">', neck + '<g class="dragon-head">');
    const head = piece("face") + piece("ears") + piece("head");
    if (head) svg = svg.replace("<!--outfit-head-->", head);
    // effets magiques : une partie derrière le compagnon (arc-en-ciel, halo), une partie devant (paillettes…)
    const aura = item("aura");
    const atEnd = (s, extra) => s.replace(/<\/svg>\s*$/, extra + "</svg>");
    if (aura) {
      if (aura.behind) svg = svg.replace(/(<svg[^>]*>)/, "$1" + render(aura, anchors.aura, aura.behind));
      svg = atEnd(svg, render(aura, anchors.aura));
    }
    // petit ami : à côté du pied droit, il vit sa vie
    const pet = piece("pet");
    if (pet) svg = atEnd(svg, pet);
    return svg;
  }

  /* Petite icône d'un objet, seul, pour la boutique */
  const VIEW = { head: "-75 -95 150 115", face: "-70 -68 140 90", ears: "-42 -6 84 40", neck: "-65 -28 130 90", body: "-72 -58 144 102", feet: "-64 -30 128 62", hand: "-46 -98 100 162", back: "-125 -100 250 170", pet: "-34 -60 68 66", aura: "-135 -135 270 270" };
  const ICON_ANCHOR = { head: [0, 0], face: [0, 0, 30, 18], ears: [[-20, 0], [20, 0]], neck: [0, 0], body: [0, 0, 1], feet: [[-30, 0], [30, 0], 0.95], hand: [0, 0], back: [0, 0], pet: [0, 0], aura: [0, 0] };
  function icon(id) {
    const it = byId[id];
    return '<svg class="item-icon" viewBox="' + (it.view || VIEW[it.slot]) + '" aria-hidden="true">' + (it.slot === "aura" ? '<circle r="70" fill="#eef3ff" stroke="none"/><circle r="30" fill="#dbe4ff" stroke="none"/>' : "") + (it.behind ? render(it, ICON_ANCHOR[it.slot], it.behind) : "") + render(it, ICON_ANCHOR[it.slot]) + "</svg>";
  }

  // D'autres fichiers ajoutent leurs objets (js/wardrobe-items.js)
  function add(list) { list.forEach((it) => { if (!byId[it.id]) { ITEMS.push(it); byId[it.id] = it; } }); }

  /* Promos du jour : 3 objets à -40 %, les mêmes pour toute la journée (tirés d'après la date). */
  const DEAL_OFF = 0.4;
  function deals(day) {
    const d = day || new Date().toISOString().slice(0, 10);
    let h = 0;
    for (const ch of d) h = (h * 31 + ch.charCodeAt(0)) % 1000003;
    const pool = ITEMS.filter((it) => it.price >= 20).sort((x, y) => (x.id < y.id ? -1 : 1));
    const out = [];
    for (let i = 0; out.length < 3 && i < 50; i++) { h = (h * 1103515245 + 12345) % 2147483648; const it = pool[h % pool.length]; if (!out.includes(it.id)) out.push(it.id); }
    return out;
  }
  const isDeal = (it) => deals().includes(it.id);
  const priceOf = (it) => (isDeal(it) ? Math.round(it.price * (1 - DEAL_OFF)) : it.price);

  return { REWARDS, SLOTS, ITEMS, RARITIES, ANCHORS, byId, rarityOf, dress, icon, add, deals, isDeal, priceOf, DEAL_OFF };
})();
