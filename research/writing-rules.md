# Schrijfregels voor artikelen op /notes/

*21 november 2026. Simeon vroeg om artikelen per metriek "met regels voor het schrijven van
goede artikelen, zoals bijvoorbeeld bnr.nl". Dit zijn de regels van nieuwsschrijven die een
nieuwsredactie als BNR hanteert (omgekeerde piramide, het nieuws in de eerste zin, korte
zinnen, bron in de tekst), aangevuld met de dataregels van deze site.*

*Op 18 december 2026 is dat voor het eerst nagemeten aan echte BNR-artikelen, omdat Simeon
vroeg of we niet eerst onderzoek moesten doen. Dat was een terechte vraag: tot dan stond
hier dat deze regels niet BNR's eigen regels waren en niet nagelezen. Wat de meting opleverde
staat onderaan, onder "Wat BNR werkelijk doet". Eén regel bleek er niet mee te kloppen.*

## De kop

1. **Eén feit, in een zin die klopt zonder de rest.** "Finland now has the highest
   unemployment rate in Europe", niet "What is happening to unemployment?".
2. **Concreet:** een land, een getal of een richting. Het getal komt uit de data (regel 7).
3. **Geen lokkertje.** Geen "you won't believe", geen vraag waarvan het antwoord pas onderaan
   staat.
4. Onder de 70 tekens, zodat Google hem niet afkapt.

## De opening

5. **Het nieuws staat in de eerste zin:** wat, waar, wanneer, volgens wie. Wie na één alinea
   stopt met lezen, weet het belangrijkste.
6. **De tweede alinea zegt waarom het ertoe doet.** Wat betekent het voor iemand in dat land,
   of voor iemand die het cijfer in het nieuws ziet?

## De tekst

7. **Elk getal komt uit de data, op bouwtijd uitgerekend.** Geen getal met de hand, geen
   "ongeveer", geen cijfer uit een persbericht dat niet in de repo staat (CLAUDE.md, regel 1
   en 5). Een nieuwsbericht mag de aanleiding zijn en een link krijgen; zijn getallen niet.
8. **Bij elk getal het jaar.** "26,3 in 2025", niet "26,3".
9. **Omgekeerde piramide:** van belangrijk naar minder belangrijk. Elke alinea één gedachte,
   drie tot vier zinnen.
10. **Korte zinnen, actieve vorm.** Gemiddeld onder de 20 woorden. "Eurostat telt", niet "er
    wordt geteld door Eurostat".
11. **Vaktaal uitleggen of weglaten.** "Middelpunt", "reeksbreuk", "nominaal" krijgen bij de
    eerste keer een halve zin uitleg.
12. **De bron in de tekst, niet alleen onderaan:** "volgens Eurostat", "de Europese Centrale
    Bank meet".
13. **Tussenkoppen die zelf iets zeggen**, elke 150 tot 250 woorden.

## Wat de data niet zegt

14. **Geen verklaring die de data niet draagt.** De cijfers zeggen dat iets zo is, zelden
    waarom. Een artikel zegt dat dan ook: "De cijfers laten niet zien waarom."
15. **Geen vergelijking over een reeksbreuk** (les 2). Valt er een breuk in het venster, dan
    staat dat in het artikel en wordt er niet over gerekend.
16. **Geen voorspelling.**

## Het slot

17. **Eindigen met wat de lezer nu kan doen:** zijn eigen land opzoeken op de metriekpagina,
    met een link. Elk artikel linkt naar zijn metriek, en de metriekpagina linkt terug.
18. **Bron en datum van de cijfers** onderaan, met de datasetcode.

## Lengte en vorm

- **900 tot 1.400 woorden** (`research/adsense-ready-plan.md` §4, punt 3). Tot 5 december
  stond hier 450 tot 800, en de artikelen van die lengte waren samenvattingen van hun
  metriekpagina. De lengte volgt uit wat een artikel moet doen, niet andersom: een tweede
  dataset of een uitsplitsing die de metriekpagina niet heeft, een grafiek die nergens anders
  staat, de uitzonderingen, en wat de cijfers niet zeggen. Is dat in 700 woorden gezegd, dan
  is het artikel af. Opvullen tot 900 is erger dan kort.
