// GET /api/card?a=<slip address> : the picture of the slip that X, Telegram and Discord show for the link.
// It reads the slip from Solana, so it always shows the real coin and amount, and "Claimed" once it is empty.
const fs = require("fs"), path = require("path");
const { slipState, toUi, fmtNum, fmtUsd, isAddr } = require("./_lib/state");
const { tokenInfo } = require("./_lib/token");
const card = require("./_lib/card-svg");

async function iconData(url, ms = 2500) {
  if (!url || !/^https:\/\//.test(url)) return null;
  try {
    const c = new AbortController(), t = setTimeout(() => c.abort(), ms);
    const r = await fetch(url, { signal: c.signal }); clearTimeout(t);
    if (!r.ok) return null;
    const buf = Buffer.from(await r.arrayBuffer()); if (buf.length > 2_000_000) return null;
    const png = await require("sharp")(buf, { animated: false }).resize(152, 152, { fit: "cover" }).png().toBuffer();
    return "data:image/png;base64," + png.toString("base64");
  } catch (e) { return null; }
}
const brand = () => fs.readFileSync(path.join(__dirname, "..", "og.png"));

module.exports = async (req, res) => {
  const a = String((req.query && req.query.a) || "");
  if (!isAddr(a)) { res.statusCode = 400; return res.end("bad address"); }
  // X and Telegram give up after a few seconds, so every step has a short time limit
  const t0 = Date.now(), left = () => 7500 - (Date.now() - t0);
  let st;
  const tm = []; const mark = n => tm.push(`${n};dur=${Date.now() - t0}`);
  try { st = await slipState(a, 3000); mark("chain"); }
  catch (e) { // Solana did not answer: show the plain brand card for now, and don't let anyone cache it
    res.setHeader("content-type", "image/png"); res.setHeader("cache-control", "public, s-maxage=5"); return res.end(brand());
  }
  let d;
  if (st.kind === "empty") d = { state: "claimed" };
  else {
    const info = await tokenInfo(st.mint, Math.max(800, Math.min(2500, left() - 2500)));
    const ui = toUi(st.amount, st.decimals), sol = st.kind === "sol";
    const sym = (info && info.symbol) || (sol ? "SOL" : st.mint.slice(0, 4).toUpperCase());
    const price = info && info.price != null ? info.price : null;
    d = { state: "ok", num: fmtNum(ui), sym, name: (info && info.name) || (sol ? "Solana" : st.mint.slice(0, 4) + "…" + st.mint.slice(-4)), usd: price != null ? "~" + fmtUsd(parseFloat(ui) * price) : "", iconData: left() > 900 ? await iconData(info && info.icon, Math.min(2500, left() - 400)) : null };
  }
  mark("data");
  const out = card.png(d, mark); mark("draw");
  res.setHeader("server-timing", tm.join(", "));
  res.setHeader("content-type", "image/png");
  res.setHeader("cache-control", d.state === "claimed" ? "public, s-maxage=30, stale-while-revalidate=120" : "public, s-maxage=120, stale-while-revalidate=600");
  res.end(out);
};
