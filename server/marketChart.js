const ASSETS = {
  BTC: { id: "bitcoin", pair: "XBTUSD" },
  ETH: { id: "ethereum", pair: "ETHUSD" },
  SOL: { id: "solana", pair: "SOLUSD" },
  XMR: { id: "monero", pair: "XMRUSD" },
  XRP: { id: "ripple", pair: "XRPUSD" },
  ADA: { id: "cardano", pair: "ADAUSD" },
};
// Each interval fits the whole requested period inside Kraken's 720-candle limit.
const INTERVALS = { 1: 5, 7: 60, 30: 240, 365: 1440 };
const DAY = 86400000;

function normalizePrices(rows, start, end) {
  const points = new Map();
  for (const row of Array.isArray(rows) ? rows : []) {
    if (!Array.isArray(row) || row[0] == null || row[1] == null) continue;
    const ts = Number(row[0]), price = Number(row[1]);
    if (Number.isFinite(ts) && Number.isFinite(price) && price > 0 && ts >= start && ts <= end) {
      points.set(ts, price);
    }
  }
  return [...points].sort((a, b) => a[0] - b[0]);
}

function createMarketChartService({ fetchImpl = (...args) => fetch(...args), now = Date.now } = {}) {
  const cache = new Map();
  const pending = new Map();
  let geckoRetryAt = 0;

  async function readJson(url) {
    const response = await fetchImpl(url, {
      headers: { Accept: "application/json" },
      signal: AbortSignal.timeout(8000),
    });
    if (!response.ok) {
      if (url.includes("coingecko.com") && [401, 403, 429].includes(response.status)) {
        geckoRetryAt = now() + 60000;
      }
      throw new Error(`Market provider HTTP ${response.status}`);
    }
    return response.json();
  }

  return async function getMarketChart({ symbol = "BTC", days = 1 } = {}) {
    symbol = String(symbol).toUpperCase();
    days = Number(days);
    if (!Object.hasOwn(ASSETS, symbol) || !Object.hasOwn(INTERVALS, days)) {
      throw Object.assign(new Error("Actif ou période non pris en charge."), { status: 400 });
    }
    const key = `${symbol}:${days}`;
    const previous = cache.get(key);
    if (previous && now() - previous.fetchedAt < 300000) return { ...previous, cached: true };
    if (pending.has(key)) return pending.get(key);

    const request = (async () => {
      const end = now(), start = end - days * DAY;
      const interval = INTERVALS[days];
      const asset = ASSETS[symbol];
      for (const source of ["CoinGecko", "Kraken"]) {
        try {
          let rows;
          if (source === "CoinGecko") {
            if (now() < geckoRetryAt) continue;
            const payload = await readJson(`https://api.coingecko.com/api/v3/coins/${asset.id}/market_chart?vs_currency=usd&days=${days}`);
            rows = payload.prices;
          } else {
            const payload = await readJson(`https://api.kraken.com/0/public/OHLC?pair=${asset.pair}&interval=${interval}&since=${Math.floor(start / 1000)}`);
            if (payload.error?.length) throw new Error(payload.error.join(", "));
            const candles = Object.values(payload.result || {}).find(Array.isArray) || [];
            // Use the actual timestamp and USD close; never synthesize a price history.
            rows = candles.map(row => [Number(row[0]) * 1000, row[4]]);
          }
          const prices = normalizePrices(rows, start, end);
          const tolerance = Math.max(interval * 60000 * 2, days === 1 ? 600000 : 7200000);
          if (prices.length < 2 || prices[0][0] > start + tolerance || prices.at(-1)[0] < end - tolerance) {
            throw new Error("Historique incomplet pour cette période.");
          }
          const result = { symbol, days, currency: "usd", prices, source, fetchedAt: now(), stale: false };
          cache.set(key, result);
          return { ...result, cached: false };
        } catch (_) {
          // Try the independent USD source, then a recent, explicitly marked cache.
        }
      }
      if (previous && now() - previous.fetchedAt < 3600000) {
        return { ...previous, cached: true, stale: true };
      }
      throw Object.assign(new Error("Historique temporairement indisponible. Réessaie dans quelques instants."), { status: 503 });
    })();
    pending.set(key, request);
    try { return await request; } finally { pending.delete(key); }
  };
}

module.exports = { createMarketChartService, getMarketChart: createMarketChartService() };
