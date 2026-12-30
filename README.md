# SLIP ($SLIP)

Kategori: Tech-memecoin, verktyg för traders
Tagline: Slip anyone a bag.
Plattform: Raydium LaunchLab (ej bestämd i sajten, inget plattformsberoende i koden)
CA: (tom tills launch)   Domän: slip.fun (platshållare)   X: (tom tills launch)
Stil: vit sida, glansigt violett kort, Inter, mörk indigo-knappar. Egen look, ingen mall.

Skicka vilket Solana-coin som helst i en länk. Den som öppnar länken får coinet i sin wallet, eller får en ny wallet på stället. Länkkortet som syns i X och Telegram är samma kort som på sajten.

## Så fungerar det

1. Avsändaren väljer coin och belopp och finansierar en ny, tom "slip" (en egen wallet som skapas i webbläsaren) från sin vanliga wallet. Det är enda gången avsändaren signerar.
2. Hemliga nyckeln till slipen ligger bara i länkens #-del. Den skickas aldrig till servern, till loggar eller till Solana-noder. Slipens publika adress ligger i länkens sökväg, så servern kan läsa saldot och rita länkkortet.
3. Mottagaren öppnar länken. Webbläsaren signerar flytten med slipens egen nyckel till mottagarens wallet (ansluten, inklistrad adress eller en ny wallet som skapas på sidan, med nyckeln som måste sparas först).
4. Avsändaren kan ta tillbaka coinet genom att öppna sin egen länk innan någon annan gjort det. Slipar sparas i webbläsarens localStorage (Your slips).

Den som har länken har coinen. Det står tydligt på sajten.

## Vad som är riktigt / larp

- Riktigt: skapa slip, fylla den, hämta den (new wallet, pastad adress, ansluten wallet, ta tillbaka), länkkortet med riktigt coin och belopp, resumable claim om något avbryts, Token-2022.
- Testat lokalt: 13 tester mot en lokal Solana-VM (LiteSVM) och ett helt flöde i en riktig webbläsare mot en låtsas-kedja och en låtsas-wallet.
- Inte testat live: riktig mainnet-RPC, Jupiters riktiga data och logotyper, riktiga wallet-popups (Phantom m.fl.), hur X och Telegram faktiskt visar länkkortet. Gör ett litet riktigt test före launch.
- "Has SLIP been audited?" i FAQ säger ärligt att den inte är granskad.

## Fyll i vid launch

- `assets/config.js`: `ca`, `x`, `buy`, `domain`.
- Vercel, Environment Variables: `SOLANA_RPC` = en egen RPC-url (Helius eller liknande). Utan den används den publika noden, som är långsam och kan strypa.
- Avgiften (0,005 SOL) står i `assets/app.js` (`feeLamports`).

## Kolla efter deploy

- Startsidan laddar, coin-väljaren visar riktiga coins och priser.
- Gör en liten slip med SOL, öppna länken i ett privat fönster och hämta den.
- Klistra in en slip-länk i X och Telegram och se att länkkortet visar rätt coin och belopp.
- Svarshuvuden: `Content-Security-Policy` och `Referrer-Policy: no-referrer` ska finnas.

## Mappar

- `home.html`, `claim.html`: byggda sidor (källor i `src/`, bygg med `node tools/build-site.mjs`). `api/home.js` och `api/claim.js` serverar dem och fyller i rätt domän i förhandsvisningen.
- `assets/`: css, js, `chain.js` (Solana-delen, byggd ur `src/chain.mjs`, se `tools/build-chain.mjs`).
- `api/`: Vercel-funktioner: `rpc` (släpper bara igenom godkända Solana-anrop), `token`, `card` (länkkortet som PNG), `claim` (claim-sidan med rätt förhandsvisning).
- `grafik/out/`: pfp (tre förslag), banner 3000×1200, launch-bild. `og.png` och `fav.png` ligger i roten. Ritas med `node tools/graphics.js`.
