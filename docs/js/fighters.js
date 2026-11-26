(function (global) {
  "use strict";
  const names = {
    lotte: {
      name: "Lotte Arendt", short: "Lotte", role: "Setup", ability: "Time Stop",
      color: "#f6cf79", shade: "#233e6b", speed: 0.97,
      detail: "Stop the other fighters for one second. Move and attack to leave up to three clock seals. They arm in sequence when time resumes.",
      moves: {}
    },
    ines: {
      name: "Inés Vega", short: "Inés", role: "Rushdown", ability: "Veil Step",
      color: "#e5a5d7", shade: "#663450", speed: 1.12,
      detail: "Tap to blink behind a nearby rival. Hold a direction to blink that way. Cancel a connected strike into a blink and attack from the other side.",
      moves: {
        jab: { recovery: 6, box: [4,-23,18,12] },
        aerial: { startup: 3, recovery: 8, box: [-2,-24,24,18] },
        smash: { startup: 8, recovery: 17, damage: 12, box: [2,-28,27,25] },
        downLight: { startup: 3, recovery: 7, box: [1,-10,22,10] }
      }
    }
  };
  const moves = global.FT_RULES.moves;
  for (const fighter of Object.values(names)) {
    fighter.moves = Object.fromEntries(Object.entries(moves).map(([k,m])=>[k, {...m, ...fighter.moves[k]}]));
  }
  const tempo = { wind: 7, stop: 60, watchCharge: 390, thawGuard: 75,
    maxMarks: 3, arm: 12, beat: 9, markLife: 136, radius: 20,
    blinkRange: 78, blinkTravel: 57, crossGap: 17, blinkStock: 2, blinkCharge: 156, blinkLock: 14 };
  global.FTFighters = { names, tempo, valid: id => Object.hasOwn(names, id),
    defaultFor: slot => slot % 2 ? "ines" : "lotte" };
  if (typeof module !== "undefined") module.exports = global.FTFighters;
})(globalThis);
