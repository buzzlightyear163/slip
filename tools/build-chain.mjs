// Bundles src/chain.mjs (the Solana part that runs in the browser) into assets/chain.js.
// Needs, in a scratch folder next to this repo: npm i esbuild @solana/web3.js@1 bs58 buffer
// Run from the repo folder: node tools/build-chain.mjs
import { build } from "esbuild";
await build({
  entryPoints: ["src/chain.mjs"], bundle: true, minify: true, format: "esm", platform: "browser", target: "es2020",
  outfile: "assets/chain.js", legalComments: "none", logLevel: "info",
  define: { "process.env.NODE_ENV": '"production"', global: "globalThis" }
});
