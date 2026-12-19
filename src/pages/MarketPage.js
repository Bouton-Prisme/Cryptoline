import { useState } from "react";
import { usePortfolioData } from "../context/PortfolioDataContext";
import { useAppPreferences } from "../context/AppPreferencesContext";
import AssetDetailsDialog from "../components/AssetDetailsDialog";
import MarketContext from "../components/MarketContext";
import NewsPanel from "../components/NewsPanel";
import Icon from "../components/Icon";
import { formatMoney, formatPct } from "../utils/formatters";

export default function MarketPage() {
  const { selectionUniverse, market } = usePortfolioData();
  const { watchlist, setWatchlist, setSelected } = useAppPreferences();
  const [assetOpen, setAssetOpen] = useState(false);
  const [onlyWatched, setOnlyWatched] = useState(false);
  const rows = selectionUniverse.filter(item => !onlyWatched || watchlist.includes(item.symbol));
  return <div className="market-page dashboard-page"><header className="workspace-header"><div><h1>Marché</h1><p>Les cryptos disponibles, tes favoris et le contexte du marché.</p></div><label className="watch-filter"><input type="checkbox" checked={onlyWatched} onChange={event => setOnlyWatched(event.target.checked)} /> Mes favoris uniquement</label></header>
    <section className="card"><div className="section-head"><h2>Cryptomonnaies suivies</h2><button type="button" className="ghost" onClick={market.refresh} disabled={["loading", "refreshing"].includes(market.status)}>Actualiser les cours</button></div>
      {market.error && <p className="error-text" role="status">Actualisation indisponible. Les derniers cours peuvent être anciens.</p>}
      <p className="helper-text">Le catalogue comprend actuellement {selectionUniverse.length} cryptos. Les favoris ne modifient pas tes positions détenues.</p>
      <div className="market-assets">{rows.map(item => <article key={item.symbol} className="market-asset"><button type="button" className="asset-detail-trigger" onClick={() => { setSelected(item.symbol); setAssetOpen(true); }}><strong>{item.name} <small>{item.symbol}</small></strong><span>{Number.isFinite(item.price) && item.price > 0 ? formatMoney(item.price) : "Cours indisponible"}</span><span className={item.change24h >= 0 ? "up" : "down"}>{Number.isFinite(item.change24h) ? `${formatPct(item.change24h)} · 24 h` : "—"}</span></button><button type="button" className="watch" aria-label={`${watchlist.includes(item.symbol) ? "Retirer" : "Suivre"} ${item.symbol}`} aria-pressed={watchlist.includes(item.symbol)} onClick={() => setWatchlist(current => current.includes(item.symbol) ? current.filter(symbol => symbol !== item.symbol) : [...current, item.symbol])}><Icon name="star" /></button></article>)}</div>
      {!rows.length && <p>Aucun favori. Décoche le filtre pour choisir tes actifs.</p>}
    </section><MarketContext /><NewsPanel />
    {assetOpen && <AssetDetailsDialog onClose={() => setAssetOpen(false)} />}
  </div>;
}
