import { Link } from "react-router-dom";
import { usePortfolioData } from "../context/PortfolioDataContext";
import PortfolioHistoryChart from "../components/PortfolioHistoryChart";
import { formatMoney } from "../utils/formatters";

export default function HistoryPage() {
  const { history } = usePortfolioData();
  const points = [...history.points].reverse().slice(0, 100);
  return <div className="history-page dashboard-page"><header className="workspace-header"><div><h1>Historique</h1><p>Les valeurs du portefeuille enregistrées sur cet appareil.</p></div></header><PortfolioHistoryChart />
    <section className="card"><h2>Derniers relevés</h2><p className="helper-text">Les 100 relevés les plus récents sont affichés. Ce suivi de valorisation ne constitue pas un journal de transactions.</p>{!points.length ? <p>Aucun relevé enregistré pour le moment.</p> : <div className="portfolio-table-scroll"><table className="portfolio-table"><thead><tr><th>Date et heure</th><th>Valeur du portefeuille</th></tr></thead><tbody>{points.map(point => <tr key={point.ts}><td>{new Date(point.ts).toLocaleString("fr-FR")}</td><td>{formatMoney(point.value)}</td></tr>)}</tbody></table></div>}</section>
    <p><Link className="text-action" to="/alertes#alert-events">Déclenchements d’alertes →</Link> · <Link className="text-action" to="/strategies#pending-orders">Ordres à signer →</Link></p>
  </div>;
}
