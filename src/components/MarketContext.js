import { Link } from "react-router-dom";
import usePublicResource from "../hooks/usePublicResource";
import { formatCompact } from "../utils/formatters";

export default function MarketContext({ compact = false }) {
  const { data, status, error, refresh } = usePublicResource("/api/macro-signals");
  const pct = value => Number.isFinite(value) ? `${value.toLocaleString("fr-FR", { maximumFractionDigits: 2 })} %` : "—";
  const money = value => Number.isFinite(value) ? formatCompact(value, { style: "currency", currency: "USD" }) : "—";
  const metrics = [
    ["Dominance BTC", pct(data?.btcDominance)],
    ["Fear & Greed", Number.isFinite(data?.fearGreedScore) ? `${data.fearGreedScore} / 100` : "—"],
    ["Capitalisation totale", money(data?.totalMarketCapUsd)],
    ["Volume sur 24 h", money(data?.totalVolumeUsd)],
    ...(!compact ? [["Dominance ETH", pct(data?.ethDominance)], ["Taux de financement", pct(data?.fundingRate)], ["Positions ouvertes", money(data?.openInterest)]] : []),
  ];
  return <article className="card market-context" id="market-context"><div className="section-head"><h2>Contexte marché</h2>{compact ? <Link to="/marche#market-context" className="text-action">Détails →</Link> : <button type="button" className="ghost" disabled={status === "loading"} onClick={refresh}>Actualiser</button>}</div>
    {status === "loading" && <p role="status">Chargement des indicateurs…</p>}
    {error ? <p role="status" className="error-text">{error.message} <button className="ghost" type="button" onClick={refresh}>Réessayer</button></p> : <div className="market-summary-grid">{metrics.map(([label, value]) => <div key={label}><span>{label}</span><strong>{value}</strong></div>)}</div>}
    {!!data?.errors?.length && <p className="helper-text">Certaines sources sont indisponibles ; les valeurs manquantes restent affichées « — ».</p>}
    {data?.fetchedAt && <p className="chart-source">{data.cached ? "Dernier relevé en cache" : "Dernier relevé"} · {new Date(data.fetchedAt).toLocaleString("fr-FR")}</p>}
  </article>;
}
