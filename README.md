# mirrox1337.github.io

Hemsidan för Mirrox Tuning: https://mirrox1337.github.io/

| Fil | Innehåll |
| --- | --- |
| `index.html` | Texterna på sidan |
| `style.css` | Utseendet |
| `site.js` | Meny, "Visa fler", recensioner och förfrågan, med sina egna texter |
| `recensioner.json` | Kundernas recensioner |

## Lägga in en recension

Kunden skickar sin recension på WhatsApp. Lägg in den överst i `recensioner.json`, så att filen ser ut så här:

```json
[
  { "namn": "Anna", "bil": "BMW 320d", "betyg": 5, "text": "Skriv recensionen här.", "datum": "2026-05" },
  { "namn": "Erik", "bil": "BMW 520d", "betyg": 4, "text": "Nästa recension.", "datum": "2026-04" }
]
```

- `namn`: högst 40 tecken
- `bil`: högst 60 tecken, kan utelämnas
- `betyg`: 1 till 5
- `text`: högst 1200 tecken. Använd inte tecknet `"` inne i texten.
- `datum`: år och månad. Kan utelämnas, men då hamnar recensionen sist.
- Sätt ett komma mellan recensionerna, men inget efter den sista.

Den nyaste månaden visas först, och högst 60 recensioner visas.

Syns en recension inte? Öppna sidan på en dator, tryck F12 och välj Console. Där står vilken recension som är fel och varför. Står det "Recensionerna kunde inte läsas in just nu" på sidan är det ett skrivfel i filen, och då syns ingen recension förrän det är rättat.

## Lägga till ett utfört jobb

Kopiera ett av jobben under `<section id="jobb">` i `index.html`, från `<article class="card job">` till och med `</article>`, och byt:

1. bilen
2. vad som gjordes, till exempel `Stag 1`
3. siffrorna före och efter, och ökningen, till exempel `+36`
4. `value` och `max` i de två staplarna, en för effekt och en för vridmoment: `value` är före och `max` är efter

Varje jobb får en egen rad, hur många de än är.

## Ändra ett pris

Priset för Stag 1 står på sex ställen i `index.html`. Sök efter `2 495` och byt på alla:

- två gånger högst upp i filen, i texterna som visas på Google och när länken delas
- i toppen av sidan
- under Tjänster
- två gånger under Priser, en för diesel och en för bensin

De två översta raderna i tabellen under Priser visas med störst siffror, så låt dem vara de med fast pris.

## Lägga till en tilläggstjänst

Kopiera ett av korten under `<section id="tillagg">` i `index.html`, från `<div class="card small …">` till och med dess `</div>`, och byt rubriken och texten.

Ordet som börjar med `ic-` väljer ikon: `ic-power`, `ic-flame`, `ic-gauge`, `ic-sound`, `ic-cyl`, `ic-key`, `ic-unlock`, `ic-wrench`, `ic-sliders`, `ic-temp`, `ic-drop` eller `ic-gear`. Utan ett sådant ord visas en bock.

Tjänsterna visas i samma ordning som i filen. De första syns direkt, 4 på mobilen och 9 på datorn, och resten bakom "Visa fler". Siffran på knappen räknas ut av sig själv.

## Lägga till en fråga

Kopiera en av frågorna under `<section id="fragor">` i `index.html`, från `<details>` till och med `</details>`. Frågan står i `<summary>` och svaret i `<p>`.
