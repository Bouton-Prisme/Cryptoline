import { useMemo, useState } from "react";
import {
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
} from "recharts";

import Modal from "./Modal";
import Icon from "./Icon";
import usePriceHistory from "../hooks/usePriceHistory";
import { usePortfolioData } from "../context/PortfolioDataContext";
import { useAppPreferences } from "../context/AppPreferencesContext";
import { MARKET_UNIVERSE } from "../hooks/useMarketData";
import { useWorkspaceActions } from "../context/WorkspaceActionsContext";
import { formatMoney, formatPct, formatCompact } from "../utils/formatters";

const CHART_RANGES = {
  "24h": { days: 1, label: "24h" },
  "7j": { days: 7, label: "7 jours" },
  "30j": { days: 30, label: "30 jours" },
  "1an": { days: 365, label: "1 an" },
};

function ChartTooltip({ active, payload, label }) {
  if (!active || !payload || !payload.length) return null;

  return (
    <div className="chart-tooltip">
      <div>{label}</div>
      <strong>{formatMoney(payload[0].value)}</strong>
    </div>
  );
}

function normalizeMarketChart(prices, range) {
  if (!Array.isArray(prices)) return [];

  const dateFormatter =
    range === "24h"
      ? new Intl.DateTimeFormat("fr-FR", {
          hour: "2-digit",
          minute: "2-digit",
        })
      : range === "7j"
        ? new Intl.DateTimeFormat("fr-FR", {
            weekday: "short",
            day: "2-digit",
          })
        : new Intl.DateTimeFormat("fr-FR", {
            day: "2-digit",
            month: "short",
          });

  return prices
    .filter((row) => Array.isArray(row) && Number.isFinite(row[0]) && Number.isFinite(row[1]))
    .map(([ts, value]) => ({
      ts,
      label: dateFormatter.format(ts),
      value: Number(value),
    }))
    .filter((point) => Number.isFinite(point.ts) && Number.isFinite(point.value));
}

