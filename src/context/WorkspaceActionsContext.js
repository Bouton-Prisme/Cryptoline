import { createContext, useCallback, useContext, useState } from "react";
import { useAuth } from "./AuthContext";
import { useAppPreferences } from "./AppPreferencesContext";
import useAlerts from "../hooks/useAlerts";
import Modal from "../components/Modal";
import AlertEditor from "../components/AlertEditor";
import DcaWorkspace from "../components/DcaWorkspace";

const Context = createContext(null);
export function WorkspaceActionsProvider({ children }) {
  const { user, session } = useAuth();
  const { accountSettings, selected } = useAppPreferences();
  const alerts = useAlerts({ endpoint: accountSettings.alertsEndpoint || undefined, userId: user?.id, authToken: session?.access_token });
  const [panel, setPanel] = useState(null);
  const [busy, setBusy] = useState(false);
  const openBuy = useCallback(symbol => setPanel({ type: "buy", symbol }), []);
  const openAlert = useCallback((symbol, copy = null) => setPanel({ type: "alert", symbol, copy }), []);
  const close = () => { if (!busy) setPanel(null); };
  return <Context.Provider value={{ alerts, openBuy, openAlert }}>
    {children}
    {panel && <Modal title={panel.type === "buy" ? "Achat ponctuel" : panel.copy ? "Créer une copie de l’alerte" : "Créer une alerte"} onClose={close} dismissible={!busy}>
      {panel.type === "buy" ? <DcaWorkspace mode="purchase" initialSymbol={panel.symbol || selected} onBusy={setBusy} onNavigate={() => setPanel(null)} />
        : <AlertEditor initialSymbol={panel.symbol || selected} copy={panel.copy} onBusy={setBusy} onSave={alerts.createAlert} onDone={() => setPanel(null)} />}
    </Modal>}
  </Context.Provider>;
}
export const useWorkspaceActions = () => useContext(Context);
