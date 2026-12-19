import { NavLink } from "react-router-dom";
import { useState } from "react";
import Icon from "./Icon";

const NAV_LINKS = [
  { icon: "home", label: "Dashboard", path: "/" },
  { icon: "wallet", label: "Portefeuille", path: "/portefeuille" },
  { icon: "chart", label: "Marché", path: "/marche" },
  { icon: "calendar", label: "Stratégies", path: "/strategies" },
  { icon: "bell", label: "Alertes", path: "/alertes" },
  { icon: "history", label: "Historique", path: "/historique" },
  { icon: "wallet", label: "Comptes", path: "/comptes" },
  { icon: "settings", label: "Paramètres", path: "/parametres" },
  { icon: "help", label: "Mode d'emploi", path: "/mode-emploi" },
];

export default function SidebarLayout({ children }) {
  const [isCollapsed, setIsCollapsed] = useState(false);

  return (
    <div className="app">
      <div className="bg-layer" />
      <div className={`app-shell ${isCollapsed ? "sidebar-collapsed" : ""}`}>
        <aside className="sidebar">
          <div className="sidebar-brand">
            <img src="/cryptolinelogo.png" alt="CryptoLine" />
            <button
              type="button"
              className="sidebar-toggle"
              onClick={() => setIsCollapsed((value) => !value)}
              aria-label={isCollapsed ? "Déplier la navigation" : "Replier la navigation"}
            >
              <Icon name="chevron" size={15} style={{ transform: isCollapsed ? undefined : "rotate(180deg)" }} />
            </button>
          </div>
          <nav className="sidebar-nav" aria-label="Navigation principale">
            {NAV_LINKS.map((link) => (
              <NavLink
                key={link.path}
                to={link.path}
                aria-label={link.label}
                title={isCollapsed ? link.label : undefined}
                end={link.path === "/"}
                className={({ isActive }) => (isActive ? "nav-link active" : "nav-link")}
              >
                <span className="nav-icon"><Icon name={link.icon} /></span>
                <span className="nav-label">{link.label}</span>
              </NavLink>
            ))}
          </nav>
          <div className="sidebar-footer"><span className="sidebar-status-dot" /> Votre espace crypto</div>
        </aside>

        <div className="app-content">
          <main className="shell">{children}</main>
        </div>
      </div>
    </div>
  );
}
