// Konstanty pro histogram po 20 hodech
const SERIES_SIZE = 20;
const HIST_LABELS = Array.from({ length: SERIES_SIZE + 1 }, (_, k) => String(k));

// Globální stav
let totalFlips = 0;
let totalHeads = 0; // Líc
let totalTails = 0; // Rub
let chartInstance = null;
let histChartInstance = null;
let batchCount = 0;
let isFlipping = false;
let resizeFrameId = null;

// Stav dvacetihodových sérií pro histogram
let currentBlockFlips = 0;
let currentBlockHeads = 0;
let completedSeriesCount = 0;
let seriesBins = new Array(SERIES_SIZE + 1).fill(0);

// DOM Elementy
const elTotalFlips = document.getElementById('total-flips');
const elTotalHeads = document.getElementById('total-heads');
const elTotalTails = document.getElementById('total-tails');
const elCurrentProb = document.getElementById('current-prob');
const elHistoryBody = document.getElementById('history-body');
const elCoin = document.getElementById('coin');
const btnReset = document.getElementById('btn-reset');
const flipButtons = document.querySelectorAll('.btn-flip');
const tabSim = document.getElementById('tab-sim');
const tabHist = document.getElementById('tab-hist');
const panelSim = document.getElementById('panel-sim');
const panelHist = document.getElementById('panel-hist');
const elToggleNormal = document.getElementById('toggle-normal');

// Data pro graf
let chartLabels = [];
let chartData = [];

// Bezpečná aktualizace a změna velikosti grafu
function safeUpdateChart(instance) {
    if (!instance) return;
    try {
        instance.update('none');
    } catch (err) {
        console.error('Chyba při aktualizaci grafu:', err);
    }
}

function safeResizeChart(instance) {
    if (!instance) return;
    try {
        instance.resize();
        instance.update('none');
    } catch (err) {
        console.error('Chyba při změně velikosti grafu:', err);
    }
}

function scheduleActiveChartResize() {
    if (resizeFrameId !== null) {
        cancelAnimationFrame(resizeFrameId);
    }
    resizeFrameId = requestAnimationFrame(() => {
        resizeFrameId = null;
        if (!panelHist.hidden) {
            safeResizeChart(histChartInstance);
        } else {
            safeResizeChart(chartInstance);
        }
    });
}

// Inicializace Chart.js
function initChart() {
    if (typeof Chart === 'undefined') return;
    const canvas = document.getElementById('probChart');
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    chartInstance = new Chart(ctx, {
        type: 'line',
        data: {
            labels: chartLabels,
            datasets: [{
                label: 'Pravděpodobnost padnutí líce (%)',
                data: chartData,
                borderColor: '#003366',
                backgroundColor: 'rgba(0, 51, 102, 0.1)',
                borderWidth: 2,
                pointRadius: 0,
                pointHitRadius: 10,
                tension: 0.1
            }, {
                label: 'Ideální pravděpodobnost (50 %)',
                data: [], // Budeme plnit dynamicky
                borderColor: '#e28743',
                borderWidth: 1,
                borderDash: [5, 5],
                pointRadius: 0,
                fill: false
            }]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            animation: {
                duration: 0 // Vypnutí animací pro rychlejší updaty
            },
            scales: {
                y: {
                    min: 0,
                    max: 100,
                    title: {
                        display: true,
                        text: 'Pravděpodobnost (%)'
                    }
                },
                x: {
                    title: {
                        display: true,
                        text: 'Počet hodů'
                    }
                }
            },
            plugins: {
                legend: {
                    position: 'top'
                }
            }
        }
    });
}

// Výpočet hodnot normálního rozdělení pro absolutní četnost líců (μ = n·p = 10, σ = √(n·p·(1-p)) = √5)
function computeNormalCurveData() {
    const p = 0.5;
    const mean = SERIES_SIZE * p;
    const stdDev = Math.sqrt(SERIES_SIZE * p * (1 - p));

    return Array.from({ length: SERIES_SIZE + 1 }, (_, k) => {
        const exponent = -((k - mean) ** 2) / (2 * stdDev * stdDev);
        return (1 / (stdDev * Math.sqrt(2 * Math.PI))) * Math.exp(exponent);
    });
}

