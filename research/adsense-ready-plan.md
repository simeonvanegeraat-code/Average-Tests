# Plan: de site klaar voor AdSense, vindbaar en de moeite waard

*4 december 2026. Opdracht van Simeon: "de website klaar maken voor Google AdSense, en een
website die gevonden wordt en interessant is voor mensen om te bekijken", met mandaat om
zelfstandig te bouwen, te verifiëren en te publiceren (alleen geen geld uitgeven). Alles
hieronder is gemeten op 4 december 2026, in Search Console, AdSense en op de gebouwde
site; waar iets een inschatting is, staat dat erbij.*

## 1. Wat AdSense werkelijk zegt

De status in AdSense (Sites → humanaverage.com): **"Vereist aandacht — Content van weinig
waarde"**, ads.txt "Niet gevonden", **laatst bijgewerkt 6 februari 2026**.

Dat laatste is de belangrijkste vondst van dit onderzoek. In februari stond hier nog de
Nederlandse site met reactietijd-, typ- en geheugentests. **De huidige site, live sinds 24
oktober, is nooit beoordeeld.** De afwijzing gaat over een site die niet meer bestaat. De
ads.txt-status is net zo oud: het bestand staat live goed (`curl` geeft 200 met de juiste
regel, het apex-domein verwijst met 308 door, net als bij eudebtmap.com).

De tekst van de melding is in 2026 strenger dan de oude hulppagina's. Een site komt alleen
in aanmerking als hij "aanzienlijke unieke waarde biedt, een consistente aanwezigheid op
internet heeft en een niveau van gebruikersinteresse toont dat een commercieel
advertentiepartnerschap ondersteunt". De drie eisen, letterlijk:

1. De site biedt authentieke informatie, tools of services van hoge kwaliteit.
2. De site wordt doorlopend beheerd en structureel onderhouden.
3. De site genereert en behoudt oprechte interesse van gebruikers.

Punt 3 is nieuw ten opzichte van de oude richtlijnen, en het is het punt dat geen code in
één keer oplost: **verkeer is een voorwaarde**. De officiële hulppagina's (gelezen op 4
december: answer 81904, 10015918, 9061852 en het AdSense-blog over "insufficient content")
voegen daaraan toe: volledige zinnen en alinea's in plaats van alleen koppen, geen
automatisch gegenereerde pagina's zonder eigen inhoud, geen lange herhaalde tekst over
pagina's heen, een duidelijke navigatie, en Google "may review all pages of your site".

## 2. Wat Google Search ziet

Search Console, 4 december 2026:

| | |
|---|---|
| Klikken, laatste 28 dagen | 66 (3 maanden: 179, waarvan een deel nog op de verwijderde Nederlandse tests) |
| Vertoningen, 28 dagen | 5.478, gemiddelde positie 14,3 |
| Geïndexeerd | 46 pagina's |
| Gevonden, niet geïndexeerd | 14: **alle tien artikelen van 21 november**, `/method/`, `/contact/`, `/wealth/cy/`, `/wealth/pt/` |
| Externe links | 1 (van een SEO-crawler) |
| Handmatige acties | geen |
| Structured data | 0 datasets; metriekpagina's dragen geen enkel JSON-LD-blok |

Waar de vraag zit, per pagina (28 dagen):

| Pagina | Vertoningen | Positie | Klikken |
|---|---|---|---|
| `/working-hours/` | 1.732 | 21,0 | 9 |
| `/dwelling-size/` | 670 | 7,7 | 12 |
| `/pension-age/` | 573 | 25,8 | 2 |
| `/household-size/` | 567 | 7,9 | 7 |
| `/first-child/` | 293 | 7,6 | 4 |
| `/leaving-home/` | 276 | 6,9 | 1 |
| `/unemployment/by-age/` | 211 | 7,2 | 3 |
| `/wealth/by-age/` | 173 | 5,5 | 6 |

Drie patronen in de 552 zoekopdrachten:

