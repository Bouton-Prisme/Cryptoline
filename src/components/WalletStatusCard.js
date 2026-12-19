import { Link } from "react-router-dom";
import { usePortfolioData } from "../context/PortfolioDataContext";
import Icon from "./Icon";

export default function WalletStatusCard() {
  const { wallet, custody } = usePortfolioData();
  const connected = wallet.status === "connected";
  return <article className="card wallet-status-card">
    <div className="section-head"><h3>Connexion wallet</h3><Icon name="wallet" size={18} /></div>
    <p className={connected ? "up" : "helper-text"}>
      {connected ? `Connecté · ${wallet.network || "Réseau en cours"}`
        : wallet.status === "connecting" ? "Connexion en cours…"
          : wallet.status === "error" ? "Connexion à vérifier" : "Aucun wallet connecté"}
    </p>
    {connected && <small title={wallet.account}>{wallet.account?.slice(0, 6)}…{wallet.account?.slice(-4)}</small>}
    {custody.status === "error" && <p className="error-text">Synchronisation des soldes à vérifier.</p>}
    <Link className="text-action" to="/comptes#wallet-panel">{connected ? "Gérer mes connexions" : "Connecter un wallet"} <Icon name="arrow" size={14} /></Link>
  </article>;
}
