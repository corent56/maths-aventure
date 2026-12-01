const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");
const assert = require("node:assert/strict");
const root = path.resolve(__dirname, "..");
const sandbox = { window: { addEventListener() {} } };
vm.createContext(sandbox);
for (const file of ["config.js", "exercises.js", "adventure.js", "flame-modes.js"]) vm.runInContext(fs.readFileSync(path.join(root, "js", file), "utf8"), sandbox);
const A = sandbox.window.FlameAdventure;
const keys = new Set();
let count = 0;
for (const [mode, banks] of Object.entries(A.modeBanks)) banks.forEach((bank, tier) => {
  assert.equal(bank.length, 24);
  for (const ex of bank) {
    assert.ok(Number.isInteger(ex.answer) && ex.answer >= 0);
    assert.ok(!keys.has(ex.key)); keys.add(ex.key);
    // Vérifie l'égalité affichée indépendamment des calculs du générateur.
    const evaluate = (text) => vm.runInNewContext(text.replace(/−/g, "-").replace(/×/g, "*").replace(/÷/g, "/"));
    const sides = ex.prompt.replace("?", String(ex.answer)).split("=");
    assert.equal(evaluate(sides[0]), evaluate(sides[1]), ex.prompt);
    for (const [, equation] of ex.steps) if (/^[\d\s+−×÷?=]+$/.test(equation) && !equation.includes("?")) {
      const [left, right] = equation.split("=");
      assert.equal(evaluate(left), evaluate(right), equation);
    }
    if (mode === "cpplus") assert.ok(ex.terms.every((n) => n <= [20, 50, 100][tier]) && ex.answer <= [20, 50, 100][tier]);
    else assert.ok(ex.terms.every((n) => n <= 999) && ex.answer <= 999);
    assert.ok(ex.hint && ex.steps.length);
    count++;
  }
  for (let i = 0; i < 24; i++) {
    const ex = sandbox.window.EXERCISE_TYPES.flameChallenge({ schoolMode: mode, bankTier: tier, questionIndex: i });
    assert.ok(bank.indexOf(bank.find((item) => item.key === ex.key)) % 3 === i % 3);
  }
});
assert.equal(count, 144);
console.log("OK 144 questions CP++/CE2 : réponses, étapes, bornes, identifiants et alternance des exercices.");

const config = sandbox.window.GAME_CONFIG;
const generate = sandbox.window.EXERCISE_TYPES.flameChallenge;
const expectedKinds = {
  cpplus: [["addition"], ["subtraction"], ["complement"]],
  ce2: [["addition", "subtraction"], ["multiplication"], ["division"]]
};
for (const { id, mode, levels } of config.flameModes) {
  assert.equal(levels.length, 4);
  assert.equal(levels[0].id, id + "-calculs");
  assert.equal(new Set(levels.map((level) => level.id)).size, levels.length);
  levels.slice(1).forEach((level, index) => {
    assert.equal(level.tiers.length, 3);
    level.tiers.forEach(({ params, goal }, tier) => {
      for (let questionIndex = 0; questionIndex < goal; questionIndex++) {
        const ex = generate({ ...params, questionIndex });
        const kinds = expectedKinds[mode][index];
        const kind = mode === "ce2" && index === 0 && tier === 2 ? "subtraction" : kinds[questionIndex % kinds.length];
        assert.equal(ex.kind, kind);
        assert.equal(ex.schoolMode, mode);
        assert.ok(keys.has(ex.audioKey));
        if (mode === "ce2" && tier === 2 && index > 0) {
          assert.ok(ex.terms[index === 1 ? 0 : 1] >= 6);
        }
      }
    });
  });
}
console.log("OK 6 nouvelles étapes : difficultés, thèmes et réutilisation des questions enregistrées.");
