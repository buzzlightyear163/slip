// Stamps the shared logo and link icon into the page sources and writes the final pages (home.html is filled with the real domain by api/home.js).
// Run from the repo folder: node tools/build-site.mjs
import fs from "node:fs"; import path from "node:path"; import { createRequire } from "node:module"; import { fileURLToPath } from "node:url";
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const Art = createRequire(import.meta.url)(path.join(root, "assets/art.js"));
const MARK = `<svg viewBox="0 0 60 48" aria-hidden="true">${Art.markInner()}</svg>`;
const LINK = Art.linkInner();
for (const [src, out] of [["index.src.html", "home.html"], ["claim.src.html", "claim.html"]]) {
  const html = fs.readFileSync(path.join(root, "src", src), "utf8").replaceAll("{{MARK}}", MARK).replaceAll("{{LINK}}", LINK);
  if (/\{\{(?!ORIGIN\}\})[A-Z]+\}\}/.test(html)) throw new Error("unfilled placeholder in " + src);
  fs.writeFileSync(path.join(root, out), html);
}
console.log("built home.html + claim.html");
