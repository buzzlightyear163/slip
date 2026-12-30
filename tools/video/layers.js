// Draws every layer of the SLIP launch video once (PNG with transparency). video.py animates them.
const fs = require("fs"), path = require("path");
const SITE = "/home/claude/slip/site";
const { Resvg } = require(SITE + "/node_modules/@resvg/resvg-js");
const card = require(SITE + "/api/_lib/card-svg.js");
const Art = require(SITE + "/assets/art.js");
const OUT = "/home/claude/slip/video/layers"; fs.mkdirSync(OUT, { recursive: true });
const src = fs.readFileSync(SITE + "/tools/graphics.js", "utf8");
eval(src.slice(src.indexOf("const st ="), src.indexOf("/* ---------- profile picture")).replace(/const /g, "var "));
const png = (svg, file) => { const b = new Resvg(svg, { font: { fontFiles: card.fontFiles(), loadSystemFonts: false, defaultFontFamily: "Inter" } }).render().asPng(); fs.writeFileSync(path.join(OUT, file), b); };
const esc = s => String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
const W = (t, size, w, ls = 0) => card.width(t, size, w, ls / size);
const T = (x, y, size, w, fill, t, ls = 0, ex = "") => `<text x="${x}" y="${y}" font-family="Inter" font-weight="${w}" font-size="${size}" letter-spacing="${ls}" fill="${fill}" ${ex}>${esc(t)}</text>`;
const svg = (w, h, body) => `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}">${body}</svg>`;
const INK = "#0B0820", GREY = "#5E5E6E", VIO = "#4B2FE0";
const meta = {};

/* backgrounds */
png(svg(1920, 1080, `<defs>${rg("lw", 1300, 380, 1300, 900, st(0, "#E4DCFF") + st(1, "#fff"))}</defs><rect width="1920" height="1080" fill="#fff"/><rect width="1920" height="1080" fill="url(#lw)"/>`), "bg_light.png");
png(svg(1920, 1080, `${world(1920, 1080, "w")}<defs>${rg("vg", 960, 560, 1100, 700, st(0, "#0A0466", 0) + st(1, "#0A0466", .5))}</defs><rect width="1920" height="1080" fill="url(#vg)"/>`), "bg_violet.png");

/* hook */
png(svg(1920, 1080, T(960, 500, 112, 800, INK, "Sending someone a bag?", -5, 'text-anchor="middle"')), "hook1.png");
png(svg(1920, 1080, T(960, 636, 112, 800, VIO, "Skip the wallet address.", -5, 'text-anchor="middle"')), "hook2.png");

/* step labels, centred at y 112 */
const step = (n, text, file) => { const tw = W(text, 42, 600, -.8), w = 64 + 22 + tw, x = 960 - w / 2;
  png(svg(1920, 1080, `<circle cx="${x + 32}" cy="112" r="32" fill="${VIO}"/>${T(x + 32, 127, 38, 700, "#fff", n, 0, 'text-anchor="middle"')}${T(x + 86, 127, 42, 600, INK, text, -.8)}`), file); };
step("1", "Put any coin in a link", "step1.png");
step("2", "Send it anywhere", "step2.png");
step("3", "They open it. Done.", "step3.png");

