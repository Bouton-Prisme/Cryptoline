import { useEffect, useState } from "react";

export default function usePriceHistory(symbol, days, refreshTick = 0) {
  const key = `${symbol}:${days}:${refreshTick}`;
  const [result, setResult] = useState({});
  useEffect(() => {
    const controller = new AbortController();
    let cancelled = false;
    setResult({ key, status: "loading", prices: [] });
    async function load() {
      try {
        const params = new URLSearchParams({ symbol, days: String(days) });
        const response = await fetch(`/api/market-chart?${params}`, { signal: controller.signal });
        const payload = await response.json();
        if (!response.ok) throw new Error(payload.error || "Historique indisponible.");
        if (!Array.isArray(payload.prices) || payload.prices.length < 2) throw new Error("Historique insuffisant.");
        if (!cancelled) setResult({ ...payload, key, status: "ready" });
      } catch (error) {
        if (!cancelled) setResult({ key, status: "error", prices: [], error });
      }
    }
    load();
    return () => { cancelled = true; controller.abort(); };
  }, [key, symbol, days]);
  // A new selection must never render the previous asset's curve, even for one frame.
  return result.key === key ? result : { status: "loading", prices: [] };
}
