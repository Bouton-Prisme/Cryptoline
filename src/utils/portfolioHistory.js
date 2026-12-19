export const OBSERVATION_INTERVAL = 5 * 60 * 1000;
const DAY = 86400000;

export function summarizePortfolio(holdings, coinsMap) {
  const rows = Object.entries(holdings).filter(([, amount]) => Number(amount) > 0).map(([symbol, amount]) => {
    const coin = coinsMap[symbol];
    const price = Number.isFinite(coin?.price) && coin.price > 0 ? coin.price : null;
    return { ...coin, symbol, name: coin?.name || symbol, amount: Number(amount), price,
      value: price === null ? null : Number(amount) * price };
  });
  const missing = rows.filter(row => row.value === null).map(row => row.symbol);
  const subtotal = rows.reduce((sum, row) => sum + (row.value || 0), 0);
  const total = missing.length ? null : subtotal;
  return { total, subtotal, missing, count: rows.length,
    composition: JSON.stringify(rows.map(row => [row.symbol, row.amount]).sort(([a], [b]) => a.localeCompare(b))),
    rows: rows.map(row => ({ ...row, pct: total > 0 && row.value !== null ? row.value / total * 100 : null }))
      .sort((a, b) => (b.value ?? -1) - (a.value ?? -1)),
  };
}

export function sanitizeHistory(raw, now) {
  if (!Array.isArray(raw)) return [];
  const byTime = new Map();
  for (const point of raw) {
    if (Number.isFinite(point?.ts) && point.ts <= now && point.ts >= now - 366 * DAY &&
      Number.isFinite(point.value) && point.value >= 0 && typeof point.composition === "string") {
      byTime.set(point.ts, { ts: point.ts, value: point.value, composition: point.composition });
    }
  }
  return [...byTime.values()].sort((a, b) => a.ts - b.ts);
}

export function appendObservation(history, valuation, now) {
  if (valuation.total === null || (!valuation.count && !history.length) || !Number.isFinite(valuation.total) ||
    valuation.rows.some(row => !Number.isFinite(row.priceUpdatedAt) || now - row.priceUpdatedAt > OBSERVATION_INTERVAL || row.priceUpdatedAt > now)) return history;
  const last = history[history.length - 1];
  if (last && now <= last.ts) return history;
  if (last && now - last.ts < OBSERVATION_INTERVAL && last.composition === valuation.composition) return history;
  const next = [...history, { ts: now, value: valuation.total, composition: valuation.composition }];
  // Keep recent observations at five-minute resolution, older ones hourly,
  // always preserving changes in quantities. No fabricated/interpolated values.
  return next.filter((point, i) => point.ts >= now - 366 * DAY && (
    point.ts >= now - 7 * DAY || i === 0 || i === next.length - 1 ||
    Math.floor(point.ts / 3600000) !== Math.floor(next[i + 1].ts / 3600000) ||
    point.composition !== next[i + 1].composition
  )).slice(-20000);
}

export function historyForRange(history, days, now) {
  const start = now - days * DAY;
  const points = history.filter(point => point.ts >= start && point.ts <= now);
  const first = points[0], last = points[points.length - 1];
  const resolution = days > 7 ? 3600000 : OBSERVATION_INTERVAL;
  const hasGaps = points.some((point, index) => index > 0 && point.ts - points[index - 1].ts > resolution * 3);
  const complete = points.length > 1 && !hasGaps && first.ts <= start + resolution * 2 && last.ts >= now - OBSERVATION_INTERVAL * 2;
  const changedHoldings = points.some(point => point.composition !== first?.composition);
  const delta = points.length > 1 ? last.value - first.value : null;
  const pct = delta !== null && first.value > 0 ? delta / first.value * 100 : null;
  const chart = [];
  points.forEach((point, index) => {
    const previous = points[index - 1];
    if (previous && point.ts - previous.ts > resolution * 3) chart.push({ ts: previous.ts + resolution, value: null });
    chart.push(point);
  });
  return { points, chart, complete, changedHoldings, delta, pct };
}
