/**
 * Support & Resistance Indicator Calculations
 */

const Indicators = {

    /**
     * Calculate Classic Pivot Points from OHLC data
     * @param {Object} ohlc - { high, low, close } of the reference period
     * @returns {Object} pivot levels { pp, r1, r2, r3, s1, s2, s3 }
     */
    calcPivotPoints(ohlc) {
        const { high, low, close } = ohlc;
        const pp = (high + low + close) / 3;

        return {
            r3: high + 2 * (pp - low),
            r2: pp + (high - low),
            r1: 2 * pp - low,
            pp: pp,
            s1: 2 * pp - high,
            s2: pp - (high - low),
            s3: low - 2 * (high - pp),
        };
    },

    /**
     * Get the OHLC for the appropriate timeframe period
     * For daily pivots: use previous day's OHLC
     * For weekly pivots: use previous week's OHLC
     * For monthly pivots: use previous month's OHLC
     */
    getPeriodOHLC(candles, timeframe) {
        if (candles.length < 2) return null;

        if (timeframe === 'daily') {
            const last = candles[candles.length - 1];
            return { high: last.high, low: last.low, close: last.close };
        }

        // Group candles by period
        const groups = {};
        candles.forEach(c => {
            const d = new Date(c.time * 1000);
            let key;
            if (timeframe === 'weekly') {
                // ISO week
                const jan1 = new Date(d.getFullYear(), 0, 1);
                const week = Math.ceil(((d - jan1) / 86400000 + jan1.getDay() + 1) / 7);
                key = `${d.getFullYear()}-W${week}`;
            } else {
                key = `${d.getFullYear()}-${d.getMonth()}`;
            }
            if (!groups[key]) groups[key] = [];
            groups[key].push(c);
        });

        const keys = Object.keys(groups);
        if (keys.length < 2) return null;

        // Use the last completed period
        const lastPeriod = groups[keys[keys.length - 2]] || groups[keys[keys.length - 1]];
        const high = Math.max(...lastPeriod.map(c => c.high));
        const low = Math.min(...lastPeriod.map(c => c.low));
        const close = lastPeriod[lastPeriod.length - 1].close;

        return { high, low, close };
    },

    /**
     * Detect Price Action Support & Resistance Zones
     * Uses swing high/low detection + clustering
     * @param {Array} candles - OHLC candle data
     * @param {number} lookback - number of candles to look back for swing detection
     * @returns {Object} { support: [...], resistance: [...] }
     */
    detectZones(candles, lookback = 5) {
        if (candles.length < lookback * 2 + 1) {
            return { support: [], resistance: [] };
        }

        const currentPrice = candles[candles.length - 1].close;
        const swingPoints = [];

        // Find swing highs and lows
        for (let i = lookback; i < candles.length - lookback; i++) {
            let isSwingHigh = true;
            let isSwingLow = true;

            for (let j = 1; j <= lookback; j++) {
                if (candles[i].high <= candles[i - j].high || candles[i].high <= candles[i + j].high) {
                    isSwingHigh = false;
                }
                if (candles[i].low >= candles[i - j].low || candles[i].low >= candles[i + j].low) {
                    isSwingLow = false;
                }
            }

            if (isSwingHigh) {
                swingPoints.push({ price: candles[i].high, type: 'high', index: i });
            }
            if (isSwingLow) {
                swingPoints.push({ price: candles[i].low, type: 'low', index: i });
            }
        }

        // Cluster nearby swing points into zones (within 0.5% of each other)
        const zones = this._clusterPoints(swingPoints, 0.005);

        // Classify zones relative to current price
        const support = [];
        const resistance = [];

        zones.forEach(zone => {
            const zoneData = {
                low: zone.low,
                high: zone.high,
                mid: (zone.low + zone.high) / 2,
                touches: zone.touches,
                strength: Math.min(zone.touches / 4, 1), // normalize: 4+ touches = full strength
            };

            if (zoneData.mid < currentPrice) {
                support.push(zoneData);
            } else {
                resistance.push(zoneData);
            }
        });

        // Sort: support descending (nearest first), resistance ascending (nearest first)
        support.sort((a, b) => b.mid - a.mid);
        resistance.sort((a, b) => a.mid - b.mid);

        return {
            support: support.slice(0, 5),
            resistance: resistance.slice(0, 5),
        };
    },

    /**
     * Cluster nearby price points into zones
     */
    _clusterPoints(points, threshold) {
        if (points.length === 0) return [];

        // Sort by price
        const sorted = [...points].sort((a, b) => a.price - b.price);
        const clusters = [];
        let current = { prices: [sorted[0].price], points: [sorted[0]] };

        for (let i = 1; i < sorted.length; i++) {
            const avgPrice = current.prices.reduce((a, b) => a + b, 0) / current.prices.length;
            const diff = Math.abs(sorted[i].price - avgPrice) / avgPrice;

            if (diff <= threshold) {
                current.prices.push(sorted[i].price);
                current.points.push(sorted[i]);
            } else {
                clusters.push(current);
                current = { prices: [sorted[i].price], points: [sorted[i]] };
            }
        }
        clusters.push(current);

        // Convert clusters to zones (only those with 2+ touches)
        return clusters
            .filter(c => c.prices.length >= 2)
            .map(c => ({
                low: Math.min(...c.prices),
                high: Math.max(...c.prices),
                touches: c.prices.length,
            }));
    },
};