- **Werkuren is het grootste onderwerp**: tientallen varianten ("working hours in europe by
  country", "average work week by country", "europe work week") op positie 6 tot 60.
- **Pensioen zakte van 1 naar ~26.** De zoekers willen de wettelijke leeftijd ("retirement
  age in spain", "italy retirement age", "pension age europe map"), en de pagina toont de
  leeftijd waarop mensen hun pensioen kregen. De OECD publiceert de wettelijke leeftijd
  (`CRPLF22` in Pensions at a Glance; zie `research/metric-shortlist.md` #5), en de
  OECD-pijplijn staat al in de repo.
- **Er is vraag in andere talen**: "pensioenleeftijd europa", "aow leeftijd europa",
  "pensionsålder europa", "âge retraite europe", "rentenbeginn in europa tabelle".

En één patroon op de pagina's zelf: **de `h1` van negen metriekpagina's noemt het onderwerp
niet.** `/first-child/` heeft als kop "Europe agrees about this more than about anything else
measured here"; `/working-hours/` "In every country measured, women work fewer paid hours
than men". Goede zinnen, maar de kop is het sterkste signaal over waar een pagina over gaat,
en hier zegt hij het niet.

## 3. Wat een beoordelaar te zien krijgt

Gelezen als iemand die AdSense-aanvragen beoordeelt: de voordeur en de metriekpagina's zijn
rijk, eigen en verzorgd. Het zwakke punt zijn de artikelen. Ze zijn 450 tot 650 woorden,
alle tien op dezelfde dag gepubliceerd, en lezen als een opsomming uit een sjabloon ("In
Slovenia it was 58.3; in Iceland, 66.2. That is 7.9 years apart."). Juist daar zoekt een
beoordelaar naar "complete sentences and paragraphs" en naar iets wat nergens anders staat.

Wat de site wél heeft en nergens anders staat: **twaalf datasets over dezelfde landen**.
Niemand anders zet het huis-uit-moment naast de jeugdwerkloosheid, of de werkweek naast de
lengte van het werkzame leven. Die synthese is precies wat Google's updates van 2026 belonen
en wat "data-aggregatie zonder synthese" mist.

## 4. Het plan

Drie sporen, één per AdSense-eis, plus wat er nodig is als de advertenties komen.

### Spoor 1 — Waarde

1. **Metriekpagina's: eerst het antwoord.** Een `h1` die het onderwerp noemt, direct een
   alinea die de zoekvraag beantwoordt (EU-cijfer, hoogste, laagste, jaar), de redactionele
   stelling als tweede regel. Een blok "Questions people ask" met antwoorden die uit de data
   rekenen. `Dataset`- en `BreadcrumbList`-schema op elke metriekpagina.
2. **De wettelijke pensioenleeftijd** van de OECD op `/pension-age/`, met een eigen poort,
   een regel in `data/sources.md` en een methodeblok. Twee leeftijden naast elkaar: wat de
   wet zegt, en wanneer mensen hun pensioen echt kregen.
3. **De artikelen herschrijven** tot stukken van 900–1.400 woorden met één gedachte die
   niet op de metriekpagina staat, een grafiek die nergens anders staat, en een auteur met
   naam. Elk richt zich op een vraag waar aantoonbaar op gezocht wordt (Search Console).
4. **Nieuwe artikelen die metrieken kruisen**: verbanden tussen datasets, met de
   correlatie uitgerekend en de beperking erbij ("samen, niet oorzaak"). Dit is de eigen
   waarde van de site.

### Spoor 2 — Onderhouden

5. **Zichtbare actualiteit**: bovenaan elke metriekpagina welk jaar de cijfers zijn en
   wanneer de bron ze publiceerde.
6. **Een logboek** (`/updates/`) van data-verversingen, nieuwe pagina's en correcties, met
   datum. Het laat zien wat de git-historie al bewijst: deze site wordt bijgehouden.
7. **Een publicatieritme** in plaats van tien stukken op één dag: een redactieagenda in de
   repo, zodat de volgende sessie weet wat er klaarligt.

### Spoor 3 — Belangstelling

8. **Indexering**: elke dag tien URL's aanvragen in Search Console, te beginnen met de
   artikelen; `lastmod` in de sitemap waar een echte datum bestaat.
9. **Interne links**: artikelen en metriekpagina's verwijzen inhoudelijk naar elkaar.
10. **Eerst raden, dan zien** op de metriekpagina's: een kleine vraag vóór de kaart. Maakt
    de pagina leuker en houdt mensen langer vast.
11. **Wat niet met code kan**: links van buiten. Een korte lijst voor Simeon (zie §6).

### Spoor 4 — Klaar voor de advertenties, zonder ze al te plaatsen

12. **Plaatsingsplan** in het ontwerp: waar een advertentie mag (nooit tussen invoer en
    antwoord), met gereserveerde hoogte tegen layout shift.
13. **Privacybeleid en CMP voorbereid**, niet live. CLAUDE.md legt de volgorde vast:
    gecertificeerde CMP, bijgewerkt privacybeleid, dán de code. De CMP van Google zelf
    (AdSense → Privacy en berichten) is gecertificeerd en gratis.

## 5. Volgorde

| # | PR | Waarom eerst |
|---|---|---|
| 1 | Metriekpagina's: antwoord eerst, vragen, schema | Raakt de 5.000 vertoningen die er al zijn |
| 2 | Wettelijke pensioenleeftijd (OECD) | De grootste zoekvraag die de site nu mist |
| 3 | Artikelen: auteur, herschrijven, nieuwe kruisanalyses | De zwakste plek voor een beoordelaar |
| 4 | Actualiteit en logboek | Eis 2 zichtbaar maken |
| 5 | Eerst raden | Leuker, langer op de pagina |
| 6 | Advertentieplan en privacytekst (onderzoek, geen code) | Voorbereiding op de stap na goedkeuring |

Elke PR: gebouwd, poorten groen, `npm run check` groen, en de pagina's in een echte browser
bekeken. **Simeon gaf op 4 december mandaat om zelf te mergen** ("het is jouw project");
dat is de grond onder elke merge in deze reeks. Mislukt iets live, dan volgt een revert,
geen herschrijving van de historie.

## 6. Wat alleen Simeon kan doen

- **De herbeoordeling aanvragen** in AdSense. Niet nu: eerst moeten de artikelen
  geïndexeerd zijn en moet het verkeer zichtbaar groeien (eis 3). Er is geen officiële
  drempel; het advies is na de laatste PR van deze reeks vier tot acht weken Search Console
  te volgen en pas aan te vragen als de artikelen vertoningen krijgen.
- **Links van buiten.** De kaarten van deze site passen precies in r/MapPorn en r/europe,
  waar de concurrentie op deze onderwerpen staat (zie §7 van `research/seo-audit.md`). Eén
  bericht per kaart, met de bron erbij, is meer waard dan elke technische verbetering.
- **Achternaam en foto op `/about/`** zouden de auteur sterker maken. Dat is zijn keuze; de
  site noemt nu alleen "Simeon".
