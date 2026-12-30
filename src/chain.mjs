// SLIP chain module. Pure logic: builds wallets, fund + claim transactions, reads a slip.
// All network access goes through an injected `net` adapter, so the same code runs in the
// browser (webNet) and in the local test VM.
import { Keypair, PublicKey, SystemProgram, Transaction, TransactionInstruction } from "@solana/web3.js";
import bs58 from "bs58";
import { Buffer } from "buffer";

export const NATIVE_MINT = "So11111111111111111111111111111111111111112";
export const TOKEN_PROGRAM = new PublicKey("TokenkegQfeZyiNwAJbNbGKPFXCWuBvf9Ss623VQ5DA");
export const TOKEN_2022_PROGRAM = new PublicKey("TokenzQdBNbLqP5VEhdkAS6EPFLC1PHnBqCXEpPxuEb");
export const ATA_PROGRAM = new PublicKey("ATokenGPvbdGVxr1b2hvZbsiqW5xWH25efTNsLJA8knL");

export const TX_FEE = 5000n;               // one signature
export const MIN_SOL_SLIP = 895880n;       // 0-data rent minimum (890880) + one tx fee
export const DEFAULT_FEE_LAMPORTS = 5_000_000n; // 0.005 SOL, covers the receiver's token account + fees

const B = x => BigInt(x);
const pk = x => (x instanceof PublicKey ? x : new PublicKey(x));

/* ---------- amounts (no floats) ---------- */
export function toRaw(text, decimals){
  const s = String(text).trim().replace(/,/g, "");
  if (!/^\d*\.?\d*$/.test(s) || s === "" || s === ".") throw new Error("Not a valid amount");
  const [i, f = ""] = s.split(".");
  if (f.length > decimals && /[1-9]/.test(f.slice(decimals))) throw new Error("Too many decimals for this coin");
  return B((i || "0") + f.slice(0, decimals).padEnd(decimals, "0"));
}
export function toUi(raw, decimals){
  let s = B(raw).toString().padStart(decimals + 1, "0");
  const i = s.slice(0, s.length - decimals), f = s.slice(s.length - decimals).replace(/0+$/, "");
  return f ? i + "." + f : i;
}

