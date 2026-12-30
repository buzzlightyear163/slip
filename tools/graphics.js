// SLIP graphics (run from the repo folder: node tools/graphics.js), drawn in code from the same shapes as the site: profile picture (the slip card), X banner (3000x1200),
// launch image, link-card for the home page, favicon. Run: node tools/graphics.js
const fs = require("fs"), path = require("path");
const { Resvg } = require("@resvg/resvg-js");
const Art = require("../assets/art.js");
const card = require("../api/_lib/card-svg.js");
const OUT = path.resolve(__dirname, "../grafik/out"); fs.mkdirSync(OUT, { recursive: true });
const DEEP = "#1E1388", INK = "#06060C";
const render = (svg, w, file) => { const png = new Resvg(svg, { fitTo: { mode: "width", value: w }, font: { fontFiles: card.fontFiles(), loadSystemFonts: false, defaultFontFamily: "Inter" } }).render().asPng(); fs.writeFileSync(path.join(OUT, file), png); return png; };
const white = s => s.replace(/currentColor/g, "#fff");
const st = (o, c, a = 1) => `<stop offset="${o}" stop-color="${c}" stop-opacity="${a}"/>`;
const rg = (id, cx, cy, rx, ry, stops) => `<radialGradient id="${id}" gradientUnits="userSpaceOnUse" cx="0" cy="0" r="1" gradientTransform="translate(${cx} ${cy}) scale(${rx} ${ry})">${stops}</radialGradient>`;

/* the glossy violet world as a plain square, no tickets in it (they would fight with the mark) */
const world = (W, H, idp) => `<defs>
<linearGradient id="${idp}g5" gradientUnits="userSpaceOnUse" x1="${W * .2}" y1="0" x2="${W * .8}" y2="${H}">${st(0, "#4434DF")}${st(.46, "#5632E8")}${st(1, "#300FBC")}</linearGradient>
${rg(idp + "g1", W * .84, H * .16, W * .46, H * .42, st(0, "#CEA0FF", .8) + st(.74, "#CEA0FF", 0))}
${rg(idp + "g2", W * .5, H * .3, W * .6, H * .44, st(0, "#9A7CFF") + st(.46, "#7A55F7") + st(.84, "#603CF0", 0))}
${rg(idp + "g3", 0, H, W * .8, H * .66, st(0, "#060076", .96) + st(.74, "#060076", 0))}
${rg(idp + "g4", W, H, W * .6, H * .5, st(0, "#220CBC", .8) + st(.76, "#220CBC", 0))}
<linearGradient id="${idp}gf" x1="0" y1="0" x2="0" y2="1">${st(0, "#fff")}${st(.5, "#fff")}${st(.85, "#fff", .15)}${st(1, "#fff", 0)}</linearGradient>
<mask id="${idp}gm" maskUnits="userSpaceOnUse" x="0" y="0" width="${W}" height="${H}"><rect width="${W}" height="${H}" fill="url(#${idp}gf)"/></mask>
</defs>
<rect width="${W}" height="${H}" fill="url(#${idp}g5)"/><rect width="${W}" height="${H}" fill="url(#${idp}g4)"/><rect width="${W}" height="${H}" fill="url(#${idp}g3)"/><rect width="${W}" height="${H}" fill="url(#${idp}g2)"/><rect width="${W}" height="${H}" fill="url(#${idp}g1)"/>
<g mask="url(#${idp}gm)"><svg width="${W}" height="${H}" viewBox="0 0 1000 680" preserveAspectRatio="xMidYMid slice"><g fill="none" stroke="#fff" stroke-width=".95" opacity=".9">${Art.guilInner()}</g></svg></g>`;

