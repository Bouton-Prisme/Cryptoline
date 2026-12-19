import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { usePortfolioData } from "../context/PortfolioDataContext";
import { useAppPreferences } from "../context/AppPreferencesContext";
import PortfolioCard from "../components/PortfolioCard";
import AssetDetailsDialog from "../components/AssetDetailsDialog";
import { formatMoney } from "../utils/formatters";

export default function PortfolioPage() {
  const { valuation, market } = usePortfolioData();
  const { holdings, setSelected } = useAppPreferences();
  const navigate = useNavigate();
  const [query, setQuery] = useState("");
  const [sort, setSort] = useState("value");
  const [assetOpen, setAssetOpen] = useState(false);
  const term = query.trim().toLowerCase();
  const rows = valuation.rows.filter(row => `${row.symbol} ${row.name}`.toLowerCase().includes(term));
  if (sort === "name") rows.sort((a, b) => a.symbol.localeCompare(b.symbol));
  if (sort === "change") rows.sort((a, b) => (b.change24h ?? -Infinity) - (a.change24h ?? -Infinity));
  return <div className="portfolio-page">
    <header className="workspace-header"><div><h1>Portefeuille</h1><p>Toutes tes positions, leur valeur et leur répartition.</p></div><Link to="/comptes#wallet-panel" className="outline-action">Connecter ou synchroniser un compte</Link></header>
    <div className="portfolio-summary card"><div><span>Valeur du portefeuille</span><strong>{valuation.total === null ? "—" : formatMoney(valuation.total)}</strong></div><div><span>Actifs détenus</span><strong>{valuation.count}</strong></div></div>
    {!!valuation.missing.length && <p role="status" className="history-notice">Cours indisponibles : {valuation.missing.join(", ")}. Sous-total valorisé : {formatMoney(valuation.subtotal)}. La valeur totale et les allocations restent indisponibles.</p>}
    {market.error && <p role="status" className="error-text">Actualisation des cours indisponible. Les derniers cours reçus peuvent être anciens.</p>}
    <div className="portfolio-filters"><label>Rechercher une position<input type="search" value={query} onChange={event => setQuery(event.target.value)} placeholder="Nom ou symbole" /></label><label>Trier par<select value={sort} onChange={event => setSort(event.target.value)}><option value="value">Valeur décroissante</option><option value="name">Symbole</option><option value="change">Variation sur 24 h</option></select></label></div>
    <PortfolioCard title="Positions détenues" totalValue={valuation.total} allocation={rows} holdings={holdings} filtered={Boolean(term)} onAdd={() => navigate("/comptes#custody-positions")} onManage={symbol => navigate(`/comptes?actif=${encodeURIComponent(symbol)}#custody-positions`)} onSelect={symbol => { setSelected(symbol); setAssetOpen(true); }} />
    {assetOpen && <AssetDetailsDialog onClose={() => setAssetOpen(false)} />}
  </div>;
}