/* ---------- the slip wallet ---------- */
export function newSlip(){
  const seed = new Uint8Array(32);
  globalThis.crypto.getRandomValues(seed);
  return slipFromSeed(seed);
}
export function slipFromSeed(seed){
  const keypair = Keypair.fromSeed(seed);
  return { keypair, address: keypair.publicKey.toBase58(), secret: bs58.encode(seed) };
}
export function slipFromSecret(secret){
  let seed; try { seed = bs58.decode(String(secret).trim()); } catch (e){ seed = null; }
  if (!seed || seed.length !== 32) throw new Error("This link is damaged: the key part is missing or wrong.");
  return slipFromSeed(new Uint8Array(seed));
}
/** secret stays in the #-part, the address in the path. */
export const slipLink = (origin, address, secret) => `${String(origin).replace(/\/+$/, "")}/${address}#${secret}`;
export function parseSlipLink(href){
  const m = String(href).match(/([1-9A-HJ-NP-Za-km-z]{32,44})(?:[/?][^#]*)?(?:#([1-9A-HJ-NP-Za-km-z]{32,64}))?\s*$/);
  if (!m) return null;
  return { address: m[1], secret: m[2] || null };
}
/** Opens a link's key and checks it belongs to the address in the link. */
export function openSlip(address, secret){
  const s = slipFromSecret(secret);
  if (s.address !== address) throw new Error("This link is damaged: the key does not match the address.");
  return s;
}


/* ---------- a brand-new wallet for someone who has none. The key is the 64-byte secret key in base58,
   which is exactly what Phantom, Solflare and Backpack ask for under "Import private key". ---------- */
export function newWallet(){
  const seed = new Uint8Array(32); globalThis.crypto.getRandomValues(seed);
  const kp = Keypair.fromSeed(seed);
  return { address: kp.publicKey.toBase58(), secret: bs58.encode(kp.secretKey) };
}
export const isAddress = s => { try { return /^[1-9A-HJ-NP-Za-km-z]{32,44}$/.test(String(s)) && new PublicKey(String(s)).toBytes().length === 32; } catch (e){ return false; } };

/* ---------- token helpers ---------- */
export const ata = (owner, mint, program) => PublicKey.findProgramAddressSync([pk(owner).toBuffer(), pk(program).toBuffer(), pk(mint).toBuffer()], ATA_PROGRAM)[0];

const u64 = v => { const b = new Uint8Array(8); new DataView(b.buffer).setBigUint64(0, B(v), true); return b; };
const meta = (pubkey, isSigner, isWritable) => ({ pubkey: pk(pubkey), isSigner, isWritable });

export function createAtaIdempotentIx(payer, ataAddr, owner, mint, program){
  return new TransactionInstruction({ programId: ATA_PROGRAM, data: Buffer.from([1]), keys: [meta(payer, true, true), meta(ataAddr, false, true), meta(owner, false, false), meta(mint, false, false), meta(SystemProgram.programId, false, false), meta(program, false, false)] });
}
export function transferCheckedIx(src, mint, dst, owner, amount, decimals, program){
  return new TransactionInstruction({ programId: pk(program), data: Buffer.from([12, ...u64(amount), decimals]), keys: [meta(src, false, true), meta(mint, false, false), meta(dst, false, true), meta(owner, true, false)] });
}
export function closeAccountIx(account, dest, owner, program){
  return new TransactionInstruction({ programId: pk(program), data: Buffer.from([9]), keys: [meta(account, false, true), meta(dest, false, true), meta(owner, true, false)] });
}

/** Mint program + decimals, read from the chain. */
export async function mintInfo(net, mint){
  if (mint === NATIVE_MINT) return { mint, native: true, decimals: 9, program: null };
  const a = await net.account(mint);
  if (!a) throw new Error("This coin was not found on Solana.");
  const program = a.owner.equals(TOKEN_PROGRAM) ? TOKEN_PROGRAM : a.owner.equals(TOKEN_2022_PROGRAM) ? TOKEN_2022_PROGRAM : null;
  if (!program || a.data.length < 82) throw new Error("This is not a Solana coin.");
  return { mint, native: false, decimals: a.data[44], program };
}

/* ---------- reading a slip ---------- */
const readU64 = (d, o) => new DataView(d.buffer, d.byteOffset, d.byteLength).getBigUint64(o, true);
/** What does this slip hold right now? Never throws on an empty slip. */
export async function readSlip(net, address){
  const owner = pk(address);
  const lamports = await net.balance(owner);
  const tokens = [];
  for (const program of [TOKEN_PROGRAM, TOKEN_2022_PROGRAM]){
    for (const t of await net.tokenAccounts(owner, program)){
      if (t.data.length < 165) continue;
      tokens.push({ pubkey: t.pubkey, program, mint: new PublicKey(t.data.slice(0, 32)).toBase58(), amount: readU64(t.data, 64) });
    }
  }
  const main = tokens.filter(t => t.amount > 0n).sort((a, b) => (a.amount < b.amount ? 1 : -1))[0] || null;
  return { address: owner.toBase58(), lamports, tokens, main, empty: lamports === 0n && !tokens.length };
}


/* ---------- can this wallet fund a slip? Plain-English answer before anything is signed ---------- */
export async function checkSender(net, sender, info, rawAmount, feeLamports = DEFAULT_FEE_LAMPORTS){
  const need = B(rawAmount), bal = await net.balance(sender);
  const sol = x => toUi(x, 9) + " SOL";
  if (info.native){
    const total = need + TX_FEE + 10000n;
    return bal >= total ? { ok: true } : { ok: false, reason: `Your wallet holds ${sol(bal)}. This slip needs ${sol(total)} including the network fee.` };
  }
  const a = await net.account(ata(sender, info.mint, info.program));
  const have = a && a.data.length >= 72 ? readU64(a.data, 64) : 0n;
  if (have < need) return { ok: false, reason: `Your wallet holds ${toUi(have, info.decimals)} of this coin. This slip needs ${toUi(need, info.decimals)}.` };
  const fee = B(feeLamports) + (await net.rent(170)) + 10000n;
  if (bal < fee) return { ok: false, reason: `You need about ${sol(fee)} in your wallet to cover network fees. You have ${sol(bal)}.` };
  return { ok: true };
}

/* ---------- 1. the sender funds the slip (the sender's wallet signs this) ---------- */
/**
 * @param sender   public key of the sender's wallet (fee payer)
 * @param opts     { slipAddress, mint, program (null = SOL), decimals, rawAmount, feeLamports }
 */
export function buildFundTx(sender, { slipAddress, mint, program, rawAmount, feeLamports = DEFAULT_FEE_LAMPORTS, decimals }){
  const from = pk(sender), to = pk(slipAddress), amount = B(rawAmount);
  if (amount <= 0n) throw new Error("Enter an amount above zero.");
  const tx = new Transaction(); tx.feePayer = from;
  if (!program){ // SOL slip: amount + one claim fee, never below the rent minimum
    let total = amount + TX_FEE; if (total < MIN_SOL_SLIP) total = MIN_SOL_SLIP;
    tx.add(SystemProgram.transfer({ fromPubkey: from, toPubkey: to, lamports: total }));
    return tx;
  }
  const slipAta = ata(to, mint, program), myAta = ata(from, mint, program);
  tx.add(SystemProgram.transfer({ fromPubkey: from, toPubkey: to, lamports: B(feeLamports) }));
  tx.add(createAtaIdempotentIx(from, slipAta, to, mint, program));
  tx.add(transferCheckedIx(myAta, mint, slipAta, from, amount, decimals, program));
  return tx;
}

/** Sign with the sender's wallet (Phantom/Solflare/Backpack) and wait for the chain. */
export async function sendWithWallet(net, provider, tx){
  const bh = await net.blockhash();
  tx.recentBlockhash = bh.blockhash; tx.lastValidBlockHeight = bh.lastValidBlockHeight;
  let signature;
  if (provider.signAndSendTransaction){
    const r = await provider.signAndSendTransaction(tx);
    signature = typeof r === "string" ? r : r.signature;
  } else {
    const signed = await provider.signTransaction(tx);
    signature = await net.send(signed.serialize());
  }
  await net.confirm(signature, bh.lastValidBlockHeight);
  return signature;
}

/* ---------- 2. claiming: signed only by the slip's own key, in the browser ---------- */
async function signAndSend(net, tx, keypair){
  const bh = await net.blockhash();
  tx.recentBlockhash = bh.blockhash; tx.lastValidBlockHeight = bh.lastValidBlockHeight; tx.feePayer = keypair.publicKey;
  tx.sign(keypair);
  const sig = await net.send(tx.serialize());
  await net.confirm(sig, bh.lastValidBlockHeight);
  return sig;
}

/**
 * Moves everything in the slip to `dest`. Safe to run again after an interruption:
 * it always starts from what is on the chain right now.
 * @returns { signatures, tokens: [{mint, amount}], lamports, leftover }
 */
export async function claimSlip(net, slip, dest, { onStep } = {}){
  const kp = slip.keypair, destPk = pk(dest);
  if (destPk.equals(kp.publicKey)) throw new Error("Pick a wallet that is not the slip itself.");
  const state = await readSlip(net, kp.publicKey);
  const out = { signatures: [], tokens: [], lamports: 0n, leftover: 0n };
  const rentTok = await net.rent(170); // Token-2022 accounts are 170 bytes, plain ones 165

  for (const t of state.tokens){
    const info = await mintInfo(net, t.mint);
    const destAta = ata(destPk, t.mint, t.program);
    const needsAta = !(await net.account(destAta));
    const bal = await net.balance(kp.publicKey);
    if (t.amount > 0n && bal < TX_FEE + (needsAta ? rentTok : 0n)) throw new Error("This slip has too little SOL left to open the coin account. Ask the sender to send a new one.");
    onStep && onStep({ step: "token", mint: t.mint, amount: t.amount });
    const build = close => {
      const tx = new Transaction();
      if (t.amount > 0n){
        tx.add(createAtaIdempotentIx(kp.publicKey, destAta, destPk, t.mint, t.program));
        tx.add(transferCheckedIx(t.pubkey, t.mint, destAta, kp.publicKey, t.amount, info.decimals, t.program));
      }
      if (close) tx.add(closeAccountIx(t.pubkey, kp.publicKey, kp.publicKey, t.program));
      return tx;
    };
    let sig;
    try { sig = await signAndSend(net, build(true), kp); }
    catch (e){ // some Token-2022 coins refuse to close with unpaid fees: send without closing
      if (t.amount === 0n) throw e;
      sig = await signAndSend(net, build(false), kp);
    }
    out.signatures.push(sig);
    if (t.amount > 0n) out.tokens.push({ mint: t.mint, amount: t.amount });
  }

  // whatever SOL is left goes along, so a new wallet starts with a little SOL
  const left = await net.balance(kp.publicKey);
  const send = left - TX_FEE;
  if (send > 0n){
    const destBal = await net.balance(destPk);
    if (destBal + send < await net.rent(0)){ out.leftover = left; }
    else {
      onStep && onStep({ step: "sol", lamports: send });
      const tx = new Transaction().add(SystemProgram.transfer({ fromPubkey: kp.publicKey, toPubkey: destPk, lamports: send }));
      out.signatures.push(await signAndSend(net, tx, kp));
      out.lamports = send;
    }
  }
  return out;
}

/* ---------- the browser network adapter ---------- */
export async function webNet(rpcUrl){
  const { Connection } = await import("@solana/web3.js");
  const conn = new Connection(rpcUrl, { commitment: "confirmed", disableRetryOnRateLimit: false });
  return {
    balance: async p => B(await conn.getBalance(pk(p), "confirmed")),
    account: async p => { const a = await conn.getAccountInfo(pk(p), "confirmed"); return a ? { owner: a.owner, data: new Uint8Array(a.data), lamports: B(a.lamports) } : null; },
    tokenAccounts: async (owner, program) => (await conn.getTokenAccountsByOwner(pk(owner), { programId: program }, "confirmed")).value.map(v => ({ pubkey: v.pubkey, data: new Uint8Array(v.account.data) })),
    blockhash: async () => conn.getLatestBlockhash("confirmed"),
    send: async raw => conn.sendRawTransaction(raw, { skipPreflight: false, maxRetries: 5 }),
    rent: async n => B(await conn.getMinimumBalanceForRentExemption(n)),
    async confirm(signature, lastValid){
      for (let i = 0; i < 90; i++){
        const r = (await conn.getSignatureStatuses([signature])).value[0];
        if (r){ if (r.err) throw new Error("The network rejected the transaction: " + JSON.stringify(r.err)); if (r.confirmationStatus === "confirmed" || r.confirmationStatus === "finalized") return; }
        if (lastValid && (await conn.getBlockHeight("confirmed")) > lastValid && i > 3) throw new Error("The transaction did not go through. Nothing was moved. Try again.");
        await new Promise(r => setTimeout(r, 1200));
      }
      throw new Error("The network is slow right now. Check again in a minute before trying again.");
    }
  };
}
