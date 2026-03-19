/**
 * India Market S&R Dashboard - Main App
 */

const STOCKS = {
    'Indices': [
        { symbol: '^NSEI', name: 'Nifty 50' },
        { symbol: '^NSEBANK', name: 'Bank Nifty' },
        { symbol: '^BSESN', name: 'Sensex' },
        { symbol: '^CNXIT', name: 'Nifty IT' },
        { symbol: '^CNXPHARMA', name: 'Nifty Pharma' },
        { symbol: 'NIFTY_MIDCAP_50.NS', name: 'Nifty Midcap 50' },
    ],
    'Large Cap': [
        { symbol: 'RELIANCE.NS', name: 'Reliance Industries' },
        { symbol: 'TCS.NS', name: 'Tata Consultancy Services' },
        { symbol: 'HDFCBANK.NS', name: 'HDFC Bank' },
        { symbol: 'INFY.NS', name: 'Infosys' },
        { symbol: 'ICICIBANK.NS', name: 'ICICI Bank' },
        { symbol: 'HINDUNILVR.NS', name: 'Hindustan Unilever' },
        { symbol: 'ITC.NS', name: 'ITC' },
        { symbol: 'BHARTIARTL.NS', name: 'Bharti Airtel' },
        { symbol: 'SBIN.NS', name: 'State Bank of India' },
        { symbol: 'KOTAKBANK.NS', name: 'Kotak Mahindra Bank' },
        { symbol: 'LT.NS', name: 'Larsen & Toubro' },
        { symbol: 'AXISBANK.NS', name: 'Axis Bank' },
        { symbol: 'BAJFINANCE.NS', name: 'Bajaj Finance' },
        { symbol: 'MARUTI.NS', name: 'Maruti Suzuki' },
        { symbol: 'ASIANPAINT.NS', name: 'Asian Paints' },
        { symbol: 'SUNPHARMA.NS', name: 'Sun Pharma' },
        { symbol: 'TITAN.NS', name: 'Titan Company' },
        { symbol: 'WIPRO.NS', name: 'Wipro' },
        { symbol: 'HCLTECH.NS', name: 'HCL Technologies' },
        { symbol: 'ULTRACEMCO.NS', name: 'UltraTech Cement' },
    ],
    'Mid Cap': [
        { symbol: 'TRENT.NS', name: 'Trent' },
        { symbol: 'JINDALSTEL.NS', name: 'Jindal Steel & Power' },
        { symbol: 'VOLTAS.NS', name: 'Voltas' },
        { symbol: 'PERSISTENT.NS', name: 'Persistent Systems' },
        { symbol: 'INDHOTEL.NS', name: 'Indian Hotels' },
        { symbol: 'OBEROIRLTY.NS', name: 'Oberoi Realty' },
        { symbol: 'MRF.NS', name: 'MRF' },
        { symbol: 'COFORGE.NS', name: 'Coforge' },
        { symbol: 'MPHASIS.NS', name: 'Mphasis' },
        { symbol: 'TATACHEM.NS', name: 'Tata Chemicals' },
    ],
};

const CORS_PROXY = 'https://corsproxy.io/?';
const YAHOO_API = 'https://query1.finance.yahoo.com/v8/finance/chart/';

let chart = null;
let candleSeries = null;
let pivotLines = [];
let zoneHighlights = [];
let currentSymbol = null;
let currentTimeframe = 'daily';

// ─── Init ───────────────────────────────────────────────────────────────
document.addEventListener('DOMContentLoaded', () => {
    initChart();
    initSearch();
    initTimeframeToggle();
    // Load Nifty 50 by default
    loadStock('^NSEI', 'Nifty 50');
});

