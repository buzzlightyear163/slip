// Writes assets/world.svg: the violet guilloche world from the pfp, banner and video, as the hero backdrop.
//   node tools/world-svg.js
const fs = require("fs"), path = require("path");
const src = fs.readFileSync(path.join(__dirname, "graphics.js"), "utf8");
const Art = require("../assets/art.js");
eval(src.slice(src.indexOf("const st ="), src.indexOf("/* ---------- profile picture")).replace(/const /g, "var "));
const W = 1600, H = 1000;
const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}" preserveAspectRatio="xMidYMid slice">${world(W, H, "h")}</svg>`;
fs.writeFileSync(path.join(__dirname, "../assets/world.svg"), svg.replace(/\s+/g, " "));
console.log("world.svg", Math.round(svg.length / 1024) + " KB");
