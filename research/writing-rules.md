# Schrijfregels voor artikelen op /notes/

*21 november 2026. Simeon vroeg om artikelen per metriek "met regels voor het schrijven van
goede artikelen, zoals bijvoorbeeld bnr.nl". Dit zijn de regels van nieuwsschrijven die een
nieuwsredactie als BNR hanteert (omgekeerde piramide, het nieuws in de eerste zin, korte
zinnen, bron in de tekst), aangevuld met de dataregels van deze site.*

*Op 19 december 2026 zijn ze nagemeten aan 43 echte BNR-artikelen, omdat Simeon vroeg of we
niet eerst onderzoek moesten doen. Dat was een terechte vraag: tot dan waren ze nooit naast
BNR gelegd. De regels 5, 8, 10, 11 en 13 zijn erop aangepast en 34 tot en met 39 zijn nieuw;
de meting zelf staat onderaan, onder "Wat BNR werkelijk doet". Hoe een artikel ervoor staat,
zegt `npm run notes:measure`.*

## De kop

1. **Eén feit, in een zin die klopt zonder de rest.** "Finland now has the highest
   unemployment rate in the EU", niet "What is happening to unemployment?". (Tot 20 december
   2026 stond hier "in Europe". Met de cijfers van september klopte dat; in oktober stond
   Noord-Macedonië boven Finland. Zeg dus over welke groep landen de kop gaat.)
2. **Concreet:** een land, een getal of een richting. Het getal komt uit de data (regel 7).
3. **Geen lokkertje.** Geen "you won't believe", geen vraag waarvan het antwoord pas onderaan
   staat.
4. Onder de 70 tekens, zodat Google hem niet afkapt.

## De opening

5. **Het nieuws staat in de eerste zin:** wat, waar, wanneer. De bron staat daar ook in, of
   in de zin erna; alles in één zin persen maakt hem te lang. Wie na één alinea stopt met
   lezen, weet het belangrijkste.
6. **De tweede alinea zegt waarom het ertoe doet.** Wat betekent het voor iemand in dat land,
   of voor iemand die het cijfer in het nieuws ziet?

## De tekst

7. **Elk getal komt uit de data, op bouwtijd uitgerekend.** Geen getal met de hand, geen
   "ongeveer", geen cijfer uit een persbericht dat niet in de repo staat (CLAUDE.md, regel 1
   en 5). Een nieuwsbericht mag de aanleiding zijn en een link krijgen; zijn getallen niet.
8. **Bij elk getal is duidelijk over welk jaar het gaat.** Noem het jaar bij het eerste getal
   en daarna alleen als het verandert. "Een jaar eerder" zegt hetzelfde als een jaartal en
   leest sneller. (Tot 19 december 2026 stond hier "bij elk getal het jaar". Dat is een van de
   redenen dat onze korte artikelen zo vol getallen staan.)
9. **Omgekeerde piramide:** van belangrijk naar minder belangrijk. Elke alinea één gedachte,
   drie tot vier zinnen.
10. **Korte zinnen, actieve vorm.** Gemiddeld hoogstens 17 woorden, en hoogstens één op de
    tien zinnen langer dan 25. "Eurostat telt", niet "er wordt geteld door Eurostat".
11. **Vaktaal uitleggen in dezelfde zin, of weglaten.** "Het middelpunt, de leeftijd waarop de
    helft het huis uit is": tussen twee komma's, bij de eerste keer. Een langere uitleg mag,
    maar lager in het stuk (regel 9), niet als drempel vóór het nieuws.
12. **De bron in de tekst, niet alleen onderaan:** "volgens Eurostat", "de Europese Centrale
    Bank meet".
13. **Korte tussenkoppen die liefst zelf iets zeggen**, hoogstens één per 110 woorden. Twee
    tot zes woorden is genoeg. Een vraag mag alleen als het antwoord in de eerste zin eronder
    staat.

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
- **Een artikel over twee metrieken heeft meer te doen:** beide definities uitleggen, laten
  zien wie in het patroon past en wie niet, de controles noemen, en zeggen wat een verband
  tussen landen niet bewijst. Die lijst is de eis, niet het aantal woorden. Tot 19 december
  2026 stond hier 900 tot 1.400; het pensioenartikel doet alles uit de lijst in ongeveer 750,
  omdat de zinnen korter zijn geworden en niet omdat er iets af is.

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

## Uit de meting van BNR (19 december 2026)

34. **Elk getal krijgt een ijkpunt.** Een jaar eerder, het hoogste sinds, een ander land, het
    EU-cijfer, een doel. Alle zestien cijferberichten die zijn nagelezen geven er een in de
    inleiding of de alinea erna. Een getal waar geen ijkpunt bij te geven is, hoort in de
    tabel en niet in de zin.
35. **Hoogstens vijf getallen per honderd woorden.** De grafiek en de tabel dragen de rest.
    Dit is het grootste verschil met BNR: zij zitten op 3,7, onze acht korte artikelen op 7,5
    tot bijna 12. Een zin met drie landen, drie waarden en een jaartal is een tabelrij.
36. **Een artikel praat niet over zichzelf.** Geen "this note puts both figures side by side",
    geen "it is worth saying". Zeg het in plaats van het aan te kondigen. Moet er een grens
    worden getrokken, trek hem dan bij de cijfers: "Er is maar één jaar gemeten, dus een trend
    valt er niet uit te lezen."
