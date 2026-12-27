# Databronnen

Elke dataset die de site gebruikt staat hier, met bron, periode, omvang, licentie en
ophaaldatum. Staat een dataset hier niet, dan mag er geen cijfer van op de site.

De ruwe bestanden staan niet in git (`.gitignore`). Reproduceerbaarheid komt van de
URL's en SHA-256-checksums in `scripts/lib/nhanes.mjs`: `node scripts/fetch-nhanes.mjs`
weigert te draaien als CDC een bestand heeft gewijzigd.

---

## NHANES — National Health and Nutrition Examination Survey

> **Niet meer in gebruik sinds 24 oktober 2026.** De percentielpagina's op Amerikaanse
> microdata (`/height/`, `/weight/`, `/play/`) zijn die dag van de site gehaald en de
> pipeline, de data en de libs zijn verwijderd; de site richt zich op Europese
> landenvergelijkingen. Deze sectie blijft staan omdat de validatie hieronder de
> NCHS-publicatie tot op de decimaal reproduceert, en dat is het bewaren waard als
> maatstaf voor wat een poort moet kunnen. Alles hieronder beschrijft dus wat er wás,
> niet wat er is: `data/percentiles/` bestaat niet meer. Terug te halen via git
> (`git show 0f41e4e:data/percentiles/height.json`).

**Uitgever** CDC / National Center for Health Statistics (NCHS), Verenigde Staten
**Licentie** Publiek domein. Werk van de Amerikaanse federale overheid, vrij te
gebruiken en te herverdelen. NCHS vraagt om bronvermelding, geen toestemming.
**Opgehaald** 30 augustus 2026, van `https://wwwn.cdc.gov/Nchs/Data/Nhanes/Public/`
**Gebruikt voor** lengte- en gewichtspercentielen naar leeftijd en geslacht

### Bestanden

| Cyclus | Periode | Bestand | Records | Variabelen | Gewichtsvariabele |
|---|---|---|---|---|---|
| P | 2017 – maart 2020 (pre-pandemie) | `P_DEMO.xpt` | 15.560 | 29 | `WTMECPRP` |
| P | 2017 – maart 2020 (pre-pandemie) | `P_BMX.xpt` | 14.300 | 22 | — |
| L | augustus 2021 – augustus 2023 | `DEMO_L.xpt` | 11.933 | 27 | `WTMEC2YR` |
| L | augustus 2021 – augustus 2023 | `BMX_L.xpt` | 8.860 | 22 | — |

Na koppeling op respondentnummer, filtering op een geldig MEC-onderzoeksgewicht en
beperking tot leeftijd 18 t/m 79: **14.384 respondenten**, waarvan 14.198 met een
gemeten lengte en 14.191 met een gemeten gewicht.

### Waarom deze twee cycli

Verder terug poolen levert geen precisie meer op. Gewogen percentielen voor de lengte
van mannen van 20 jaar en ouder:

| Pool | n | p5 | p50 | p95 |
|---|---|---|---|---|
| alleen 2021–2023 | 2.690 | 162,2 | 175,2 | 187,3 |
| **2017–2023 (P+L, gekozen)** | **6.751** | **162,7** | **175,1** | **187,3** |
| 2013–2023 (+ H en I) | 11.985 | 162,8 | 175,4 | 187,5 |

Van 2.690 naar 6.751 respondenten verschuift de mediaan 0,1 cm; de schatting is dus al
stabiel. Nog eens verdubbelen voegt alleen tien jaar oudere data toe en verschuift de
percentielen ~0,25 cm omhoog. Recentheid weegt hier zwaarder dan steekproefomvang.

De cycli P en J (2017–2018) overlappen elkaar — P bevat J — en mogen daarom nooit samen
worden gebruikt.

### Bewerkingen

- **Weging.** Elke respondent telt mee met zijn MEC-onderzoeksgewicht. NHANES
  oversamplet bepaalde groepen; ongewogen rekenen is niet "iets minder precies" maar
  fout. Ter illustratie: het ongewogen gemiddelde voor mannen 20+ in 2017–2018 is
  173,4 cm, het gewogen gemiddelde 175,2 cm.
- **Cycli combineren.** P beslaat ~3,2 jaar, L beslaat 2 jaar. Elk gewicht wordt
  geschaald naar het aandeel van de totale periode. Bij even lange cycli is dat exact
  de gangbare NCHS-regel "deel door het aantal cycli".
- **Leeftijd 80 verwijderd.** NHANES top-codeert leeftijd: iedereen van 80 jaar en
  ouder krijgt de waarde 80. Die groep is dus geen leeftijdsjaar (bij mannen 427
  personen tegenover 66 op leeftijd 79) en zou de curve aan de bovenkant vervormen.
- **Gepubliceerd bereik 20 t/m 79.** Leeftijden 18 en 19 doen wel mee als
  ondersteuning voor de kernel aan de onderrand, maar krijgen geen eigen uitkomst.
  Percentielen voor tieners horen bij groeicurves, niet bij dit product.
- **Gladstrijken.** Per leeftijd tellen omliggende leeftijden mee via een
  tricube-kernel met bandbreedte 6 jaar; daarna gewogen kwantielen. Achter elke
  leeftijdscel zitten minimaal 254 effectieve respondenten.

### Validatie

`node scripts/validate-percentiles.mjs` moet slagen voordat er iets wordt gepubliceerd.
De externe controle vergelijkt met CDC/NCHS FastStats "Body Measurements"
(pagina gelezen op 30 augustus 2026), dat citeert uit *Anthropometric Reference Data
for Children and Adults: United States, August 2021–August 2023*, tabellen 4, 8 en 12.

| Grootheid | Berekend | Gepubliceerd |
|---|---|---|
| Lengte mannen 20+ | 68,92 → 68,9 inch | 68,9 |
| Gewicht mannen 20+ | 199,04 → 199,0 lb | 199,0 |
| Lengte vrouwen 20+ | 63,48 → 63,5 inch | 63,5 |
| Gewicht vrouwen 20+ | 171,77 → 171,8 lb | 171,8 |

Alle vier reproduceren de publicatie exact. Ter controle is ook de buikomtrek nagerekend
(mannen 40,55 → 40,6 tegen gepubliceerd 40,6; vrouwen 38,55 tegen gepubliceerd 38,5 — die
laatste valt precies op de afrondingsgrens). Buikomtrek gebruiken we verder niet.

Daarnaast draaien er twee interne controles die geen externe bron nodig hebben: de
gedecodeerde BMI komt overeen met gewicht gedeeld door lengte in het kwadraat (maximale
afwijking 0,0500, precies de afrondingsmarge), en de som van de steekproefgewichten komt
uit op de werkelijke Amerikaanse volwassenenpopulatie.

### Bronvermelding op de site

> Centers for Disease Control and Prevention (CDC), National Center for Health
> Statistics (NCHS). National Health and Nutrition Examination Survey, 2017–March 2020
> and August 2021–August 2023. U.S. Department of Health and Human Services.

---

## ECB — vermogen van Europese huishoudens

**Uitgever** Europese Centrale Bank (ECB), Distributional Wealth Accounts (DWA)
**Licentie** Vrij hergebruik, uitdrukkelijk ook commercieel. **Gelezen bij de bron op
24 oktober 2026**: https://www.ecb.europa.eu/stats/ecb_statistics/governance_and_quality_framework/html/usage_policy.en.html

> "The ESCB is committed to providing its statistics free of charge as a public good of
> high quality irrespective of any subsequent commercial or non-commercial use."

Twee voorwaarden: de bron moet genoemd worden, en de statistieken inclusief metadata
mogen niet gewijzigd worden. Beide gehaald — de pagina citeert "European Central Bank,
Distributional Wealth Accounts" met de periode, en toont de gepubliceerde cijfers
ongewijzigd. Wat de site eromheen rekent (waar je bedrag tussen twee groepsgemiddelden
valt) is eigen tekst naast die cijfers, geen aanpassing ervan.
**Opgehaald** 27 december 2026 (eerste keer op 5 september)
**Gebruikt voor** `/wealth/` en `/wealth/<land>/`: mediaan en verdeling van het
huishoudvermogen per land. Sinds 27 december 2026 ook `/wealth/data.csv`: de mediaan en de drie
gemiddelden van de tabel op `/wealth/`, per land en voor de eurozone, met het kwartaal

### Opvraag

| | |
|---|---|
| API | `https://data-api.ecb.europa.eu/service/data/DWA` |
| Reekssleutel | `Q..S14..LE.....` vanaf `2023-Q1`, formaat `csvdata` |
| Waarnemingen | 286.990, waarvan 21.214 netto vermogen |
| Periodes | 14 kwartalen, 2023-Q1 t/m 2026-Q2 |
| Gebieden | 23: 21 landen plus de aggregaten `I9` en `I10` (eurozone), die niet in de landenlijst horen |

Geen checksum op het ruwe antwoord: de ECB publiceert elk kwartaal bij, dus een
veranderend antwoord is correct gedrag. Wat we vastleggen is de opvraagdatum en de
gevonden periodes in `data/raw/dwa/fetch-log.json`.

### Welke eurozone

