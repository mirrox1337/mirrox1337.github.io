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

Kopiera ett av korten under `<section id="jobb">` i `index.html` och byt:

1. etiketten, till exempel `Stag 1`
2. bilen
3. siffrorna före och efter, och ökningen, till exempel `+36`
4. `value` och `max` i de två staplarna, en för effekt och en för vridmoment: `value` är före och `max` är efter

Korten fördelar sig själva på raderna, hur många de än är.