// Inicializace histogramu relativních četností
function initHistChart() {
    if (typeof Chart === 'undefined') return;
    const canvas = document.getElementById('histChart');
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    histChartInstance = new Chart(ctx, {
        type: 'bar',
        data: {
            labels: HIST_LABELS,
            datasets: [{
                label: 'Relativní četnost sérií',
                data: new Array(SERIES_SIZE + 1).fill(0),
                backgroundColor: 'rgba(0, 51, 102, 0.65)',
                borderColor: '#003366',
                borderWidth: 1.5,
                borderRadius: 2,
                barPercentage: 0.88,
                categoryPercentage: 0.9,
                order: 2
            }, {
                type: 'line',
                label: 'Normální rozdělení',
                data: computeNormalCurveData(),
                borderColor: '#e28743',
                backgroundColor: 'rgba(226, 135, 67, 0.12)',
                borderWidth: 2.5,
                pointRadius: 3,
                pointHoverRadius: 5,
                pointBackgroundColor: '#e28743',
                tension: 0.4,
                fill: false,
                hidden: !elToggleNormal.checked,
                order: 1
            }]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            animation: {
                duration: 0
            },
            scales: {
                x: {
                    grid: {
                        color: 'rgba(0, 0, 0, 0.06)'
                    },
                    title: {
                        display: true,
                        text: 'Absolutní četnost líců ve 20 hodech'
                    }
                },
                y: {
                    min: 0,
                    suggestedMax: 0.25,
                    grid: {
                        color: 'rgba(0, 0, 0, 0.06)'
                    },
                    title: {
                        display: true,
                        text: 'Relativní četnost'
                    },
                    ticks: {
                        callback: (value) => Number(value).toFixed(2)
                    }
                }
            },
            plugins: {
                legend: {
                    position: 'top',
                    onClick: () => {},
                    labels: {
                        filter: (legendItem, chartData) => {
                            if (histChartInstance) {
                                return histChartInstance.isDatasetVisible(legendItem.datasetIndex);
                            }
                            return !chartData.datasets[legendItem.datasetIndex].hidden;
                        }
                    }
                },
                tooltip: {
                    callbacks: {
                        title: (items) => `Počet líců: ${items[0].label} z ${SERIES_SIZE}`,
                        label: (context) => {
                            if (context.datasetIndex === 0) {
                                const count = seriesBins[context.dataIndex];
                                const freq = Number(context.parsed.y).toFixed(3);
                                return `Relativní četnost: ${freq} (${count}/${completedSeriesCount} sérií)`;
                            }
                            return `Normální rozdělení: ${Number(context.parsed.y).toFixed(3)}`;
                        }
                    }
                }
            }
        }
    });
}

// Funkce pro simulaci házení
async function flipCoins(count) {
    if (isFlipping) return;
    isFlipping = true;
    setButtonsState(false);

    elCoin.classList.add('flipping');

    let batchHeads = 0;
    let batchTails = 0;
    let completedFlips = 0;
    batchCount++;

    // Cílová doba trvání: max 15 sekund pro 500 hodů, tedy 30 ms na hod
    const targetDuration = count === 500 ? 15000 : count * 30;
    const intervalMs = Math.max(1, Math.floor(targetDuration / count));

    try {
        for (let i = 0; i < count; i++) {
            // Simulace jednoho hodu
            const isHeads = Math.random() < 0.5;
            if (isHeads) {
                totalHeads++;
                batchHeads++;
            } else {
                totalTails++;
                batchTails++;
            }
            elCoin.classList.toggle('is-tails', !isHeads);

            totalFlips++;
            completedFlips++;
            currentBlockFlips++;
            if (isHeads) {
                currentBlockHeads++;
            }

            if (currentBlockFlips === SERIES_SIZE) {
                seriesBins[currentBlockHeads]++;
                completedSeriesCount++;
                currentBlockFlips = 0;
                currentBlockHeads = 0;
                updateHistogramChart();
            }
            updateTabAvailability();

            const currentProb = (totalHeads / totalFlips) * 100;

            // Záznam do dat pro graf
            chartLabels.push(totalFlips);
            chartData.push(currentProb);
            if (chartInstance) {
                chartInstance.data.datasets[1].data.push(50); // ideální čára
            }

            // Aktualizace UI
            updateStats();

            // Aktualizace grafu každých 5 hodů (pro plynulost) a na konci dávky
            if (i % 5 === 0 || i === count - 1) {
                safeUpdateChart(chartInstance);
            }

            // Pauza
            await new Promise(r => setTimeout(r, intervalMs));
        }

        // Zápis do tabulky po dokončení dávky
        if (completedFlips > 0) {
            addTableRecord(completedFlips, batchHeads, batchTails);
        }
    } finally {
        elCoin.classList.remove('flipping');
        isFlipping = false;
        setButtonsState(true);
    }
}

