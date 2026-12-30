// GET / : the start page. Same page for everyone; only the link preview tags get the real domain filled in,
// because X and Telegram need an absolute address for the picture.
const fs = require("fs"), path = require("path");
let tpl = null;
module.exports = (req, res) => {
  const host = req.headers["x-forwarded-host"] || req.headers.host, proto = req.headers["x-forwarded-proto"] || "https";
  tpl = tpl || fs.readFileSync(path.join(__dirname, "..", "home.html"), "utf8");
  res.statusCode = 200;
  res.setHeader("content-type", "text/html; charset=utf-8");
  res.setHeader("cache-control", "public, s-maxage=300, stale-while-revalidate=3600");
  res.end(tpl.replaceAll("{{ORIGIN}}", `${proto}://${host}`));
};