/* ---------- profile picture: only the mark, centred ---------- */
const mark = (cx, cy, w, fill) => { const h = w * .8; return `<svg x="${cx - w / 2}" y="${cy - h / 2}" width="${w}" height="${h}" viewBox="0 0 60 48">${Art.markInner().replace(/currentColor/g, fill)}</svg>`; };
/* the profile picture Liam picked: the slip card from the site, straight, on the violet world (pfp-kort-A) */
const solPng = new Resvg(`<svg xmlns="http://www.w3.org/2000/svg" width="152" height="152" viewBox="0 0 152 152"><defs><linearGradient id="sg" x1="40" y1="112" x2="112" y2="40" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="#9945FF"/><stop offset=".55" stop-color="#5C9BEB"/><stop offset="1" stop-color="#14F195"/></linearGradient></defs><rect width="152" height="152" fill="#101018"/><g fill="url(#sg)"><path d="M50 46h62l-10 11H40z"/><path d="M40 71h62l10 11H50z"/><path d="M50 96h62l-10 11H40z"/></g></svg>`).render().asPng();
const pfpCard = { state: "ok", num: "2.50", sym: "SOL", name: "Solana", usd: "", iconData: "data:image/png;base64," + Buffer.from(solPng).toString("base64") };
const pfp = `<svg xmlns="http://www.w3.org/2000/svg" width="1000" height="1000" viewBox="0 0 1000 1000">${world(1000, 1000, "a")}
<defs>${rg("dk", 500, 560, 620, 560, st(0, "#0A0466", .05) + st(1, "#0A0466", .55))}
<filter id="sh1" filterUnits="userSpaceOnUse" x="-600" y="-600" width="2200" height="2000"><feGaussianBlur stdDeviation="42"/></filter>
<filter id="sh2" filterUnits="userSpaceOnUse" x="-600" y="-600" width="2200" height="2000"><feGaussianBlur stdDeviation="12"/></filter>
<filter id="gl" filterUnits="userSpaceOnUse" x="-600" y="-600" width="2200" height="2000"><feGaussianBlur stdDeviation="60"/></filter></defs>
<rect width="1000" height="1000" fill="url(#dk)"/>
<g transform="translate(500 488) scale(.74) translate(-500 -340)">
<rect x="-30" y="-30" width="1060" height="740" rx="90" fill="#B9A6FF" fill-opacity=".32" filter="url(#gl)"/>
<rect x="40" y="120" width="920" height="620" rx="60" fill="#03012E" fill-opacity=".85" filter="url(#sh1)"/>
<rect x="10" y="26" width="980" height="664" rx="64" fill="#06024A" fill-opacity=".35" filter="url(#sh2)"/>
${card.cardGroup(pfpCard, "p1")}</g></svg>`;
render(pfp, 1000, "pfp.png");

/* ---------- a card placed anywhere (scale s, rotation r around its centre) with the site's glow ---------- */
let uid = 0;
const placed = (d, cx, cy, s, rot) => { const id = "k" + (++uid), tf = `translate(${cx} ${cy}) rotate(${rot}) scale(${s}) translate(-500 -340)`;
  return `<g transform="${tf}">
<rect x="36" y="110" width="928" height="600" rx="44" fill="#7456FF" fill-opacity=".5" filter="url(#glow1)"/>
<rect x="14" y="40" width="972" height="650" rx="60" fill="#180A78" fill-opacity=".42" filter="url(#glow2)"/>${card.cardGroup(d, id)}</g>`; };
const glowDefs = `<filter id="glow1" filterUnits="userSpaceOnUse" x="-400" y="-400" width="1800" height="1500"><feGaussianBlur stdDeviation="46"/></filter><filter id="glow2" filterUnits="userSpaceOnUse" x="-400" y="-400" width="1800" height="1500"><feGaussianBlur stdDeviation="22"/></filter>`;
const T = (x, y, size, weight, fill, text, ls = 0, extra = "") => `<text x="${x}" y="${y}" font-family="Inter" font-weight="${weight}" font-size="${size}" letter-spacing="${ls}" fill="${fill}" ${extra}>${text}</text>`;

/* ---------- X banner 3000 x 1200 (Liam's pick: the chat). No card and no mark, because the pfp is the card.
   The bottom-left stays empty because X puts the profile picture there ---------- */
