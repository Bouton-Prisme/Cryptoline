import { useEffect, useRef } from "react";
import { createPortal } from "react-dom";

export default function Modal({ title, onClose, children, dismissible = true, closeLabel = "Fermer le panneau" }) {
  const panel = useRef(null);
  const close = useRef(onClose);
  close.current = onClose;
  const allowed = useRef(dismissible);
  allowed.current = dismissible;
  useEffect(() => {
    const previousFocus = document.activeElement;
    const previousOverflow = document.body.style.overflow;
    const root = document.getElementById("root");
    const wasInert = root?.hasAttribute("inert");
    root?.setAttribute("inert", "");
    document.body.style.overflow = "hidden";
    panel.current.querySelector("button")?.focus();
    const onKey = event => {
      if (event.key === "Escape" && allowed.current) { event.preventDefault(); close.current(); }
      if (event.key !== "Tab") return;
      const items = [...panel.current.querySelectorAll('button:not(:disabled), a[href], select:not(:disabled), input:not(:disabled), summary, [tabindex="0"]')]
        .filter(item => !item.closest("details:not([open])") || item.tagName === "SUMMARY");
      const first = items[0], last = items[items.length - 1];
      if (event.shiftKey && (document.activeElement === first || !panel.current.contains(document.activeElement))) {
        event.preventDefault(); last?.focus();
      } else if (!event.shiftKey && (document.activeElement === last || !panel.current.contains(document.activeElement))) {
        event.preventDefault(); first?.focus();
      }
    };
    document.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = previousOverflow;
      if (!wasInert) root?.removeAttribute("inert");
      document.removeEventListener("keydown", onKey);
      if (previousFocus?.isConnected) previousFocus.focus();
    };
  }, []);
  return createPortal(<div className="modal-backdrop workspace-backdrop" onClick={event => { if (dismissible && event.target === event.currentTarget) onClose(); }}>
    <section ref={panel} className="asset-dialog" role="dialog" aria-modal="true" aria-labelledby="asset-dialog-title">
      <header className="dialog-header"><h2 id="asset-dialog-title">{title}</h2><button type="button" className="ghost" onClick={onClose} disabled={!dismissible} aria-label={closeLabel}>Fermer ×</button></header>
      {children}
    </section>
  </div>, document.body);
}
