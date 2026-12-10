# Puluc

Ett kapplöpnings- och fångstspel som mayafolk (q'eqchi', mopan) spelar i Guatemalas högland och i Belize,
för åk 4–6. En del av serien **Världens spel** på Skolappar. Fyra majskärnor som är svarta på ena sidan är
tärningarna; stenar som landar på motståndaren tar den till fånga och bär den med sig.

- `index.html` – sidan: meny, spelplan, "Var kommer spelet ifrån?" och rutan "För dig som är vuxen".
- `app.js` – motor (rena funktioner), Kotten (slump / expectimax), handledning och testkroken `window.__puluc`.
- `spel.css` – spelplanen: vägen går uppåt i stående läge och åt höger i liggande. I stående läge sätter
  `VL.passa` rutornas höjd så att allt syns utan att man scrollar; där det ger högre rutor står
  majskärnorna och Kasta bredvid vägen, intill ditt hem.
- `varlden.js` + `varlden.css` – seriens gemensamma ram (samma filer i alla spel i serien).
- `kotten.js`, `kotten/` – maskoten, `sma-ljud.js` – tyst pet-lager.
- `larare.html` – regler, vad eleven tränar, Lgr22, historia med källor, AI.
- `sw.js`, `manifest.webmanifest` – offline. `verktyg/bilder.cjs` – delningsbild och ikoner (Playwright).
- `Dockerfile`, `deploy/nginx.conf` – som i de andra apparna.

## Regler (så som appen spelar dem)

En dokumenterad version för två (Culin 1907, Sapper, Bell – sammanfattat i Wikipedia "Bul (game)").
Reglerna varierar mellan byar.

- Väg med 9 rutor mellan två hem, 5 stenar var. Du (ljusa, A) går från ruta 1 mot 9, Kotten (mörka, B)
  åt andra hållet.
- Fyra kärnor: 1–4 svarta sidor = 1–4 steg, ingen svart = 5 steg (sannolikheter 4, 6, 4, 1, 1 av 16).
- Ett drag per kast: en ny sten in från hemmet (till ruta = steg) eller en sten på vägen framåt.
- Inte på egen sten. På motståndarens sten (eller hög) = den blir fånge under din sten och följer med.
  Egna stenar i en hög man tar följer med och blir fria när högen kommer ut.
- Ut över slutet: högen lämnar vägen, egna stenar går hem, fångar är ute ur spelet.
- Inget tillåtet drag = turen går över. Inga fria stenar (hemma eller överst i en hög) = förlust.
- **Lär dig**: fem steg med bestämda kast – gå in, ta en fånge (ingen svart = 5), spring ut med fången,
  se Kotten ta din sten, ta tillbaka den.

## Kotten (AI)

- **Snäll**: ett slumpat tillåtet drag.
- **Klurig**: expectimax i två lager – varje eget drag, sedan varje kast motståndaren kan få (viktat med
  sannolikheten) och motståndarens bästa svar, bedömt med fångar, stenar ute ur spelet, hur långt
  högarna kommit och risken att bli tagen. I 300 simulerade partier vann Klurig 92 % mot Snäll.

## Testkrok

```js
__puluc.start('kotten', 'snall' | 'klurig')   // eller start('tva'), start('lar')
__puluc.state()      // { mode, niva, fas, tur, steg, hem, ute, plan[0..10], kan, vinnare, tut, drag, errs }
__puluc.kasta()      // kasta; kasta(1..5) ger bestämt antal steg
__puluc.valj(id)     // 'hem' eller ruta 1–9 (giltiga i state().kan)
__puluc.aiValj('klurig')   // låt Kottens hjärna välja draget åt den som spelar (för tester)
__puluc.snabb(true)  // inga väntetider eller ljud
__puluc.motor        // nyttLage, drag, gor, basta, varde, forlorat
```

`plan[i]` är högen på ruta i, överst först (t.ex. `"AB"` = din sten bär en av Kottens).

## Att göra före publicering

Forskningen bakom serien rekommenderar att en kulturinstitution med koppling till mayafolken läser texten
innan spelet publiceras. Det är inte gjort.

## AI

Texten, reglerna, bilderna och spelets uppbyggnad gjordes med hjälp av AI när spelet byggdes och ligger
färdiga i appen. Inget skickas till någon AI när eleven spelar, inget elevdata lämnar enheten och eleven
kan därför aldrig få ett oväntat svar. Kotten är en liten sökning i koden.