function initChart() {
    const container = document.getElementById('chart-container');
    chart = LightweightCharts.createChart(container, {
        width: container.clientWidth,
        height: container.clientHeight,
        layout: {
            background: { color: '#1a1d29' },
            textColor: '#8b8fa3',
        },
        grid: {
            vertLines: { color: '#2a2e3e' },
            horzLines: { color: '#2a2e3e' },
        },
        crosshair: {
            mode: LightweightCharts.CrosshairMode.Normal,
        },
        rightPriceScale: {
            borderColor: '#2a2e3e',
        },
        timeScale: {
            borderColor: '#2a2e3e',
            timeVisible: false,
        },
    });

    candleSeries = chart.addCandlestickSeries({
        upColor: '#26a69a',
        downColor: '#ef5350',
        borderDownColor: '#ef5350',
        borderUpColor: '#26a69a',
        wickDownColor: '#ef5350',
        wickUpColor: '#26a69a',
    });

    // Resize on window resize
    const ro = new ResizeObserver(() => {
        chart.applyOptions({
            width: container.clientWidth,
            height: container.clientHeight,
        });
    });
    ro.observe(container);
}

// ─── Search Dropdown ────────────────────────────────────────────────────
function initSearch() {
    const input = document.getElementById('stock-search');
    const dropdown = document.getElementById('search-dropdown');

    input.addEventListener('focus', () => renderDropdown(''));
    input.addEventListener('input', (e) => renderDropdown(e.target.value));

    document.addEventListener('click', (e) => {
        if (!e.target.closest('.search-container')) {
            dropdown.classList.add('hidden');
        }
    });
}

function renderDropdown(query) {
    const dropdown = document.getElementById('search-dropdown');
    dropdown.innerHTML = '';
    const q = query.toLowerCase();

    let hasResults = false;

    for (const [group, stocks] of Object.entries(STOCKS)) {
        const filtered = stocks.filter(s =>
            s.symbol.toLowerCase().includes(q) || s.name.toLowerCase().includes(q)
        );

        if (filtered.length > 0) {
            hasResults = true;
            const label = document.createElement('div');
            label.className = 'dropdown-group-label';
            label.textContent = group;
            dropdown.appendChild(label);

            filtered.forEach(stock => {
                const item = document.createElement('div');
                item.className = 'dropdown-item';
                if (stock.symbol === currentSymbol) item.classList.add('active');
                item.innerHTML = `<span class="symbol">${stock.symbol.replace('.NS', '')}</span><span class="name">${stock.name}</span>`;
                item.addEventListener('click', () => {
                    document.getElementById('stock-search').value = '';
                    dropdown.classList.add('hidden');
                    loadStock(stock.symbol, stock.name);
                });
                dropdown.appendChild(item);
            });
        }
    }

    dropdown.classList.toggle('hidden', !hasResults);
}

// ─── Timeframe Toggle ───────────────────────────────────────────────────
function initTimeframeToggle() {
    document.querySelectorAll('.tf-btn').forEach(btn => {
        btn.addEventListener('click', () => {
            document.querySelectorAll('.tf-btn').forEach(b => b.classList.remove('active'));
            btn.classList.add('active');
            currentTimeframe = btn.dataset.tf;
            if (currentSymbol) {
                const nameEl = document.getElementById('stock-name');
                loadStock(currentSymbol, nameEl.textContent);
            }
        });
    });
}

// ─── Data Fetching ──────────────────────────────────────────────────────
async function fetchOHLC(symbol) {
    const period1 = Math.floor(Date.now() / 1000) - 180 * 86400; // 6 months
    const period2 = Math.floor(Date.now() / 1000);
    const url = `${CORS_PROXY}${encodeURIComponent(`${YAHOO_API}${symbol}?period1=${period1}&period2=${period2}&interval=1d`)}`;

    const res = await fetch(url);
    if (!res.ok) throw new Error(`HTTP ${res.status}`);

    const data = await res.json();
    const result = data.chart?.result?.[0];
    if (!result) throw new Error('No data returned');

    const timestamps = result.timestamp;
    const quotes = result.indicators.quote[0];
    const meta = result.meta;

    const candles = [];
    for (let i = 0; i < timestamps.length; i++) {
        if (quotes.open[i] != null && quotes.high[i] != null && quotes.low[i] != null && quotes.close[i] != null) {
            candles.push({
                time: timestamps[i],
                open: quotes.open[i],
                high: quotes.high[i],
                low: quotes.low[i],
                close: quotes.close[i],
            });
        }
    }

    return { candles, meta };
}