- Eén gedachte per artikel die niet op de metriekpagina staat. Een samenvatting van de pagina
  is de "content van weinig waarde" waar AdSense op afwees.

## Wat er sinds 5 december 2026 bij kwam

*Uit het eerste artikel over twee metrieken,
`/notes/shorter-working-week-longer-working-life/`.*

### Lengte

- **Een artikel over één metriek** volgt "Lengte en vorm" hierboven.
- **Een artikel over twee metrieken: 900 tot 1.400 woorden.** Het heeft meer te doen: beide
  definities uitleggen, laten zien wie in het patroon past en wie niet, de controles
  noemen, en zeggen wat een verband tussen landen niet bewijst. Korter wordt het een
  bewering zonder onderbouwing.

### Twee metrieken naast elkaar

19. **Hetzelfde jaar voor allebei, en alleen landen die in allebei staan.** Het laatste jaar
    dat béíde datasets hebben, niet ieders eigen laatste jaar (les 4). `src/lib/pairs.js`
    doet dat; noem in het artikel welke landen er daardoor uitvallen.
20. **Minstens twintig landen.** Met minder is één land genoeg om het beeld om te draaien.
21. **Twee maten van samenhang, en allebei moeten het zeggen:** Pearson (r) en de
    rangcorrelatie (Spearman). De eerste kan door één uitschieter gemaakt worden, de
    tweede kijkt alleen naar de volgorde.
22. **Probeer het patroon kapot te maken voordat je het opschrijft.** Zonder de twee landen
    aan de uiteinden, zonder elk land afzonderlijk, alleen de EU-landen, en mannen en
    vrouwen apart. Wat daar uitkomt, staat in het artikel, ook als het patroon zwakker
    wordt. In het eerste artikel was het binnen de EU duidelijk zwakker, omdat Noorwegen,
    Zwitserland, Türkiye, Servië en Noord-Macedonië het sterker maken; dat staat er nu.
23. **De r staat niet op de pagina** (zie de kop van `src/lib/related.js`). Hij stuurt de
    claim()-controles; de lezer krijgt tellingen ("20 van de 29 landen"), gemiddelden van
    landengroepen ("de tien met de kortste week") en landen met naam.
