import { useState } from "react";
import { Link } from "react-router-dom";
import usePublicResource from "../hooks/usePublicResource";

const TAGS = [["all", "Tous"], ["macro", "Macro"], ["regulation", "Régulation"], ["defi", "DeFi"]];
export default function NewsPanel({ compact = false }) {
  const [tag, setTag] = useState("all");
  const limit = compact ? 2 : 20;
  const { data, error, status, refresh } = usePublicResource(`/api/research-feed?tag=${tag}&limit=${limit}`);
  const items = Array.isArray(data?.items) ? data.items.slice(0, limit) : [];
  return <article className="card news-panel" id="market-news"><div className="section-head"><h2>News & tendances</h2>{compact && <Link className="text-action" to="/marche#market-news">Voir plus →</Link>}</div>
    {!compact && <div className="news-tags" aria-label="Catégories d’actualités">{TAGS.map(([key, label]) => <button key={key} type="button" className={`tag-pill ${tag === key ? "active" : ""}`} aria-pressed={tag === key} onClick={() => setTag(key)}>{label}</button>)}</div>}
    {status === "loading" && <p role="status">Chargement des actualités…</p>}
    {error && <p className="error-text" role="status">{error.message} <button className="ghost" type="button" onClick={refresh}>Réessayer</button></p>}
    <div className="news-feed">{items.map(item => {
      const safeUrl = /^https?:\/\//i.test(item.url || "") ? item.url : undefined;
      return <a key={item.id} className="news-item" href={safeUrl} target="_blank" rel="noopener noreferrer"><div className="news-item-body"><strong>{item.title}</strong>{!compact && <p>{item.summary}</p>}</div><div className="news-item-meta"><span>{item.source}</span><span>{item.time}</span><span>{TAGS.find(([key]) => key === item.tag)?.[1] || item.tag}</span></div></a>;
    })}</div>
    {status === "ready" && !items.length && <p>Aucune publication disponible pour cette catégorie.</p>}
    {!!data?.errors?.length && <p className="helper-text">Certaines sources d’actualité sont indisponibles.</p>}
  </article>;
}