// ─── Load Stock ─────────────────────────────────────────────────────────
async function loadStock(symbol, name) {
    currentSymbol = symbol;
    showLoading(true);
    hideError();

    document.getElementById('stock-name').textContent = name;
    document.getElementById('stock-price').textContent = '';
    document.getElementById('stock-change').textContent = '';
    document.getElementById('stock-change').className = 'stock-change';

    try {
        const { candles, meta } = await fetchOHLC(symbol);

        if (candles.length === 0) throw new Error('No candle data available');

        // Update price info
        const lastCandle = candles[candles.length - 1];
        const prevCandle = candles.length > 1 ? candles[candles.length - 2] : lastCandle;
        const change = lastCandle.close - prevCandle.close;
        const changePct = (change / prevCandle.close) * 100;
        const currency = meta.currency === 'INR' ? '₹' : '';

        document.getElementById('stock-price').textContent = `${currency}${lastCandle.close.toFixed(2)}`;
        const changeEl = document.getElementById('stock-change');
        const sign = change >= 0 ? '+' : '';
        changeEl.textContent = `${sign}${change.toFixed(2)} (${sign}${changePct.toFixed(2)}%)`;
        changeEl.className = `stock-change ${change >= 0 ? 'positive' : 'negative'}`;

        // Set chart data
        const chartData = candles.map(c => ({
            time: c.time,
            open: c.open,
            high: c.high,
            low: c.low,
            close: c.close,
        }));
        candleSeries.setData(chartData);

        // Clear old overlays
        clearOverlays();

        // Calculate Pivot Points
        const periodOHLC = Indicators.getPeriodOHLC(candles, currentTimeframe);
        if (periodOHLC) {
            const pivots = Indicators.calcPivotPoints(periodOHLC);
            drawPivotLines(pivots);
            renderPivotTable(pivots, currency);
        }

        // Detect Price Action Zones
        const zones = Indicators.detectZones(candles);
        drawZones(zones, candles);
        renderZonesTable(zones, currency);

        chart.timeScale().fitContent();
        showLoading(false);
    } catch (err) {
        showLoading(false);
        showError(`Failed to load data for ${name}: ${err.message}`);
        console.error(err);
    }
}

// ─── Chart Overlays ─────────────────────────────────────────────────────
function clearOverlays() {
    pivotLines.forEach(line => candleSeries.removePriceLine(line));
    pivotLines = [];
    zoneHighlights.forEach(series => chart.removeSeries(series));
    zoneHighlights = [];
}

function drawPivotLines(pivots) {
    const colors = {
        r3: { color: '#ff1744', title: 'R3' },
        r2: { color: '#ff5252', title: 'R2' },
        r1: { color: '#ff8a80', title: 'R1' },
        pp: { color: '#ffd740', title: 'PP' },
        s1: { color: '#69f0ae', title: 'S1' },
        s2: { color: '#00e676', title: 'S2' },
        s3: { color: '#00c853', title: 'S3' },
    };

    for (const [key, value] of Object.entries(pivots)) {
        const cfg = colors[key];
        const line = candleSeries.createPriceLine({
            price: value,
            color: cfg.color,
            lineWidth: 1,
            lineStyle: LightweightCharts.LineStyle.Dashed,
            axisLabelVisible: true,
            title: cfg.title,
        });
        pivotLines.push(line);
    }
}

