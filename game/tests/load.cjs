// Loads the browser simulation files into Node (they attach to globalThis.FT).
const path = require("path");
const root = path.join(__dirname, "..", "docs", "js");
for (const f of ["util.js", "anim-core.js", "campus.js", "moves.js", "sim.js", "fighter.js", "bot.js", "carry.js"]) {
  try { require(path.join(root, f)); } catch (e) { if (e.code !== "MODULE_NOT_FOUND") throw e; }
}
module.exports = globalThis.FT;
