# Bron voor de wettelijke pensioenleeftijd (gevonden 26 december 2026)

> **Gebouwd op dezelfde dag**: `/retirement-age/`. Hoe het is opgehaald, gelezen en
> gecontroleerd staat in `data/sources.md`. Dit bestand is het zoekwerk dat eraan voorafging.

Wie op "retirement age in Europe" zoekt, wil de wettelijke leeftijd van nu, per land. Wat
`/pension-age/` toonde was iets anders (Eurostat: wanneer een pensioen inging, 2023) en de
OECD-cijfers eronder gingen over 2024.

## De bron

MISSOC, het stelsel van de Europese Commissie voor informatie over sociale bescherming. De site
missoc.org is op 14 oktober 2026 opgegaan in employment-social-affairs.ec.europa.eu. Voor elk
halfjaar sinds 1 januari 2020 staat er één spreadsheet met alle 31 landen (de 27 van de EU,
IJsland, Liechtenstein, Noorwegen en Zwitserland), in het Engels, Frans en Duits. De nieuwste is
die van 1 januari 2026.

- Uitleg: https://employment-social-affairs.ec.europa.eu/policies-and-activities/moving-working-europe/eu-social-security-coordination/eu-mutual-information-system-social-protection-missoc/archive-and-historical-data-social-security_en
- Lijst van bestanden (openbare map, de site vraagt hem zelf zo op):
  `https://webgate.ec.europa.eu/circabc-ewpp/service/circabc/spaces/1a77b08d-d27c-4ea3-a4c5-d07d14083441/children?language=en&guest=true&limit=-1&page=1&order=issue_date_ASC`
- Bestand: `https://webgate.ec.europa.eu/circabc-ewpp/sd/a/<id>/<naam>`

In het blad `Worksheet`: rij 3 heeft de landen, blok "VI. Old-age", rij "1. Retirement age".
Oostenrijk staat in een eigen blad (`VI-06_AT`).

## Waar je op moet letten

- **Het is tekst, geen getal.** "64 years and 9 months for persons born in 1961". Elke lezing
  moet dus een letterlijk citaat dragen dat de poort in de ruwe tekst terugzoekt, en stoppen
  zodra de tekst van een land verandert.
- **Sommige landen hebben twee leeftijden.** Spanje 66 jaar en 10 maanden, of 65 met 38 jaar en 3
  maanden premie. Griekenland 67 of 62. Tsjechië hangt voor vrouwen af van het aantal kinderen.
- **Geen Verenigd Koninkrijk en geen Turkije.** Die staan alleen bij de OECD.
- De Wereldbank had een cijferreeks, maar die bestaat niet meer.