const esc = s => String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
const W = (t, size, w, ls = 0) => card.width(t, size, w, ls / size);
const TB = (x, y, size, w, fill, t, ls = 0, ex = "") => `<text x="${x}" y="${y}" font-family="Inter" font-weight="${w}" font-size="${size}" letter-spacing="${ls}" fill="${fill}" ${ex}>${esc(t)}</text>`;
// rounded rect with its own radius per corner: tl tr br bl
const rr = (x, y, w, h, [a, b, c, d]) => `M${x + a} ${y}H${x + w - b}Q${x + w} ${y} ${x + w} ${y + b}V${y + h - c}Q${x + w} ${y + h} ${x + w - c} ${y + h}H${x + d}Q${x} ${y + h} ${x} ${y + h - d}V${y + a}Q${x} ${y} ${x + a} ${y}Z`;
const INKB = "#0B0820";
const fx = `<filter id="sd" filterUnits="userSpaceOnUse" x="-500" y="-500" width="4000" height="2200"><feGaussianBlur stdDeviation="26"/></filter>
<filter id="sd2" filterUnits="userSpaceOnUse" x="-500" y="-500" width="4000" height="2200"><feGaussianBlur stdDeviation="8"/></filter>
<linearGradient id="gl" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff" stop-opacity=".24"/><stop offset="1" stop-color="#fff" stop-opacity=".12"/></linearGradient>`;
const shadow = (d, op = .45, dy = 22) => `<path d="${d}" transform="translate(0 ${dy})" fill="#05013A" fill-opacity="${op}" filter="url(#sd)"/>`;

const headB = () => `${TB(210, 330, 200, 800, "#fff", "Slip anyone", -9)}${TB(210, 545, 200, 800, "#fff", "a bag.", -9)}
${TB(216, 668, 54, 500, "#fff", "Send any Solana coin in a link. No wallet address needed.", -.8, 'fill-opacity=".78"')}`;
function chat() {
  let g = "";
  const L = 1730, R = 2810, fs_ = 50;
  const inB = (y, text, name) => { const w = W(text, fs_, 500, -.6) + 88, h = 118, d = rr(L, y, w, h, [44, 44, 44, 12]);
    return (name ? TB(L + 8, y - 22, 34, 600, "#fff", name, -.3, 'fill-opacity=".62"') : "") + shadow(d, .28, 14) + `<path d="${d}" fill="url(#gl)" stroke="#fff" stroke-opacity=".34" stroke-width="2"/>` + TB(L + 44, y + 75, fs_, 500, "#fff", text, -.6); };
  g += inB(214, "Can you send me some BONK?", "Kai");
  g += inB(350, "I don't even have a wallet yet");
  // your slip link
  const ow = 980, oh = 218, ox = R - ow, oy = 512, od = rr(ox, oy, ow, oh, [50, 50, 12, 50]);
  g += shadow(od, .5, 24) + `<path d="${od}" fill="#fff"/>`;
  g += `<defs><linearGradient id="tile" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#6A4BFF"/><stop offset="1" stop-color="#2A12B8"/></linearGradient></defs>`;
  g += `<rect x="${ox + 34}" y="${oy + 34}" width="150" height="150" rx="36" fill="url(#tile)"/><svg x="${ox + 67}" y="${oy + 67}" width="84" height="84" viewBox="0 0 24 24">${Art.linkInner().replace(/currentColor/g, "#fff")}</svg>`;
  g += TB(ox + 220, oy + 96, 54, 700, INKB, "A slip for you", -1.4);
  g += TB(ox + 220, oy + 154, 40, 500, "#5E5E6E", "12,000,000 BONK · Open to claim", -.5);
  g += TB(R - 8, oy + oh + 44, 32, 500, "#fff", "You", -.3, 'text-anchor="end" fill-opacity=".62"');
  // it landed
  const tt = "12,000,000 BONK claimed into a new wallet", tw = W(tt, 40, 600, -.4) + 140, tx = R - tw, ty = 808;
  g += shadow(rr(tx, ty, tw, 92, [46, 46, 46, 46]), .3, 12) + `<rect x="${tx}" y="${ty}" width="${tw}" height="92" rx="46" fill="#E8F7F0"/><circle cx="${tx + 56}" cy="${ty + 46}" r="22" fill="#0E8A5F"/><path d="M${tx + 45} ${ty + 47}l8 8 15-16" fill="none" stroke="#fff" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"/>` + TB(tx + 96, ty + 60, 40, 600, "#0E8A5F", tt, -.4);
  g += inB(940, "Wait, that's it? No address?");
  return g;
}

