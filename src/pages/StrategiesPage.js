import { Link } from "react-router-dom";
import DcaWorkspace from "../components/DcaWorkspace";
import DcaPendingPanel from "../components/DcaPendingPanel";
import { useAuth } from "../context/AuthContext";
import { usePortfolioData } from "../context/PortfolioDataContext";
import useDcaOverview from "../hooks/useDcaOverview";
import { activePlans, formatPlanDate } from "../utils/dcaOverview";

const STATUS_LABELS = { scheduled: "Actif", completed: "Terminé", paused: "En pause", cancelled: "Annulé" };
const FREQUENCIES = { quotidien: "jour", hebdo: "semaine", bimensuel: "quinzaine", mensuel: "mois" };

export default function StrategiesPage() {
  const { session } = useAuth();
  const { wallet } = usePortfolioData();
  const overview = useDcaOverview();
  const active = activePlans(overview.plans);
  const plans = [...active, ...overview.plans.filter(plan => !active.includes(plan))];
  return <div className="strategies-page dashboard-page">
    <header className="workspace-header">
      <div><h1>Stratégies</h1><p>Retrouve tes plans, les ordres à signer et la configuration de tes achats programmés.</p></div>
      <Link className="outline-action" to="/comptes#wallet-panel">{wallet.account ? "Gérer mon wallet" : "Connecter mon wallet"}</Link>
    </header>
    <section className="card plans-panel" aria-labelledby="plans-heading">
      <div className="section-head"><h2 id="plans-heading">Mes plans DCA</h2>{session && <button className="ghost" type="button" disabled={overview.status === "loading"} onClick={overview.refresh}>Actualiser</button>}</div>
      {!session && <p><Link to="/comptes">Connecte ton compte</Link> pour retrouver tes plans.</p>}
      {overview.status === "loading" && <p role="status">Chargement des plans…</p>}
      {overview.error && <p className="error-text" role="status">{overview.error.message}</p>}
      {overview.status === "ready" && !plans.length && <p>Aucun plan enregistré. Configure ton premier achat programmé ci-dessous.</p>}
      <div className="plan-list">{plans.map(plan => <article className="plan-item" key={plan.id}>
        <div className="section-head"><strong>{plan.symbol}</strong><span className="badge badge-muted">{STATUS_LABELS[plan.status || "scheduled"] || plan.status}</span></div>
        <p>{Number(plan.amountPerRun ?? plan.amount_per_run ?? 0).toLocaleString("fr-FR")} {plan.baseStable || plan.base_stable || "USDC"} / {FREQUENCIES[plan.frequency] || plan.frequency}</p>
        {(plan.status || "scheduled") === "scheduled" && <small>Prochaine échéance : {formatPlanDate(plan)}</small>}
        <small>{plan.runs_completed || 0} / {plan.occurrences || 0} achats effectués</small>
        {plan.last_error && <p className="error-text">Dernière tentative : {plan.last_error}</p>}
      </article>)}</div>
    </section>
    <section className="card pending-orders-panel workspace-panel" id="pending-orders" aria-label="Ordres en attente">
      <DcaPendingPanel authToken={session?.access_token} walletAccount={wallet.account} sendSwapQuote={wallet.sendSwapQuote}
        refreshWallet={wallet.refresh} orders={overview.orders} status={overview.status} error={overview.error} onRefresh={overview.refresh} />
      {!session && <p>Les ordres à signer apparaîtront après connexion à ton compte.</p>}
    </section>
    <DcaWorkspace onChanged={overview.refresh} />
  </div>;
}
