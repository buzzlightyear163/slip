// The slip as a picture: the card that shows up in X, Telegram and Discord. Drawn from the same shapes and
// the same positions as the card on the site (assets/art.js + assets/slip.css), so the two look the same.
const fs = require("fs"), path = require("path");
// resvg's loader asks Node for a full system report to tell glibc from musl. On Vercel that report looks up the
// network and takes 10+ seconds on a cold start, so X gave up before the card was drawn. Leaving the network out makes it instant.
try { if (process.report) process.report.excludeNetwork = true; } catch (e) {}
const opentype = require("opentype.js");
const Art = require("../../assets/art.js");

const fonts = {};
const font = w => fonts[w] || (fonts[w] = (() => { const b = fs.readFileSync(path.join(__dirname, "fonts", `Inter-${w}.ttf`)); return opentype.parse(b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength)); })());
const fontFiles = () => [500, 600, 700, 800].map(w => path.join(__dirname, "fonts", `Inter-${w}.ttf`));
const esc = s => String(s).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
/* drop characters Inter can't draw, so a coin called "💎" doesn't turn into an empty box */
const clean = (s, w) => { const f = font(w); return [...String(s)].filter(ch => f.charToGlyphIndex(ch) > 0 || ch === " ").join("").replace(/\s+/g, " ").trim(); };
const width = (text, size, w, em) => font(w).getAdvanceWidth(text, size, { kerning: true }) + em * size * [...text].length;
function ellipsize(text, size, w, em, max) {
  if (width(text, size, w, em) <= max) return text;
  let t = [...text]; while (t.length > 1 && width(t.join("") + "…", size, w, em) > max) t.pop(); return t.join("") + "…";
}
const white = s => s.replace(/currentColor/g, "#fff");

/** d = { state: "ok"|"claimed", num, sym, name, usd, iconData }  ->  <g> in 1000 x 680 card units */
function cardGroup(d, idp = "c", part = "all") {
  const B = part !== "dyn", V = part !== "base";
  const claimed = d.state === "claimed";
  const head = claimed ? "Claimed" : `${clean(d.num, 800)} ${clean(d.sym, 800)}`.trim();
  // the big number shrinks until it fits, exactly like the site (max 12.8% of the width, never below 18)
  const avail = 876, em = -.045; let fs_ = 128; const w0 = width(head, fs_, 800, em);
  if (w0 > avail) fs_ = Math.max(18, Math.floor(fs_ * avail / w0 * .985));
  const numBottom = 484.4, numBase = (numBottom - fs_) + .8638 * fs_;
  let t = B ? `<g>${Art.bodyInner(idp)}</g>` : "";
  if (B && !d.bare) { // "bare" is only used for banners: the card without the logo
    t += `<svg x="62" y="63" width="102" height="82" viewBox="0 0 60 48">${white(Art.markInner())}</svg>`;
    t += `<text x="177" y="132" font-family="Inter" font-weight="800" font-size="80" letter-spacing="-4.8" fill="#fff">slip</text>`;
  }
  if (B) t += `<svg x="878" y="73" width="60" height="60" viewBox="0 0 24 24" opacity=".95">${white(Art.linkInner())}</svg>`;
  if (V) t += `<text x="62" y="${numBase.toFixed(1)}" font-family="Inter" font-weight="800" font-size="${fs_}" letter-spacing="${(em * fs_).toFixed(2)}" fill="#fff">${esc(head)}</text>`;
  if (B) t += `<rect x="62" y="518.4" width="876" height="3.4" rx="1.7" fill="#fff" fill-opacity=".88"/>`;
  // coin row
  const cy = 589.9;
  if (B) t += `<circle cx="100" cy="${cy}" r="39.5" fill="none" stroke="#fff" stroke-opacity=".3" stroke-width="3"/>`;
  if (!V) {}
  else if (claimed) {
    t += `<circle cx="100" cy="${cy}" r="38" fill="#fff" fill-opacity=".2"/><path d="M84 ${cy + 1}l11 11 21-23" fill="none" stroke="#fff" stroke-width="6" stroke-linecap="round" stroke-linejoin="round"/>`;
  } else if (d.iconData) {
    t += `<clipPath id="${idp}ic"><circle cx="100" cy="${cy}" r="38"/></clipPath><circle cx="100" cy="${cy}" r="38" fill="#fff"/><image href="${d.iconData}" x="62" y="${cy - 38}" width="76" height="76" preserveAspectRatio="xMidYMid slice" clip-path="url(#${idp}ic)"/>`;
  } else {
    const ini = (clean(d.sym, 700).replace(/[^A-Za-z0-9]/g, "").slice(0, 2).toUpperCase()) || "?";
    t += `<circle cx="100" cy="${cy}" r="38" fill="#fff" fill-opacity=".2"/><text x="100" y="${cy + 9.5}" text-anchor="middle" font-family="Inter" font-weight="700" font-size="26" letter-spacing="-.52" fill="#fff">${esc(ini)}</text>`;
  }
  const name = claimed ? "Nothing left" : ellipsize(clean(d.name || d.sym || "", 600), 42, 600, -.025, 650);
  const sub = claimed ? "This slip is empty" : (d.usd || "");
  if (V) t += `<text x="162" y="588.2" font-family="Inter" font-weight="600" font-size="42" letter-spacing="-1.05" fill="#fff">${esc(name)}</text>`;
  if (V && sub) t += `<text x="162" y="626.05" font-family="Inter" font-weight="500" font-size="29" letter-spacing="-.29" fill="#fff" fill-opacity=".72">${esc(sub)}</text>`;
  if (B) t += `<svg x="842" y="571" width="96" height="37.2" viewBox="0 0 62 24">${white(Art.slashInner())}</svg>`;
  return t;
}