// Aktualizace textových statistik
function updateStats() {
    elTotalFlips.textContent = totalFlips;
    elTotalHeads.textContent = totalHeads;
    elTotalTails.textContent = totalTails;
    
    if (totalFlips > 0) {
        const prob = (totalHeads / totalFlips) * 100;
        elCurrentProb.textContent = prob.toFixed(2) + ' %';
    } else {
        elCurrentProb.textContent = '0.00 %';
    }
}

// Záznam do tabulky
function addTableRecord(count, batchHeads, batchTails) {
    const tr = document.createElement('tr');
    
    const prob = ((totalHeads / totalFlips) * 100).toFixed(2);
    
    tr.innerHTML = `
        <td>${batchCount}</td>
        <td>${count}</td>
        <td>${batchHeads}</td>
        <td>${batchTails}</td>
        <td><strong>${prob} %</strong></td>
    `;
    
    elHistoryBody.prepend(tr); // Přidáme nahoru
}

// Zapnutí/vypnutí tlačítek
function setButtonsState(enabled) {
    flipButtons.forEach(btn => btn.disabled = !enabled);
    btnReset.disabled = !enabled;
}

// Aktualizace histogramu
function updateHistogramChart() {
    if (!histChartInstance) return;
    const relativeFreqs = completedSeriesCount > 0
        ? seriesBins.map(count => count / completedSeriesCount)
        : new Array(SERIES_SIZE + 1).fill(0);
    histChartInstance.data.datasets[0].data = relativeFreqs;
    safeUpdateChart(histChartInstance);
}

// Aktualizace dostupnosti druhé záložky
function updateTabAvailability() {
    const canOpenHist = totalFlips >= SERIES_SIZE;
    tabHist.disabled = !canOpenHist;
    tabHist.title = canOpenHist ? '' : 'Dostupné po alespoň 20 hodech';

    if (!canOpenHist && tabHist.classList.contains('active')) {
        switchTab('sim');
    }
}

// Přepnutí aktivní záložky
function switchTab(target) {
    if (target === 'hist' && tabHist.disabled) return;

    const showHist = target === 'hist';

    tabSim.classList.toggle('active', !showHist);
    tabSim.setAttribute('aria-selected', String(!showHist));
    panelSim.classList.toggle('active', !showHist);
    panelSim.hidden = showHist;

    tabHist.classList.toggle('active', showHist);
    tabHist.setAttribute('aria-selected', String(showHist));
    panelHist.classList.toggle('active', showHist);
    panelHist.hidden = !showHist;

    scheduleActiveChartResize();
}

// Funkce Reset
function resetApp() {
    if (isFlipping) return;

    totalFlips = 0;
    totalHeads = 0;
    totalTails = 0;
    batchCount = 0;
    currentBlockFlips = 0;
    currentBlockHeads = 0;
    completedSeriesCount = 0;
    seriesBins.fill(0);
    elCoin.classList.remove('is-tails');

    chartLabels = [];
    chartData = [];
    if (chartInstance) {
        chartInstance.data.labels = chartLabels;
        chartInstance.data.datasets[0].data = chartData;
        chartInstance.data.datasets[1].data = [];
        safeUpdateChart(chartInstance);
    }

    elToggleNormal.checked = false;
    if (histChartInstance) {
        histChartInstance.setDatasetVisibility(1, false);
    }
    updateHistogramChart();
    updateTabAvailability();

    elHistoryBody.innerHTML = '';

    updateStats();
}

// Event Listeners
flipButtons.forEach(btn => {
    btn.addEventListener('click', () => {
        const count = parseInt(btn.getAttribute('data-flips'), 10);
        flipCoins(count);
    });
});

btnReset.addEventListener('click', resetApp);
tabSim.addEventListener('click', () => switchTab('sim'));
tabHist.addEventListener('click', () => switchTab('hist'));
elToggleNormal.addEventListener('change', () => {
    if (!histChartInstance) return;
    histChartInstance.setDatasetVisibility(1, elToggleNormal.checked);
    safeUpdateChart(histChartInstance);
});

window.addEventListener('resize', scheduleActiveChartResize);
window.addEventListener('orientationchange', () => {
    setTimeout(scheduleActiveChartResize, 120);
});

// Start aplikace
document.addEventListener('DOMContentLoaded', () => {
    // Přednačtení obrázků mince pro plynulé přepínání na mobilech
    const preloadHeads = new Image();
    preloadHeads.src = 'panna.png';
    const preloadTails = new Image();
    preloadTails.src = 'orel.png';

    initChart();
    initHistChart();
    updateTabAvailability();
});
