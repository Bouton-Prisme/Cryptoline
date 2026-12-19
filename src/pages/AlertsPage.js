import { useEffect, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { useWorkspaceActions } from "../context/WorkspaceActionsContext";
import { describeCondition } from "../components/AlertEditor";

export default function AlertsPage() {
  const { session } = useAuth();
  const { alerts: overview, openAlert } = useWorkspaceActions();
  const [params, setParams] = useSearchParams();
  const [filter, setFilter] = useState("all");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(null);
  const [confirmId, setConfirmId] = useState(null);
  useEffect(() => {
    if (params.get("creer") === "1") { openAlert(); setParams({}, { replace: true }); }
  }, [params, setParams, openAlert]);
  async function mutate(key, action) {
    if (busy) return;
    setBusy(key); setError("");
    try { await action(); setConfirmId(null); }
    catch (err) { setError(err.message || "L’action n’a pas pu être effectuée."); }
    finally { setBusy(null); }
  }
  const rows = overview.alerts.filter(alert => filter === "all" || alert.status === filter);
  const events = [...overview.events].sort((a, b) => (Date.parse(b.created_at) || 0) - (Date.parse(a.created_at) || 0));
  return <div className="alerts-page dashboard-page"><header className="workspace-header"><div><h1>Alertes</h1><p>Tes règles de surveillance et leurs déclenchements.</p></div><button type="button" className="primary-action" onClick={() => openAlert()}>Créer une alerte</button></header>
    {!session && <p><Link to="/comptes">Connecte ton compte</Link> pour retrouver tes alertes.</p>}
    <section className="card"><div className="section-head"><h2>Mes règles</h2><label>Afficher<select value={filter} onChange={event => setFilter(event.target.value)}><option value="all">Toutes les règles</option><option value="active">Actives</option><option value="triggered">Déclenchées</option></select></label></div>
      {(overview.error || error) && <p role="alert" className="error-text">{error || overview.error.message}</p>}
      {overview.status === "loading" && <p role="status">Chargement des alertes…</p>}
      <div className="alert-page-actions"><button type="button" className="ghost" disabled={!session || Boolean(busy) || overview.status === "loading"} onClick={overview.refresh}>Actualiser</button><button type="button" className="ghost" disabled={!session || Boolean(busy)} onClick={() => mutate("check", overview.runCheck)}>Vérifier les conditions maintenant</button></div>
      {session && overview.status === "ready" && !rows.length && <p>Aucune règle pour ce filtre.</p>}
      <div className="alerts-list">{rows.map(alert => <article key={alert.id} className="alert-item"><div className="section-head"><strong>{alert.label || alert.symbol}</strong><span className="badge badge-muted">{alert.status === "active" ? "Active" : alert.status}</span></div><p>{alert.symbol} · {alert.channel === "email" ? "Email" : "Push / notifications"}</p>{alert.note && <p>{alert.note}</p>}<div className="condition-chips">{(alert.conditions || []).map((condition, index) => <span className="condition-chip" key={index}>{describeCondition(condition)}</span>)}</div>
        <div className="alert-page-actions"><button type="button" className="ghost" disabled={Boolean(busy)} onClick={() => openAlert(alert.symbol, alert)}>Créer une copie</button>{confirmId !== alert.id ? <button type="button" className="ghost" disabled={Boolean(busy)} onClick={() => setConfirmId(alert.id)}>Supprimer</button> : <><span>Supprimer cette règle ?</span><button type="button" disabled={Boolean(busy)} onClick={() => mutate(alert.id, () => overview.deleteAlert(alert.id))}>Confirmer la suppression</button><button type="button" className="ghost" disabled={Boolean(busy)} onClick={() => setConfirmId(null)}>Annuler</button></>}</div>
      </article>)}</div>
    </section>
    <section className="card" id="alert-events"><h2>Déclenchements</h2>{overview.eventsError ? <p role="status" className="error-text">Historique des alertes indisponible. Actualise pour réessayer.</p> : !events.length && <p>Aucun déclenchement disponible.</p>}<div className="alerts-list">{events.map(event => <article className="alert-item" key={event.id}><strong>{event.label || `${event.symbol} : seuil atteint`}</strong><p>{event.symbol} · {event.created_at ? new Date(event.created_at).toLocaleString("fr-FR") : "Date inconnue"}</p><div className="condition-chips">{(Array.isArray(event.conditions) ? event.conditions : []).map((condition, index) => <span className="condition-chip" key={index}>{describeCondition(condition)}</span>)}</div></article>)}</div></section>
  </div>;
}
