# CLAUDE.md — humanaverage.com

Werkinstructie voor Claude Code. Kort en operationeel. Bij twijfel: vraag het Simeon,
bouw niet door op een aanname.

Geschreven op 24 oktober 2026, de dag dat de site live ging, uit een interview met
Simeon. De vorige versie was van 31 augustus en beschreef een plan dat niet is
uitgevoerd; hij staat in git (`git show 4be9c43:CLAUDE.md`) als het je ooit interesseert
hoe het toen bedoeld was.

## Wat deze site is

**Eén metriek per pagina: een kaart van Europa, een landentabel, en jouw eigen plek
daarin.** De cijfers komen van Eurostat, de OECD en de ECB — kant-en-klare landencijfers,
geen eigen schattingen. Eén uitzondering op "kant-en-klaar": de wettelijke pensioenleeftijd
leest de site uit de zinnen van de Europese Commissie, met bij elk getal het citaat.

Live sinds 24 oktober 2026 op `https://www.humanaverage.com`:

| | |
|---|---|
| `/` | De voordeur: wat de site doet en waarom een gemiddelde bijna niemand beschrijft |
| `/leaving-home/` | Op welke leeftijd de helft van de jongeren het huis uit is, 31 landen |
| `/household-size/` · `/dwelling-size/` · `/working-life/` · `/working-hours/` · `/unemployment/` · `/pension-age/` · `/healthy-years/` · `/first-child/` | De andere Eurostat-metrieken, zelfde opbouw |
| `/retirement-age/` | De **wettelijke** pensioenleeftijd in 2026, uit MISSOC van de Europese Commissie (sinds 26 december 2026). `/pension-age/` is iets anders: wanneer pensioenen echt ingingen. De leeftijden van 2027 staan er in een eigen kolom naast, met de hand gelezen in de wetten van 14 landen (`data/legal-retirement-age/2027.json`); die kolom verdwijnt vanzelf zodra de Commissie een editie van 2027 heeft |
| `/wealth/` + `/wealth/<land>/` | Huishoudvermogen uit de ECB, met 21 landpagina's |
| `/wealth/by-age/` | Vermogen per leeftijdsgroep, uit de ECB-enquête — **een andere bron dan de rest van /wealth/**, zie hieronder |
| `/method/` | Een blok per dataset: code, definitie van de uitgever, dekking, verversing |
| `/notes/` + `/notes/<slug>/` | Artikelen, met een overzicht |
| `/quiz/` | Tien vragen over de cijfers |
| `/game/` | Het land van de dag: raad een verborgen Europees land in zes pogingen, met zes van onze cijfers als aanwijzing (sinds 28 december 2026) |
| `/which-country/` | In welk Europees land pas jij: zes vragen over je leven, een kaart die oplicht en een plaatje om te delen (gebouwd op 2 januari 2027) |
| `/updates/` | Wat er wanneer veranderde, gebouwd uit de git-historie van `main` |
| `/about/` · `/contact/` · `/privacy/` · 404 | De rest |

Elke pagina heeft een Nederlandse tweeling onder `/nl/`.

De vorm is overgenomen van EUDebtMap, Simeons andere site: landen-aggregaat uit een
publieke bron, kaart, pagina per land, verkeer uit organische search. Dat werkt daar, en
dat is de reden dat het hier zo gebouwd wordt.

## Het doel, en wat er niet is

Passief inkomen uit advertenties. **Er is bewust geen doelbedrag en geen ijkpunt
afgesproken** (24 oktober 2026, gevraagd en beantwoord).

Dat is Simeons keuze en die staat. Het gevolg dat je moet kennen: er is geen moment
waarop dit project zichzelf kan tegenspreken. De git-historie toont drie eerdere
herstarts. Noem dit niet opnieuw — het is gevraagd, beantwoord en genoteerd.

Search Console staat aan en is het enige meetinstrument. Plausible is uitgesteld tot er
verkeer is; de wrapper in `src/lib/analytics.js` doet niets zolang het script niet
geladen is.

## Stack en commando's

- **Site**: Astro, statische output, geen client-side framework.
- **Datapipeline**: Node, zonder dependencies. Output is JSON dat in de repo staat.
- **Hosting**: Vercel, gekoppeld aan `main`. **Push naar `main` is publiceren**, meteen.
- **Geen nieuwe dependency zonder het te vragen.** De repo heeft er precies één: Astro.

```
npm run dev                  # http://localhost:4321
npm run build                # statische build + sitemap
npm run preview              # build lokaal serveren

npm run leaving              # fetch + build + validate voor leaving-home
npm run wealth               # idem voor de ECB-vermogensdata
npm run hfcs                 # idem voor vermogen naar leeftijd (ECB-enquête)
npm run legal                # idem voor de wettelijke pensioenleeftijd (Europese Commissie)
npm run geo:build            # Europakaart uit Natural Earth
npm run game:validate        # het land van de dag: een jaar vooruit, draait mee met npm run metrics

npm run match:validate       # de test over jouw land: elk land moet kunnen winnen, draait mee met npm run metrics

npm run maps                 # de kaartafbeeldingen, na elke verversing (vraagt Chrome)
npm run og                   # de deelafbeeldingen van pagina's zonder kaart (vraagt Chrome)
npm run check -- pension-age # een gebouwde pagina nalopen in zeven weergaven
npm run check:all            # hetzelfde voor de hele site, veel tegelijk (een paar minuten)
npm run check:clicks         # echt klikken en typen, op een laptop en een telefoon (twee minuten)
npm run check:consent        # het cookiescherm van Google; met `-- --live` op de echte site

npm run dates                # wanneer elke pagina voor het laatst veranderde, voor de sitemap
npm run indexnow -- --dry    # welke pagina's Bing te horen zou krijgen; zonder --dry gaat het echt
```

**Vlak voor het samenvoegen hoort `npm run build && npm run dates`.** Het schrijft
`data/page-dates.json`, en de sitemap maakt daar de `<lastmod>` van. Google plant daarmee
wanneer het een pagina ophaalt die het al kende, maar alleen zolang de datums kloppen. Vergeet
je het, dan laat de sitemap de datum van de veranderde pagina's weg en zegt de build dat.

**De build stopt op een dood adres.** Verwijst een pagina naar een adres op deze site dat niet
bestaat, ook in de gegevens voor zoekmachines die je niet ziet, dan noemt `npm run build` de pagina
en het adres.

**Bouw niet terwijl een `check` loopt.** Hij leest `dist/`, en een nieuwe build haalt de bestanden
onder hem weg. `check` kijkt of een pagina klopt zolang je er niets aan doet, `check:clicks` of hij
het doet als je hem gebruikt. Draai ze allebei voor elke PR die de site verandert. Werken er twee
sessies tegelijk, geef `check:all` dan in één van de twee `FROM=1000 MAX=8`: met `FROM` delen ze hun
poorten niet, en met `MAX` raakt het geheugen niet op. Neem geen 2000, want dan botst er een deel met
Ollama op poort 11434.

**Na een verversing hoort `npm run maps`.** De kaarten in `public/maps/` zijn kopieën van de
cijfers. Vergeet je het, dan stopt `npm run build` met de naam van de kaart die achterloopt.

**Het land van de dag volgt uit de datum.** De volgorde staat vast in `src/lib/game.js`; wie daar
iets omwisselt, verandert ook het land van vandaag. Welke landen meedoen komt uit de data: elk land met
een cijfer voor het laatste jaar in alle zes. Worden dat er na een verversing minder dan 21, dan stopt
`npm run game:validate`. In een PR of bericht noem je nooit het land van een dag die nog komt.

**Stopt `npm run legal` op een land?** Dan heeft de Commissie de tekst van dat land veranderd.
Lees de nieuwe tekst en pas de lezing aan in `scripts/legal-ages.mjs`; werk nooit alleen de
vingerafdruk bij.

Elke bron heeft drie losse stappen (`:fetch`, `:build`, `:validate`) als je er één apart
wilt draaien. `npm run build` draait de validatie **niet** mee; dat doe je zelf.

`public/` bevat nu alleen nog statische bestanden: `css/ha.css`, de lettertypen, het
favicon, de kaarten, `robots.txt`, `ads.txt` en de sleutel van IndexNow (32 tekens, `.txt`).
Elke pagina komt uit `src/pages/`.

## Dataregels

Deze staan er omdat het eerder misging. Een vorige poging in deze repo had een map
`data/raw/` waarvan de eigen README zei: *"plausible demo figures"* — verzonnen data die
als echt op een website stond.

1. **Verzin nooit een statistiek.** Niet uit je hoofd, niet uit een zoekresultaat, niet
   "ongeveer", niet als plaatshouder. Elk getal komt uit een dataset die in de repo staat
   of die we reproduceerbaar ophalen.
2. **Kun je iets niet onderbouwen, schrijf het dan niet op.** Zeg dat de data ontbreekt.
   Een lege plek is beter dan een plausibel getal.
3. **`data/sources.md`** bevat per dataset: bron, code, periode, dekking, licentie en
   ophaaldatum. Geen dataset in de repo zonder regel daar.
4. **Elke metriekpagina heeft een zichtbare methodesectie**: bron, wat het cijfer is, wat
   het niet is, en de beperkingen.
5. **Geen enkel getal staat met de hand in een pagina.** Alles komt uit een lib die uit de
   data rekent. Bronnen publiceren bij, en een achtergebleven getal in een zin is precies
   de fout die niemand ziet.

### Twee soorten pagina's, en ze heten anders

- **Aggregaatpagina's** (alles wat er nu staat): gebouwd op gepubliceerde landencijfers.
  Die mogen vergelijken, rangschikken en afgeleide zinnen rekenen, maar **noemen zichzelf
  nooit een percentiel** en zeggen op de pagina wat het cijfer wél is. `/leaving-home/`
  is het model: Eurostat publiceert een middelpunt, dus de pagina zegt aan welke kant van
  het middelpunt je zit, en legt in een eigen blok uit waarom er geen percentiel staat.
- **Percentielpagina's** mogen alleen bestaan op **microdata** — records per respondent,
  met gewichten. Op dit moment heeft de site er geen (zie "Besloten op 24 oktober"). De
  regel staat hier klaar voor als er ooit weer een microdata-bron komt, niet omdat er nu
  iets onder valt.

### Vijf lessen die geld hebben gekost

De eerste vier uit de Eurostat-pagina, de vijfde uit de vermogenspagina. Allemaal
breder geldig dan de bron waar ze vandaan komen:

1. **Lees de definitie van een dataset, niet de titel.** `yth_demo_030` heet "estimated
   average age" en is volgens zijn eigen beschrijving de leeftijd waarop 50% niet meer
   thuis woont. Dat is een middelpunt, geen gemiddelde. De titel loog, de metadata niet.
2. **Vergelijk nooit over een reeksbreuk heen, en laat de code weigeren.** Eurostat vlagt
   breuken met `b`; in 2021 is de Labour Force Survey herzien en vrijwel elk land heeft
   die vlag. Het breukjaar is zelf een overgangsjaar (Portugal: 28,9 in 2019, 33,3 in
   2021, 30,1 in 2022). Over 2005 gerekend groeit de kloof tussen landen; binnen het
   vergelijkbare venster krimpt hij. `trend()` in `src/lib/leaving-home.js` weigert te
   rekenen als er een breuk in het venster valt. Een voetnoot was niet genoeg geweest.
3. **Houd aggregaten buiten landenlijsten.** EU27 en de eurozone staan in dezelfde
   dimensie als landen en zijn geen land.
4. **Laat elk land zijn eigen jaar dragen.** Het VK stopt in 2019, Montenegro in 2020,
   Türkiye in 2024. Eén ranglijst over verschillende jaren is geen ranglijst.
5. **Dezelfde uitgever is niet dezelfde meting.** De ECB publiceert huishoudvermogen
   twee keer: in de kwartaalrekeningen (DWA, wat op `/wealth/` staat) en in de enquête
   (HFCS, waar de leeftijdscijfers vandaan komen). De medianen verschillen 1,62x voor
   Nederland en 0,51x voor Kroatië — niet alleen in hoogte maar ook in richting, dus er
   is geen correctiefactor. De site zet ze daarom in gescheiden panelen, elk met zijn
   eigen bronregel, en geen enkele zin bevat een cijfer uit beide.

   *Gecorrigeerd 11 december 2026.* Hier stond dat DWA pensioenaanspraken bevat en de
   HFCS niet, en dat dát het verschil verklaarde. Dat klopt niet: `F62` heet bij de ECB
   "Life insurance and annuity entitlements", `F63` (pensioenaanspraken) zit niet in de
   download, en de HFCS sluit publieke en bedrijfspensioenen in zijn eigen definitie uit.
   Geen van beide telt ze dus mee. Het teken van het verschil wisselt bovendien per land,
   wat een ontbrekende post sowieso uitsluit. **Waar het verschil wél vandaan komt is niet
   nagerekend en wordt daarom niet beweerd.** De regel hierboven staat er los van en blijft
   onverkort gelden. De site en `data/sources.md` zijn hierop al aangepast.

### De poort

Elke dataset heeft een `validate-*.mjs` die **moet slagen voordat er iets gepubliceerd
wordt**. De poort rekent terug naar het ruwe antwoord in plaats van het gebouwde bestand
te geloven: elk cijfer, en bij Eurostat ook elke breukvlag. Bouw je een nieuwe bron, bouw
dan ook een poort — dat is geen extra, dat is het werk.

## Wanneer een pagina mag bestaan

Een pagina bestaat alleen als hij een vraag beantwoordt die **aantoonbaar verschilt** van
elke andere pagina, met een berekening die nergens anders staat.

**Landpagina's per metriek mogen** (besloten 24 oktober). De lat waar ze overheen moeten:
elke landpagina leest uit de data wat er aan dát land opvalt en schrijft dat op. Het model
staat in `src/pages/wealth/[country].astro` — die leest per land waar het vermogen in zit
en benoemt het verschil, in plaats van hetzelfde sjabloon met een ander cijfer.

Kun je per uitkomst niet uitleggen waarom die uniek waardevol is, dan komt de generator er
niet. Google's maart 2026-update strafte "data-aggregatie zonder synthese" letterlijk af.

**Resultaat- en deelpagina's krijgen `noindex`.** Duizenden geparametriseerde URL's laten
indexeren ís het patroon dat afgestraft wordt.

De hoofdzoekwoorden zijn bezet door World Population Review, Wikipedia en Our World in
Data, vaak met een AI Overview erboven. Richt op de Europa-variant en de staart, waar die
sites niet staan. Het onderzoek daarachter staat in `research/metric-shortlist.md`.

## Vormgeving

**Er is nog maar één vormtaal.** `public/css/ha.css` plus `src/layouts/BaseV2.astro`,
en elke pagina gebruikt die. De oude `style.css`, `Base.astro` en het Nederlandse
cluster zijn op 25 oktober 2026 verwijderd; de selector `html[lang="en"]` die beide
uit elkaar hield staat er nog en mag blijven, maar scheidt niets meer.

**De bovenkant van een metriekpagina is één onderdeel** (sinds 26 december 2026):
`StageMap.astro`, met `stageTop` op `BaseV2`. Het onderwerp is de h1, daaronder één zin met
het antwoord en ernaast de kaart, zodat een bezoeker beide ziet zonder te scrollen. De
cijfers voor die zin komen uit `pageTop()` in `src/lib/page-top.js`. Zet er niets boven.
`/retirement-age/` heeft een eigen bovenkant, `LegalAgeTop.astro`: leeftijden in jaren en
maanden, zonder reeks en zonder EU-cijfer, passen niet in het model van de andere. `/wealth/`
gebruikt sinds 27 december 2026 de gewone bovenkant; `stageOf()` in `src/lib/pages/wealth-index.js`
zet de ECB-bestanden om naar die vorm.

**De landentabel van een metriekpagina is `CountryTable.astro`**, met sorteerknoppen in de kop
en de CSV eronder. Op `/wealth/` zit er `WealthTable.astro` omheen, met de vier bedragen per land.

**De uitslag van `/which-country/` is geen percentiel en geen percentage.** Per vraag telt je plek in de
rij van landen (`src/lib/match.js`); zo weegt elk antwoord even zwaar. Zet er geen "87%" bij, want dat
klinkt precies en is het niet.

**Het land van de dag staat bovenaan de voorpagina** (`GameStrip.astro`), omdat Simeon wil dat het
makkelijk te vinden is (27 december 2026). Heeft de balk er geen link naar, zoals op een telefoon,
dan staat het bovenaan in het menu. `npm run check` kijkt of het spel en de landkeuze allebei in
het eerste scherm staan.

**Een artikel staat in `src/lib/notes.js`**, met drie vervolgartikelen in `next`. De build stopt
als een artikel er geen drie heeft of door minder dan twee andere wordt genoemd.

**Een grafiek krijgt nooit een ontbrekend cijfer.** `Math.min(null, 37.5)` en `Math.abs(null)`
zijn 0, en dat ging in december 2026 twee keer mis: 0,0% groei voor de eurozone in een artikel
dat live stond, en de EU op nul jaar werkzaam leven in een voorbeeldversie. Laat een onderdeel
weigeren, zoals `DumbbellChart.astro` doet, in plaats van het te tekenen.

Semantische HTML, toetsenbord werkt, skip-link en `aria-*` blijven. Vanilla JS, klein en
leesbaar. Onderdelen praten via gebeurtenissen op `document` (`ha:country`, `ha:age`,
`ha:submit`) en kennen elkaar verder niet.

Eventnamen voor de meting liggen vast, wijzig ze niet stilletjes:
`value_submitted` · `result_shared` · `second_metric_opened` · `methodology_opened`.

## Advertenties

**Het cookiescherm van Google staat aan; advertenties zijn er nog niet.** Simeon wil dat
scherm op de site. Het komt van Google mee met de advertentiecode, en alles hangt aan één
schakelaar, `ADS_ON` in `src/lib/ads.js`: de code, de knop in de voettekst en de tekst op
`/privacy/`. **Zet hem niet uit zonder het te vragen.** Een sessie deed dat op 26 december
2026 op eigen gezag, en de dag erna moest Simeon er zelf om vragen. `npm run check:consent`
kijkt of het scherm er staat en werkt.

**De huidige site is nog nooit door AdSense beoordeeld.** De afwijzing "Content van weinig
waarde" is van 6 februari 2026 en gaat over de oude site met reactietests. Google vraagt drie
dingen: goede eigen inhoud, onderhoud, en "oprechte interesse van gebruikers". Dat laatste is
het zwakke punt, dus eerst bezoekers en dan aanvragen; de knop drukt Simeon in. `ads.txt`
staat goed en blijft zoals hij is.

**EUDebtMap en HumanAverage krijgen een link naar elkaar zodra AdSense deze site heeft
goedgekeurd**, niet eerder (Simeon, 27 december 2026).

Plekken hoor je in het ontwerp mee te nemen: **nooit tussen invoer en antwoord**, wel
eronder, en let op layout shift.

## Werkwijze

- **Plan vooraf bij grote dingen**: een nieuwe pagina, een nieuwe databron, een
  verbouwing. Een fix, een tekstwijziging of een bug: gewoon doen en achteraf melden.
- **Eén sessie is eigenaar van een bestand.** Werkt er een andere sessie in `src/pages/x`,
  blijf eraf en stuur een bericht. Dit ging deze week twee keer mis: twee sessies in
  dezelfde bestanden, en een sessie die verdween mét de controlescripts in haar notities.
  **Wat je oplevert hoort in de repo, niet in je sessienotities.**
- **Kleine commits, één onderwerp per commit.** Engelse onderwerpsregel, Nederlandse
  toelichting met het waarom en de valkuil erin — zoals de bestaande historie.
- **Alles wat de site verandert gaat via een branch en een PR.** Vercel bouwt daar een
  voorbeeldversie van, en die link is hoe Simeon kijkt voordat er iets live gaat; zo is
  het op 24 oktober ook gegaan. Documentatie en onderzoeksnotities mogen rechtstreeks
  naar `main`. Mergen doet Simeon of doe je op zijn verzoek, nooit uit jezelf.
- **Geen ongevraagde refactors.** Kom je slechte code tegen buiten de opdracht, meld het,
  verander het niet.
- **Klopt een aanname van Simeon niet, corrigeer hem.** Direct, met bewijs, niet met een
  mening. De sterkste correcties in dit project kwamen uit de git-historie en uit de data
  zelf.
- **Herhaalt Simeon een beslissing nadat je bezwaar hebt gemaakt, dan is het besloten.**
  Noteer het en bouw door; maak niet twee keer hetzelfde punt.
- **Rapporteer eerlijk.** Werkt iets niet of is iets overgeslagen, zeg dat met het bewijs
  erbij.

## Buiten scope

- Accounts, login, backend, database. Het profiel leeft in `localStorage` onder één
  sleutel (`humanaverage:profile`: land, leeftijd, thema en het spel van vandaag), verlaat de browser niet, en de
  grens ligt daar hard.
- Een CMS, een nieuwsbrief, e-mailverzameling.
- Een percentiel op de bestaande reactietijd-, typ- en geheugentests: daar bestaat geen
  representatieve dataset van.
- Advertentieplekken op de pagina's, tot AdSense de site heeft goedgekeurd.

Op de later-lijst, dus niet "buiten scope" maar ook niet nu: **de geld-categorie**
(inkomen en vermogen). Het dagelijkse raadspel stond hier ook; dat is sinds 27 december 2026
gebouwd als `/game/`.

## Besloten op 24 oktober 2026

Uit het interview. Wat hier staat is beslist; wat nog niet gedaan is, staat erbij.

| Besluit | Status |
|---|---|
| De site is Europese landenvergelijkingen | Gedaan, live |
| Geen doelbedrag, geen ijkpunt | Genoteerd |
| **De Amerikaanse pagina's gaan eraf**: `/height/`, `/weight/`, `/play/`, plus de NHANES-pipeline, data en libs | Gedaan. De site ging van 48 naar 28 pagina's, de sitemap van 76 naar 56 URL's |
| Alle pagina's gaan naar de v2-vormtaal | Gedaan op 25 oktober. `Base.astro` en `style.css` bestaan niet meer |
| Landpagina's per metriek mogen, mits elke pagina eigen inhoud uit de data draagt | Gedaan voor vermogen: 21 pagina's die per land uit `composition` en `status` lezen |
| Plan vooraf alleen bij grote dingen | Vanaf nu |
| Eén sessie is eigenaar van een bestand | Vanaf nu |
| Geld-categorie naar de later-lijst | Genoteerd |

De shortlist in `research/metric-shortlist.md` houdt nog 25 kandidaten over; de zes
bovenste zijn gebouwd.

## Besloten op 25 oktober 2026

| Besluit | Status |
|---|---|
| Het mega menu vervangt de rij links in de balk | Gedaan. Eén ingang, een kaart per metriek met het kopcijfer |
| Het Nederlandse cluster gaat eraf, niet op noindex | Gedaan. 29 pagina's weg, 28 URL's geven nu 404 |
| Artikelen komen op `/notes/`, want `/articles/` was bezet | De eerste staat er; een index pas bij de derde |
| Geen advertentiecode of cookiepagina vóór de CMP | Blijft staan. AdSense wees af op "content van weinig waarde" |
