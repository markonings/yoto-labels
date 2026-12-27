# Yoto labels printen

Zet jpg's op een A4-stickervel van Apostrophe Games (Poker, 3 x 3 stickers van 60 x 85 mm) en maakt een pdf op ware grootte.

Online: https://marcogamers.nl/yoto-labels/

- **Installatie:** geen. Open `index.html` in een browser of gebruik de online versie. De lettertypen staan in `fonts/` (SIL OFL).
- **Stijl:** marcogamers-design, bron in `claude-setup`.
- **Stickervel:** gemaakt voor Apostrophe Games, A4. Je kiest eerst A4 of US Letter. Ook in te stellen: blanco stickerpapier, 8 per A4 (zoals Avery J8165/L7165), 6 per US Letter (zoals Avery 8164/5164) en een eigen vel. Bij een eigen vel rekent de app de tussenruimte uit, uitgaande van een symmetrisch vel; zelf invullen kan ook.
- **Vel toevoegen:** een regel in `VELLEN` in het script. Maten van Avery komen van labelstudio.io en getlabelmerge.com (december 2026), niet van Avery zelf.
- **Vel van Apostrophe Games:** marge 10 mm links/rechts, 16 mm boven/onder, tussenruimte 5 mm (`AG` bovenaan het script).
- **Printen:** 100% / ware grootte. Print eerst het testvel op gewoon papier en vul de afwijking in.
- **Talen:** Nederlands en Engels. De browsertaal bepaalt de start, de knop bovenin wisselt. Vertalingen staan in `EN` in het script, met de Nederlandse tekst als sleutel. Verander je een Nederlandse tekst, pas dan ook de sleutel aan; de tests melden een ontbrekende vertaling.
- **Na het printen:** de app kan de gebruikte stickers van het laatste vel markeren en het vel leegmaken. Niet bij een vol vel of blanco papier.
- **Privacy:** afbeeldingen blijven in je eigen browser (IndexedDB) en worden niet geüpload.
- **Metingen:** na akkoord, via `/meten.js` uit `markonings.github.io`: `afbeelding_toegevoegd` (aantal) en `pdf_gemaakt`. Nooit bestandsnamen, beelden of de tekst op een label.
- **Icoon:** `icon.svg` is de bron; de png's zijn voor het beginscherm (`apple-touch-icon.png` voor iPhone, `icon-*.png` via het manifest voor Android).
- **Tests:** `npm install`, `npx playwright install chromium`, `npm test`. Controleert bewaren, stickervellen, winkelkeuze en de maten in de pdf. Draait ook op GitHub bij elke push. De app zelf heeft dit niet nodig.
- **Geheimen:** geen.

Niet verbonden aan Yoto of Apostrophe Games.
