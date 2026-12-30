/* SLIP app helpers shared by the home page and the claim page: chain loader, local list of slips, copy, toast. */
window.SlipApp = (() => {
  const CFG = Object.assign({ domain: "slip.fun", rpc: "/api/rpc", feeLamports: 5000000, explorer: "https://solscan.io" }, window.SLIP_CONFIG || {});
  let _c = null, _n = null;
  const chain = () => _c || (_c = import("/assets/chain.js").catch(e => { _c = null; throw e; }));
  const net = () => _n || (_n = chain().then(c => c.webNet(new URL(CFG.rpc, location.href).href)).catch(e => { _n = null; throw e; }));
  const link = (a, s) => `${location.origin}/${a}${s ? "#" + s : ""}`;
  const short = a => a && a.length > 12 ? a.slice(0, 4) + "…" + a.slice(-4) : (a || "");

  /* the slips made in this browser. The only copy of a link besides the one you send. */
  const KEY = "slip:mine";
  const store = {
    list() { try { return JSON.parse(localStorage.getItem(KEY) || "[]"); } catch (e) { return []; } },
    save(l) { try { localStorage.setItem(KEY, JSON.stringify(l.slice(0, 60))); } catch (e) {} },
    add(rec) { const l = store.list().filter(x => x.address !== rec.address); l.unshift(rec); store.save(l); },
    patch(address, p) { const l = store.list(); const r = l.find(x => x.address === address); if (r) { Object.assign(r, p); store.save(l); } },
    remove(address) { store.save(store.list().filter(x => x.address !== address)); },
    find(address) { return store.list().find(x => x.address === address) || null; }
  };

  let tt;
  function toast(msg) {
    let t = document.getElementById("toast");
    if (!t) { t = document.createElement("div"); t.id = "toast"; t.className = "toast"; t.setAttribute("role", "status"); document.body.appendChild(t); }
    t.textContent = msg; t.classList.add("on"); clearTimeout(tt); tt = setTimeout(() => t.classList.remove("on"), 2200);
  }
  async function copy(text, okMsg = "Copied") {
    try { await navigator.clipboard.writeText(text); }
    catch (e) { const a = document.createElement("textarea"); a.value = text; a.style.cssText = "position:fixed;opacity:0"; document.body.appendChild(a); a.select(); try { document.execCommand("copy"); } catch (x) {} a.remove(); }
    toast(okMsg);
  }
  /* plain words for errors people can act on */
  function say(e) {
    const m = String((e && e.message) || e || "");
    if (/User rejected|rejected the request|declined|cancel/i.test(m)) return "You cancelled in your wallet. Nothing was sent.";
    if (/Failed to fetch|NetworkError|Load failed|429|403|timed? ?out|HTTP/i.test(m)) return "Can't reach Solana right now. Nothing was sent. Try again in a moment.";
    return m.replace(/^Error:\s*/, "").slice(0, 220) || "Something went wrong. Nothing was sent.";
  }
  const icons = {
    x: `<svg viewBox="0 0 18 18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M3 3l12 12M15 3L3 15"/></svg>`,
    tick: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg>`
  };
  return { CFG, chain, net, link, short, store, toast, copy, say, icons };
})();
