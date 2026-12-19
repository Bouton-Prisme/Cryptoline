import { useCallback, useEffect, useState } from "react";
import { useAuth } from "../context/AuthContext";
import { useAppPreferences } from "../context/AppPreferencesContext";

const DEFAULT_ENDPOINT = process.env.REACT_APP_DCA_SCHEDULE_ENDPOINT || "/api/dca-plans";
const EMPTY = { plans: [], orders: [], status: "idle", error: null };

export default function useDcaOverview() {
  const { session } = useAuth();
  const { accountSettings } = useAppPreferences();
  const token = session?.access_token || null;
  const endpoint = accountSettings.dcaScheduleEndpoint || DEFAULT_ENDPOINT;
  const [result, setResult] = useState(EMPTY);
  const [tick, setTick] = useState(0);
  const refresh = useCallback(() => setTick(value => value + 1), []);

  useEffect(() => {
    if (!token) { setResult(EMPTY); return undefined; }
    const controller = new AbortController();
    let running = false;
    const read = async url => {
      const response = await fetch(url, {
        headers: { Accept: "application/json", Authorization: `Bearer ${token}` },
        signal: controller.signal,
      });
      if (!response.ok) throw new Error("Le suivi DCA est temporairement indisponible.");
      const payload = await response.json();
      if (!Array.isArray(payload)) throw new Error("Le suivi DCA est temporairement indisponible.");
      return payload;
    };
    const load = async () => {
      if (running) return;
      running = true;
      const [plans, orders] = await Promise.allSettled([read(endpoint), read("/api/dca-executions")]);
      if (!controller.signal.aborted) setResult({
        token, endpoint,
        plans: plans.status === "fulfilled" ? plans.value : [],
        orders: orders.status === "fulfilled" ? orders.value : [],
        status: plans.status === "fulfilled" && orders.status === "fulfilled" ? "ready" : "error",
        error: plans.reason || orders.reason || null,
      });
      running = false;
    };
    setResult({ ...EMPTY, token, endpoint, status: "loading" });
    load();
    const timer = setInterval(load, 60000);
    return () => { controller.abort(); clearInterval(timer); };
  }, [token, endpoint, tick]);

  // Never display a previous session's plans while the next request is starting.
  const current = !token ? EMPTY : result.token === token && result.endpoint === endpoint
    ? result : { ...EMPTY, status: "loading" };
  return { ...current, refresh };
}
