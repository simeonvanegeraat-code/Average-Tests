# Advertentieplan — onderzoek, geen code

Geschreven 11 december 2026. **Dit document plaatst niets.** Het legt vast wat er moet
gebeuren en in welke volgorde, zodat de stap na goedkeuring één gecoördineerde actie is
in plaats van improviseren.

`CLAUDE.md` zegt: gecertificeerde CMP-banner, bijgewerkt privacybeleid, **dán pas** de
advertentiecode. Niet andersom. Dit document werkt die volgorde uit.

## 1. De poort vóór de code: de CMP

Google eist dat uitgevers een **door Google gecertificeerde CMP** gebruiken die aansluit
op het IAB Transparency & Consent Framework, om gepersonaliseerde advertenties te tonen
aan bezoekers uit de EER en het VK. Die eis geldt sinds 16 januari 2024; Zwitserland is
op 31 juli 2024 toegevoegd.

Wat dat praktisch betekent:

- **Zonder gecertificeerde CMP zijn gepersonaliseerde advertenties niet beschikbaar.**
  Niet-gepersonaliseerde of beperkte advertenties kunnen volgens Google nog wel draaien,
  waar dat ondersteund wordt — maar dat is de magere variant.
- Google beoordeelt CMP's op TCF-criteria en zegt expliciet dat het ze **niet** toetst op
  volledige naleving van het TCF of van de privacywetgeving. Een gecertificeerde CMP is
  dus geen juridische dekking; de verantwoordelijkheid blijft bij de uitgever.
- Google houdt een lijst van gecertificeerde CMP's bij en raadt aan die regelmatig te
  controleren, want er komen er bij.

**Voor deze site is dit vrijwel al het hele verkeer.** De site gaat over Europese
landenvergelijkingen; de bezoekers komen uit de EER en het VK. De CMP is hier dus geen
randgeval maar de hoofdweg.

**Niet nagerekend, dus niet beweerd:** een leveranciersblog (Cookiebot, bijgewerkt juli
2026) stelt dat er sinds juni 2026 ook TCF v2.3 en Consent Mode v2 vereist zijn. Dat
staat niet op Google's eigen hulppagina's zoals ik die gelezen heb. Controleer het daar
voordat je een CMP kiest — niet in dit document, want hier zou het een bewering worden
die ik niet kan onderbouwen.

**Keuze die openstaat.** Google's eigen *Privacy & messaging* is zelf gecertificeerd en
vraagt geen aparte leverancier. Dat is de route met de minste onderdelen. Ik heb de
voorwaarden en eventuele kosten daarvan niet nagekeken; dat is een beslissing van Simeon
en hij vereist geen regel code vooraf.

## 2. Waar advertenties mogen staan

`CLAUDE.md` legt één harde regel op: **nooit tussen invoer en antwoord.** Op een
metriekpagina is dat concreet, want de opbouw is vast:

```
StatHero        het kopcijfer
StageMap        de kaart
#compare        CompareForm  →  ResultPanel     ← hier niets tussen
RankTable       de landentabel
FactsBento      de afgeleide zinnen
Related         links naar andere metrieken
MethodBlock     bron, definitie, beperkingen
```

`CompareForm` en `ResultPanel` zitten in dezelfde `#compare`-sectie. Daar komt niets
tussen, ook geen lege container.

**Drie plekken blijven over, in afnemende voorkeur:**

| | Plek | Waarom daar |
|---|---|---|
| A | Ná `ResultPanel`, vóór `RankTable` | De lezer heeft zijn antwoord; dit is het natuurlijke rustpunt. Hoogste aandacht zonder de flow te breken |
| B | Ná `RankTable`, vóór `FactsBento` | Lange tabel, dus hier scrollt een deel van de lezers langs |
| C | Vóór `MethodBlock` | Einde van de inhoud. Laagste waarde, laagste risico |

Op `/wealth/<land>/` geldt dezelfde logica; die pagina's hebben geen invoerformulier, dus
A verschuift naar "na het eerste eigen inzicht over het land".

**Niet op:** `/privacy/`, `/contact/`, `/method/` en `/updates/`. Dat zijn de pagina's
waar een beoordelaar naar de betrouwbaarheid van de site kijkt.

## 3. Layout shift

`CLAUDE.md` noemt dit apart, en terecht: advertenties laden asynchroon, dus de ruimte
moet er al zijn voordat er iets in komt.

- Elke plek krijgt een container met een **vaste `min-height` per breekpunt**, gelijk aan
  de hoogte van het formaat dat daar gevraagd wordt. Geen `height: auto`.
- De container staat er ook als er niets geladen wordt. Een lege strook is beter dan een
  pagina die verspringt.
- Na het plaatsen: `npm run check` meet al horizontaal schuiven en overflow per venster.
  **Die poort moet uitgebreid worden met een CLS-meting** voordat de code live gaat,
  anders meet niemand het ding waar deze paragraaf over gaat.

## 4. Het privacybeleid

De huidige `/privacy/` beschrijft een site zonder advertenties en zonder trackers. Dat is
nu waar en moet dus mee veranderen, in dezelfde stap als de code — niet erna.

Wat erbij moet: dat er advertenties van derden staan, welke partij ze levert, dat er
cookies of vergelijkbare technieken gebruikt worden, hoe de bezoeker zijn keuze maakt en
later wijzigt, en waar de CMP-instellingen te vinden zijn. De bestaande regel over
`localStorage` (`humanaverage:profile`, blijft in de browser) blijft staan en wordt niet
vermengd met de advertentie-alinea: dat zijn twee verschillende dingen en de huidige
tekst is er duidelijk over.

## 5. De volgorde, als één stap

1. CMP kiezen en instellen, banner werkend op alle pagina's
2. `/privacy/` herschrijven, en `/nl/privacy/` mee
3. Containers met vaste hoogte op plek A, B, C — nog zonder advertentiecode
4. CLS-meting toevoegen aan `npm run check`, poort groen
5. **Dan** de advertentiecode
6. `ads.txt` bijwerken, pas op dit moment

Stap 1 tot 4 kunnen vooruit; stap 5 kan niet voordat AdSense goedkeurt. Dat is de reden
dat dit document bestaat en er geen code bij zit.

## Bronnen

- Google, *Consent management requirements for serving ads in the EEA, the UK and
  Switzerland* — https://support.google.com/adsense/answer/13554116
- Google, *About Google-certified CMPs* — https://support.google.com/adsense/answer/13554020
- Google Blog, aankondiging van de CMP-eis —
  https://blog.google/products/adsense/new-consent-management-platform-requirements-for-serving-ads-in-the-eea-and-uk/
- Cookiebot, *Google-certified CMP requirement* (leveranciersbron, juli 2026; de claim
  over TCF v2.3 en Consent Mode v2 is hiermee **niet** bevestigd) —
  https://www.cookiebot.com/en/google-certified-cmp-requirement-cookiebot/
