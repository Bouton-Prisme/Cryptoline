import { useEffect, useRef, useState } from "react";
import Icon from "./Icon";

export default function AssetSearch({ assets, onSelect }) {
  const [query, setQuery] = useState("");
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(0);
  const input = useRef(null);
  const matches = assets.filter(asset => `${asset.symbol} ${asset.name}`.toLowerCase().includes(query.toLowerCase())).slice(0, 8);
  useEffect(() => {
    const shortcut = event => {
      if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === "k") { event.preventDefault(); input.current?.focus(); }
    };
    window.addEventListener("keydown", shortcut);
    return () => window.removeEventListener("keydown", shortcut);
  }, []);
  function select(asset) { onSelect(asset.symbol); setQuery(""); setActive(0); setOpen(false); }
  return <div className="asset-search" onBlur={event => { if (!event.currentTarget.contains(event.relatedTarget)) setOpen(false); }}>
    <Icon name="search" />
    <input ref={input} role="combobox" aria-label="Rechercher un actif" aria-expanded={open} aria-controls="asset-results" aria-autocomplete="list" aria-activedescendant={open && matches[active] ? `asset-result-${active}` : undefined}
      placeholder="Rechercher un actif (BTC, ETH, XMR…)" value={query}
      onFocus={() => setOpen(true)} onChange={event => { setQuery(event.target.value); setActive(0); setOpen(true); }}
      onKeyDown={event => {
        if (event.key === "Escape") setOpen(false);
        if (event.key === "ArrowDown" || event.key === "ArrowUp") {
          event.preventDefault(); setOpen(true); setActive(index => Math.max(0, Math.min(matches.length - 1, index + (event.key === "ArrowDown" ? 1 : -1))));
        }
        if (event.key === "Enter" && open && matches[active]) { event.preventDefault(); select(matches[active]); }
      }} />
    <kbd>Ctrl K</kbd>
    {open && <div className="asset-results" id="asset-results" role="listbox" aria-label="Actifs">
      {matches.map((asset, index) => <button type="button" role="option" aria-selected={index === active} id={`asset-result-${index}`} key={asset.symbol} onMouseDown={event => event.preventDefault()} onClick={() => select(asset)}><strong>{asset.symbol}</strong><span>{asset.name}</span></button>)}
      {!matches.length && <p>Aucun actif trouvé.</p>}
    </div>}
  </div>;
}
