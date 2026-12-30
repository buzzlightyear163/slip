// Draws the part of the link card that is the same on every slip (glow + engraved card) once, into
// api/_lib/card-base.png, so /api/card only has to draw the coin, the amount and the name. Run after changing the card look:
//   node tools/card-base.js
const fs = require("fs"), path = require("path");
const { Resvg } = require("@resvg/resvg-js");
const card = require("../api/_lib/card-svg.js");
const svg = card.ogSvg({ state: "ok", num: "", sym: "" }, "base");
const png = new Resvg(svg, { fitTo: { mode: "width", value: 1200 }, font: { fontFiles: card.fontFiles(), loadSystemFonts: false, defaultFontFamily: "Inter" } }).render().asPng();
fs.writeFileSync(path.join(__dirname, "../api/_lib/card-base.png"), png);
console.log("card-base.png", Math.round(png.length / 1024) + " KB");
