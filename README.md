# Yoto labels printen

Zet jpg's op een A4-stickervel van Apostrophe Games (Poker, 3 x 3 stickers van 60 x 85 mm) en maakt een pdf op ware grootte.

Online: https://marcogamers.nl/yoto-labels/

- **Installatie:** geen. Open `index.html` in een browser of gebruik de online versie. De lettertypen staan in `fonts/` (SIL OFL).
- **Stijl:** marcogamers-design, bron in `claude-setup`.
- **Stickervel:** gemaakt voor [Apostrophe Games, A4](https://www.amazon.com/dp/B0CZ7LPVKM). Ook in te stellen: blanco A4-stickerpapier, 8 per A4 (zoals Avery J8165/L7165), 6 per US Letter (zoals Avery 8164/5164) en een eigen vel. Bij een eigen vel rekent de app de tussenruimte uit, uitgaande van een symmetrisch vel; zelf invullen kan ook.
- **Amazon-links:** per land een eigen productnummer in `VELLEN`; de tijdzone van de browser bepaalt welke winkel vooraan staat. Neem een nummer niet over naar een ander land zonder te kijken: B0CZ7LPVKM is in Australië US Letter en in het VK een stickervel voor indexkaarten. Op Amazon.nl vonden we alleen de US Letter-versie (december 2026).
- **Vel toevoegen:** een regel in `VELLEN` in het script. Maten van Avery komen van labelstudio.io en getlabelmerge.com (december 2026), niet van Avery zelf.
- **Vel van Apostrophe Games:** marge 10 mm links/rechts, 16 mm boven/onder, tussenruimte 5 mm (`AG` bovenaan het script).
- **Printen:** 100% / ware grootte. Print eerst het testvel op gewoon papier en vul de afwijking in.
- **Privacy:** afbeeldingen blijven in je eigen browser (IndexedDB) en worden niet geüpload.
- **Metingen:** na akkoord, via `/meten.js` uit `markonings.github.io`: `afbeelding_toegevoegd` (aantal) en `pdf_gemaakt`. Nooit bestandsnamen of beelden.
- **Icoon:** `icon.svg` is de bron; de png's zijn voor het beginscherm (`apple-touch-icon.png` voor iPhone, `icon-*.png` via het manifest voor Android).
- **Tests:** `npm install`, `npx playwright install chromium`, `npm test`. Controleert bewaren, stickervellen, winkelkeuze en de maten in de pdf. Draait ook op GitHub bij elke push. De app zelf heeft dit niet nodig.
- **Geheimen:** geen.

Niet verbonden aan Yoto of Apostrophe Games.
