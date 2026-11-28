# Architektura a stav projektu: Simulace hodů mincí

## Účel
Webová aplikace pro studenty gymnázia, která demonstruje zákon velkých čísel (pravděpodobnost hodu mincí se blíží k 50 % s rostoucím počtem hodů).

## Technologie
- **Struktura**: Čisté HTML (`index.html`)
- **Styly**: Čisté CSS (`style.css`), responzivní layout (desktop, tablet na šířku i na výšku, mobil) s dotykovými tlačítky (`min-height: 44px`), fonty Inter.
- **Logika**: Čistý JavaScript (`script.js`).
- **Grafy**: Knihovna `Chart.js` verze 4, načítaná z CDN.

## Architektura UI
Rozvržení do dvou základních sekcí:
1. **Sidebar (boční panel)**:
   - Celkové statistiky (Počet hodů, Líc, Rub, % Líce).
   - Ovládací tlačítka (10, 50, 100, 500 hodů, Reset).
2. **Main content (hlavní panel)**:
   - Graf zobrazující vývoj pravděpodobnosti (osa Y: 0-100%, osa X: počet hodů). Spojnicový graf s vyznačenou horizontální čarou na 50 %.
   - Historie / Data – tabulka s agregovanými daty po dávkách.

## Správa stavu a animace
- Stav aplikace je udržován ve variables uvnitř modulu v `script.js` (celkový počet líců, rubů, historie pro graf).
- Používají se reálné obrázky mince (líc: `panna.png`, rub: `orel.png`).
- Simulace využívá časovačů pro řízení rychlosti přidávání bodů do grafu. Aplikace je zcela tichá (bez zvukových efektů).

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