const banner = `<svg xmlns="http://www.w3.org/2000/svg" width="3000" height="1200" viewBox="0 0 3000 1200">${world(3000, 1200, "w")}
<defs>${fx}${rg("vg", 2300, 560, 1300, 900, st(0, "#0A0466", 0) + st(1, "#0A0466", .45))}</defs><rect width="3000" height="1200" fill="url(#vg)"/>
<defs>${rg("lift", 2270, 590, 900, 560, st(0, "#C4B2FF", .38) + st(1, "#C4B2FF", 0))}</defs><rect width="3000" height="1200" fill="url(#lift)"/>
${headB()}${chat()}</svg>`;
render(banner, 3000, "banner.png");

/* ---------- launch image 1600 x 900: says Live ---------- */
const launch = `<svg xmlns="http://www.w3.org/2000/svg" width="1600" height="900" viewBox="0 0 1600 900"><defs>${glowDefs}${rg("lw1", 1180, 450, 800, 640, st(0, "#E4DCFF") + st(1, "#fff"))}</defs>
<rect width="1600" height="900" fill="#fff"/><rect width="1600" height="900" fill="url(#lw1)"/>
<svg x="96" y="86" width="80" height="64" viewBox="0 0 60 48">${Art.markInner().replace(/currentColor/g, DEEP)}</svg>${T(188, 138, 64, 800, INK, "slip", -3.2)}
${T(96, 396, 124, 800, INK, "Slip anyone", -6.2)}${T(96, 520, 124, 800, INK, "a bag.", -6.2)}
${T(100, 596, 44, 500, "#5E5E6E", "Send any Solana coin in a link.", -.8)}${T(100, 650, 44, 500, "#5E5E6E", "No wallet address needed.", -.8)}
<g transform="translate(96 740)"><rect width="190" height="76" rx="38" fill="#E8F7F0"/><circle cx="44" cy="38" r="11" fill="#0E8A5F"/><circle cx="44" cy="38" r="19" fill="#0E8A5F" fill-opacity=".18"/>${T(72, 51, 38, 700, "#0E8A5F", "Live", -.6)}</g>
${placed({ state: "ok", num: "2.50", sym: "SOL", name: "Solana", usd: "" }, 1220, 470, .66, -4)}
</svg>`;
render(launch, 1600, "launch.png");

/* ---------- link card for the home page (what X shows for the site itself) ---------- */
const og = `<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="630" viewBox="0 0 1200 630"><defs>${glowDefs}${rg("ow1", 900, 330, 640, 520, st(0, "#E4DCFF") + st(1, "#fff"))}</defs>
<rect width="1200" height="630" fill="#fff"/><rect width="1200" height="630" fill="url(#ow1)"/>
${T(70, 282, 100, 800, INK, "Slip anyone", -5)}${T(70, 386, 100, 800, INK, "a bag.", -5)}${T(74, 452, 34, 500, "#5E5E6E", "Send any Solana coin in a link.", -.6)}
${placed({ state: "ok", num: "2.50", sym: "SOL", name: "Solana", usd: "" }, 880, 318, .52, -4)}
</svg>`;
render(og, 1200, "og.png");

/* ---------- favicon: the mark on deep indigo ---------- */
const fav = `<svg xmlns="http://www.w3.org/2000/svg" width="256" height="256" viewBox="0 0 256 256"><defs>${rg("f1", 128, 96, 220, 220, st(0, "#3A28D8") + st(.7, "#1E1388") + st(1, "#150C66"))}</defs><rect width="256" height="256" rx="58" fill="url(#f1)"/>${mark(128, 128, 170, "#fff")}</svg>`;
render(fav, 256, "fav.png");
console.log("done", fs.readdirSync(OUT));
fs.copyFileSync(path.join(OUT, "og.png"), path.resolve(__dirname, "../og.png"));
fs.copyFileSync(path.join(OUT, "fav.png"), path.resolve(__dirname, "../fav.png"));
