/* SLIP art: the shapes of the slip, drawn once and used by the site AND by the server that renders
   the link card for X and Telegram. Pure functions that return SVG text. Works as a <script> and in Node. */
(function (root, factory) { if (typeof module === "object" && module.exports) module.exports = factory(); else root.SlipArt = factory(); })(typeof self !== "undefined" ? self : this, function () {
  const f = v => +v.toFixed(2);

  /* a ticket: rounded rectangle with a half-circle bite out of both short ends */
  function ticket(w, h, r, n) {
    const a = w / 2, b = h / 2;
    return `M${f(-a + r)} ${f(-b)}H${f(a - r)}Q${a} ${-b} ${a} ${f(-b + r)}V${-n}A${n} ${n} 0 0 0 ${a} ${n}V${f(b - r)}Q${a} ${b} ${f(a - r)} ${b}H${f(-a + r)}Q${-a} ${b} ${-a} ${f(b - r)}V${n}A${n} ${n} 0 0 0 ${-a} ${-n}V${f(-b + r)}Q${-a} ${-b} ${f(-a + r)} ${-b}Z`;
  }

  /* the logo mark: two tickets on a slant. viewBox 0 0 60 48, colour = currentColor */
  function markInner() {
    const w = 33, h = 14.6, r = 3.2, n = 3.1, g = 1.7, d = ticket(w, h, r, n), cx = 30, cy = 24, rot = -26;
    const tf = (dx, dy) => `translate(${cx} ${cy}) rotate(${rot}) translate(${f(dx)} ${f(dy)})`;
    return `<path d="${d}" transform="${tf(-w * .16, -(h + g) / 2)}" fill="currentColor"/><path d="${d}" transform="${tf(w * .16, (h + g) / 2)}" fill="currentColor"/>`;
  }

  /* the engraved lines on the card (viewBox 0 0 1000 680) */
  let _guil = null;
  function guilInner() {
    if (_guil) return _guil;
    let out = "";
    for (let i = 0; i < 132; i++) {
      const R0 = 90 + i * 6.3, A = 1.2 + i * .23, p1 = i * .065, p2 = -i * .04; let p = "";
      for (let k = 0; k <= 140; k++) {
        const t = Math.PI + k / 140 * Math.PI, rr = R0 + A * (.62 * Math.sin(5 * t + p1) + .38 * Math.sin(9 * t + p2));
        p += (k ? "L" : "M") + (430 + rr * Math.cos(t)).toFixed(1) + " " + (728 + rr * Math.sin(t) * .94).toFixed(1);
      }
      out += i % 3 === 1 ? `<path d="${p}" stroke="#14068A" opacity=".26"/>` : `<path d="${p}" opacity="${i % 6 === 0 ? .5 : .3}"/>`;
    }
    return (_guil = out);
  }

  /* the two glass tickets on the card, with brighter engraving inside them. idp = unique id prefix */
  function slabsInner(idp) {
    const d = ticket(340, 150, 32, 27), tb = "translate(688 300) rotate(-23)", tf = "translate(830 392) rotate(-23)";
    return `<defs>
<linearGradient id="${idp}sf" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#fff" stop-opacity=".3"/><stop offset="1" stop-color="#fff" stop-opacity=".07"/></linearGradient>
<linearGradient id="${idp}ss" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#fff" stop-opacity=".85"/><stop offset=".55" stop-color="#fff" stop-opacity=".28"/><stop offset="1" stop-color="#fff" stop-opacity=".5"/></linearGradient>
<clipPath id="${idp}cp"><path d="${d}" transform="${tb}"/><path d="${d}" transform="${tf}"/></clipPath></defs>
<g fill="url(#${idp}sf)" stroke="url(#${idp}ss)" stroke-width="2.6" stroke-linejoin="round"><path d="${d}" transform="${tb}"/><path d="${d}" transform="${tf}"/></g>
<g clip-path="url(#${idp}cp)" fill="none" stroke="#fff" stroke-width=".9" opacity=".62"><g transform="translate(-26 18)">${guilInner()}</g></g>`;
  }

  /* the small "///" bars at the bottom right of the card. viewBox 0 0 62 24 */
  const slashInner = () => `<path fill="currentColor" opacity=".92" d="M10 0h9L9 24H0z"/><path fill="currentColor" opacity=".7" d="M31 0h9L30 24h-9z"/><path fill="currentColor" opacity=".48" d="M52 0h9L51 24h-9z"/>`;

  /* the link icon. viewBox 0 0 24 24 */
  const linkInner = () => `<path d="M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/><path d="M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>`;

  /* The card body as pure SVG (what CSS does on the site), for the server. Same colours and positions.
     W x H = 1000 x 680. Returns <defs> + shapes, clipped to the rounded card. */
  function bodyInner(idp) {
    const W = 1000, H = 680, R = 68;
    const rg = (id, cx, cy, rx, ry, stops) => `<radialGradient id="${idp}${id}" gradientUnits="userSpaceOnUse" cx="0" cy="0" r="1" gradientTransform="translate(${cx} ${cy}) scale(${rx} ${ry})">${stops}</radialGradient>`;
    const st = (o, c, a = 1) => `<stop offset="${o}" stop-color="${c}" stop-opacity="${a}"/>`;
    const lin = Math.PI * 150 / 180, dx = Math.sin(lin), dy = -Math.cos(lin), len = Math.abs(W * dx) + Math.abs(H * dy);
    const x1 = 500 - dx * len / 2, y1 = 340 - dy * len / 2, x2 = 500 + dx * len / 2, y2 = 340 + dy * len / 2;
    return `<defs>
<clipPath id="${idp}rc"><rect width="${W}" height="${H}" rx="${R}"/></clipPath>
<linearGradient id="${idp}g5" gradientUnits="userSpaceOnUse" x1="${f(x1)}" y1="${f(y1)}" x2="${f(x2)}" y2="${f(y2)}">${st(0, "#4434DF")}${st(.46, "#5632E8")}${st(1, "#300FBC")}</linearGradient>
${rg("g1", 840, 136, 360, 285.6, st(0, "#CEA0FF", .78) + st(.74, "#CEA0FF", 0))}
${rg("g2", 500, 244.8, 520, 299.2, st(0, "#9A7CFF") + st(.46, "#7A55F7") + st(.84, "#603CF0", 0))}
${rg("g3", 0, 680, 800, 448.8, st(0, "#060076", .96) + st(.74, "#060076", 0))}
${rg("g4", 1000, 680, 600, 340, st(0, "#220CBC", .8) + st(.76, "#220CBC", 0))}
<radialGradient id="${idp}hl" gradientUnits="userSpaceOnUse" cx="0" cy="0" r="1" gradientTransform="translate(400 122) scale(460 460)">${st(0, "#fff", .3)}${st(1, "#fff", 0)}</radialGradient>
<linearGradient id="${idp}sh" gradientUnits="userSpaceOnUse" x1="-80" y1="0" x2="720" y2="520">${st(.3, "#fff", 0)}${st(.42, "#fff", .13)}${st(.52, "#fff", .03)}${st(.62, "#fff", 0)}</linearGradient>
<linearGradient id="${idp}rim" gradientUnits="userSpaceOnUse" x1="120" y1="0" x2="880" y2="680"><stop offset="0" stop-color="#fff" stop-opacity=".9"/><stop offset=".28" stop-color="#fff" stop-opacity=".2"/><stop offset=".56" stop-color="#fff" stop-opacity=".04"/><stop offset="1" stop-color="#B09CFF" stop-opacity=".55"/></linearGradient>
<linearGradient id="${idp}bot" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#08036E" stop-opacity="0"/><stop offset="1" stop-color="#08036E" stop-opacity=".5"/></linearGradient>
</defs>
<g clip-path="url(#${idp}rc)">
<rect width="${W}" height="${H}" fill="url(#${idp}g5)"/><rect width="${W}" height="${H}" fill="url(#${idp}g4)"/><rect width="${W}" height="${H}" fill="url(#${idp}g3)"/><rect width="${W}" height="${H}" fill="url(#${idp}g2)"/><rect width="${W}" height="${H}" fill="url(#${idp}g1)"/>
<rect y="${H - 70}" width="${W}" height="70" fill="url(#${idp}bot)"/>
<g fill="none" stroke="#fff" stroke-width=".95" mask="url(#${idp}gm)">${guilInner()}</g>
${slabsInner(idp + "s")}
<rect width="${W}" height="${H}" fill="url(#${idp}hl)"/><rect width="${W}" height="${H}" fill="url(#${idp}sh)"/>
</g>
<rect x="2.5" y="2.5" width="${W - 5}" height="${H - 5}" rx="${R - 2.5}" fill="none" stroke="url(#${idp}rim)" stroke-width="5"/>`;
  }
  /* the fade that thins the engraving towards the bottom (a mask has to be defined before it is used) */
  const maskDefs = idp => `<defs><linearGradient id="${idp}gf" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff"/><stop offset=".46" stop-color="#fff"/><stop offset=".82" stop-color="#fff" stop-opacity=".18"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></linearGradient><mask id="${idp}gm" maskUnits="userSpaceOnUse" x="0" y="0" width="1000" height="680"><rect width="1000" height="680" fill="url(#${idp}gf)"/></mask></defs>`;

  return { ticket, markInner, guilInner, slabsInner, slashInner, linkInner, bodyInner: idp => maskDefs(idp) + bodyInner(idp) };
});