function drawZones(zones, candles) {
    const firstTime = candles[0].time;
    const lastTime = candles[candles.length - 1].time;

    const drawZoneArea = (zone, type) => {
        // Use area between two lines to represent zone
        const topLine = chart.addLineSeries({
            color: 'transparent',
            lineWidth: 0,
            lastValueVisible: false,
            priceLineVisible: false,
        });
        const bottomLine = chart.addLineSeries({
            color: 'transparent',
            lineWidth: 0,
            lastValueVisible: false,
            priceLineVisible: false,
        });

        // Create a filled area series for the zone
        const color = type === 'resistance' ? 'rgba(239, 83, 80, 0.08)' : 'rgba(38, 166, 154, 0.08)';
        const borderColor = type === 'resistance' ? 'rgba(239, 83, 80, 0.35)' : 'rgba(38, 166, 154, 0.35)';

        const areaSeries = chart.addAreaSeries({
            topColor: color,
            bottomColor: color,
            lineColor: borderColor,
            lineWidth: 1,
            lastValueVisible: false,
            priceLineVisible: false,
        });

        // Fill the entire chart width with the zone
        const data = candles.map(c => ({
            time: c.time,
            value: zone.high,
        }));
        areaSeries.setData(data);

        // Draw a bottom border line for the zone
        const bottomBorder = chart.addLineSeries({
            color: borderColor,
            lineWidth: 1,
            lineStyle: LightweightCharts.LineStyle.Dotted,
            lastValueVisible: false,
            priceLineVisible: false,
        });
        bottomBorder.setData(candles.map(c => ({ time: c.time, value: zone.low })));

        zoneHighlights.push(areaSeries, bottomBorder);
    };

    zones.resistance.forEach(z => drawZoneArea(z, 'resistance'));
    zones.support.forEach(z => drawZoneArea(z, 'support'));
}

// ─── Render Tables ──────────────────────────────────────────────────────
function renderPivotTable(pivots, currency) {
    const container = document.getElementById('pivot-table');
    // Keep header
    container.innerHTML = `
        <div class="pivot-row header">
            <span>Level</span>
            <span>Price</span>
        </div>
    `;

    const levels = [
        { key: 'r3', label: 'R3 (Resistance 3)' },
        { key: 'r2', label: 'R2 (Resistance 2)' },
        { key: 'r1', label: 'R1 (Resistance 1)' },
        { key: 'pp', label: 'Pivot Point' },
        { key: 's1', label: 'S1 (Support 1)' },
        { key: 's2', label: 'S2 (Support 2)' },
        { key: 's3', label: 'S3 (Support 3)' },
    ];

    levels.forEach(({ key, label }) => {
        const row = document.createElement('div');
        row.className = `pivot-row ${key}`;
        row.innerHTML = `
            <span class="level-label">${label}</span>
            <span class="level-value">${currency}${pivots[key].toFixed(2)}</span>
        `;
        container.appendChild(row);
    });
}

function renderZonesTable(zones, currency) {
    const container = document.getElementById('zones-table');
    container.innerHTML = `
        <div class="zone-row header">
            <span>Type</span>
            <span>Zone Range</span>
            <span>Touches</span>
            <span>Strength</span>
        </div>
    `;

    const allZones = [
        ...zones.resistance.map(z => ({ ...z, type: 'resistance' })),
        ...zones.support.map(z => ({ ...z, type: 'support' })),
    ];

    if (allZones.length === 0) {
        const row = document.createElement('div');
        row.className = 'zone-row';
        row.style.gridColumn = '1 / -1';
        row.style.textAlign = 'center';
        row.style.color = 'var(--text-secondary)';
        row.textContent = 'Not enough data to detect zones';
        container.appendChild(row);
        return;
    }

    allZones.forEach(zone => {
        const row = document.createElement('div');
        row.className = 'zone-row';

        const strengthClass = zone.strength >= 0.75 ? 'high' : zone.strength >= 0.5 ? 'medium' : 'low';
        const strengthPct = Math.round(zone.strength * 100);

        row.innerHTML = `
            <span><span class="zone-type ${zone.type}">${zone.type === 'resistance' ? 'RES' : 'SUP'}</span></span>
            <span class="zone-range">${currency}${zone.low.toFixed(2)} - ${currency}${zone.high.toFixed(2)}</span>
            <span class="zone-touches">${zone.touches}</span>
            <span class="zone-strength">
                <div class="strength-bar">
                    <div class="strength-fill ${strengthClass}" style="width: ${strengthPct}%"></div>
                </div>
            </span>
        `;
        container.appendChild(row);
    });
}

// ─── Helpers ────────────────────────────────────────────────────────────
function showLoading(show) {
    document.getElementById('loading').classList.toggle('hidden', !show);
    document.getElementById('chart-container').style.display = show ? 'none' : '';
}

function showError(msg) {
    const el = document.getElementById('error-msg');
    el.textContent = msg;
    el.classList.remove('hidden');
}

function hideError() {
    document.getElementById('error-msg').classList.add('hidden');
}
