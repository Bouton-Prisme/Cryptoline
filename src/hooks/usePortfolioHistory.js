import { useEffect, useRef, useState } from "react";
import { appendObservation, sanitizeHistory } from "../utils/portfolioHistory";

export default function usePortfolioHistory(scope, valuation, enabled) {
  const key = `cryptoline-portfolio-history-v1:${scope}`;
  const [state, setState] = useState({ key: null, points: [], storageAvailable: true });
  const latest = useRef(state);
  const [now, setNow] = useState(Date.now);
  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), 60000);
    return () => clearInterval(timer);
  }, []);
  useEffect(() => {
    const time = Date.now();
    const previous = latest.current;
    let points = previous.key === key ? previous.points : [];
    let storageAvailable = previous.key === key ? previous.storageAvailable : true;
    if (previous.key !== key) {
      try { points = sanitizeHistory(JSON.parse(localStorage.getItem(key) || "[]"), time); }
      catch { storageAvailable = false; }
    }
    const next = enabled ? appendObservation(points, valuation, time) : points;
    if (next !== points) {
      try { localStorage.setItem(key, JSON.stringify(next)); storageAvailable = true; }
      catch { storageAvailable = false; }
    }
    if (previous.key === key && next === previous.points && storageAvailable === previous.storageAvailable) return;
    latest.current = { key, points: next, storageAvailable };
    setState(latest.current);
  }, [key, valuation, enabled, now]);
  return state.key === key ? { ...state, now: Math.max(now, Date.now()) } : { points: [], storageAvailable: true, now };
}