/** The 1200 x 630 link card: the slip on white, with the same glow as on the site. */
function ogSvg(d, part = "all", baseHref = null) {
  const S = .78, X = (1200 - 1000 * S) / 2, Y = 34;
  return `<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="630" viewBox="0 0 1200 630">
<defs><filter id="b1" filterUnits="userSpaceOnUse" x="-300" y="-300" width="1600" height="1300"><feGaussianBlur stdDeviation="37"/></filter><filter id="b2" filterUnits="userSpaceOnUse" x="-300" y="-300" width="1600" height="1300"><feGaussianBlur stdDeviation="13"/></filter></defs>
${baseHref ? `<image href="${baseHref}" x="0" y="0" width="1200" height="630"/>` : part === "dyn" ? "" : `<rect width="1200" height="630" fill="#fff"/>`}
<g transform="translate(${X} ${Y}) scale(${S})">
${part === "dyn" ? "" : `<rect x="36" y="96" width="928" height="608" rx="44" fill="#7456FF" fill-opacity=".62" filter="url(#b1)"/>
<rect x="12" y="28" width="976" height="656" rx="60" fill="#180A78" fill-opacity=".5" filter="url(#b2)"/>`}
${cardGroup(d, "c", part)}
</g></svg>`;
}
/* The blurred glow and the engraved card are the same on every slip and slow to draw, so they are drawn once
   (tools/card-base.js -> card-base.png) and only the coin, amount and name are drawn per request. */
let base;
function baseHref() {
  if (base === undefined) { try { base = "data:image/png;base64," + fs.readFileSync(path.join(__dirname, "card-base.png")).toString("base64"); } catch (e) { base = null; } }
  return base;
}
function png(d, lap = () => {}) {
  const { Resvg } = require("@resvg/resvg-js"); lap("lib");
  const b = baseHref(); lap("base");
  const svg = b ? ogSvg(d, "dyn", b) : ogSvg(d); lap("svg");
  const r = new Resvg(svg, { fitTo: { mode: "width", value: 1200 }, font: { fontFiles: fontFiles(), loadSystemFonts: false, defaultFontFamily: "Inter" } }); lap("fonts");
  const img = r.render(); lap("render");
  const out = img.asPng(); lap("png");
  return out;
}
module.exports = { cardGroup, ogSvg, png, clean, width, fontFiles, baseHref };
