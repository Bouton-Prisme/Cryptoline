import { Link } from "react-router-dom";
import Icon from "./Icon";
import { useWorkspaceActions } from "../context/WorkspaceActionsContext";
import { usePortfolioData } from "../context/PortfolioDataContext";
import { activePlans } from "../utils/dcaOverview";
import { useAuth } from "../context/AuthContext";

export function DashboardActions() {
  const { openBuy } = useWorkspaceActions();
  return <article className="card quick-actions"><h2>Actions</h2><div>
    <button type="button" className="primary-action" onClick={() => openBuy()}><Icon name="plus" /><span><strong>Achat ponctuel</strong><small>Acheter un actif une seule fois</small></span></button>
    <Link to="/strategies#dca-panel"><Icon name="calendar" /><span><strong>Plan d’investissement (DCA)</strong><small>Programmer des achats récurrents</small></span></Link>
    <Link to="/comptes#wallet-panel"><Icon name="wallet" /><span><strong>Connecter un compte</strong><small>Wallet ou exchange</small></span></Link>
  </div></article>;
}
export default function DashboardTools({ dca }) {
  const { alerts, openAlert } = useWorkspaceActions();
  const { wallet, custody } = usePortfolioData();
  const { session } = useAuth();
  const count = alerts.alerts.filter(alert => alert.status === "active").length;
  const plans = activePlans(dca.plans).length;
  const alertSummary = !session ? "Compte non connecté" : alerts.error ? "Suivi à vérifier" : alerts.status === "loading" ? "Chargement…" : `${count} active(s)`;
  const dcaSummary = dca.status === "idle" ? "Compte non connecté" : dca.error ? "Suivi à vérifier" : dca.status === "loading" ? "Chargement…" : dca.orders.length ? `${dca.orders.length} ordre(s) à signer` : plans ? `${plans} plan(s) actif(s)` : "Aucun plan actif";
  const connection = wallet.status === "connected" ? `Connecté · ${wallet.network || "Wallet"}` : wallet.status === "connecting" ? "Connexion en cours…" : wallet.status === "error" || custody.status === "error" ? "Connexion à vérifier" : "Aucun wallet connecté";
  return <article className="card tools-panel"><h2>Mes outils</h2><nav aria-label="Outils du portefeuille">
    <Link to="/alertes"><Icon name="bell" /><span><strong>Alertes</strong><small>{alertSummary}</small></span><Icon name="chevron" size={16} /></Link>
    <Link to="/strategies"><Icon name="calendar" /><span><strong>DCA</strong><small>{dcaSummary}</small></span><Icon name="chevron" size={16} /></Link>
    <Link to="/comptes"><Icon name="wallet" /><span><strong>Comptes & synchronisation</strong><small>{connection}</small></span><Icon name="chevron" size={16} /></Link>
  </nav><button type="button" className="text-action" onClick={() => openAlert()}>+ Créer une alerte</button></article>;
}