export default function AssetDetailsDialog({ onClose }) {
  const { openBuy, openAlert } = useWorkspaceActions();
  const { market, selectionUniverse } = usePortfolioData();
  const { coins, coinsMap, orderBooks, status: marketStatus, streamStatus, error: marketError, refresh: refreshMarket } = market;
  const { selected, setSelected, watchlist, setWatchlist } = useAppPreferences();
  const [chartRange, setChartRange] = useState("24h");
  const [chartRefreshTick, setChartRefreshTick] = useState(0);
  const priceHistory = usePriceHistory(selected, CHART_RANGES[chartRange].days, chartRefreshTick);
  const { coin, hasLiveCoin } = useMemo(() => {
    const liveCoin = coinsMap[selected];
    if (liveCoin) {
      return { coin: liveCoin, hasLiveCoin: true };
    }
    const fallbackSymbol = MARKET_UNIVERSE[selected]
      ? selected
      : Object.keys(MARKET_UNIVERSE)[0];
    const fallbackMeta = MARKET_UNIVERSE[fallbackSymbol] || {};
    return {
      hasLiveCoin: false,
      coin: {
        symbol: fallbackSymbol,
        name: fallbackMeta.name || fallbackSymbol,
        price: 0,
        change24h: 0,
        change7d: 0,
        volume24h: 0,
        dominance: 0,
        sparkline: [],
        category: fallbackMeta.category || "N/A",
        volatility: fallbackMeta.volatility || "N/A",
      },
    };
  }, [coins, coinsMap, selected]);

  const chartData = useMemo(
    () => normalizeMarketChart(priceHistory.prices, chartRange),
    [priceHistory.prices, chartRange],
  );

  const heroOrderBook = hasLiveCoin ? orderBooks[coin.symbol] : null;
  const hasOrderBookData =
    Boolean(heroOrderBook?.bids?.length) && Boolean(heroOrderBook?.asks?.length);
  const isMarketLoading =
    marketStatus === "loading" || marketStatus === "refreshing";
  const errorPreview = marketError?.message
    ? `${marketError.message.split(" ").slice(0, 4).join(" ")}...`
    : null;
  const chartRangeLabel = CHART_RANGES[chartRange]?.label || chartRange;

  const streamIndicator = useMemo(() => {
    switch (streamStatus) {
      case "connected":
        return { label: "Flux temps reel", className: "badge-success" };
      case "error":
        return { label: "Flux instable", className: "badge-danger" };
      case "closed":
        return { label: "Flux en pause", className: "badge-muted" };
      default:
        return { label: "Connexion flux...", className: "badge-muted" };
    }
  }, [streamStatus]);

  function toggleWatch(rawSymbol) {
    const symbol = rawSymbol.toUpperCase();
    if (!MARKET_UNIVERSE[symbol]) return;
    setWatchlist((prev) =>
      prev.includes(symbol)
        ? prev.filter((item) => item !== symbol)
        : [...prev, symbol],
    );
  }

  return <Modal title="Détail de l’actif" onClose={onClose} closeLabel="Fermer le détail de l’actif"><div className="dashboard-page">
    <label className="asset-select"><span>Crypto à afficher</span><select value={selected} onChange={event => setSelected(event.target.value)}>{selectionUniverse.map(item => <option key={item.symbol} value={item.symbol}>{item.name} ({item.symbol})</option>)}</select></label>
    <div className="asset-detail-actions"><button className="primary-action" type="button" onClick={() => { onClose(); openBuy(selected); }}>Achat ponctuel</button><button className="ghost" type="button" onClick={() => { onClose(); openAlert(selected); }}>Créer une alerte</button></div>
          <section className="asset-cluster" id="market">
            <article className="card hero-main">
              <div className="hero-line">
                <div className="coin-title">
                  <span className={`coin-avatar coin-${coin.symbol.toLowerCase()}`}>{coin.symbol === "BTC" ? "₿" : coin.symbol.slice(0, 1)}</span>
                  <h2>
                    {coin.name} <span>{coin.symbol}</span>
                  </h2>
                </div>
                <strong className="hero-price">{hasLiveCoin ? formatMoney(coin.price) : "—"}</strong>
                <strong
                  className={`hero-change ${coin.change24h >= 0 ? "up" : "down"}`}
                >
                  {hasLiveCoin ? formatPct(coin.change24h) : "—"}
                </strong>
                <button
                  type="button"
                  className={`watch ${watchlist.includes(coin.symbol) ? "active" : ""}`}
                  aria-pressed={watchlist.includes(coin.symbol)}
                  aria-label={watchlist.includes(coin.symbol) ? "Retirer de la watchlist" : "Ajouter à la watchlist"}
                  title={watchlist.includes(coin.symbol) ? "Retirer de la watchlist" : "Ajouter à la watchlist"}
                  onClick={() => toggleWatch(coin.symbol)}
                >
                  <Icon name="star" size={18} />
                </button>
              </div>

              <div className="live-controls">
                <div className="badges">
                  <span className={`badge ${streamIndicator.className}`}>
                    {streamIndicator.label}
                  </span>
                  {isMarketLoading && (
                    <span className="badge badge-muted">Mise a jour...</span>
                  )}
                  {errorPreview && (
                    <span
                      className="badge badge-danger"
                      title={marketError?.message}
                    >
                      API: {errorPreview}
                    </span>
                  )}
                </div>
                <button
                  type="button"
                  className="ghost"
                  onClick={() => { refreshMarket(); setChartRefreshTick(tick => tick + 1); }}
                  disabled={isMarketLoading}
                >
                  Sync
                </button>
              </div>

              <div className="chart-head">
                <div>
                  <h3>Évolution du prix</h3>
                  <p>{coin.category} / survoler le graphique pour le detail</p>
                </div>
                <div className="badges">
                  <span className="badge badge-muted">{chartRangeLabel}</span>
                  {priceHistory.status === "loading" && (
                    <span className="badge badge-muted">Chargement...</span>
                  )}
                  {priceHistory.error && (
                    <span
                      className="badge badge-danger"
                      title={priceHistory.error.message}
                    >
                      Graphique indisponible
                    </span>
                  )}
                </div>
                <div className="period-tabs" aria-label="Periode du graphique">
                  {["24h", "7j", "30j", "1an"].map((range) => (
                    <button
                      key={range}
                      type="button"
                      aria-pressed={chartRange === range}
                      className={chartRange === range ? "active" : ""}
                      onClick={() => setChartRange(range)}
                    >
                      {range}
                    </button>
                  ))}
                </div>
              </div>

              <div className="chart-wrap" aria-busy={priceHistory.status === "loading"}>
                {chartData.length < 2 ? (
                  <div className="chart-empty" role="status">
                    <p>{priceHistory.status === "loading" ? "Chargement de l’historique…" : "Historique temporairement indisponible pour cette période."}</p>
                    {priceHistory.status === "error" && <button type="button" className="ghost" onClick={() => setChartRefreshTick(tick => tick + 1)}>Réessayer</button>}
                  </div>
                ) : <ResponsiveContainer width="100%" height="100%">
                  <AreaChart
                    data={chartData}
                    margin={{ top: 12, right: 10, left: 0, bottom: 0 }}
                  >
                    <defs><linearGradient id="market-area" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stopColor="#45e8c3" stopOpacity={0.25} /><stop offset="100%" stopColor="#45e8c3" stopOpacity={0.01} /></linearGradient></defs>
                    <CartesianGrid
                      strokeDasharray="3 5"
                      stroke="rgba(255, 255, 255, 0.10)"
                    />
                    <XAxis
                      dataKey="label"
                      tick={{ fontSize: 12, fill: "rgba(238,245,241,0.72)" }}
                    />
                    <YAxis
                      tick={{ fontSize: 12, fill: "rgba(238,245,241,0.72)" }}
                      domain={["auto", "auto"]}
                    />
                    <Tooltip content={<ChartTooltip />} />
                    <Area
                      type="monotone"
                      dataKey="value"
                      stroke="var(--line-color)"
                      fill="url(#market-area)"
                      strokeWidth={2}
                      dot={false}
                      activeDot={{ r: 5 }}
                    />
                  </AreaChart>
                </ResponsiveContainer>}
              </div>
              {priceHistory.source && <p className="chart-source">{priceHistory.source} · USD{priceHistory.source === "Kraken" ? " · Prix sur Kraken" : ""}{priceHistory.stale ? ` · Données en cache du ${new Date(priceHistory.fetchedAt).toLocaleString("fr-FR")}` : ""}</p>}

              <details className="market-details">
                <summary>Statistiques & carnet d’ordres · {coin.category}</summary>
              <div className="metric-grid">
                <div>
                  <label>7 jours</label>
                  <strong className={coin.change7d >= 0 ? "up" : "down"}>
                    {formatPct(coin.change7d)}
                  </strong>
                </div>
                <div>
                  <label>Volume 24h</label>
                  <strong>
                    {formatCompact(coin.volume24h, {
                      style: "currency",
                      currency: "USD",
                    })}
                  </strong>
                </div>
                <div>
                  <label>Dominance</label>
                  <strong>{formatPct(coin.dominance)}</strong>
                </div>
                <div>
                  <label>Profil</label>
                  <strong>{coin.volatility}</strong>
                </div>
              </div>

              {hasOrderBookData && (
                <div className="orderbook">
                  <div>
                    <p className="eyebrow">Carnet achat</p>
                    <div className="orderbook-rows">
                      {heroOrderBook.bids.map((level, index) => (
                        <div key={`bid-${index}`} className="orderbook-row bid">
                          <span>{formatMoney(level.price)}</span>
                          <span>{level.size.toFixed(3)}</span>
                        </div>
                      ))}
                    </div>
                  </div>
                  <div>
                    <p className="eyebrow">Carnet vente</p>
                    <div className="orderbook-rows">
                      {heroOrderBook.asks.map((level, index) => (
                        <div key={`ask-${index}`} className="orderbook-row ask">
                          <span>{formatMoney(level.price)}</span>
                          <span>{level.size.toFixed(3)}</span>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              )}
              </details>
            </article>

          </section></div></Modal>;
}
