import { Link } from "react-router-dom";
import { formatMoney, formatPct } from "../utils/formatters";
import Icon from "./Icon";

export default function PortfolioCard({ totalValue, allocation, holdings, onAdd, onSelect, onManage, detailsLink, title = "Mon portefeuille", filtered = false }) {
  const visibleAllocation = allocation.filter(item => Number(holdings[item.symbol]) > 0);
  return <article className="card portfolio-panel" id="portfolio">
    <div className="section-head">
      <div><h2>{title}</h2><p className="portfolio-caption">{visibleAllocation.length} actif(s){filtered ? " affiché(s)" : ""} · {totalValue === null ? "Valorisation incomplète" : formatMoney(totalValue)}</p></div>
      <button type="button" className="outline-action" onClick={onAdd}><Icon name="plus" size={16} /> Ajouter un actif</button>
    </div>
    {!!visibleAllocation.length && <div className="portfolio-table-scroll" tabIndex={0} role="region" aria-label="Actifs du portefeuille">
      <table className="portfolio-table">
        <thead><tr><th scope="col">Actif</th><th scope="col">Quantité</th><th scope="col">Prix</th><th scope="col">Valeur</th><th scope="col">Allocation</th><th scope="col">Var. (24 h)</th>{onManage && <th scope="col">Gestion</th>}</tr></thead>
        <tbody>{visibleAllocation.map(item => <tr key={item.symbol}>
          <td><button type="button" className="asset-name" onClick={() => onSelect(item.symbol)}><span className={`coin-avatar coin-${item.symbol.toLowerCase()}`}>{item.symbol === "BTC" ? "₿" : item.symbol.slice(0, 1)}</span><strong>{item.symbol}</strong><span>{item.name}</span></button></td>
          <td>{Number(holdings[item.symbol] || 0).toLocaleString("fr-FR", { maximumFractionDigits: 8 })}</td>
          <td>{item.price === null ? "Indisponible" : formatMoney(item.price)}</td><td>{item.value === null ? "—" : formatMoney(item.value)}</td>
          <td>{item.pct === null ? "—" : <div className="allocation-cell"><span>{item.pct.toLocaleString("fr-FR", { maximumFractionDigits: 1 })} %</span><div className="allocation-track"><div style={{ width: `${Math.min(100, item.pct)}%` }} /></div></div>}</td>
          <td className={Number.isFinite(item.change24h) ? item.change24h >= 0 ? "up" : "down" : ""}>{Number.isFinite(item.change24h) ? formatPct(item.change24h) : "—"}</td>
          {onManage && <td><button type="button" className="text-action" onClick={() => onManage(item.symbol)} aria-label={`Gérer ${item.symbol}`}>Gérer <Icon name="arrow" size={13} /></button></td>}
        </tr>)}</tbody>
      </table>
    </div>}
    {!visibleAllocation.length && <div className="portfolio-empty"><Icon name="wallet" size={28} /><strong>{filtered ? "Aucune correspondance" : "Votre portefeuille commence ici"}</strong><p>{filtered ? "Essaie un autre nom ou symbole." : "Connecte un compte ou ajoute tes positions pour retrouver tes actifs."}</p></div>}
    {detailsLink && <Link className="text-action portfolio-more" to="/portefeuille">Voir tout le portefeuille <Icon name="arrow" size={14} /></Link>}
  </article>;
}
