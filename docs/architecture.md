# Architektura a stav projektu: Simulace hodů mincí

## Účel
Webová aplikace pro studenty gymnázia, která demonstruje zákon velkých čísel (pravděpodobnost hodu mincí se blíží k 50 % s rostoucím počtem hodů) a rozdělení četností výsledků v sériích po 20 hodech.

## Technologie
- **Struktura**: Čisté HTML (`index.html`)
- **Styly**: Čisté CSS (`style.css`), responzivní layout (desktop, tablet na šířku i na výšku, mobil) s dotykovými tlačítky (`min-height: 44px`), fonty Inter.
- **Logika**: Čistý JavaScript (`script.js`).
- **Grafy**: Knihovna `Chart.js` verze 4, načítaná z CDN.

## Architektura UI
Rozvržení do dvou základních sekcí:
1. **Sidebar (boční panel)**:
   - Celkové statistiky (Počet hodů, Líc, Rub, % Líce).
   - Ovládací tlačítka (`+ 10`, `+ 50`, `+ 100`, `+ 500`, `Reset`).
   - Animovaná mince (`panna.png` / `orel.png`).
2. **Main content (hlavní panel se záložkami)**:
   - **Záložka 1 – `Simulace hodu` (`#panel-sim`)**:
     - Spojnicový graf (`#probChart`) zobrazující vývoj kumulativní pravděpodobnosti líce (osa Y: `0–100 %`, osa X: počet hodů) s vyznačenou horizontální čárou na `50 %`.
     - Tabulka historie s agregovanými daty po dávkách.
   - **Záložka 2 – `Histogram relativních četností` (`#panel-hist`)**:
     - Dostupná po dosažení alespoň `20` hodů (`totalFlips >= 20`); do té doby je tlačítko záložky zašedlé (`disabled`). Při `Reset` se pohled přepne zpět na první záložku a druhá záložka se opět uzamkne.
     - Vizuálně tvořena jednou bílou kartou se zaškrtávacím políčkem `#toggle-normal` (`Zobrazit normální rozdělení`) vpravo nahoře a centrovaným nadpisem.
     - Kombinovaný graf (`#histChart`): sloupce histogramu v tmavě modré (`#003366`) a volitelná překryvná křivka normálního rozdělení v oranžové (`#e28743`).

## Správa stavu, animace a matematický model
- Stav aplikace je udržován v globálních proměnných v `script.js` (celkový počet hodů, líců, rubů, historie pro graf, počty sérií).
- Používají se reálné obrázky mince (líc: `panna.png`, rub: `orel.png`), přednačítané při startu a přepínané CSS třídou `.is-tails` (bez opakovaného přepisování inline `backgroundImage` během animace).
- Funkce `flipCoins()` je chráněna blokem `try ... finally` a bezpečnými helpery `safeUpdateChart()` / `safeResizeChart()`, takže se animace mince a tlačítka vždy spolehlivě obnoví.
- Při přepnutí záložky a při událostech `resize` / `orientationchange` se velikost aktivního grafu přepočítává přes `requestAnimationFrame`.
- V mobilním zobrazení (`<= 900px` / `max-height: 500px`, resp. portrét `<= 600px`) používá `.tab-panel` `flex: none; min-height: auto;` (prevence kolapsu výšky ve WebKitu), kontejnery grafů omezují šířku plátna (`min-width: 0; overflow: hidden; max-width: 100%`), horní panel na výšku je kompaktní (statistiky vedle mince, 4 tlačítka v řadě), záložky jsou v dvousloupcové mřížce bez posuvníků a tabulka se přizpůsobuje úzké obrazovce.
- Každý hod je nezávislý pokus `Math.random() < 0.5` ($p = 0{,}5$). Simulace využívá časovačů pro řízení rychlosti přidávání bodů do grafu. Aplikace je zcela tichá (bez zvukových efektů).
- **Dvacetihodové série pro histogram**:
  - Jednotlivé hody se průběžně sčítají v nepřekrývajícím se bloku (`currentBlockFlips`, `currentBlockHeads`). Po každém 20. hodu se dokončená série započítá do pole `seriesBins[0..20]`, navýší se `completedSeriesCount` a blokové čítače se vynulují. Neúplná rozpracovaná dvacítka se do histogramu nezapočítává, dokud nedosáhne 20 hodů.
  - Osa X: 21 diskrétních hodnot absolutní četnosti líců ve 20 hodech (`0`, `1`, ..., `20`).
  - Osa Y: relativní četnost sérií `seriesBins[k] / completedSeriesCount`.
- **Normální rozdělení**:
  - Parametry pro absolutní četnost líců při $n = 20$ a $p = 0{,}5$: $\mu = 20 \cdot 0{,}5 = 10$, $\sigma = \sqrt{20 \cdot 0{,}5 \cdot 0{,}5} = \sqrt{5} \approx 2{,}236$.
  - Hustota normálního rozdělení pro krok $\Delta x = 1$:
    $$y(k) = \frac{1}{\sigma\sqrt{2\pi}} \exp\left(-\frac{(k - \mu)^2}{2\sigma^2}\right)$$
    čímž výškou přímo odpovídá relativním četnostem sloupců histogramu.

## Repozitář a hosting
- **GitHub URL**: https://github.com/hlavacek-ai/hod-minci
- **GitHub Pages**: https://hlavacek-ai.github.io/hod-minci/

## Současný stav
- [x] Návrh architektury
- [x] Založení projektu (HTML, CSS, JS)
- [x] Implementace logiky a Chart.js
- [x] Úprava grafiky (panna.png, orel.png)
- [x] Testování a vyladění rychlosti
- [x] Publikace na GitHub
- [x] Druhá záložka s histogramem četností ve 20 hodech a křivkou normálního rozdělení
- [x] Oprava mobilního zobrazení na výšku, ošetření otáčení obrazovky a robustnosti animace mince