24. **Samen, niet oorzaak.** Een verband tussen landen zegt niets over mensen ("wie korter
    werkt, werkt langer door" staat er dus níet) en niets over waarom. Elk artikel over twee
    metrieken zegt dat in een eigen alinea.
25. **Vermenigvuldig twee metrieken niet tot een derde getal** als de definities dat niet
    dragen. Werkweek maal werkzaam leven lijkt "uren in een leven", maar geen van beide
    datasets kent weken per jaar, en het werkzame leven telt werkzoekenden mee. Zeg liever
    waarom je het niet doet; dat is de vraag die een lezer zelf ook stelt.

### Een naam erboven

26. **Elk artikel draagt "By Simeon"**, met een link naar /about/, en in de JSON-LD een
    Person als auteur (`src/components/ArticleShell.astro`). Wordt een artikel later
    herschreven, geef dan `updated` mee: dan zeggen de kop en `dateModified` dat.

## Wat de eerste herschrijving toevoegde (5 december 2026)

*Uit `/notes/working-week-usual-actual-hours/`, het eerste artikel dat opnieuw geschreven is
in plaats van bijgewerkt. Het oude gaf zelf toe waar het ophield ("the data on this site does
not split them"); het nieuwe begint daar.*

27. **Begin bij wat het oude artikel niet kon.** Een eerlijke beperking in een artikel is
    vaak de vraag voor het volgende: zoek of er een dataset is die haar beantwoordt. Hier
    waren het de uren van voltijd- en deeltijdwerkers apart, uit dezelfde Eurostat-tabel.
28. **Neem een aandeel dat de uitgever publiceert van de uitgever, en reken het niet zelf
    uit.** Uit de uren van voltijders, deeltijders en iedereen valt een deeltijdaandeel terug
    te rekenen, maar dat is een eigen schatting (dataregel 1) en hij klopt niet eens: wie geen
    antwoord gaf, zit wel in het totaal en in geen van beide groepen. `lfsa_eppga` is
    Eurostats eigen cijfer. Zoek eerst of een cijfer bestaat voordat je het bouwt.
29. **Telt een land anders, dan zegt het artikel dat, met de bron, en niet meer dan de bron.**
    Voltijd en deeltijd zijn meestal wat de werkende zelf zegt, maar in Nederland en IJsland
    beslist een grens van 35 uur. Dat raakt precies het land met de kortste week, dus het
    staat erin. Eurostat zegt niet welke uren die grens meet, dus het artikel zegt "a limit of
    35 hours" en niet "fewer than 35 usual hours". Een woord erbij is een bewering erbij.
30. **Twee waarden per land in dezelfde eenheid: `src/components/DumbbellChart.astro`.** Eén
    kleur; de vorm zegt wat wat is (gevulde stip, open ring), met een legenda erboven; elke rij
    draagt haar getallen als tekst, zodat niemand een waarde van een as hoeft te schatten; de
    EU staat bovenaan; een zin voor schermlezers en de tabel in een uitklapper. Hij past op
    voltijd naast iedereen, mannen naast vrouwen, of twee jaren binnen één vergelijkbaar
    venster. Twee metrieken met elk een eigen eenheid horen in de spreidingsgrafiek.
31. **Kijk eerst of er een vergelijkbaar venster is** voordat je een artikel over verandering
    plant. `npm run metrics:validate` zegt het per metriek ("geen vergelijkbaar venster"), en
    /method/ ook, onder "Comparing across time". Op 5 december gold dat voor zes metrieken,
    waaronder de werkweek en de leeftijd bij het eerste kind. Daar kan geen trend over alle
    landen. Wat nog wel kan, is een vergelijking per land, met alleen de landen die in geen
    van de vergeleken jaren een breuk dragen, het breukjaar zelf meegeteld: dat is een
    overgangsjaar (les 2). `lastYearMoves()` in `src/lib/articles.js` doet dat; tot
    5 december sloot hij alleen een breuk in het laatste jaar uit, en telden Duitsland en
    Servië bij het eerste kind toch mee. Hetzelfde geldt voor het EU-cijfer: een zin als "a year
    earlier it was …" staat er alleen als ook de EU-reeks in geen van de twee jaren breekt.
    En een breuk is elke vlag met een b erin: `be`, `bp`, `bd` en `bep` ook. Tot 5 december
    las de bouwer alleen een kale `b`, en zo noemde het artikel over gezonde levensjaren
    Roemenië de grootste stijger, over een breuk in 2024 heen.

## Uit de tweede herschrijving (5 december 2026)

*Uit `/notes/home-size-europe-square-feet/`: woninggrootte naar inkomen.*

32. **Een kwintiel is een vijfde van het eigen land.** Zeg dat, en laat zien wat het
    betekent, want een lezer leest "het armste vijfde" als arm in Europese termen. In het
    artikel: het armste vijfde van Malta woont groter dan het rijkste vijfde in 22 van de
    33 landen.
33. **De voor de hand liggende tegenwerping hoort erin.** Bij woninggrootte naar inkomen is
    dat: rijkere huishoudens zijn misschien gewoon groter. Heeft de uitgever een tweede tabel
    die er iets over zegt, gebruik die, in een eigen alinea en met een eigen bron als het een
    andere maat is (les 5): hier kamers per persoon onder en boven de armoedegrens. Kan geen
    tabel haar beantwoorden, zeg dan precies dat ("Floor space per person by income is
    therefore not something this note can give").


## Wat BNR werkelijk doet (18 december 2026)

*Gemeten aan vier artikelen van de economieredactie van bnr.nl, opgehaald op 18 december
2026. Vier is weinig — dit zegt iets over hun huisstijl, niet over elk artikel dat ze ooit
schreven. Het is wel het eerste in dit bestand dat op waarneming staat in plaats van op
aanname.*

| | kop | woorden | alinea's | gem. zin | langste zin | zinnen/alinea | tussenkoppen |
|---|---|---|---|---|---|---|---|
| Landbouwinkomen −32,7% | 74 tekens | 468 | 10 | 15,1 | 26 | 3,1 | 2 |
| Franse economie | 79 | 295 | 5 | 24,6 | 59 | 2,4 | 2 |
| Duitse recordschuld | 71 | 250 | 5 | 19,2 | 38 | 2,6 | 1 |
| Bank of Japan | 53 | 346 | 5 | 18,2 | 31 | 3,8 | 1 |
| **gemiddeld** | **69** | **340** | **6,3** | **19,3** | — | **2,9** | **1,5** |

### Wat klopte

- **Het nieuws staat in de eerste zin** (regel 5). Alle vier. Bij het landbouwartikel
  draagt die eerste zin het cijfer uit de kop meteen opnieuw, met het jaar erbij.
- **Een cijfer in de kop als het verhaal een cijfer ís** (regel 2). "Met daling van 32,7
  procent …" zet het getal vooraan; de drie artikelen die niet over één cijfer gaan, hebben
  geen cijfer in de kop.
- **Korte alinea's** (regel 9). 2,4 tot 3,8 zinnen, gemiddeld 2,9. Onze regel zegt drie tot
  vier; BNR zit daar net onder.
- **De bron in de tekst** (regel 12), met "volgens" en "aldus" in de lopende zin.
- **Gemiddeld onder de twintig woorden per zin** (regel 10): 19,3.

### Wat niet klopte: de tussenkoppen

Regel 13 zegt "tussenkoppen die zelf iets zeggen". **BNR doet het omgekeerde.** Hun
tussenkoppen zijn etiketten van één tot vier woorden — "Aanbodschok", "Defensie",
"Hervormingen", "Inflatie in maart" — die aangeven waar een stuk over gaat zonder er iets
over te beweren.

Wij houden onze volzinnen, en nu met een reden in plaats van uit gewoonte: een BNR-artikel
van 340 woorden leest iemand uit, en dan is een etiket genoeg om de plaats te markeren. Onze
artikelen zijn drie keer zo lang en worden gescand, niet gelezen; daar moet een tussenkop de
lezer die niet verder leest tóch iets meegeven. Het verschil is dus geen fout van een van
beide, maar volgt uit de lengte.

### Wat we bewust anders doen

**De lengte.** BNR schrijft 250 tot 470 woorden; wij schrijven er 900 tot 1400. Dat is geen
afwijking die weggewerkt moet worden. Een BNR-artikel meldt wat er vandaag gebeurd is bij
een lezer die de context al heeft; onze artikelen hebben geen nieuwsaanleiding en moeten
hun eigen reden om te bestaan meebrengen — twee definities, wie in een patroon past, wat de
controles zeggen en wat de cijfers niet zeggen. Dat past niet in 340 woorden, en een
samenvatting van een metriekpagina in 340 woorden is precies waar AdSense op afwees.

**De lengte van de kop.** Regel 4 houdt 70 tekens aan zodat Google niet afkapt. BNR zit daar
gemiddeld net onder (69) maar gaat tot 79 als het feit dat nodig heeft. Wij houden 70 aan,
want onze artikelen moeten het van zoekverkeer hebben en die van BNR niet.

**De zinslengte.** BNR haalt het gemiddelde van 19,3, maar met uitschieters tot 59 woorden.
Ze sturen op het gemiddelde, niet op een maximum. Regel 10 blijft dus een gemiddelde en wordt
geen plafond per zin.
