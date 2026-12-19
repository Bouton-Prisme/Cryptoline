const { test } = require("node:test");
const assert = require("node:assert/strict");
const { createMarketChartService } = require("./marketChart");
const NOW = Date.UTC(2026, 10, 18, 12);
const DAY = 86400000;
const response = data => ({ ok: true, json: async () => data });

function history(days, end = NOW) {
  return Array.from({ length: days * 24 + 1 }, (_, i) => [end - days * DAY + i * 3600000, 100 + i]);
}

test("all six assets fall back to USD candles covering each complete period", async () => {
  for (const symbol of ["BTC", "ETH", "SOL", "XMR", "XRP", "ADA"]) {
    for (const [days, interval] of [[1, 5], [7, 60], [30, 240], [365, 1440]]) {
      const get = createMarketChartService({ now: () => NOW, fetchImpl: async (url, options) => {
        assert.equal(options.headers.Authorization, undefined);
        if (url.includes("coingecko")) return { ok: false, status: 429 };
        const query = new URL(url).searchParams;
        assert.equal(query.get("pair"), `${symbol === "BTC" ? "XBT" : symbol}USD`);
        assert.equal(Number(query.get("interval")), interval);
        const step = interval * 60000;
        const rows = Array.from({ length: days * DAY / step + 1 }, (_, i) => [
          (NOW - days * DAY + i * step) / 1000, "10", "20", "5", "15", "12", "100", 5,
        ]);
        assert.ok(rows.length <= 720);
        return response({ error: [], result: { last: NOW / 1000, PAIR: rows } });
      } });
      const chart = await get({ symbol, days });
      assert.equal(chart.source, "Kraken");
      assert.equal(chart.prices[0][0], NOW - days * DAY);
      assert.equal(chart.prices.at(-1)[0], NOW);
      assert.ok(chart.prices.every(row => row[1] === 15));
    }
  }
});

test("concurrent requests share a fetch; cached results remain separate by asset and range", async () => {
  let calls = 0;
  const get = createMarketChartService({ now: () => NOW, fetchImpl: async url => {
    calls++;
    return response({ prices: history(Number(new URL(url).searchParams.get("days"))) });
  } });
  await Promise.all([get({ days: 30 }), get({ days: 30 })]);
  assert.equal(calls, 1);
  assert.equal((await get({ days: 30 })).cached, true);
  await get({ symbol: "ETH", days: 30 });
  await get({ days: 7 });
  assert.equal(calls, 3);
});

test("partial histories and provider errors never masquerade as an annual chart", async () => {
  const get = createMarketChartService({ now: () => NOW, fetchImpl: async url => response(
    url.includes("coingecko") ? { prices: history(7) } : { error: ["EQuery:Unknown asset pair"] },
  ) });
  await assert.rejects(get({ days: 365 }), { status: 503 });
  for (const options of [{ symbol: "UNKNOWN" }, { symbol: "constructor" }, { days: 1000 }, { days: "bad" }]) {
    await assert.rejects(get(options), { status: 400 });
  }
});

test("invalid points are removed, timestamps sorted and duplicate points collapsed", async () => {
  const get = createMarketChartService({ now: () => NOW, fetchImpl: async () => response({ prices: [
    [NOW, 50], [NOW - DAY, 20], [NOW, 60], null, [NOW - 1, null], [NOW - 2, -10], ["bad", 20], [NOW + DAY, 30],
  ] }) });
  assert.deepEqual((await get()).prices, [[NOW - DAY, 20], [NOW, 60]]);
});

test("outages only reuse recent histories and explicitly mark them stale", async () => {
  let time = NOW, offline = false;
  const get = createMarketChartService({ now: () => time, fetchImpl: async () => {
    if (offline) throw new Error("offline");
    return response({ prices: history(30) });
  } });
  await get({ days: 30 });
  offline = true;
  time += 6 * 60000;
  const cached = await get({ days: 30 });
  assert.equal(cached.stale, true);
  assert.equal(cached.fetchedAt, NOW);
  time += 3600000;
  await assert.rejects(get({ days: 30 }), { status: 503 });
});
