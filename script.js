// Globální stav
let totalFlips = 0;
let totalHeads = 0; // Panna
let totalTails = 0; // Orel
let chartInstance = null;
let batchCount = 0;
let isFlipping = false;

// DOM Elementy
const elTotalFlips = document.getElementById('total-flips');
const elTotalHeads = document.getElementById('total-heads');
const elTotalTails = document.getElementById('total-tails');
const elCurrentProb = document.getElementById('current-prob');
const elHistoryBody = document.getElementById('history-body');
const elCoin = document.getElementById('coin');
const btnReset = document.getElementById('btn-reset');
const flipButtons = document.querySelectorAll('.btn-flip');

// Data pro graf
let chartLabels = [];
let chartData = [];

// Inicializace Chart.js
function initChart() {
    const ctx = document.getElementById('probChart').getContext('2d');
    chartInstance = new Chart(ctx, {
        type: 'line',
        data: {
            labels: chartLabels,
            datasets: [{
                label: 'Pravděpodobnost padnutí panny (%)',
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

// Funkce pro simulaci házení
async function flipCoins(count) {
    if (isFlipping) return;
    isFlipping = true;
    setButtonsState(false);
    
    elCoin.classList.add('flipping');
    
    let batchHeads = 0;
    let batchTails = 0;
    batchCount++;
    
    // Cílová doba trvání: max 15 sekund pro 500 hodů, tedy 30 ms na hod
    const targetDuration = count === 500 ? 15000 : count * 30;
    const intervalMs = Math.max(1, Math.floor(targetDuration / count));
    
    for (let i = 0; i < count; i++) {
        // Simulace jednoho hodu
        const isHeads = Math.random() < 0.5;
        if (isHeads) {
            totalHeads++;
            batchHeads++;
            elCoin.style.backgroundImage = "url('panna.png')";
        } else {
            totalTails++;
            batchTails++;
            elCoin.style.backgroundImage = "url('orel.png')";
        }
        totalFlips++;
        
        const currentProb = (totalHeads / totalFlips) * 100;
        
        // Záznam do dat pro graf
        // Neukládáme každý jednotlivý hod, pokud je jich moc, ale ukážeme je všechny na X
        chartLabels.push(totalFlips);
        chartData.push(currentProb);
        chartInstance.data.datasets[1].data.push(50); // ideální čára
        
        // Aktualizace UI
        updateStats();
        
        // Aktualizace grafu např. každých 5 hodů (pro plynulost), nebo pokaždé u menších čísel
        if (i % 5 === 0 || i === count - 1) {
            chartInstance.update();
        }
        
        // Pauza
        await new Promise(r => setTimeout(r, intervalMs));
    }
    
    elCoin.classList.remove('flipping');
    
    // Zápis do tabulky po dokončení dávky
    addTableRecord(count, batchHeads, batchTails);
    
    isFlipping = false;
    setButtonsState(true);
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

// Funkce Reset
function resetApp() {
    if (isFlipping) return;
    
    totalFlips = 0;
    totalHeads = 0;
    totalTails = 0;
    batchCount = 0;
    
    chartLabels = [];
    chartData = [];
    chartInstance.data.labels = chartLabels;
    chartInstance.data.datasets[0].data = chartData;
    chartInstance.data.datasets[1].data = [];
    chartInstance.update();
    
    elHistoryBody.innerHTML = '';
    
    updateStats();
}

// Event Listeners
flipButtons.forEach(btn => {
    btn.addEventListener('click', () => {
        const count = parseInt(btn.getAttribute('data-flips'));
        flipCoins(count);
    });
});

btnReset.addEventListener('click', resetApp);

// Start aplikace
document.addEventListener('DOMContentLoaded', () => {
    initChart();
});
