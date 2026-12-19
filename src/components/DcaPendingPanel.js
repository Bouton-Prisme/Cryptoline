import { getSubmittedTransaction, rememberTransaction } from "../lib/submittedTransactions";
import { useState } from "react";

export default function DcaPendingPanel({ authToken, walletAccount, sendSwapQuote, refreshWallet, orders = [], status, error, onRefresh }) {
  const [handledIds, setHandledIds] = useState([]);
  const [busy, setBusy] = useState(null);
  const [message, setMessage] = useState("");
  const visibleOrders = orders.filter(order => !handledIds.includes(order.id));

  async function processOrder(order, cancel = false) {
    setBusy(order.id);
    setMessage("");
    let txHash = getSubmittedTransaction(order.id);
    try {
      const headers = { "Content-Type": "application/json", Authorization: `Bearer ${authToken}` };
      if (!cancel && !txHash) {
        const response = await fetch(`/api/dca-executions/${encodeURIComponent(order.id)}/quote`, { method: "POST", headers });
        const quote = await response.json();
        if (!response.ok) throw new Error(quote.error || "Actualisation du devis impossible.");
        txHash = await sendSwapQuote(quote);
        rememberTransaction(order.id, txHash);
      }
      const response = await fetch(`/api/dca-executions/${encodeURIComponent(order.id)}`, {
        method: "PATCH", headers,
        body: JSON.stringify(cancel && !txHash ? { status: "cancelled" } : { status: "submitted", tx_hash: txHash }),
      });
      if (!response.ok) throw new Error("Enregistrement du statut impossible.");
      setHandledIds(current => [...current, order.id]);
      onRefresh();
      setMessage(cancel ? "Ordre annule. Le plan pourra proposer une nouvelle tentative." : `Transaction envoyee : ${txHash}`);
      if (!cancel) refreshWallet();
    } catch (error) {
      setMessage(txHash ? `Transaction envoyee : ${txHash}. Statut non synchronise ; ne la renvoie pas.` : error.message);
      if (txHash) onRefresh();
    } finally {
      setBusy(null);
    }
  }

  if (!authToken) return null;
  return <div className="dca-section">
    <h4>Ordres en attente de signature</h4>
    <button type="button" className="ghost" disabled={Boolean(busy) || status === "loading"} onClick={onRefresh}>Actualiser les ordres</button>
    {status === "loading" && <p role="status">Chargement des ordres…</p>}
    {error && <p className="error-text" role="status">{error.message}</p>}
    {status === "ready" && visibleOrders.length === 0 && <p className="helper-text">Aucun ordre en attente de signature.</p>}
    {visibleOrders.map(order => <div key={order.id} className="dca-summary">
      <strong>{order.metadata?.targetSymbol || order.metadata?.buyToken || "Achat"}</strong>
      <p className="helper-text">Wallet : {order.account}</p>
      <button type="button" className="primary-action"
        disabled={Boolean(busy) || (!getSubmittedTransaction(order.id) && (!walletAccount || walletAccount.toLowerCase() !== order.account.toLowerCase()))}
        onClick={() => processOrder(order)}>{busy === order.id ? "En cours..." : (getSubmittedTransaction(order.id) ? "Synchroniser la transaction envoyee" : "Actualiser et signer")}</button>
      <button type="button" className="ghost" disabled={Boolean(busy) || Boolean(getSubmittedTransaction(order.id))} onClick={() => processOrder(order, true)}>Annuler cet ordre</button>
    </div>)}
    {message && <p className="info-text" role="status">{message}</p>}
  </div>;
}
