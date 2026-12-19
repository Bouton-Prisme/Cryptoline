import { Link } from "react-router-dom";
import { activePlans, formatPlanDate } from "../utils/dcaOverview";
import Icon from "./Icon";

export default function DcaSummaryCard({ overview }) {
  const { plans, orders, status, error, refresh } = overview;
  if (status === "idle" || (status === "ready" && !plans.length && !orders.length)) return null;
  const active = activePlans(plans);
  const next = active[0];
  return <article className="card dca-summary-card">
    <div className="section-head"><h3>Mon DCA</h3><Icon name="calendar" size={18} /></div>
    {status === "loading" && <p role="status">Chargement des plans…</p>}
    {error && <p role="status" className="error-text">{error.message} <button className="ghost" type="button" onClick={refresh}>Réessayer</button></p>}
    {!!orders.length && <Link className="pending-action" to="/strategies#pending-orders">{orders.length} ordre{orders.length > 1 ? "s" : ""} à signer <Icon name="arrow" size={14} /></Link>}
    {next && <p><strong>{active.length} plan{active.length > 1 ? "s" : ""} actif{active.length > 1 ? "s" : ""}</strong><br />Prochaine échéance : {next.symbol} · {formatPlanDate(next)}</p>}
    {status === "ready" && !next && !!plans.length && <p>Aucun plan actif.</p>}
    <Link className="text-action" to="/strategies">Voir mes stratégies <Icon name="arrow" size={14} /></Link>
  </article>;
}