De ECB publiceert de eurozone per samenstelling, elk met een eigen code
([codelijst CL_AREA](https://data-api.ecb.europa.eu/service/codelist/ECB/CL_AREA/latest), gelezen
op 27 december 2026):

| Code | Naam bij de ECB | In de data | Mediaan 2025-Q4 | Mediaan 2026-Q2 |
|---|---|---|---|---|
| `I9` | Euro area 20 (fixed composition) as of 1 January 2023 | 2023-Q1 t/m 2025-Q4 | € 166.821 | geen |
| `I10` | Euro area 21 (fixed composition) as of 1 January 2026 | 2023-Q1 t/m 2026-Q2 | € 155.062 | € 158.654 |

Het verschil is Bulgarije, dat [op 1 januari 2026 de euro kreeg](https://www.ecb.europa.eu/euro/changeover/bulgaria/html/index.en.html).
"Fixed composition" betekent dat ook de eerdere kwartalen over dezelfde 21 landen gaan, dus de lijn
door de tijd vergelijkt gelijk met gelijk. De ECB publiceert Bulgarije in deze rekeningen niet apart.
In de tabel staan daarom 20 eurolanden en Hongarije.

De site gebruikte `I9` tot 27 december 2026. Die reeks stopte een halfjaar eerder dan de landen, en
dat werd aangezien voor een eurozone die achterloopt. Nu kiest `EURO_AREA` in `scripts/lib/dwa.mjs`
de samenstelling. `build-wealth.mjs` stopt op een gebied dat het niet kent, en `validate-wealth.mjs`
als een andere samenstelling verder doorloopt dan de gekozen.

### Waarom DWA en niet HFCS

De HFCS-microdata zou percentielen toelaten, maar vereist een formele aanvraag bij de
ECB (paspoort, cv, aanvraagformulier) en ververst eens per drie à vier jaar. DWA is vrij
opvraagbaar en komt elk kwartaal uit. Wat we inleveren is de leeftijdsindeling; wat we
terugkrijgen is actualiteit plus een indeling naar woonsituatie en werkstatus, die voor
vermogen meer zegt dan leeftijd.

### Waarom hier geen percentiel staat

**DWA publiceert per groep het gemiddelde, niet de grens van die groep.** We kennen dus
het gemiddelde vermogen van het zevende deciel, maar niet waar dat deciel begint. "Je zit
op het 63e percentiel" is daarmee niet te onderbouwen. Wat wel mag, en wat de pagina doet:
de mediaan (die publiceert DWA exact) en "jouw bedrag ligt tussen het gemiddelde van
deciel X en dat van deciel Y".

### Drie valkuilen, alle drie in de code vastgelegd

1. Netto vermogen staat onder `ACCOUNT_ENTRY` = `N` (Net), niet `A` (Assets). Een
   sleutel met alleen `A` levert stilzwijgend alles op behalve het belangrijkste cijfer.
2. Schulden komen als negatieve bedragen binnen.
3. `F5`, `F51` en `F_NNA` zijn optelposten die dubbeltellen als je ze meeneemt.

### Validatie

`node scripts/validate-wealth.mjs` moet slagen voordat er iets wordt gepubliceerd. Zeven
controles; gedraaid op 27 december 2026, allemaal geslaagd:

| Controle | Uitkomst |
|---|---|
| Bedragen in euro's, niet in duizenden | alle groepen plausibel |
| Gemiddelde boven de mediaan (vermogen is scheef) | 21 landen, hoogste verhouding 3,7× |
| Groepen lopen op: B50 < Q3 < D8 < D9 < D10 | 21 landen |
| Huiseigenaren bezitten meer dan huurders | 20 landen |
| **Som van alle posten = gepubliceerd netto vermogen** | grootste afwijking **0,10%** bij GR/B50 |
| Dekking: ≥18 landen met mediaan, ≥8 kwartalen historie | 21 landen, alle kwartalen |
| De eurozone is de samenstelling die het verst doorloopt, en haar balans sluit ook | `I10` t/m 2026-Q2 |

De vijfde is de scherpste die deze dataset toelaat: ontbreekt er een post, telt een
optelpost dubbel of zit er een schaalfout in, dan sluit de balans niet. Alle drie zijn
onzichtbaar op de pagina zelf.

### Bronvermelding op de site

> European Central Bank, Distributional Wealth Accounts, 2026-Q2.

---

## ECB — vermogen naar leeftijd (HFCS)

**Uitgever** European Central Bank
**Bron** Household Finance and Consumption Survey, golf 2023, statistische tabellen
(bijgewerkt 15 oktober 2026)
**Opgehaald** 31 oktober 2026
**Licentie** zie de ECB-sectie hierboven
**Gebruikt voor** `/wealth/by-age/`, de leeftijdssectie op de 21 landpagina's en het
tweede paneel in het formulier op `/wealth/`

Dezelfde uitgever als de sectie hierboven, en toch een aparte bron — dat is het
belangrijkste wat hier staat.

### De reden dat deze bron erbij moest

De vraag was: iemand van 30 vergelijken met de landmediaan is onzinnig, want die
mediaan bevat mensen die veertig jaar langer hebben opgebouwd. Vier bronnen nagelopen
op 31 oktober 2026:

| Bron | Leeftijd? | |
|---|---|---|
| ECB DWA | **nee** | 29 groepen in `CL_DWA_GRP`: decielen, kwintielen, top 5/10%, woonsituatie, werkstatus. Geen leeftijd |
| Eurostat ICW | **nee** | 59 tabellen; leeftijd zit in spaarquote, consumptie, btw en dissparen — nooit bij netto vermogen. Alles 2020 |
| OECD Wealth Distribution Database | **nee** | Dimensies: land, maat, eenheid, statistiek, drempel. Geen leeftijd |
| ECB HFCS | **ja** | Zes groepen, mediaan én gemiddelde, met standaardfouten, 22 landen |

De HFCS staat niet op de ECB-data-API (van de 106 stromen is er geen HFCS). De tabellen
komen als zip met één xlsx erin; `scripts/lib/xlsx.mjs` leest die met alleen
`node:zlib`, zonder dependency.

### De twee ECB-bronnen meten niet hetzelfde

**Geen van beide telt publieke en bedrijfspensioenen mee.** Hier stond tot 11 december 2026
het omgekeerde — dat DWA ze wél bevatte en dat dát het hele verschil was. Nagerekend bij de
bron klopt dat niet:

- De post die de site "Pensions and insurance" noemt is `F62`, en die heet bij de ECB
  **"Life insurance and annuity entitlements of households"**. Dat staat in de kolom `TITLE`
  van het opgehaalde bestand.
- `F63`, pensioenaanspraken, heeft **geen enkele reeks** in de DWA-download.
- De HFCS zegt het zelf in zijn eigen definitieveld: *"The current value of public and
  occupational pension plans is not included."*

De tabel hieronder weerlegt de oude verklaring trouwens op eigen kracht. Zat er in DWA een
post die in de HFCS ontbreekt, dan zou DWA overal hóger uitkomen. Het verschil wisselt van
teken, en daarmee valt die verklaring af.

**Waar het verschil dan wél vandaan komt, staat hier niet.** De twee meten anders — een
kwartaalrekening tegenover een enquête — maar welk deel daarvan het verschil maakt, is
hier niet nagerekend en wordt dus niet beweerd. De regel eronder verandert er niet door:

| | DWA (2026-Q1) | HFCS (golf 2023) | |
|---|---|---|---|
| Ierland | €437k | €258k | 1,69x |
| Nederland | €232k | €144k | 1,62x |
| Hongarije | €105k | €76k | 1,39x |
| *midden van de 21* | | | *1,09x* |
| Portugal | €106k | €143k | 0,74x |
| Litouwen | €43k | €72k | 0,59x |
| Kroatië | €59k | €117k | 0,51x |

Niet alleen de hoogte verschilt maar ook de richting, en dat sluit elke correctiefactor
uit. De site zet daarom nooit een cijfer uit de ene bron naast een cijfer uit de andere:
de leeftijdslaag draagt haar eigen totaalmediaan uit de enquête zelf. Op `/wealth/` staan
het daarom twee panelen met een eigen bronregel, niet één paneel met een extra regel.

### Elk land draagt zijn eigen veldwerkperiode

"Golf 2023" is een etiket, geen jaartal. Het veldwerk loopt van **oktober 2022**
(Spanje) tot **juli 2025** (Griekenland); Nederland is mei–juni 2023, Litouwen september
2024 tot maart 2025. Dezelfde regel als bij de Eurostat-metrieken: één jaartal boven alle
landen zou onwaar zijn, dus elk land toont het zijne en `/wealth/by-age/` zet ze alle 21
onder elkaar.

### Wat de poort controleert

`npm run hfcs:validate` leest de ruwe zip opnieuw en rekent **572 cijfers** terug naar
het tabblad. Daarnaast:

- de SHA-256 van de zip klopt met het ophaallog, en het gebouwde bestand draagt dezelfde
- A3 (medianen) en A4 (gemiddelden) hebben dezelfde kolomvolgorde — anders horen de
  gemiddelden bij de verkeerde landen
- geen enkele leeftijdsgroep zonder mediaan én gemiddelde (132 groepen)
- het gemiddelde ligt overal boven de mediaan, want vermogen is scheef naar boven
- de totaalmediaan ligt tussen de laagste en hoogste groepsmediaan; dat is rekenkundig
  verplicht en daarom een goede test op een kolomverschuiving
- elk land heeft een veldwerkperiode die ook zo in het tabblad staat

Die derde en vijfde controle staan er niet voor niets: de fout die tijdens het bouwen
werkelijk optrad was een verschuiving van één kolom, doordat zelfsluitende cellen
(`<c r="A5" s="8"/>`) een regex braken die altijd een sluittag verwachtte. Dat geeft geen
foutmelding, alleen de cijfers van België bij Tsjechië.

### Niet gebouwd

**Tsjechië** staat wel in de tabellen maar niet op de site: DWA heeft het niet, dus er is geen
actueel cijfer om de leeftijdsgroepen naast te zetten. De code weigert het
land expliciet (`NOT_BUILT` in `scripts/lib/hfcs.mjs`) in plaats van het stil weg te laten.

**Een schatting naar vandaag** is er niet. Je zou elke leeftijdsgroep kunnen schalen met
hoeveel de landmediaan in DWA sinds het veldwerk bewoog, maar dat rust op de aanname dat
alle leeftijden meebewogen met het land, en zo'n opgehoogd getal wordt geciteerd zonder
de voetnoot. Wat er staat is wat de ECB publiceert.

### Bronvermelding op de site

> European Central Bank, Household Finance and Consumption Survey, wave 2023.

---

## Eurostat — jongeren die het ouderlijk huis verlaten

**Uitgever** Eurostat (Statistical Office of the European Union)
**Licentie** Hergebruik toegestaan, ook commercieel, met bronvermelding en zonder
schriftelijke licentie. **Gelezen bij de bron op 24 oktober 2026**:
https://ec.europa.eu/eurostat/en/help/copyright-notice (de oudere URL
`/about-us/policies/copyright` geeft 404 en was de reden dat dit zo lang openstond).

> "Reuse of statistical data, metadata, publications, and other dissemination tools
> published on this website for commercial or non-commercial purposes is authorised
> provided the source is acknowledged."

**Eén uitzondering raakt deze site.** Hetzelfde bericht sluit van commercieel hergebruik
uit: *"Data for countries other than: Member States of the European Union (EU), Member
States of the European Free Trade Association (EFTA), official EU acceding and candidate
countries"*, met daarbij *"the user will need to eliminate these data from the tables
before reusing them commercially"*. Zie "Uitgesloten landen" hieronder.
**Opgehaald** 20 december 2026, via de dissemination-API (geen sleutel nodig)
**Gebruikt voor** `/leaving-home/`: de leeftijd waarop de helft van de jongeren niet meer
bij de ouders woont, per land

### Dataset

| | |
|---|---|
| Code | `yth_demo_030` |
| Titel | Estimated average age of young persons leaving the parental household |
| DOI | [10.2908/YTH_DEMO_030](https://doi.org/10.2908/YTH_DEMO_030) |
| Metadata | https://ec.europa.eu/eurostat/cache/metadata/en/lfst_hh_esms.htm |
| Bijgewerkt door Eurostat | 16 april 2026 |
| Dimensies | freq (A) × unit (AVG) × sex (T/M/F) × geo (36) × time (2000–2025) |
| Waarnemingen | 2.331 |

### Wat het cijfer is, en wat het níet is

De titel van de dataset zegt "estimated average age", maar de definitie die Eurostat zelf
bij de dataset meelevert zegt iets anders: de leeftijd waarop 50% van de bevolking niet
meer in een huishouden met de ouder(s) woont, op basis van de EU Labour Force Survey. Dat
is een middelpunt, geen gemiddelde. De site volgt de definitie en benoemt het verschil op
de pagina zelf.

Omdat er per land één getal is en geen verdeling, kan hier **geen percentiel** uit. De
pagina zegt dat expliciet. Dat is het verschil met de NHANES-pagina's, die wel op
microdata draaien.

### Dekking

Na aftrek van de twee aggregaten (`EU27_2020`, `EA21`) en het VK (zie "Uitgesloten landen")
blijven er 33 landen over. **31 daarvan hebben een cijfer voor 2025.** Twee lopen achter en
worden op de site met hun eigen jaar getoond: Montenegro (2020) en Türkiye (2024). De VS, Canada
en Australië zitten niet in deze dataset.

### Reeksbreuken — belangrijk

Eurostat vlagt waarnemingen met `b` ("break in time series"). In 2021 is de European
Labour Force Survey herzien en **vrijwel elk land heeft daar een breuk**; daarnaast staan
er oudere breuken in losse landen. Het breukjaar zelf is bovendien een overgangsjaar:

| Land | 2019 | 2021 (breuk) | 2022 | 2025 |
|---|---|---|---|---|
| Portugal | 28,9 | 33,3 | 30,1 | 28,8 |
| Zweden | 17,8 | 22,0 | 21,6 | 23,1 |

Een vergelijking met bijvoorbeeld 2005 levert daardoor een getal op dat echt lijkt en
niets betekent. De build legt per land de breukjaren vast en berekent `comparableSince`
= het eerste jaar ná de laatste breuk (nu 2022). `trend()` in `src/lib/leaving-home.js`
weigert te rekenen als er alsnog een breuk in het venster valt, en
`validate-leaving-home.mjs` controleert dat.

### Bewerkingen

`node scripts/fetch-eurostat.mjs` haalt het JSON-stat-antwoord naar `data/raw/eurostat/`
(gitignored) met een fetch-log; `build-leaving-home.mjs` schrijft
`data/leaving-home/index.json`. Geen checksum op het ruwe bestand: Eurostat publiceert
bij, dus een veranderend antwoord is correct gedrag en geen fout. In plaats daarvan
controleert het fetch-script het dataset-label, zodat een stille codewissel niet
ongemerkt doorkomt.

### Validatie

`node scripts/validate-leaving-home.mjs` moet slagen voordat er iets wordt gepubliceerd.
De controle rekent elk gepubliceerd cijfer én elke breukvlag terug naar het ruwe
antwoord, controleert dat aggregaten niet als land zijn geteld, dat elk land zijn eigen
jaar meedraagt, en dat het vergelijkbare venster werkelijk breukvrij is.

### Bronvermelding op de site

> Eurostat, *Estimated average age of young persons leaving the parental household*
> (`yth_demo_030`), bijgewerkt 16 april 2026. Afgeleid van de EU Labour Force Survey.

---

## Eurostat — de acht metrieken naast leaving-home

**Uitgever** Eurostat
**Licentie** zie de Eurostat-sectie hierboven; dezelfde voorwaarden, inclusief de
uitsluiting van landen buiten EU, EFTA en de kandidaat-landen
**Opgehaald** 2026-12-20: alles in de tabel hieronder in een keer, zodat geen twee doorsneden
uit verschillende uitgaven naast elkaar staan. Uitgaven van Eurostat: `une_rt_m` 18 december;
`ilc_lvph01`, `ilc_lvho32` en `ilc_lvho04` 16 december; `lfsa_ewhuis`, `lfsa_eppga`, `demo_find`
en `lfso_23pens03` 10 december; `hlth_hlye` 17 juli; `lfsi_dwl_a` 17 april
**Gebruikt voor** de metriekpagina's buiten `/leaving-home/`

Alle acht komen door dezelfde pipeline: `npm run metrics` haalt op, bouwt en
valideert ze met `scripts/lib/metric-build.mjs`. De regels die bij leaving-home geld
hebben gekost staan daar één keer en gelden dus overal: aggregaten buiten de
landenlijst, elk land draagt zijn eigen jaar, en nooit rekenen over een reeksbreuk heen.

| Code | Pagina | Reeks | Laatste | Landen | Breukjaren | Vergelijkbaar venster | Naar geslacht |
|---|---|---|---|---|---|---|---|
| `lfsi_dwl_a` | /working-life/ | 2000–2025 | 2025 | 32 | 0 | 2000–2025 | ja |
| `ilc_lvph01` | /household-size/ | 2003–2025 | 2025 | 31 | 9 | **geen** | nee |
| `ilc_lvho32` | /dwelling-size/ | 2023 | 2023 | 33 | 0 | **één jaar** | nee |
| `hlth_hlye` | /healthy-years/ | 2004–2024 | 2024 | 28 | 16 | **geen** | ja |
| `lfsa_ewhuis` | /working-hours/ | 1983–2025 | 2025 | 35 | 27 | **geen** | ja |
| `lfso_23pens03` | /pension-age/ | 2023 | 2023 | 31 | 0 | **één jaar** | ja |
| `demo_find` | /first-child/ | 1960–2024 | 2024 | 37 | 13 | **geen** | nee |
| `une_rt_m` | /unemployment/ | 2021-12–2026-11 | 2026-10 | 29 | 1 | 2023-11–2026-10 | ja |
| `une_rt_m` (`Y_LT25`) | /unemployment/by-age/ | 2021-12–2026-11 | 2026-09 | 33 | 3 | 2025-02–2026-09 | ja |
| `une_rt_m` (`Y25-74`) | /unemployment/by-age/ | 2021-12–2026-11 | 2026-10 | 28 | 1 | 2023-11–2026-10 | ja |
| `lfsa_ewhuis` (`FT`) | artikel over de voltijdweek | 1983–2025 | 2025 | 35 | 27 | **geen** | ja |
| `lfsa_ewhuis` (`PT`) | artikel over de voltijdweek | 1983–2025 | 2025 | 35 | 27 | **geen** | ja |
| `lfsa_eppga` | artikel over de voltijdweek, tabel en vraag op /working-hours/ | 1983–2025 | 2025 | 35 | 27 | **geen** | ja |
| `lfsa_ewhais` | tabel op /working-hours/, artikel over de voltijdweek | 1983–2025 | 2025 | 35 | 27 | **geen** | ja |
| `ilc_lvho32` (`QU1`) | artikel over woninggrootte, vraag op /dwelling-size/ | 2023 | 2023 | 33 | 0 | **één jaar** | nee |
| `ilc_lvho32` (`QU5`) | artikel over woninggrootte, vraag op /dwelling-size/ | 2023 | 2023 | 33 | 0 | **één jaar** | nee |
| `ilc_lvho04` (`TOTAL`, `B_60`, `A_60`) | artikel over woninggrootte | 2003–2025 | 2025 | 31 | 12 | **geen** | nee |

De twee `une_rt_m`-regels onder de hoofdregel zijn **geen aparte metrieken** maar dezelfde
dataset met een andere doorsnede op `age`. Ze staan niet in de catalogus en dus niet in het
menu, en ze delen de tint van de hoofdpagina. De regels daaronder, vanaf `lfsa_ewhuis` (`FT`),
zijn ook geen metrieken: doorsneden en datasets voor een artikel, zonder eigen pagina. De twee
paragrafen hieronder zeggen waarvoor.

### Voltijd, deeltijd en het deeltijdaandeel (5 december 2026)

**Opgehaald** 2026-12-20, alle drie uit de uitgave van Eurostat van 10 december 2026, dezelfde
als het totaal van `lfsa_ewhuis`. Dat is nagekeken in `data/raw/eurostat/fetch-log.json`
(`eurostatUpdated`), want drie doorsneden uit twee verschillende uitgaven zouden niet bij elkaar
passen. Met die uitgave heeft ook Montenegro een cijfer voor 2025, dus het zijn er nu 35.

- **`lfsa_ewhuis` met `worktime=FT` en `worktime=PT`** (`working-hours-fulltime`,
  `working-hours-parttime`): de gebruikelijke weekuren van alleen voltijd- of alleen
  deeltijdwerkers. Verder dezelfde doorsnede als het totaal op /working-hours/: 20 tot 64 jaar,
  werkenden (`EMP`), alle beroepen. Geen eigen metriek en geen methodeblok: dezelfde dataset,
  definitie, dekking en uitgave als het blok van `lfsa_ewhuis` op /method/.
- **`lfsa_ewhais`** (`working-hours-actual`): de uren die mensen in de week van de enquête echt in
  hun hoofdbaan hebben gewerkt, 20 tot 64 jaar, voltijd en deeltijd samen. Reeks 1983–2025,
  35 landen op 2025, opgehaald op 26 december 2026. Overuren tellen mee, ziekte, vakantie en reistijd
  niet: zo staat het in [Eurostats nieuwsbericht van 27 mei 2026](https://ec.europa.eu/eurostat/web/products-eurostat-news/w/ddn-20260527-1),
  dat dezelfde cijfers noemt. Staat in de tweede tabel op /working-hours/.
- **`lfsa_eppga`** (`part-time-share`): het aandeel deeltijdwerkers in alle werkenden, in
  procenten, 20 tot 64 jaar. Eurostats eigen titel: "Persons in part-time employment by age - %
  of total employment". Wel een eigen blok op /method/, want het is een eigen dataset.

**Waarom het aandeel gepubliceerd moest zijn en niet uitgerekend.** Uit het totaal, de voltijd-
en de deeltijduren valt een aandeel terug te rekenen: voor Nederland 6,1 / 15,4 ≈ 40%. Dat is
een eigen schatting (dataregel 1), en hij klopt niet eens precies: wie geen antwoord gaf op
voltijd of deeltijd (`NRP`) zit wel in het totaal en in geen van beide. `lfsa_eppga` is het
cijfer dat Eurostat zelf publiceert.

**Voltijd en deeltijd zijn niet overal op dezelfde manier geteld.** Meestal is het wat de
werkende zelf zegt. In Nederland en IJsland geldt een grens van 35 uur, in Noorwegen krijgt wie
32 tot 36 uur werkt de vraag voorgelegd, en in Zweden geldt een grens voor zelfstandigen.
Bron: Eurostat, Statistics Explained, "Actual and usual hours of work" (data uit mei 2026,
gelezen op 5 december 2026):
https://ec.europa.eu/eurostat/statistics-explained/index.php?title=Actual_and_usual_hours_of_work.
Het artikel zegt dit, omdat het precies het Nederlandse cijfer raakt; de grenzen staan als
constanten met deze bron in `src/lib/full-time.js`.

**De poort** is dezelfde als voor elke metriek (`npm run metrics:validate`): elk cijfer en elke
breukvlag teruggerekend naar het ruwe antwoord. De laatste breuk valt in 2024, dus er is geen
vergelijkbaar venster en het artikel vergelijkt geen jaren.

### Woninggrootte naar inkomen, en kamers per persoon (5 december 2026)

**Opgehaald** 2026-12-20, alles uit de uitgave van Eurostat van 16 december 2026, ook het
kopcijfer op /dwelling-size/.

- **`ilc_lvho32` met `quant_inc=QU1` en `quant_inc=QU5`** (`dwelling-size-q1`,
  `dwelling-size-q5`): de gemiddelde oppervlakte van de woning in m² voor het armste en het
  rijkste vijfde naar inkomen, `tenure` TOTAL. Geen eigen methodeblok: dezelfde dataset,
  definitie, dekking en uitgave als het blok van de woninggrootte.
- **`ilc_lvho04`** (`rooms-per-person`, `rooms-per-person-poor`, `rooms-per-person-nonpoor`):
  het gemiddelde aantal kamers per persoon, voor alle huishoudtypen samen (`hhcomp` TOTAL),
  voor iedereen en onder en boven de armoedegrens (60% van het mediane equivalente inkomen
  van het eigen land). Eurostats eigen titel: "Average number of rooms per person by type of
  household and income group from 2003". Wel een eigen blok op /method/.

**De definities**, uit Eurostats methodepagina "EU statistics on income and living conditions
(EU-SILC) methodology - housing conditions" (gelezen op 5 december 2026):
https://ec.europa.eu/eurostat/statistics-explained/index.php?title=EU_statistics_on_income_and_living_conditions_(EU-SILC)_methodology_-_housing_conditions.
Kamers per persoon is per persoon gewogen: het aantal kamers van het huishouden gedeeld door
het aantal leden, gemiddeld over de mensen. Een kamer is minstens 4 m²; een keuken telt alleen
als er ook iets anders in gebeurt.

**Twee maten, gescheiden gehouden (les 5).** Vierkante meters per woning tegen kamers per
persoon, en kwintielen tegen de armoedegrens: er is geen getal dat de twee verbindt. Het
artikel zet ze in eigen alinea's, en geen zin bevat een cijfer uit allebei. Huishoudgrootte
per inkomensvijfde publiceert Eurostat niet; ruimte per persoon naar inkomen staat daarom
nergens op de site.

**Welke doorsnede, en waarom.** `ilc_lvho04` stond in NOT_BUILT omdat de doorsnede een keuze
vroeg (zie hieronder). Voor dit artikel is het alle huishoudtypen samen, want het gaat over
iedereen. Het artikel gebruikt 2023, het jaar van de oppervlakte, en noemt 2025 als het laatste
jaar; een metriekpagina met een kaart zou de keuze opnieuw moeten maken.

**De poort** is dezelfde als voor elke metriek (`npm run metrics:validate`). De oppervlakte heeft
één jaargang; de kamers breken het laatst in 2025, dus het artikel vergelijkt geen jaren.

### `une_rt_m` is de eerste maandreeks, en dat verandert vier dingen

**Opgehaald** voor het eerst op 2026-10-27, het laatst op 2026-12-20 · **Doorsnede** `s_adj=SA`,
`age=TOTAL`, `unit=PC_ACT` · **Venster** `lastTimePeriod=60`

**Eerdere maanden schuiven mee.** Eurostat rekent de seizoenscorrectie elke maand opnieuw uit:
"Every month new not seasonally adjusted figures are added into the process and new estimates
are calculated. This might cause a slight revision in the past figures"
([toelichting](https://ec.europa.eu/eurostat/cache/metadata/en/une_rt_m_esms.htm), 17.2). Tussen
onze uitgave van oktober en die van 18 december 2026 veranderden 242 van de 1.910 gedeelde
maandcijfers, in 29 landen; België ging voor september van 6,0 naar 6,6 en Letland van 7,3 naar
6,7. Een zin over een volgorde die op een paar tienden hangt, hoort dus aan `claim()`.

De andere acht zijn jaarenquêtes. Werkloosheid komt per maand, en Eurostat publiceert een
maand volgens zijn eigen toelichting ongeveer 31 dagen na het einde ervan. Daarmee is dit
de enige bron op de site die binnen het jaar actueel blijft — en de enige die vier dingen
raakte die eerder nooit aan de orde waren.

1. **De nieuwste periode is bijna leeg.** Op 20 december 2026 hadden drie landen al een
   cijfer voor 2026-11 en 29 voor 2026-10. De bouwer koos eerst het hoogste jaar dat enig
   land draagt; hier zou dat een kaart met drie landen geven. De spec heeft daarom
   `minCoverage: 25`, en de bouwer kiest de nieuwste periode die eraan voldoet. Landen die
   achterlopen (Malta, Zwitserland, Turkije en Bosnië, alle vier 2026-09) dragen hun eigen
   maand, gearceerd op de kaart.
2. **Een tijdas kon niet meer op jaartallen rekenen.** `Number('2026-08')` is `NaN`, en dat
   gaf geen fout maar een leeg trendlijntje en een breukvlag die stil door de filter viel.
   Het omrekenen van periode naar plek staat nu in `src/lib/period.js`.
3. **Twee landen dragen een breuk, en niet dezelfde.** Malta in 2025-01, Denemarken in
   2023-10. Bij de jaarreeksen brak Eurostat alles tegelijk (de herziening van 2021), dus
   tellen op "de laatste breuk" was goed genoeg; hier was dat "1 van de 30" onder een tabel
   met twee kerfjes. Het gevolg voor de pagina is groter: een vergelijking tussen landen
   moet voor élk land gelden, dus het gezamenlijke venster begint na de laatste breuk van de
   landen die meedoen. In september deed Malta mee en was dat 2025-02; in oktober loopt Malta
   een maand achter, telt alleen Denemarken nog, en begint het in 2023-11. Het venster kan bij
   de volgende verversing dus weer korter worden. De vijf jaar worden daarom alleen per land
   gebruikt, voor de 28 landen met een ononderbroken reeks (`unbrokenRun()` in
   `src/lib/metric.js`).
4. **Procent en procentpunt zijn niet hetzelfde.** Een niveau is een percentage van de
   beroepsbevolking, een verschil is in procentpunten. De beschrijving heeft daarom twee
   eenheden: `unit` voor verschillen, `unitShort` voor de twee plekken die een niveau
   tonen.

**Wat het cijfer is**, in de woorden van de uitgever samengevat: het aandeel van de
beroepsbevolking van 15 tot 74 jaar dat in de referentieweek geen werk had, in de vier
weken ervoor actief gezocht heeft en binnen twee weken kan beginnen. De noemer is de
beroepsbevolking (werkenden plus werklozen), niet de bevolking.

**Wat het níet is**: geregistreerde werkloosheid. Eurostat zegt daar zelf over dat de twee
indicatoren niet vergelijkbaar zijn, omdat registratieregels per land verschillen en niet
de ILO-definitie volgen. Een nationaal cijfer dat afwijkt is dus geen fout in een van de
twee.

### De leeftijdsuitsplitsing, en waarom hij drie specs nodig had

`une_rt_m` draagt drie doorsneden op `age`: `TOTAL`, `Y_LT25` en `Y25-74`. De eerste stond
er al; de andere twee zijn er op 1 november 2026 bij gekomen voor `/unemployment/by-age/`.

**Dat legde meteen een fout in de pijplijn bloot.** De ruwe antwoorden werden opgeslagen
als `<datasetcode>.json`, dus alle drie de specs schreven `une_rt_m.json` en de laatste
won. De andere twee vonden daarna geen enkel land meer — met een nette foutmelding, maar
pas in de bouwstap, en alleen omdat er toevallig drie waren. Het ruwe bestand heet nu naar
de **spec-sleutel**.

Drie dingen lopen per leeftijdsklasse uiteen, en alle drie zouden ze een stille fout geven:

| Op 20 december 2026 | `TOTAL` | `Y_LT25` | `Y25-74` |
|---|---|---|---|
| Laatste maand met 25 landen of meer | 2026-10 | **2026-09** | 2026-10 |
| Landen in die maand | 29 | 33 | 28 |
| Achterlopend | MT, CH, TR, BA (2026-09) | geen | MT, CH, TR, BA (2026-09), **IT (2026-06)** |
| Breukvlaggen | DK 2023-10, MT 2025-01 | **+ CZ 2023-06** | DK 2023-10, MT 2025-01 |

De klassen staan dus niet vanzelf op dezelfde maand. In de uitgave van december bleef de
jeugdreeks zelfs als geheel een maand achter bij de andere twee, en toen brak de bouw van
`/unemployment/by-age/` af. `sameMonth()` in `src/lib/unemployment-age.js` zet de drie reeksen
nu op de laatste maand die ze delen. `pairs()` eist daarnaast per land **dezelfde maand** voor
een verhouding en geeft de rest apart terug; die landen (nu Italië) worden op de pagina met naam
genoemd.

**Eén bewering die onderweg sneuvelde.** Het lag voor de hand om te schrijven dat leeftijd
meer uitmaakt dan welk land dan ook. Dat is onwaar: in september 2026 is het hoogste land 3,9
keer het laagste (Tsjechië 2,9, Bosnië 11,4), en is het cijfer onder de 25 in de EU 3,0 keer dat
van 25 tot 74. Wat er nu staat is geteld: in **8 van de 32** landen is de stap tussen de twee
leeftijden groter dan die 3,9. Dat zijn verhoudingen. In procentpunten zijn het er 22, en tot
20 december stond er "afstand" in de zin, wat een lezer zo kon opvatten; nu staat er "keer".

**Waarom Finland lager kan staan in beide groepen en toch hoger uitkomt.** In vier van de tien
maanden dat Finland boven Spanje stond, was het cijfer in Finland lager voor jongeren én voor
25-plussers. Dat kan als jongeren een groter deel van de beroepsbevolking zijn. Nagekeken op
20 december 2026 in `lfsq_agan` (beroepsbevolking naar leeftijd, kwartalen 2025-Q3 tot en met
2026-Q3): 15- tot 24-jarigen zijn 10,6 tot 13,2% van de Finse beroepsbevolking en 7,1 tot 8,2%
van de Spaanse. Die cijfers staan niet op de site; ze onderbouwen alleen de uitleg in het
artikel over werkloosheid.

### Wat dit betekent voor de pagina's

**Twee datasets dragen een verhaal over verandering.** `lfsi_dwl_a` met vierentwintig jaar
over 32 landen ononderbroken, en `une_rt_m`, dat nu 36 maanden over 29 landen haalt — minder
lang, maar met een maandpunt in plaats van een jaarpunt. Dat venster verschuift mee met de
breuken, zie hierboven.
De andere zes tonen bewust geen trendsectie, om twee verschillende redenen die niet door
elkaar mogen lopen:

- **Vier hebben een breuk in of vlak vóór het laatste jaar** (`ilc_lvph01`, `hlth_hlye`,
  `lfsa_ewhuis`, `demo_find`). Er is dan geen venster om iets in te vergelijken, en een
  grafiek met een voetnoot zou erger zijn dan geen grafiek.
- **Twee hebben één jaargang** (`ilc_lvho32`, `lfso_23pens03`). Die hebben nul breuken —
  in één jaar kan niets breken — maar ook niets om tegen te vergelijken. Op `/method/`
  staat dat als een eigen geval (`single-year`), omdat "geen breuk" daar anders klinkt
  als "de hele reeks is vergelijkbaar".

**Drie datasets hebben geen uitsplitsing naar geslacht** — huishoudgrootte en
woninggrootte hebben er geen (een huishouden en een woning hebben geen geslacht) en
`demo_find` publiceert alleen de leeftijd van de moeder. Hun kolommen voor mannen en
vrouwen zijn leeg in plaats van een kopie van het totaal; de kaart heeft daar één lens in
plaats van drie.

**`lfso_23pens03` is geen gewone jaarreeks.** Het komt uit de module "Pensions and labour
market participation" van de arbeidskrachtenenquête van 2023. Die is achtjaarlijks en komt dus
niet volgend jaar opnieuw. De pagina zegt bovendien wat er het makkelijkst mis te lezen is: dit
is de leeftijd waarop mensen feitelijk een ouderdomspensioen zijn gaan ontvangen, **niet de
wettelijke pensioenleeftijd**.

Gecorrigeerd op 19 december 2026, na het lezen van Eurostats eigen toelichtingen
([2023](https://ec.europa.eu/eurostat/cache/metadata/en/lfso_23_esms.htm),
[2012](https://ec.europa.eu/eurostat/cache/metadata/en/lfso_12_esms.htm)):

- **De site noemde de module "eenmalig" en zei dat er geen eerder cijfer was.** Dat klopt niet.
  Hij heet "eight-yearly", en in 2012 was er een voorganger met een eigen tabel
  (`lfso_12agepens`). Wat wel blijft staan: de twee zijn niet te vergelijken. In 2023 ging het om
  iedereen van 50 tot en met 74 jaar, in 2012 alleen om mensen van 50 tot en met 69 die werkten
  of na hun vijftigste hadden gewerkt. De vergelijkbaarheid door de tijd is volgens Eurostat
  "not applicable".
- **De leeftijdsband is nu `Y50-74`.** Wij vroegen `Y_GE15`, de breedste van 24 banden met per
  land dezelfde waarden. Sinds de heruitgave van 10 december 2026 publiceert Eurostat alleen nog
  `Y50-69` en `Y50-74`, en gaf onze vraag een leeg antwoord. De 128 cijfers die er stonden zijn
  onder de nieuwe band exact gelijk.
- **Montenegro kwam erbij** in diezelfde heruitgave: 31 landen in plaats van 30.

### Twee fouten die de poort ving

1. **Aggregaten als land.** `ilc_lvph01` gebruikt de codes `EU` en `EA18`, en
   `demo_find` leverde daarnaast `EFTA` en `DE_TOT` ("Germany including former GDR")
   aan. Die stonden in de landenlijst. De regel is nu dat een land bij Eurostat een code
   van twee letters heeft; al het andere valt eruit.
2. **Mannen en vrouwen gelijk aan het totaal** bij datasets zonder splitsing. Dat gaf een
   kolom die er was maar niets zei, en een "verschil tussen mannen en vrouwen" van precies
   nul dat als bevinding kon worden gelezen.

### Uitgesloten landen

Negen landcodes komen niet op de site. De reden staat per stuk in `EXCLUDED` in
`scripts/lib/metric-build.mjs`.

| Code | Land | Reden |
|---|---|---|
| `UK` | Verenigd Koninkrijk | Sinds de brexit geen EU, geen EFTA, geen kandidaat-land |
| `US` | Verenigde Staten | Idem — staat in `une_rt_m`, viel daarmee voor het eerst op |
| `JP` | Japan | Idem |
| `AM` | Armenië | Buiten EU, EFTA en de kandidaat-landen |
| `AZ` | Azerbeidzjan | Idem |
| `BY` | Belarus | Idem |
| `SM` | San Marino | Idem |
| `XK` | Kosovo | Potentieel kandidaat-land, geen officieel kandidaat-land — plus de reden hieronder |
| `FX` | Metropolitan France | Geen land maar Frankrijk zonder de overzeese departementen; dubbelt met `FR` |

De site draait vandaag zonder advertenties en is dus niet commercieel; strikt genomen
mochten deze landen er nu nog op staan. Ze zijn er toch nu al uit gehaald, omdat een regel
die je moet onthouden op het moment dat AdSense aangaat een regel is die vergeten wordt.
Het kostte bovendien niets: alle zeven waren achterlopende rijen die al buiten elke
vergelijking vielen, en het aantal landen op het laatste jaar bleef op elke pagina gelijk.

### De Kosovo-waarde, uitgezocht

Kosovo stond in `ilc_lvph01` op **6,0 personen per huishouden** uit 2018, terwijl het
eerstvolgende land op 3,1 zit. Dat zag eruit als een fout en is het niet: de volkstelling
van Kosovo zelf geeft **5,9 in 2011** en **4,3 in 2024**, dus 6,0 in 2018 past precies in
die reeks.

Het probleem is niet juistheid maar actualiteit. Naast cijfers van 2025 overdrijft een
waarde van 2018 de huidige Kosovaarse huishoudgrootte met ongeveer veertig procent. Samen
met de licentiereden hierboven is dat genoeg om hem niet te tonen.

### Niet gebouwd, en waarom

- `tps00014`

De reden staat in `scripts/metrics.mjs`. Kort: **trouwleeftijd** (`tps00014`) splitst
in mannen en vrouwen zonder een gepubliceerd totaal, en dat zelf middelen zou een verzonnen
statistiek zijn, dus de bouwer weigert een metriek zonder totaal. **Kamers per persoon**
(`ilc_lvho04`) stond hier tot 5 december 2026, omdat de juiste doorsnede eerst een
redactionele keuze vroeg; die is voor het artikel over woninggrootte gemaakt (zie hierboven).
Een metriekpagina is het niet.

Dat tweede geldt uitdrukkelijk **niet** voor `ilc_lvho32` (woninggrootte in m²), dat er
sinds 25 oktober 2026 wel op staat: die dataset splitst naar inkomenskwintiel en
eigendomsvorm, en die hebben allebei een `TOTAL`. Daarmee is er geen doorsnede te kiezen
— TOTAL × TOTAL ís het kopcijfer.

### Toelichtingen van Eurostat

- `lfsi_dwl_a` — [toelichting](https://ec.europa.eu/eurostat/cache/metadata/en/lfsi_dwl_a_esms.htm)
- `ilc_lvph01` — [toelichting](https://ec.europa.eu/eurostat/cache/metadata/en/ilc_sieusilc.htm)
- `hlth_hlye` — [toelichting](https://ec.europa.eu/eurostat/cache/metadata/en/hlth_hlye_esms.htm)
- `lfsa_ewhuis` — [toelichting](https://ec.europa.eu/eurostat/cache/metadata/en/lfsa_esms.htm)
- `demo_find` — [toelichting](https://ec.europa.eu/eurostat/cache/metadata/en/demo_fer_esms.htm)
- `ilc_lvho32` — [toelichting](https://ec.europa.eu/eurostat/cache/metadata/en/ilc_sieusilc.htm) (dezelfde EU-SILC-toelichting als `ilc_lvph01`)
- `lfso_23pens03` — [toelichting](https://ec.europa.eu/eurostat/cache/metadata/en/lfso_23_esms.htm)
- `une_rt_m` — [toelichting](https://ec.europa.eu/eurostat/cache/metadata/en/une_rt_m_esms.htm)
- `lfsa_eppga` — [toelichting](https://ec.europa.eu/eurostat/cache/metadata/en/lfsa_esms.htm) (dezelfde LFS-toelichting als `lfsa_ewhuis`)
- `lfsa_ewhais` — idem
- `ilc_lvho04` — [toelichting](https://ec.europa.eu/eurostat/cache/metadata/en/ilc_sieusilc.htm) (dezelfde EU-SILC-toelichting als `ilc_lvho32`)

---

## OECD — feitelijke uittreedleeftijd

**Uitgever** OECD (Organisation for Economic Co-operation and Development)
**Licentie** Hergebruik toegestaan, ook commercieel, met een **voorgeschreven**
bronvermelding. **Gelezen bij de bron op 25 oktober 2026**:
https://www.oecd.org/en/about/terms-conditions.html, sectie 3 (Data), "Permitted Use".

> "Except where additional restrictions apply as stated above, you can extract from,
> download, copy, adapt, print, distribute, share and embed Data for any purpose, even
> for commercial use. You must give appropriate credit to the OECD by using the citation
> associated with the relevant Data, or, if no specific citation is available, you must
> cite the source information using the following format: OECD (year), (dataset name),
> (data source) DOI or URL (accessed on (date))."

Die vorm staat daarom **op de pagina zelf**, niet alleen hier: `citation()` in
`src/lib/exit-age.js` bouwt hem op uit het source-blok, zodat hij meeverandert met de
ophaaldatum in plaats van te verouderen. Dit is het verschil met Eurostat en de ECB, die
alleen "bronvermelding" vragen zonder vaste vorm.

**Eén voorbehoud dat de OECD zelf maakt**: dezelfde sectie zegt dat data gedeeltelijk van
derden kan zijn en dat het aan de gebruiker is om dat na te gaan. Voor deze maat is dat
niet te sluiten op de API alleen; wat wél vaststaat is dat de OECD de reeks zelf afleidt
uit arbeidsdeelname. Komt er advertentiecode op de site, dan hoort dit opnieuw bekeken te
worden — net als de uitgesloten landen bij Eurostat.

**Opgehaald** 2026-10-25, via de publieke SDMX-API van de OECD (geen sleutel nodig)
**Gebruikt voor** de tweede sectie van `/pension-age/`: de leeftijd waarop mensen de
arbeidsmarkt verlaten

### Dataset

| | |
|---|---|
| Dataflow | `OECD.ELS.SPD,DSD_PAG@DF_PAG,1.0` |
| Titel | Pensions at a glance |
| Maat | `ELMEA` — Effective labour market exit age |
| Data Explorer | https://data-explorer.oecd.org/vis?df[ds]=dsDisseminateFinalDMZ&df[id]=DSD_PAG%40DF_PAG |
| Dimensies | REF_AREA (54) × FREQ (A) × MEASURE (ELMEA) × UNIT_MEASURE (Y) × SEX (M/F) × AGE × OPTIONALITY × TIME_PERIOD (1970–2024) |
| Waarnemingen | 5.143 |
| Vlaggen | alle 5.143 op `OBS_STATUS = A` ("normal value") |

### Twee vragen, en ze mogen niet van elkaar worden afgetrokken

`/pension-age/` draagt twee cijfers van twee uitgevers, en dat is de reden dat die pagina
een eigen blok heeft over wat ze niet zijn:

| | Eurostat `lfso_23pens03` | OECD `ELMEA` |
|---|---|---|
| De vraag | wanneer begon je ouderdomspensioen? | op welke leeftijd verlaten mensen de arbeidsmarkt? |
| Hoe gemeten | gevraagd aan wie nu een pensioen ontvangt | afgeleid uit arbeidsdeelname per leeftijdsgroep |
| Waar het over gaat | beslissingen van decennia terug | de arbeidsmarkt van dít jaar |
| Reeks | 2023 | 1970–2024 |
| Landen | 30 | 51 |

Het verschil tussen de twee is dus geen "mensen werken door naast hun pensioen". Het zijn
twee grootheden met een andere basis en een andere referentieperiode, en de site rekent er
geen verschil van uit.

### Geen totaal, en wat dat kost

De OECD publiceert `ELMEA` **alleen voor mannen en voor vrouwen**; in de dimensie `SEX`
bestaat geen `T` of `_T`. Zelf middelen zou een verzonnen statistiek zijn — hetzelfde
bezwaar waarop trouwleeftijd (`tps00014`) is afgevallen — dus de sectie zet de twee naast
elkaar en zegt op de pagina waarom er geen enkel getal staat. Het verschil is gemiddeld
1,4 jaar en loopt op tot 11,7 (Saoedi-Arabië), dus een gemiddelde zou geen detail zijn.

De poort weigert daarom een gebouwd bestand met een veld `total`, `avg`, `average`,
`both` of `mean`, én hij valt om als de OECD ooit wél een totaal gaat publiceren. Dan
moet de pagina herzien worden in plaats van stil hetzelfde te blijven zeggen.

### Bewerkingen

`npm run oecd` haalt op (`scripts/fetch-oecd.mjs`), bouwt (`scripts/build-oecd.mjs`) en
valideert (`scripts/validate-oecd.mjs`). Het ruwe antwoord gaat ongewijzigd naar
`data/raw/oecd/exit-age.json`, zodat de poort erop kan terugrekenen.

- **Aggregaten buiten de landenlijst.** `EU27`, `EU28` en `OECD_REP` staan in dezelfde
  dimensie als landen. `EU27` en `OECD_REP` komen apart in het bestand; `EU28` valt eruit
  omdat er geen jaargang is waarin beide geslachten staan.
- **Eén jaar per land, voor beide geslachten.** Elk land draagt zijn eigen laatste jaar,
  maar binnen een land komen mannen en vrouwen altijd uit **dezelfde** jaargang. Argentinië
  maakte dat concreet: vrouwen lopen door tot 2024, mannen stoppen in 2023. Een verschil
  over twee jaargangen is geen verschil, dus Argentinië staat op 2023.
- **De hele reeks gaat mee**, niet alleen het laatste jaar: 1970–2024 is wat deze bron
  toevoegt aan het Eurostat-cijfer erboven. Dat mag hier omdat geen enkele waarneming
  gevlagd is — bij Eurostat kan het niet en weigert `trend()` te rekenen.

### Validatie

`node scripts/validate-oecd.mjs` legt zelf een tabel aan van elke waarneming in het ruwe
antwoord en controleert daartegen. Op 25 oktober 2026: **5.112 cijfers teruggerekend**, 51
landen, 46 op 2024, nul problemen. Wat hij controleert:

| Controle | Waarom |
|---|---|
| Elk cijfer én elk jaar in de reeks tegen het ruwe antwoord | het gebouwde bestand bewijst niets over zichzelf |
| Geen latere jaargang met beide geslachten | anders is het gekozen jaar niet het laatste volledige |
| `OBS_STATUS` overal `A` | de pagina praat over 1970 en 2024 in één zin |
| `SEX` is precies `F/M` | komt er een totaal bij, dan moet de pagina herzien worden |
| Geen veld dat de twee samenvat | zie "Geen totaal" hierboven |
| Elke waarde tussen 45 en 80 | vangrail tegen schaalfouten |
| Geen aggregaat bij de landen, geen dubbele codes, minstens 25 landen | dezelfde regels als bij Eurostat |

### Eén onopgelost punt

Het antwoord draagt de annotatie `NonProductionDataflow = true`. Wat de OECD daarmee
bedoelt is niet uit de API of uit de voorwaarden op te maken, en de dataflow staat wél in
de publieke catalogus van `OECD.ELS.SPD`. **Het is dus niet uitgezocht**, en het staat
hier zodat het niet als opgelost telt. Wat er niet van afhangt: de cijfers zelf, want die
rekent de poort terug naar hetzelfde antwoord.

### Bronvermelding op de site

`/pension-age/` noemt de dataflow, de maat, de reeks, de ophaaldatum en de voorgeschreven
OECD-vermelding, met een link naar de Data Explorer en naar de voorwaarden. `/method/`
heeft een eigen blok voor deze dataset (`#ds-exit-age`), los van de Eurostat-regel erboven.

---

## OECD — normale pensioenleeftijd

**Uitgever** OECD (Organisation for Economic Co-operation and Development)
**Licentie** Dezelfde voorwaarden als de uittreedleeftijd hierboven, want het is dezelfde
dataflow. **Opnieuw gelezen bij de bron op 5 december 2026**: de pagina zegt "Last updated
on 1 July 2024" en de sectie "Permitted Use" staat er woord voor woord zoals hierboven
geciteerd. Ze voegt er één zin aan toe die voor de CSV-download telt: wie werk deelt dat op
de data is gebouwd, neemt dezelfde bronvermelding over. De download zegt daarom "free to
reuse with that citation".

De voorgeschreven vermelding bouwt `retirementCitation()` in `src/lib/retirement-age.js`,
met de **eigen** ophaaldatum van deze maat: die verschilt van die van de uittreedleeftijd,
en een vermelding met de verkeerde datum zou precies de achtergebleven datum zijn die
niemand ziet.

**Opgehaald** 2026-12-04, via de publieke SDMX-API van de OECD (geen sleutel nodig)
**Gebruikt voor** de sectie `#start-now` op `/retirement-age/`: de leeftijd waarop de wet een
volledig pensioen geeft aan wie in 2024 begon te werken, naast die van wie dat jaar stopte. Tot
26 december 2026 stond dit op `/pension-age/#statutory`

### Dataset

| | |
|---|---|
| Dataflow | `OECD.ELS.SPD,DSD_PAG@DF_PAG,1.0` (dezelfde als de uittreedleeftijd) |
| Titel | Pensions at a glance |
| Maten | `CRPLF22` — Current retirement age for a person who entered the labour force at age 22 |
| | `FRPLF22` — Future retirement age for a person who entered the labour force at age 22 |
| Data Explorer | https://data-explorer.oecd.org/vis?df[ds]=dsDisseminateFinalDMZ&df[id]=DSD_PAG%40DF_PAG |
| Dimensies | REF_AREA (53) × FREQ (A) × MEASURE (2) × UNIT_MEASURE (Y) × SEX (M/F) × AGE (`_Z`) × OPTIONALITY (`_Z`) × TIME_PERIOD (2024) |
| Waarnemingen | 209: 52 gebieden met alle vier de cijfers, plus Rusland met één |
| Vlaggen | alle 209 op `OBS_STATUS = A` ("normal value") |

### Lees de definitie, niet de naam

De API geeft alleen de namen hierboven. De definitie staat in de publicatie, Pensions at a
Glance 2025 (verschenen 27 november 2025, **gelezen op 4 december 2026**), in de
hoofdstukken over huidige en toekomstige pensioenleeftijden:

- https://www.oecd.org/en/publications/pensions-at-a-glance-2025_e40274c1-en/full-report/current-retirement-ages_0f63b747.html
- https://www.oecd.org/en/publications/pensions-at-a-glance-2025_e40274c1-en/full-report/future-retirement-ages_23752280.html

> "The normal retirement age (NRA) is the eligibility age to pensions without penalty in
> all schemes combined after a full career from age 22."

Die zin staat in `scripts/oecd.mjs` en gaat via de build mee naar `/method/`, zodat de site
hem citeert in plaats van samenvat. Twee dingen volgen eruit, en de pagina zegt ze allebei
in het blok "What this age is, and what it is not":

1. **Het is niet altijd de leeftijd die een wet "de pensioenleeftijd" noemt.** Het gaat om
   één loopbaan, begonnen op 22 en doorgewerkt. Waar een lange loopbaan eerder een volledig
   pensioen geeft, is het die lagere leeftijd. De publicatie noemt in haar tekst ook
   getallen; **de site neemt daar geen enkel getal uit over**, alleen de definitie. Elk
   cijfer op de pagina komt uit de API, en de poort rekent het terug.
2. **`FRPLF22` is een doorrekening, geen voorspelling.** Het is de wet van 2024 toegepast op
   iemand die dat jaar op zijn 22e begon, "based on current legislation" en "assuming that
   legislated life-expectancy links are applied". Wat een volgende regering beslist, zit
   er niet in.

### Geen totaal, en hier is dat inhoud

Net als de uittreedleeftijd bestaan deze maten alleen voor mannen en voor vrouwen. Hier is
dat geen beperking maar het onderwerp: op 4 december 2026 geeft de wet vrouwen een lagere
leeftijd in 10 van de 32 landen voor wie in 2024 met pensioen ging, en in 3 voor wie dat jaar
begon. Een gemiddelde van de twee zou een leeftijd zijn die in geen enkele wet staat. De
grafiek geeft een land één regel als de wet beide gelijk behandelt, en twee als dat niet zo
is.

### Welke landen

**32**: de 27 lidstaten, IJsland, Noorwegen, Zwitserland, Türkiye en het Verenigd Koninkrijk
(`EUROPE` in `scripts/oecd.mjs`, met de Eurostat-code die de rest van de site gebruikt).

- **Het VK staat er wél in.** Bij Eurostat staat het op de lijst met uitgesloten landen om de
  licentie van Eurostat (zie "Uitgesloten landen"); de OECD-voorwaarden staan hergebruik
  voor elk land toe, en de uittreedleeftijd-tabel toont het VK al.
- **19 landen staan in het antwoord maar niet op de site**: de 18 buiten Europa (Argentinië
  tot Zuid-Afrika) en Rusland, waarvoor de OECD één van de vier cijfers geeft. De poort
  noemt ze bij naam, zodat een nieuw land opvalt.

### De twee gemiddelden

`EU27` en `OECD_REP` komen van de OECD zelf en staan apart van de landen. De pagina zegt
over het EU-cijfer "an unweighted average of the 27 member states, so each counts once":
**de poort rekent dat na**, voor alle vier de cellen, als het ongewogen gemiddelde van de 27
lidstaten op één decimaal. Gaat de OECD het ooit anders berekenen, dan klopt die zin niet
meer en valt de poort om.

### Bewerkingen

`npm run oecd` haalt beide OECD-maten op, bouwt ze en valideert ze. Apart:
`node scripts/fetch-oecd.mjs retirement-age` haalt alleen deze. Het ruwe antwoord gaat
ongewijzigd naar `data/raw/oecd/retirement-age.json`; de build schrijft
`data/retirement-age/index.json`.

- **Eén jaar.** De OECD publiceert deze maten nu alleen voor 2024. De build neemt het
  laatste jaar; komt er een bij, dan zegt de poort het.
- **Alle vier de cijfers of geen land.** Ontbreekt er één, dan weigert de build in plaats
  van een land half te tonen.
- **Alleen `OBS_STATUS = A`.** Een andere status laat de build stoppen tot iemand heeft
  gekeken wat hij betekent.

### Validatie

`node scripts/validate-retirement.mjs` (draait mee in `npm run oecd:validate`) legt zelf een
tabel aan van elke waarneming in het ruwe antwoord. Op 5 december 2026: **136 cijfers
teruggerekend**, 32 landen en 2 gemiddelden op 2024, nul problemen. Met vijf opzettelijke
fouten in het gebouwde bestand (een cijfer, een veld `total`, het VK weg, het EU-gemiddelde
0,1 hoger, een verkeerde Eurostat-code) gaf hij zes meldingen: de fout in het EU-gemiddelde
valt bij twee controles op.

| Controle | Waarom |
|---|---|
| Elk van de vier cijfers per land en per gemiddelde tegen het ruwe antwoord | het gebouwde bestand bewijst niets over zichzelf |
| Maten precies `CRPLF22`/`FRPLF22`, eenheid jaren, `SEX` precies `F/M` | komt er een totaal bij, dan moet de pagina herzien worden |
| `OBS_STATUS` overal `A` | zie hierboven |
| Het bestand staat op het laatste jaar van het antwoord | de pagina noemt het jaar in elke zin |
| Geen veld dat mannen en vrouwen samenvat | zie "Geen totaal" |
| Precies de 32 landen uit `EUROPE`, met de juiste Eurostat-code | een ontbrekend land moet opvallen vóór de tabel het mist |
| De lijst van niet-getoonde landen klopt met het antwoord | idem, de andere kant op |
| 27 lidstaten, en `EU27` is hun ongewogen gemiddelde | de zin op de pagina |
| Elke waarde tussen 45 en 80 | vangrail tegen schaalfouten |

### Hetzelfde onopgeloste punt

Ook dit antwoord draagt `NonProductionDataflow = true`, op de structuur van de dataflow. Wat
er bij de uittreedleeftijd over staat, geldt hier ongewijzigd: niet uitgezocht, en de cijfers
hangen er niet van af.

### Bronvermelding op de site

`/retirement-age/#start-now` noemt de twee maten, het jaar, de ophaaldatum en de voorgeschreven
OECD-vermelding met een link naar de Data Explorer. De tabel staat als CSV op
`/retirement-age/oecd.csv`; het oude adres `/pension-age/statutory.csv` stuurt daarheen door
(`vercel.json`). `/method/` heeft een eigen blok (`#ds-retirement-age`), en de structured data
van de pagina heeft een eigen `Dataset` naast die van de Commissie: les 5 geldt ook voor wat een
zoekmachine leest.

---

## Europese Commissie — wettelijke pensioenleeftijd (MISSOC)

**Uitgever** Europese Commissie, directoraat-generaal Werkgelegenheid. MISSOC is het stelsel
waarin 31 landen hun regels voor sociale bescherming melden: de 27 lidstaten, IJsland,
Liechtenstein, Noorwegen en Zwitserland
**Licentie** CC BY 4.0. De [juridische mededeling van de
Commissie](https://commission.europa.eu/legal-notice_en) staat hergebruik toe mits de bron wordt
genoemd en wijzigingen worden aangegeven (**gelezen op 26 december 2026**). De pagina zegt daarom
bij de licentie dat wij de tekst in cijfers hebben omgezet
**Opgehaald** 2026-12-26, de editie met peildatum **1 januari 2026**
**Gebruikt voor** `/retirement-age/` en zijn Nederlandse tweeling

### Dataset

| | |
|---|---|
| Titel | MISSOC Comparative Tables on Social Protection |
| Rij | "VI. Old-age", "1. Retirement age" (Oostenrijk staat in een eigen blad) |
| Vorm | één spreadsheet per halfjaar, in het Engels, Frans en Duits; wij lezen het Engels |
| Lijst van edities | [archiefpagina van de Commissie](https://employment-social-affairs.ec.europa.eu/policies-and-activities/moving-working-europe/eu-social-security-coordination/eu-mutual-information-system-social-protection-missoc/archive-and-historical-data-social-security_en) |
| Bestand en SHA-256 | in `source` van `data/legal-retirement-age/index.json` |

### Het is tekst, en dus een lezing

De Commissie geeft geen getallen maar zinnen: "64 years and 9 months for persons born in 1961".
Wat hier een cijfer is, hebben wij uit zo'n zin gehaald. Drie dingen maken dat controleerbaar:

1. **Elk getal draagt zijn citaat.** `scripts/legal-ages.mjs` is de lezing, per land, met het
   letterlijke stuk tekst naast elke leeftijd, elk jaartal en elk aantal premiejaren.
2. **Een veranderde tekst houdt de bouw tegen.** Van elke tekst staat een vingerafdruk in de
   lezing. Geeft een nieuwe editie een land een andere zin, dan stopt `npm run legal:build` met de
   naam van dat land en de nieuwe tekst. Lees hem dan; werk nooit alleen de vingerafdruk bij.
3. **De brontekst staat in git** (`data/legal-retirement-age/source.json`), dus een verversing
   leest in `git diff` als een wetswijziging. De spreadsheet zelf niet, die is 2 MB.

### Wat het cijfer is, en wat niet

De gewone leeftijd waarop de wet in 2026 een ouderdomspensioen geeft, voor mannen en voor
vrouwen. Hangt die af van het geboortejaar, dan de leeftijd van wie hem in 2026 bereikt, en de
pagina zegt voor wie hij geldt. Niet meegenomen: uitzonderingen per beroep, aanvullende
pensioenen en vervroegd pensioen tegen een korting.

- **Er is geen Europese leeftijd.** De pagina geeft daarom geen gemiddelde maar de meest
  voorkomende leeftijd. Een gemiddelde zou een leeftijd zijn die in geen enkele wet staat.
- **Geen volgende stap betekent: deze bron noemt er geen.** Niet dat er niets verandert.
  Slovenië nam in 2025 een verhoging aan die MISSOC nog niet noemt.
- **Drie bronnen over pensioen, drie vragen.** De Commissie zegt wat de wet in 2026 geeft, de
  OECD wat iemand krijgt die in 2024 begon, Eurostat wanneer het pensioen van de mensen die het al
  hebben inging. Geen zin bevat cijfers uit twee ervan.
- **Het Verenigd Koninkrijk en Türkiye staan er niet in.** Ze doen niet mee aan MISSOC.

### Validatie

`npm run legal:validate`. Op 26 december 2026: **31 landen, 730 controles, nul problemen**, en de
spreadsheet opnieuw gelezen gaf dezelfde teksten. Met zeven opzettelijke fouten, elk in een eigen
kopie (een leeftijd, een land weg, een stap weg, een veranderde brontekst, een verkeerde lezing,
een citaat dat er niet staat, een verkeerd jaartal), stopte hij zeven keer.

| Controle | Waarom |
|---|---|
| Precies de 31 landen, in de bron, de lezing en het gebouwde bestand | een ontbrekend land moet opvallen vóór de tabel het mist |
| Elk citaat staat letterlijk in de tekst van dat land | een lezing zonder bron is een bewering |
| Elk getal staat in zijn eigen citaat | een tikfout in de lezing valt hier om |
| Het gebouwde bestand zegt hetzelfde als de lezing | het gebouwde bestand bewijst niets over zichzelf |
| Vrouwen nooit later dan mannen, een stap nooit omlaag, alles tussen 60 en 70 | de zinnen op de pagina gaan daarvan uit |
| De spreadsheet geeft dezelfde teksten, als hij er staat | op een verse kopie van de repo ontbreekt hij, en dat zegt de poort |

**Vergeleken met een tweede bron op 26 december 2026**: de lijst van het [Finse
pensioeninstituut](https://www.etk.fi/en/the-pension-system/international-comparison/retirement-ages/)
voor 2026. Van de 29 landen die beide noemen zijn er 27 gelijk. De twee andere zijn verklaard:
Finland noemt voor Bulgarije 67, de leeftijd met 15 jaar premie, en voor Malta 64, de leeftijd van
wie vóór 1962 geboren is. Er staat geen cijfer uit die lijst op de site.

### Verversen

`npm run legal` haalt de nieuwste editie op, bouwt en controleert. Van 2020 tot en met januari
2026 waren er twee per jaar, met peildatum 1 januari en 1 juli; die van 1 juli 2026 stond er op 26
december 2026 nog niet. Daarna `npm run maps`, want de kaartafbeelding is een
kopie van de cijfers.

### Bronvermelding op de site

De methodesectie van `/retirement-age/` noemt de Commissie, de tabel, de rij, de peildatum, de
ophaaldatum en de licentie. De CSV op `/retirement-age/data.csv` geeft bij elke leeftijd de zin
waar hij uit komt. `/method/` heeft een eigen blok (`#ds-legal-retirement-age`).

---

## Wettelijke pensioenleeftijd in 2027 — veertien wetten en pensioeninstituten

**Waarom een eigen dataset.** De tabellen van de Commissie hierboven geven de regels op 1 januari
2026. Voor acht landen noemen ze de stap van 2027 ook, voor de rest niet. Rond de jaarwisseling
zoekt men juist die, dus die is per land gelezen in de wet of bij het pensioeninstituut
**Bestand** `data/legal-retirement-age/2027.json`, met de hand geschreven: per land de oude en de
nieuwe leeftijd, het letterlijke stuk tekst, het adres en de taal
**Gelezen** 2026-12-26
**Licentie** Wetten en officiële bekendmakingen; wij nemen de leeftijd over en citeren er één zin of
tabelregel bij. De leeftijden van 2026 komen van de Commissie (CC BY 4.0). Het Verenigd Koninkrijk:
Open Government Licence v3.0 (gelezen op de pagina zelf)
**Gebruikt voor** `/notes/retirement-age-2027/` en zijn Nederlandse tweeling, de kaart daarvan, de
kolom "In 2027" en de zinnen over 2027 op `/retirement-age/`, en `/retirement-age/2027.csv`

### Waar het staat

| Land | Bron |
|---|---|
| Bulgarije | NSSI, de twee aankondigingen voor 2027 (mannen en vrouwen, PDF) |
| Duitsland | § 235 SGB VI, de tabel per geboortejaar |
| Estland | Riigi Teataja, de regeling over de pensioenleeftijd van 2027 |
| Finland | ETK, het pensioeninstituut |
| Italië | INPS, bericht van maart 2026 over 2027 en 2028 |
| Kroatië | Narodne novine 96/2025 |
| Malta | Social Security, het overzicht van de hervorming (PDF) |
| Oostenrijk | Sozialministerium, de tabel per geboortedatum |
| Portugal | Diário da República, Portaria 476/2025/1 |
| Roemenië | Legea 360/2023, bijlage met de leeftijd per geboortemaand |
| Slowakije | Zákon 461/2003, bijlage 3a (PDF van Slov-Lex) |
| Spanje | Seguridad Social, de tabel per jaar |
| Tsjechië | ČSSZ, de tabel per geboortejaar |
| Zwitserland | BSV, de pagina over AHV 21 |
| Verenigd Koninkrijk | GOV.UK, State Pension age timetable. Doet niet mee in de telling van 31 |
| Griekenland | ministerie van Arbeid, bericht van 27 februari 2026: geen verhoging voor 2027 |

De adressen staan in het bestand, en in de grafiek van het artikel achter elk land.

### Wat er vergeleken wordt

De leeftijd van de **laatste mensen die hem in 2027 bereiken**, tegen die van de laatsten daarvoor.
Alleen zo zijn landen die elk kalenderjaar een leeftijd vaststellen te vergelijken met landen die
hem aan het geboortejaar hangen. Twee leeftijden van 2026 wijken daardoor af van `/retirement-age/`,
en het artikel zegt dat:

- **Malta**: de Commissie noemt alleen wie vanaf 1962 geboren is (65). De groep daarvoor kon op 64,
  en de laatsten daarvan werden dat in december 2025. In 2026 bereikt niemand er de leeftijd.
- **Roemenië**: de Commissie geeft 62 jaar en 6 maanden, de leeftijd op 1 januari. Aan het eind van
  2026 is die een maand hoger.

**Voor de andere zeventien landen is geen verhoging gevonden, en zo staat het er ook.** Voor België,
Frankrijk, Nederland en Zweden dekt de tekst van de Commissie 2027 letterlijk, voor Griekenland de
uitspraak van het ministerie. Voor de overige twaalf is dat niet zo hard.

### Validatie

`npm run legal:validate` draait ook `scripts/validate-legal-2027.mjs`. Die leest elke leeftijd terug
uit zijn eigen citaat, vergelijkt de leeftijden van 2026 en acht van de veertien stappen met de
Commissie, en rekent na dat wie aan een geboortejaar hangt de leeftijd echt in 2027 bereikt.

Of de citaten op de pagina's van de uitgevers staan, kan die poort niet nagaan: er zitten PDF's en
een Word-bestand tussen, en twee pagina's laten zich niet door een script lezen. Op 26 december 2026 zijn alle 23
citaten met een los script teruggezocht in de opgehaalde documenten (0 ontbraken), en zijn Estland en
Portugal met de hand geopend.

### Verversen

Dit bestand gaat over één jaar en verandert daarna niet meer, behalve als een land zijn wet nog
wijzigt. Verschijnt de editie van de Commissie van januari 2027, dan verdwijnt de kolom "In 2027" van
`/retirement-age/` vanzelf; het artikel blijft staan. Controleer dan of de Commissie dezelfde
leeftijden geeft: de poort slaat die vergelijking over zodra de edities verschillen, en zegt dat.

---

## Natural Earth — landgrenzen voor de Europakaart

**Uitgever** Natural Earth
**Licentie** Publiek domein. Commercieel gebruik toegestaan, bronvermelding niet
verplicht (https://www.naturalearthdata.com/about/terms-of-use/)
**Opgehaald** 20 oktober 2026
**Gebruikt voor** de SVG-kaart op `/leaving-home/`

### Bron

| | |
|---|---|
| Dataset | Natural Earth, "Admin 0 – Countries", schaal 1:50m, versie 4.1.0 |
| Verspreid als | TopoJSON via npm-pakket `world-atlas` 2.0.2 (Mike Bostock, ISC) |
| URL | `https://cdn.jsdelivr.net/npm/world-atlas@2.0.2/countries-50m.json` |
| Bestand | `countries-50m.json`, 756.420 bytes |
| SHA-256 | `04342cdc1e3016bcd7db1630de95684d67b79fe3c8c460321e87aef469502394` |

Anders dan bij Eurostat staat hier **wel** een checksum op: een vastgepinde
pakketversie hoort niet te veranderen, dus als hij dat toch doet is dat een fout en
geen bijwerking. `scripts/build-geo.mjs` weigert te draaien als de checksum afwijkt.

### Bewerking

`node scripts/build-geo.mjs` schrijft **twee** bestanden uit dezelfde bron:

1. `data/geo/europe.json` (55.907 bytes, 54 landvormen: 34 met Eurostat-data, 20 als
   achtergrond) — de platte kaart op elke metriekpagina, voorgeprojecteerd.
2. `public/geo/globe.json` (90 kB, 31,5 kB gezipt; 172 landvormen, 34 met data) — dezelfde
   vormen in graden, voor de draaiende bol op de voordeur.

Waarom twee. De kaart is voorgeprojecteerd omdat hij plat is en nooit draait; de bol moet
wél draaien en projecteert dus in de browser, en heeft daarvoor lengte en breedte nodig.
En waarom het tweede bestand in `public/` staat en niet in `data/`: de browser haalt het
op nadat de pagina staat. Meesturen zou de HTML van de voordeur viermaal zo zwaar maken
(31,5 kB gezipt tegen 8,4 kB voor de hele pagina), en juist daar komen advertenties bij.

Twee keuzes in de bol die de platte kaart niet hoeft te maken:

- **Overzeese departementen vallen af.** Natural Earth geeft Frankrijk als één vorm
  inclusief Frans-Guyana. Op de platte kaart valt dat buiten het kader; op een bol zweeft
  er anders een gekleurde vlek bij Zuid-Amerika. Elke ring van een dataland die volledig
  buiten het Europa-venster valt, gaat eruit.
- **Een vorm kleiner dan de tolerantie wordt niet vereenvoudigd.** Malta is 0,22 graad en
  werd door het vereenvoudigen een lijn van twee punten; Luxemburg en Cyprus verdwenen
  bijna. Voor datalanden valt het script dan terug op de ruwe vorm, die bij zulke landen
  toch maar een handvol punten telt. Voor achtergrondland gebeurt dat niet: dat zijn
  duizenden eilandjes wereldwijd en die terugval verdubbelde het bestand.

| | |
|---|---|
| Projectie | Lambert azimutale equal-area, middelpunt 10°O 52°N, y gespiegeld |
| Kader | viewBox 1000 × 855, omhullende van veertien randlanden plus 1,5% marge |
| Vereenvoudiging | Ramer–Douglas–Peucker per TopoJSON-arc, ε = 0,55 viewBox-eenheden voor datalanden en 1,1 voor achtergrondlanden |
| Eilandjes | vallen weg onder 0,25 eenheden² (datalanden) of 1,5 (achtergrond); het grootste polygoon van een land blijft altijd staan |
| Labelpunt | middelpunt van de grootste ingeschreven cirkel (polylabel, precisie 0,6) in het grootste polygoon; `lr` is de straal daarvan |
| Afronding | coördinaten op 0,1 eenheid |

De site gebruikt `lr` om te bepalen of een land zijn waarde als label op de kaart
krijgt of als chip eronder: onder de 13 eenheden is er geen ruimte voor leesbare tekst.

Equal-area omdat oppervlakten op een kaart met waarden per land eerlijk horen te
zijn, en azimutaal omdat Europa in Mercator of in een platte lengte/breedtekaart
scheef staat. Landen delen hun arcs, dus gedeelde grenzen blijven op elkaar
aansluiten.

### Twee punten die geverifieerd zijn

- **Reproduceerbaar, binnen één engine.** Het script is op 20 oktober 2026 meermaals
  gedraaid op Node v24.19.0 en levert elke keer een bestand dat byte-voor-byte gelijk is
  aan de versie die in de repo staat. Op een andere Node- of V8-versie kan een enkel
  coördinaat in de laatste decimaal afwijken, omdat `sin`/`cos` per engine mogen
  verschillen. Een diff van een paar tienden van een eenheid is daarom geen fout; een
  afwijkende SHA-256 op de download wél, en daar stopt het script op.
- **Cyprus.** Natural Earth splitst het eiland in "Cyprus" en "N. Cyprus". Het script
  geeft beide dezelfde code `CY`, omdat Eurostat het hele eiland onder CY rekent; het
  pad heeft dan ook twee subpaden. Zonder die samenvoeging zou er een grijs gat in
  Cyprus staan dat als ontbrekende data leest.

### Namen

Het bestand draagt per land de Natural Earth-naam mee, en die wijkt op drie plekken af
van Eurostat: `CY` staat er als "N. Cyprus", `MK` als "Macedonia", `TR` als "Turkey".
**De site gebruikt die namen niet.** Elke naam op de pagina komt uit de Eurostat-data;
de geometrie levert alleen vormen.

## Landnamen per taal

| | |
|---|---|
| Bron | CLDR, via de ICU-tabel die Node meedraagt (`Intl.DisplayNames`) |
| Versie | ICU 78.3, Node 24.19.0 — gecontroleerd op 1 november 2026 |
| Licentie | Unicode License v3 (CLDR); vrij te gebruiken met bronvermelding |
| Opgehaald | Niet opgehaald: de tabel zit in Node zelf, dus er is geen netwerkstap |
| Bestand | `src/locales/<taal>/countries.json`, gegenereerd door `scripts/build-locale-names.mjs` |

Het Engelse bestand komt **niet** hiervandaan: dat is een kopie van de namen die de
uitgevers zelf in de data schrijven, zodat de pagina nooit iets anders zegt dan de
tabel ernaast. De andere talen komen uit CLDR. Noemen twee uitgevers hetzelfde land anders, dan
geldt overal de naam bij de tweeletterige code: "Slovakia", ook in de tabellen van de OECD.

Twee soorten codes kent CLDR niet, en die staan in het script uitgeschreven:

- **Drieletterige codes** uit de OESO-pijplijn (`NLD`) en Eurostats `EL` voor
  Griekenland. De tabel `ALIAS` wijst ze naar hun ISO 3166-1 alpha-2. Het script
  toetst die tabel: voor 49 van de 52 geeft CLDR in het Engels exact de naam die al in
  de data staat. De drie afwijkingen zijn de spelling van de uitgever, niet een
  verkeerde koppeling — de OESO schrijft "Korea", "Slovak Republic" en "China
  (People's Republic of)" waar CLDR "South Korea", "Slovakia" en "China" zegt.
- **Aggregaten.** De EU, de eurozone en het OESO-gemiddelde zijn geen landen. Die
  namen staan in `AGGREGATES`, per taal. De jaartallen en reeksen blijven exact staan
  zoals de uitgever ze schrijft; alleen het woord ervoor is vertaald. Een label is een
  naam en geen definitie — een definitie van een uitgever blijft onvertaald, zie
  besluit 1 in `research/i18n-plan.md`.

`npm run locales:validate` draait de generator met `--check` en faalt als een
woordenbestand afwijkt van wat hij zou schrijven. Een naam met de hand aanpassen
houdt dus geen stand, en dat is de bedoeling.
