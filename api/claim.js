// GET /<slip address> : the claim page. Bots (X, Telegram, Discord…) get the real coin and amount in the
// link preview; people get the page straight away. The key after the # never reaches this function.
const fs = require("fs"), path = require("path");
const { slipState, toUi, fmtNum, isAddr } = require("./_lib/state");
const { tokenInfo } = require("./_lib/token");
const BOT = /bot|crawl|spider|slack|discord|telegram|whatsapp|facebookexternalhit|twitter|linkedin|preview|embed|skype|vkshare|pinterest|mastodon|bluesky/i;
const esc = s => String(s).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
let tpl = null;

module.exports = async (req, res) => {
  const a = String((req.query && req.query.a) || "");
  const host = req.headers["x-forwarded-host"] || req.headers.host, proto = req.headers["x-forwarded-proto"] || "https";
  const origin = `${proto}://${host}`;
  tpl = tpl || fs.readFileSync(path.join(__dirname, "..", "claim.html"), "utf8");
  let title = "A slip for you", desc = "Open the link to put it in your wallet. Whoever has the link has the coins.";
  if (isAddr(a) && BOT.test(String(req.headers["user-agent"] || ""))) {
    try {
      const st = await slipState(a, 2500);
      if (st.kind === "empty") title = "This slip has been claimed";
      else { const info = await tokenInfo(st.mint, 2000); title = `${fmtNum(toUi(st.amount, st.decimals))} ${(info && info.symbol) || (st.kind === "sol" ? "SOL" : st.mint.slice(0, 4))} on a slip`; }
    } catch (e) { /* keep the generic text */ }
  }
  const img = `${origin}/api/card?a=${encodeURIComponent(a)}`;
  const tags = `<title>${esc(title)} · Slip</title>
<meta name="description" content="${esc(desc)}">
<meta property="og:type" content="website"><meta property="og:site_name" content="Slip"><meta property="og:url" content="${esc(origin + "/" + a)}">
<meta property="og:title" content="${esc(title)}"><meta property="og:description" content="${esc(desc)}">
<meta property="og:image" content="${esc(img)}"><meta property="og:image:width" content="1200"><meta property="og:image:height" content="630">
<meta name="twitter:card" content="summary_large_image"><meta name="twitter:title" content="${esc(title)}"><meta name="twitter:description" content="${esc(desc)}"><meta name="twitter:image" content="${esc(img)}">`;
  res.statusCode = 200;
  res.setHeader("content-type", "text/html; charset=utf-8");
  res.setHeader("cache-control", "public, s-maxage=30, stale-while-revalidate=300");
  res.end(tpl.replace("<!--OG-->", tags));
};
