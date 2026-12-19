import { useState } from "react";
import { Link } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { usePortfolioData } from "../context/PortfolioDataContext";

export const ALERT_CONDITIONS = [
  { key: "price", label: "Prix", unit: "USD", min: 0 },
  { key: "drawdown", label: "Baisse depuis le dernier sommet", unit: "%", min: 0.1 },
  { key: "volume", label: "Volume sur 24 h", unit: "USD", min: 0 },
  { key: "funding", label: "Taux de financement", unit: "%", min: -5 },
];
export function describeCondition(condition) {
  const definition = ALERT_CONDITIONS.find(item => item.key === condition.type);
  return `${definition?.label || condition.type} ${condition.operator === "lte" ? "≤" : "≥"} ${Number(condition.value).toLocaleString("fr-FR")} ${definition?.unit || condition.unit || ""}`;
}
export default function AlertEditor({ initialSymbol, copy, onSave, onDone, onBusy }) {
  const { user, session } = useAuth();
  const { selectionUniverse, market } = usePortfolioData();
  const [symbol, setSymbol] = useState(copy?.symbol || initialSymbol || "BTC");
  const [label, setLabel] = useState(copy ? `${copy.label || copy.symbol} (copie)` : "");
  const [note, setNote] = useState(copy?.note || "");
  const [channel, setChannel] = useState(copy?.channel || "push");
  const [conditions, setConditions] = useState(() => Object.fromEntries(ALERT_CONDITIONS.map(item => {
    const existing = copy?.conditions?.find(condition => condition.type === item.key);
    return [item.key, existing ? { enabled: true, value: existing.value, operator: existing.operator || "gte" }
      : { enabled: !copy && item.key === "price", value: item.key === "price" ? market.coinsMap[initialSymbol]?.price || "" : "", operator: "gte" }];
  })));
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const active = ALERT_CONDITIONS.filter(item => conditions[item.key].enabled);
  const valid = active.length > 0 && active.every(item => conditions[item.key].value !== "" && Number.isFinite(Number(conditions[item.key].value)) && Number(conditions[item.key].value) >= item.min);
  const update = (key, patch) => setConditions(current => ({ ...current, [key]: { ...current[key], ...patch } }));
  async function submit(event) {
    event.preventDefault();
    if (!valid || busy || !session || !user) return;
    setBusy(true); onBusy(true); setError("");
    let saved = false;
    try {
      await onSave({ symbol, label: label.trim() || `${symbol} multi-signal`, note, channel, status: "active", user_id: user.id,
        conditions: active.map(item => ({ type: item.key, operator: conditions[item.key].operator, value: Number(conditions[item.key].value), unit: item.unit })) });
      saved = true;
    } catch (err) { setError(err.message || "Création impossible. Réessaie."); }
    finally { setBusy(false); onBusy(false); }
    if (saved) onDone();
  }
  return <form onSubmit={submit} className="alert-editor">
    {!session && <p><Link to="/comptes" onClick={onDone}>Connecte ton compte</Link> pour enregistrer une alerte.</p>}
    {copy && <p className="helper-text">La copie crée une nouvelle règle. L’alerte d’origine reste inchangée ; tu pourras la supprimer depuis Alertes.</p>}
    <fieldset disabled={busy}>
      <label>Actif surveillé<select value={symbol} onChange={event => setSymbol(event.target.value)}>{selectionUniverse.map(item => <option key={item.symbol} value={item.symbol}>{item.name} ({item.symbol})</option>)}</select></label>
      <p>Choisis une ou plusieurs conditions.</p>
      {ALERT_CONDITIONS.map(item => <div className="editor-condition" key={item.key}>
        <label className="condition-choice"><input type="checkbox" checked={conditions[item.key].enabled} onChange={event => update(item.key, { enabled: event.target.checked })} />{item.label}</label>
        {conditions[item.key].enabled && <div className="condition-inputs"><select aria-label={`Comparaison : ${item.label}`} value={conditions[item.key].operator} onChange={event => update(item.key, { operator: event.target.value })}><option value="gte">Supérieur ou égal</option><option value="lte">Inférieur ou égal</option></select><label>Seuil ({item.unit})<input type="number" min={item.min} step="any" required value={conditions[item.key].value} onChange={event => update(item.key, { value: event.target.value })} /></label></div>}
      </div>)}
      <label>Nom (facultatif)<input value={label} onChange={event => setLabel(event.target.value)} /></label>
      <label>Note (facultatif)<textarea value={note} onChange={event => setNote(event.target.value)} /></label>
      <label>Canal<select value={channel} onChange={event => setChannel(event.target.value)}><option value="push">Push / notifications</option><option value="email">Email</option></select></label>
      <p className="helper-text">La réception externe dépend des canaux configurés. Les déclenchements sont consultables dans Alertes.</p>
      <button className="primary-action" disabled={!valid || !session || busy} type="submit">{busy ? "Enregistrement…" : "Créer l’alerte"}</button>
    </fieldset>
    {error && <p role="alert" className="error-text">{error}</p>}
  </form>;
}
