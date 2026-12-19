import { formatPct } from "../utils/formatters";

export default function WatchlistPanel({ watchlist, coins, onSelect, selected }) {
  const watchlistCoins = watchlist.map(symbol => coins.find(item => item.symbol === symbol) || { symbol });

  return (
    <section className="watchlist-panel watchlist-strip" aria-label="Actifs suivis">
      <h2>Actifs suivis <span>{watchlist.length}</span></h2>
      <div className="watchlist-grid" tabIndex={0} aria-label="Liste des actifs suivis">
        {watchlistCoins.map((item) => (
          <button key={item.symbol} type="button" aria-pressed={selected === item.symbol} onClick={() => onSelect(item.symbol)}>
            <span>{item.symbol}</span>
            <strong className={Number.isFinite(item.change24h) ? (item.change24h >= 0 ? "up" : "down") : ""} title="Variation sur 24 h">{Number.isFinite(item.change24h) ? formatPct(item.change24h) : "—"}</strong>
          </button>
        ))}
        {watchlistCoins.length === 0 && (
          <p className="empty">Sélectionne une crypto puis clique sur son étoile pour la suivre ici.</p>
        )}
      </div>
    </section>
  );
}
