import { summarizePortfolio, appendObservation, sanitizeHistory, historyForRange, OBSERVATION_INTERVAL as INTERVAL } from "./portfolioHistory";

const NOW = Date.UTC(2026, 10, 19, 12);
const DAY = 86400000;
const quote = (price, ts = NOW) => ({ price, priceUpdatedAt: ts });
const point = (ts, value, composition = "BTC:1") => ({ ts, value, composition });

test("missing quotes keep positions visible and never produce a partial total or allocation", () => {
  const valuation = summarizePortfolio({ BTC: 2, XMR: 3, ETH: 0 }, { BTC: quote(100) });
  expect(valuation).toMatchObject({ total: null, subtotal: 200, count: 2, missing: ["XMR"] });
  expect(valuation.rows.map(row => row.pct)).toEqual([null, null]);
  expect(valuation.rows[1]).toMatchObject({ symbol: "XMR", amount: 3, price: null, value: null });
  expect(appendObservation([], valuation, NOW)).toEqual([]);
});

test("a new history starts with one actual observation and never backfills prices", () => {
  const valuation = summarizePortfolio({ BTC: 2 }, { BTC: quote(100) });
  const history = appendObservation([], valuation, NOW);
  expect(history).toEqual([{ ts: NOW, value: 200, composition: '[["BTC",2]]' }]);
  expect(historyForRange(history, 365, NOW)).toMatchObject({ complete: false, delta: null, pct: null });
  expect(appendObservation(history, valuation, NOW + 1000)).toBe(history);
  expect(appendObservation(history, valuation, NOW + INTERVAL)).toHaveLength(2);
});

test("fresh quotes from all held assets are required, including when other assets are live", () => {
  const coins = { BTC: quote(100), XMR: quote(20, NOW - INTERVAL - 1) };
  expect(appendObservation([], summarizePortfolio({ BTC: 1, XMR: 1 }, coins), NOW)).toEqual([]);
  expect(appendObservation([], summarizePortfolio({ BTC: 1 }, { BTC: { price: 100 } }), NOW)).toEqual([]);
  expect(appendObservation([], summarizePortfolio({ BTC: 1 }, { BTC: quote(100, NOW + 1) }), NOW)).toEqual([]);
});

test("quantity changes record immediately, including liquidation, and flag movements", () => {
  const initial = appendObservation([], summarizePortfolio({ BTC: 1 }, { BTC: quote(100) }), NOW);
  const added = appendObservation(initial, summarizePortfolio({ BTC: 2 }, { BTC: quote(100) }), NOW + 1000);
  const sold = appendObservation(added, summarizePortfolio({}, {}), NOW + 2000);
  expect(sold.map(item => item.value)).toEqual([100, 200, 0]);
  expect(historyForRange(sold, 1, NOW + 2000)).toMatchObject({ changedHoldings: true, delta: -100, pct: -100, complete: false });
  expect(appendObservation([], summarizePortfolio({}, {}), NOW)).toEqual([]);
});

test("ranges change the actual data and leave collection gaps visible", () => {
  const history = [point(NOW - 10 * DAY, 80), point(NOW - DAY, 100), point(NOW - 1000, 110)];
  const day = historyForRange(history, 1, NOW);
  expect(day.points).toHaveLength(2);
  expect(day).toMatchObject({ delta: 10, pct: 10, complete: false });
  expect(day.chart.some(item => item.value === null)).toBe(true);
  expect(historyForRange(history, 7, NOW).points).toHaveLength(2);
  expect(historyForRange(history, 30, NOW).points).toHaveLength(3);
  expect(historyForRange(history, 30, NOW).complete).toBe(false);
});

test("invalid persisted data is discarded, dates are sorted and duplicates removed", () => {
  const raw = [point(NOW, 110), point(NOW - 1000, 100), point(NOW, 120), point(NOW + 1, 5), point(NOW - 367 * DAY, 5), point(NOW - 5, -1), null, { ts: NOW - 4, value: 5 }];
  expect(sanitizeHistory(raw, NOW)).toEqual([point(NOW - 1000, 100), point(NOW, 120)]);
  expect(sanitizeHistory({}, NOW)).toEqual([]);
});