/* the card: base with glow once, the changing text per frame. Canvas 1300 x 1000 units, card at (150, 120), scale .9 */
const S = .9, CW = 1300 * S, CH = 1000 * S;
const solPng = new Resvg(`<svg xmlns="http://www.w3.org/2000/svg" width="152" height="152" viewBox="0 0 152 152"><defs><linearGradient id="sg" x1="40" y1="112" x2="112" y2="40" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="#9945FF"/><stop offset=".55" stop-color="#5C9BEB"/><stop offset="1" stop-color="#14F195"/></linearGradient></defs><rect width="152" height="152" fill="#101018"/><g fill="url(#sg)"><path d="M50 46h62l-10 11H40z"/><path d="M40 71h62l10 11H50z"/><path d="M50 96h62l-10 11H40z"/></g></svg>`).render().asPng();
const icon = "data:image/png;base64," + Buffer.from(solPng).toString("base64");
const cardSvg = (d, part, glow) => svg(CW, CH, `<defs><filter id="g1" filterUnits="userSpaceOnUse" x="-400" y="-400" width="2200" height="1800"><feGaussianBlur stdDeviation="40"/></filter><filter id="g2" filterUnits="userSpaceOnUse" x="-400" y="-400" width="2200" height="1800"><feGaussianBlur stdDeviation="14"/></filter></defs>
<g transform="scale(${S}) translate(150 120)">${glow ? `<rect x="36" y="100" width="928" height="608" rx="44" fill="#7456FF" fill-opacity=".6" filter="url(#g1)"/><rect x="12" y="30" width="976" height="656" rx="60" fill="#180A78" fill-opacity=".45" filter="url(#g2)"/>` : ""}${card.cardGroup(d, "v" + Math.random().toString(36).slice(2, 7), part)}</g>`);
png(cardSvg({ state: "ok", num: "", sym: "" }, "base", true), "card_base.png");
const ease = t => 1 - Math.pow(1 - t, 3);
const N = 32, counts = [];
for (let i = 0; i < N; i++) counts.push((2.5 * ease(i / (N - 1))).toFixed(2));
[...new Set(counts)].forEach(v => png(cardSvg({ state: "ok", num: v, sym: "SOL", name: "Solana", usd: "", iconData: icon }, "dyn", false), `card_dyn_${v}.png`));
meta.counts = counts; meta.card = { w: CW, h: CH, cardX: 150 * S, cardY: 120 * S, cardW: 1000 * S, cardH: 680 * S };

/* button under the card, centred at (960, 960) */
const pill = (label, check, file) => { const tw = W(label, 40, 600, -.4), w = tw + 170, x = 960 - w / 2, y = 916;
  const ic = check ? `<circle cx="${x + 62}" cy="${y + 44}" r="22" fill="#fff"/><path d="M${x + 51} ${y + 45}l8 8 15-16" fill="none" stroke="${VIO}" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"/>`
    : `<svg x="${x + 40}" y="${y + 22}" width="44" height="44" viewBox="0 0 24 24">${Art.linkInner().replace(/currentColor/g, "#fff")}</svg>`;
  png(svg(1920, 1080, `<defs><filter id="ps" x="-30%" y="-80%" width="160%" height="260%"><feGaussianBlur stdDeviation="14"/></filter></defs><rect x="${x + 10}" y="${y + 18}" width="${w - 20}" height="88" rx="44" fill="#1E1388" fill-opacity=".35" filter="url(#ps)"/><rect x="${x}" y="${y}" width="${w}" height="88" rx="44" fill="${check ? "#2A12B8" : VIO}"/>${ic}${T(x + 108, y + 58, 40, 600, "#fff", label, -.4)}`), file); };
pill("Copy link", false, "pill_copy.png");
pill("Link copied", true, "pill_copied.png");

/* chat items: each its own sprite with 40 px room for the shadow; meta gives size */
const PAD = 40, sh = `<defs><filter id="bs" x="-20%" y="-40%" width="140%" height="190%"><feGaussianBlur stdDeviation="16"/></filter></defs>`;
const rr = (x, y, w, h, [a, b, c, d]) => `M${x + a} ${y}H${x + w - b}Q${x + w} ${y} ${x + w} ${y + b}V${y + h - c}Q${x + w} ${y + h} ${x + w - c} ${y + h}H${x + d}Q${x} ${y + h} ${x} ${y + h - d}V${y + a}Q${x} ${y} ${x + a} ${y}Z`;
const item = (name, w, h, body) => { png(svg(w + PAD * 2, h + PAD * 2, sh + `<g transform="translate(${PAD} ${PAD})">${body}</g>`), name + ".png"); meta[name] = { w, h, pad: PAD }; };
const FS = 44;
const inB = (name, text) => { const w = W(text, FS, 500, -.5) + 76, h = 100, d = rr(0, 0, w, h, [40, 40, 40, 12]);
  item(name, w, h, `<path d="${d}" transform="translate(0 10)" fill="#2A1A8A" fill-opacity=".16" filter="url(#bs)"/><path d="${d}" fill="#fff"/><path d="${d}" fill="none" stroke="#E6E1F5" stroke-width="2"/>${T(38, 64, FS, 500, INK, text, -.5)}`); };