37. **Afronden in woorden mag, maar de code doet het.** BNR noemt het precieze getal één keer en
    schrijft daarna "bijna driekwart" of "vier op de tien". Dat leest beter, maar zo'n woord is
    hier óók een getal: met de hand getypt blijft het staan als de data verandert.
38. **Geen citaat dat er niet is.** In zes van de zestien berichten komt iemand letterlijk aan
    het woord. Wij interviewen niemand. Wat wel kan is de uitgever zelf letterlijk aanhalen, zoals
    /method/ doet.

## De Nederlandse versie

39. **Zeg waar Nederland staat.** De Nederlandse versie is gemaakt voor lezers in Nederland,
    en die hoeven hun eigen land niet in de tabel te zoeken. Eén korte alinea, hoog in het
    stuk, uit dezelfde data. Verder zeggen de twee versies hetzelfde.

## Wat BNR werkelijk doet

*Gemeten op 19 december 2026 aan 43 artikelen van bnr.nl, gepubliceerd tussen 17 september en
18 december 2026. De steekproef: alles wat op die dag op /nieuws/economie stond (20, waarvan
één zonder tekst) en de nieuwste treffers op de zoekwoorden CBS en Eurostat, zonder columns
(24). Zestien daarvan noemen het CBS of Eurostat in de inleiding. Dat zijn de
**cijferberichten**, ons genre, en die zijn ook helemaal gelezen. De tekst komt uit de
structuur van de pagina zelf, waarin alinea's, tussenkoppen en reclame al gescheiden zijn. De
definities zijn die van `scripts/measure-notes.mjs`.*

Mediaan per artikel:

| | BNR, cijferberichten (16) | BNR, alles (43) | Wij, Nederlands (14) | Richtwaarde |
|---|---|---|---|---|
| Tekens in de kop | 67,5 | 68 | 70 | hoogstens 70 |
| Woorden | 288 | 368 | 504 | zie onder |
| Woorden per zin | 15,4 | 16,7 | 17,3 | hoogstens 17 |
| Zinnen langer dan 25 woorden | 7% | 11% | 12% | hoogstens 10% |
| Woorden per alinea | 49 | 54 | 45 | hoogstens 60 |
| Woorden per tussenkop | 143 | 144 | 80 | minstens 110 |
| **Getallen per 100 woorden** | **3,7** | 3,2 | **7,7** | hoogstens 5 |
| Artikelen die over zichzelf praten | 0 | 2 | 12 | geen |

Onze cijfers zijn die van vóór de herschrijving die op deze meting volgde.

### Het recept van een cijferbericht

De zestien lijken sterk op elkaar:

- **Eerste zin: het nieuws.** Wat, hoeveel, wanneer, in een zin van mediaan 18,5 woorden. In
  dertien van de zestien staat het getal er meteen in. Wie het gemeten heeft, staat in twaalf
  van de zestien in de eerste of de tweede zin.
- **Dan het ijkpunt**: hoe bijzonder is dit getal? (regel 34)
- **Dan pas de uitsplitsing**, met wat tegen de richting in gaat als eigen alinea. Vier
  berichten kondigen dat aan met "opvallend".
- **Uitleg van een begrip staat in de zin zelf**, niet in een aparte sectie (regel 11).
- **Geen slot.** Niet één bericht eindigt met een samenvatting; het houdt op bij het laatste
  feit of bij wat er straks komt.

### Wat we niet overnemen

- **De lengte.** Een bericht van 288 woorden meldt wat er vandaag is uitgekomen. Wij leggen er
  een tweede dataset, een grafiek, de uitzonderingen en de beperkingen naast. Dat langer ook
  *beter* is blijkt niet uit deze meting; het is de keuze uit `research/adsense-ready-plan.md`.
- **De oorzaken.** BNR schrijft waardoor iets komt, meestal op gezag van het CBS of een
  econoom. Regel 14 blijft: zonder zo'n bron schrijven wij het niet op.

### Wat hier op 18 december stond en niet klopte

Een eerste versie van dit hoofdstuk rustte op vier artikelen. Vier beweringen daaruit zijn fout
gebleken:

- **"Zinnen tot 59 woorden."** Een telfout: de splitser struikelde over een aanhalingsteken en
  plakte twee zinnen aan elkaar. De langste zin in dat artikel telt 35 woorden, over alle 43 is
  het 44.
- **"BNR gebruikt etiketten, dus het omgekeerde van regel 13."** Gebaseerd op zes tussenkoppen.
  Van de negentien in de cijferberichten zeggen er tien wel degelijk iets, alleen in twee tot
  zes woorden. Regel 13 klopte dus, op de lengte na.
- **"Een cijfer in de kop als het verhaal een cijfer is."** Zes van de zestien hebben er een. De
  rest geeft de richting of de rang.
- **"Wij schrijven 900 tot 1.400 woorden."** Dat is de regel. Acht van de veertien artikelen
  zitten rond de 400 tot 540: de acht van 21 november die nog niet herschreven zijn.

De cijferberichten, op artikelnummer: 10610533, 10612214, 10612318, 10612386, 10614715,
10614810, 10615689, 10616718, 10616828, 10616853, 10616870, 10616875, 10617184, 10617393,
10617495, 10617498.
