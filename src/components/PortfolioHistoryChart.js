import { useState } from "react";
import { AreaChart, Area, XAxis, YAxis, CartesianGrid, ResponsiveContainer, Tooltip } from "recharts";
import { usePortfolioData } from "../context/PortfolioDataContext";
import { historyForRange } from "../utils/portfolioHistory";
import { formatMoney, formatPct } from "../utils/formatters";

const RANGES = [{ days: 1, label: "24 h" }, { days: 7, label: "7 j" }, { days: 30, label: "30 j" }, { days: 365, label: "1 an" }];
export default function PortfolioHistoryChart() {
  const [days, setDays] = useState(1);
  const { history, valuation, market } = usePortfolioData();
  const range = historyForRange(history.points, days, history.now);
  const label = RANGES.find(item => item.days === days).label;
  const date = ts => new Date(ts).toLocaleString("fr-FR", { day: "2-digit", month: "short", hour: "2-digit", minute: "2-digit" });
  const tick = ts => new Date(ts).toLocaleString("fr-FR", days === 1 ? { hour: "2-digit", minute: "2-digit" } : { day: "numeric", month: "short" });
  const unavailable = valuation.missing.length > 0;
  return <article className="card portfolio-history" aria-labelledby="portfolio-history-title">
    <div className="section-head"><h2 id="portfolio-history-title">Évolution du portefeuille</h2>
      <div className="period-tabs" aria-label="Période du portefeuille">{RANGES.map(item => <button type="button" key={item.days} className={days === item.days ? "active" : ""} aria-pressed={days === item.days} onClick={() => setDays(item.days)}>{item.label}</button>)}</div>
    </div>
    {market.error && <p role="status" className="error-text">Actualisation des cours indisponible. Le suivi reprendra à réception de cours récents.</p>}
    {unavailable && range.points.length >= 2 && <p role="status" className="history-notice">Cours indisponibles : {valuation.missing.join(", ")}. Les nouveaux relevés attendent une valorisation complète.</p>}
    {range.delta !== null && <div className="portfolio-change">
      <strong className={range.delta >= 0 ? "up" : "down"}>{range.pct === null ? formatMoney(range.delta) : formatPct(range.pct)}</strong>
      <span>{range.delta >= 0 ? "+" : ""}{formatMoney(range.delta)}</span>
      <small>{range.complete ? `sur ${label}` : `depuis le ${date(range.points[0].ts)}`}</small>
    </div>}
    {range.points.length < 2 ? <div className="portfolio-chart-empty" role="status">
      <strong>{unavailable ? "Valorisation incomplète" : !valuation.count ? "Aucune position détenue" : "L’historique commence ici"}</strong>
      <p>{unavailable ? `Cours indisponibles : ${valuation.missing.join(", ")}. Ces relevés ne sont pas enregistrés.`
        : !valuation.count ? "Ajoute tes positions pour suivre l’évolution de leur valeur."
          : range.points.length ? "Premier relevé enregistré. La courbe apparaîtra avec les prochains relevés." : "Aucun relevé disponible sur cette période. Les prochains cours complets alimenteront le suivi."}</p>
    </div> : <div className="portfolio-chart" role="img" aria-label={`Valeur du portefeuille : de ${formatMoney(range.points[0].value)} à ${formatMoney(range.points[range.points.length - 1].value)}`}>
      <ResponsiveContainer width="100%" height="100%"><AreaChart data={range.chart} margin={{ top: 15, right: 15, bottom: 5, left: 0 }}>
        <defs><linearGradient id="portfolio-fill" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stopColor="#49e8c4" stopOpacity={0.3} /><stop offset="100%" stopColor="#49e8c4" stopOpacity={0.01} /></linearGradient></defs>
        <CartesianGrid strokeDasharray="3 5" stroke="#ffffff15" vertical={false} />
        <XAxis dataKey="ts" type="number" domain={["dataMin", "dataMax"]} tickFormatter={tick} minTickGap={40} tick={{ fill: "#a8b1bf", fontSize: 11 }} />
        <YAxis domain={["auto", "auto"]} tickFormatter={value => value.toLocaleString("fr-FR")} tick={{ fill: "#a8b1bf", fontSize: 11 }} width={70} />
        <Tooltip labelFormatter={date} formatter={value => [formatMoney(value), "Valeur"]} contentStyle={{ background: "#10161e", border: "1px solid #29333f", borderRadius: 10 }} />
        <Area type="linear" dataKey="value" stroke="#49e8c4" fill="url(#portfolio-fill)" strokeWidth={2} connectNulls={false} dot={{ r: 1.5 }} isAnimationActive={false} />
      </AreaChart></ResponsiveContainer>
    </div>}
    {!!range.points.length && !range.complete && <p className="history-notice">Historique partiel sur {label} · {range.points.length} relevé{range.points.length > 1 ? "s" : ""} disponible{range.points.length > 1 ? "s" : ""}.</p>}
    {range.changedHoldings && <p className="history-notice">Les quantités ont changé sur cette période : la variation de valeur inclut ces mouvements et ne représente pas un rendement.</p>}
    {!history.storageAvailable && <p className="error-text">Sauvegarde locale indisponible : les relevés de cette session ne seront pas conservés.</p>}
    <details className="history-explanation"><summary>À propos de cet historique</summary><p>Valeurs observées, enregistrées sur cet appareil toutes les cinq minutes pendant l’utilisation de l’application et lors des changements de positions. Les périodes sans relevés restent vides. Aucun historique antérieur n’est reconstitué. La variation inclut les ajouts et retraits d’actifs.</p></details>
  </article>;
}