item("kai", 120, 40, T(6, 32, 32, 600, GREY, "Kai", -.3));
inB("b1", "You lost the bet. Pay up.");
inB("b2", "I don't even have a wallet yet");
inB("b3", "Wait, that's it? No address?");
// your slip: violet bubble with the link preview (the card) and its title
const PW = 520, PH = PW * .68, ow = PW + 40, oh = 20 + PH + 128;
const preview = d => `<svg x="20" y="20" width="${PW}" height="${PH}" viewBox="0 0 1000 680">${card.cardGroup(d, "pv" + Math.random().toString(36).slice(2, 7), "all")}</svg>`;
const outBody = d => { const p = rr(0, 0, ow, oh, [44, 44, 12, 44]); return `<defs><linearGradient id="ob" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#5A3BF0"/><stop offset="1" stop-color="#3A1FD0"/></linearGradient></defs><path d="${p}" transform="translate(0 14)" fill="#2A1A8A" fill-opacity=".3" filter="url(#bs)"/><path d="${p}" fill="url(#ob)"/>${preview(d)}${T(34, 20 + PH + 62, 42, 700, "#fff", "A slip for you", -1)}${T(34, 20 + PH + 108, 32, 500, "#fff", d.state === "claimed" ? "Claimed" : "Open to claim", -.3, 'fill-opacity=".75"')}`; };
item("out", ow, oh, outBody({ state: "ok", num: "2.50", sym: "SOL", name: "Solana", usd: "", iconData: icon }));
item("out_claimed", ow, oh, outBody({ state: "claimed" }));
{ const tt = "2.50 SOL claimed into a new wallet", tw = W(tt, 38, 600, -.4) + 132, h = 84;
  item("toast", tw, h, `<rect x="0" y="10" width="${tw}" height="${h}" rx="42" fill="#0E8A5F" fill-opacity=".18" filter="url(#bs)"/><rect width="${tw}" height="${h}" rx="42" fill="#E8F7F0"/><rect x="1" y="1" width="${tw - 2}" height="${h - 2}" rx="41" fill="none" stroke="#BFE8D6" stroke-width="2"/><circle cx="52" cy="42" r="21" fill="#0E8A5F"/><path d="M42 43l7.5 7.5 14-15" fill="none" stroke="#fff" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"/>${T(90, 55, 38, 600, "#0E8A5F", tt, -.4)}`); }

/* end card on the violet world */
png(svg(1920, 1080, T(960, 520, 150, 800, "#fff", "Slip anyone a bag.", -6.8, 'text-anchor="middle"')), "end1.png");
png(svg(1920, 1080, T(960, 616, 52, 500, "#fff", "Send any Solana coin in a link. No wallet address needed.", -.6, 'text-anchor="middle" fill-opacity=".8"')), "end2.png");
{ const t = "$SLIP", tw = W(t, 46, 700, -.5), w = tw + 88, x = 960 - w / 2, y = 700;
  png(svg(1920, 1080, `<rect x="${x}" y="${y}" width="${w}" height="88" rx="44" fill="#fff" fill-opacity=".14"/><rect x="${x + 1}" y="${y + 1}" width="${w - 2}" height="86" rx="43" fill="none" stroke="#fff" stroke-opacity=".45" stroke-width="2"/>${T(960, y + 60, 46, 700, "#fff", t, -.5, 'text-anchor="middle"')}`), "end3.png"); }
fs.writeFileSync(path.join(OUT, "meta.json"), JSON.stringify(meta, null, 1));
console.log("layers", fs.readdirSync(OUT).length);
