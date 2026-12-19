import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { usePortfolioData } from "../context/PortfolioDataContext";
import { useWorkspaceActions } from "../context/WorkspaceActionsContext";
import { useAuth } from "../context/AuthContext";
import { useAppPreferences } from "../context/AppPreferencesContext";
import useDcaOverview from "../hooks/useDcaOverview";
import { activePlans } from "../utils/dcaOverview";
import { historyForRange } from "../utils/portfolioHistory";
import { formatMoney, formatPct } from "../utils/formatters";
import Icon from "../components/Icon";
import PortfolioHistoryChart from "../components/PortfolioHistoryChart";
import PortfolioCard from "../components/PortfolioCard";
import WatchlistPanel from "../components/WatchlistPanel";
import AssetDetailsDialog from "../components/AssetDetailsDialog";
import DashboardTools, { DashboardActions } from "../components/DashboardTools";
import MarketContext from "../components/MarketContext";
import NewsPanel from "../components/NewsPanel";

export default function DashboardPage() {
  const navigate = useNavigate();
  const { market, selectionUniverse, valuation, history } = usePortfolioData();
  const { selected, setSelected, holdings, watchlist, accountSettings } = useAppPreferences();
  const { session, user } = useAuth();
  const { alerts: overview } = useWorkspaceActions();
  const { alerts, events: alertEvents, status: alertsStatus, error: alertsError } = overview;
  const authToken = session?.access_token;
  const dca = useDcaOverview();
  const dcaActive = activePlans(dca.plans);
  const daily = historyForRange(history.points, 1, history.now);
  const [assetOpen, setAssetOpen] = useState(false);
  const openAsset = symbol => { setSelected(symbol); setAssetOpen(true); };
  const { coins } = market;
  const totalValue = valuation.total;
  const allocation = valuation.rows;
  const profileName = accountSettings.profileName || user?.user_metadata?.full_name?.split(" ")[0] || "";
  return <div className="dashboard-page">
      <header className="topbar dashboard-topbar">
        <div className="dashboard-greeting">
          <p className="dashboard-date">{new Date().toLocaleDateString("fr-FR", { weekday: "short", day: "numeric", month: "short", year: "numeric" })}</p>
          <h1>Bonjour{profileName ? ` ${profileName}` : ""}</h1>
          <p>Vue d'ensemble de ton portefeuille et du marché.</p>
        </div>
        <WatchlistPanel watchlist={watchlist} coins={coins} selected={selected} onSelect={openAsset} />
        <div className="dashboard-header-actions">
          <label className="asset-select">
            <span>Crypto à afficher</span>
            <select value="" onChange={event => openAsset(event.target.value)}>
              <option value="" disabled>Choisir un actif</option>
              {selectionUniverse.map(item => <option key={item.symbol} value={item.symbol}>{item.name} ({item.symbol})</option>)}
            </select>
          </label>
          <button type="button" className="icon-button notification-button" aria-label="Voir les alertes" onClick={() => navigate("/alertes")}><Icon name="bell" />{!!alertEvents.length && <span />}</button>
          <Link to="/comptes" className="icon-button profile-button" aria-label="Mon compte"><Icon name="user" /></Link>
        </div>
      </header>
      <div className="dashboard-grid">
        <div className="dashboard-main">
          <section className="overview-grid dashboard-kpis" aria-label="Vue d'ensemble">
            <article className="card overview-total"><span>Valeur du portefeuille</span><strong>{totalValue === null ? "—" : formatMoney(totalValue)}</strong><small>{daily.complete && daily.pct !== null ? <span className={daily.delta >= 0 ? "up" : "down"}>{formatPct(daily.pct)} · 24 h{daily.changedHoldings ? " · mouvements inclus" : ""}</span> : totalValue === null ? "Cours incomplets" : "Valorisation aux cours disponibles"}</small><Icon name="chart" size={48} /></article>
            <article className="card overview-stat"><span>Actifs</span><strong>{valuation.count}</strong><Link to="/portefeuille">Voir les positions <Icon name="arrow" size={13} /></Link></article>
            <article className="card overview-stat"><span>Alertes actives</span><strong>{!authToken || alertsError || ["idle", "loading"].includes(alertsStatus) ? "—" : alerts.filter(alert => alert.status === "active").length}</strong>{!authToken ? <Link to="/comptes">Se connecter <Icon name="arrow" size={13} /></Link> : <button className="text-action" type="button" onClick={() => navigate("/alertes")}>{alertsError ? "À vérifier" : "Gérer les alertes"} <Icon name="arrow" size={13} /></button>}</article>
            <article className="card overview-stat"><span>DCA</span><strong className="kpi-state">{dca.status === "idle" ? "Non connecté" : dca.status === "loading" ? "Chargement…" : dca.error ? "À vérifier" : dcaActive.length ? "Actif" : "Inactif"}</strong><Link to="/strategies">{dcaActive.length ? `${dcaActive.length} plan(s) actif(s)` : "Voir mes stratégies"} <Icon name="arrow" size={13} /></Link></article>
          </section>
          <PortfolioHistoryChart />
          <PortfolioCard totalValue={totalValue} allocation={allocation} holdings={holdings} onAdd={() => navigate("/comptes#custody-positions")} onSelect={openAsset} detailsLink />
        </div>
        <aside className="dashboard-side"><DashboardActions /><DashboardTools dca={dca} /></aside>
      </div>
      <section className="dashboard-bottom"><MarketContext compact /><NewsPanel compact /></section>
      {assetOpen && <AssetDetailsDialog onClose={() => setAssetOpen(false)} />}
    </div>;
}
