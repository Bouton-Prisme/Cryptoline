import { useEffect, useState } from "react";

export default function usePublicResource(url) {
  const [state, setState] = useState({ url: null, data: null, status: "loading", error: null });
  const [tick, setTick] = useState(0);
  useEffect(() => {
    const controller = new AbortController();
    setState({ url, data: null, status: "loading", error: null });
    async function load() {
      try {
        const response = await fetch(url, { signal: controller.signal, headers: { Accept: "application/json" } });
        if (!response.ok) throw new Error("Les données sont temporairement indisponibles.");
        const data = await response.json();
        if (!controller.signal.aborted) setState({ url, data, status: "ready", error: null });
      } catch (error) {
        if (!controller.signal.aborted) setState({ url, data: null, status: "error", error });
      }
    }
    load();
    return () => controller.abort();
  }, [url, tick]);
  return { ...(state.url === url ? state : { data: null, status: "loading", error: null }), refresh: () => setTick(value => value + 1) };
}
