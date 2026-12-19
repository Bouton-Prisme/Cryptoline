import { BrowserRouter, Navigate, Route, Routes } from "react-router-dom";
import SidebarLayout from "./components/SidebarLayout";
import DashboardPage from "./pages/DashboardPage";
import PortfolioPage from "./pages/PortfolioPage";
import AccountsPage from "./pages/AccountsPage";
import GuidePage from "./pages/GuidePage";
import StrategiesPage from "./pages/StrategiesPage";
import RouteScroll from "./components/RouteScroll";
import { PortfolioDataProvider } from "./context/PortfolioDataContext";
import MarketPage from "./pages/MarketPage";
import AlertsPage from "./pages/AlertsPage";
import SettingsPage from "./pages/SettingsPage";
import HistoryPage from "./pages/HistoryPage";
import { WorkspaceActionsProvider } from "./context/WorkspaceActionsContext";
import { AppPreferencesProvider } from "./context/AppPreferencesContext";
import { AuthProvider } from "./context/AuthContext";

export default function App() {
  return (
    <AuthProvider>
      <AppPreferencesProvider>
        <PortfolioDataProvider>
        <BrowserRouter>
          <WorkspaceActionsProvider>
          <RouteScroll />
          <SidebarLayout>
            <Routes>
              <Route path="/" element={<DashboardPage />} />
              <Route path="/portefeuille" element={<PortfolioPage />} />
              <Route path="/marche" element={<MarketPage />} />
              <Route path="/alertes" element={<AlertsPage />} />
              <Route path="/parametres" element={<SettingsPage />} />
              <Route path="/historique" element={<HistoryPage />} />
              <Route path="/comptes" element={<AccountsPage />} />
              <Route path="/strategies" element={<StrategiesPage />} />
              <Route path="/mode-emploi" element={<GuidePage />} />
              <Route path="*" element={<Navigate to="/" replace />} />
            </Routes>
          </SidebarLayout>
          </WorkspaceActionsProvider>
        </BrowserRouter>
        </PortfolioDataProvider>
      </AppPreferencesProvider>
    </AuthProvider>
  );
}
