# Puluc

Puluc is a learning app for children on [Skolappar](https://www.skolappar.org).

## Play it

**https://puluc.skolappar.org** – free, no account, works on a tablet, a phone and a computer.
In the catalogue: https://www.skolappar.org/app/puluc

> Puluc spelas av mayafolk i Guatemala och Belize. Kasta fyra majskärnor, flytta dina stenar och ta Kottens stenar till fånga. Lär dig spelet, spela mot Kotten eller två på samma skärm. Sannolikhet, räkning och strategi. Fungerar offline.

## About Skolappar

[Skolappar](https://www.skolappar.org) (formerly skolappar.com) is a free catalogue of learning apps for
children, made by parents who build apps for their own children with their AI agents. The apps are open
source: free to play, free to share and free to build on.

## Build your own

Connect your AI agent (Claude, ChatGPT, Hermes, Cursor …) to **`https://www.skolappar.org/mcp`**. It gets the
build guide, ready-made starters, Kotten the mascot and the checks, and it submits the finished app for review.

Publish the app wherever you like:

- **[Shipholm](https://shipholm.com)** is made for it – your agent publishes in one step, a push to `main` is
  the deploy, it runs in Europe and small apps are free. It also gives the app recorded Swedish voices,
  pictures in Skolappar's style and AI of its own.
- **Vercel, Netlify** or any other web host works just as well – Skolappar only needs a public https address.

## About this app

Puluc spelas av mayafolk i Guatemala och Belize. Kasta fyra majskärnor, flytta dina stenar och ta Kottens stenar till fånga. Lär dig spelet, spela mot Kotten eller två på samma skärm. Sannolikhet, räkning och strategi. Fungerar offline.

![Puluc](https://www.skolappar.org/images/0cd99a11ebdd1a04b99070b820ef6949.png)

**Spela:** https://puluc.skolappar.org · **På Skolappar:** [skolappar.org/app/puluc](https://www.skolappar.org/app/puluc) · öppen källkod (MIT)

## Läroplanen

Puluc är gjord efter svensk läroplan (Lgr22) men är ännu inte kopplad till ett visst centralt innehåll på Skolappar.

## Om Skolappar

Puluc är en av apparna på [Skolappar](https://www.skolappar.org) – enkla pedagogiska appar som föräldrar bygger för att göra lärande tillgängligt för alla barn. Apparna följer svensk läroplan (Lgr22), är gratis att använda och är öppen källkod. Puluc körs på [Shipholm](https://shipholm.com), som driftar appar på servrar i EU.

## Kör lokalt

Vanlig HTML, CSS och JavaScript utan byggsteg. Servera mappen med valfri webbserver:

```bash
python3 -m http.server 8080
```

Det finns också en `Dockerfile` för att köra appen i en container.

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

## Bygg en egen app

Koppla din AI-agent (Claude, ChatGPT, Cursor med flera) till `https://www.skolappar.org/mcp`. Agenten får byggguiden, färdiga startmallar, maskoten Kotten och kontrollerna, och den skickar in den färdiga appen för granskning.

Appen kan publiceras var som helst med en publik https-adress. [Shipholm](https://shipholm.com) är gjort för det: agenten publicerar i ett steg, varje push till `main` blir en ny version och appen körs i Europa.

## Licens

Koden är öppen källkod under MIT-licensen – se [LICENSE](LICENSE).

## License

MIT – free to use, share and change. See [LICENSE](LICENSE).
