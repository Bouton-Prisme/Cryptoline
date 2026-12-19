import { useState } from "react";
import { useAppPreferences } from "../context/AppPreferencesContext";
import { usePortfolioData } from "../context/PortfolioDataContext";

const NETWORK_OPTIONS = [
  { value: "ethereum", label: "Ethereum" },
  { value: "polygon", label: "Polygon" },
  { value: "arbitrum", label: "Arbitrum" },
  { value: "base", label: "Base" },
  { value: "solana", label: "Solana" },
  { value: "bitcoin", label: "Bitcoin" },
  { value: "cosmos", label: "Cosmos" },
  { value: "tron", label: "Tron" },
];

const RISK_OPTIONS = [
  { value: "conservative", label: "Prudent" },
  { value: "balanced", label: "Equilibre" },
  { value: "aggressive", label: "Dynamique" },
];

const DEFAULT_ACCOUNT_SETTINGS = {
  profileName: "",
  email: "",
  pushEnabled: false,
  defaultWalletAddress: "",
  defaultNetwork: "ethereum",
  custodyProvider: "",
  custodyAccountId: "",
  custodyEndpoint: "",
  alertsEndpoint: "",
  supabaseUrl: "",
  supabaseAlertsTable: "alerts",
  dcaStable: "USDC",
  dcaExecutionEndpoint: "",
  dcaScheduleEndpoint: "",
  riskProfile: "balanced",
};
function Field({ label, helper, children }) {
  return <label className="account-field"><span>{label}</span>{children}{helper && <small>{helper}</small>}</label>;
}
export default function SettingsPage() {
  const { accountSettings, updateAccountSettings, setAccountSettings } = useAppPreferences();
  const { wallet } = usePortfolioData();
  const importCurrentWallet = () => {
    const address = wallet.account || window.ethereum?.selectedAddress;
    if (address) updateAccountSettings({ defaultWalletAddress: address });
  };
  const [confirmReset, setConfirmReset] = useState(false);
  const updateField = key => event => updateAccountSettings({ [key]: event.target.type === "checkbox" ? event.target.checked : event.target.value });
  return <div className="settings-page accounts-page">
    <header className="workspace-header"><div><h1>Paramètres</h1><p>Préférences enregistrées automatiquement sur cet appareil.</p></div></header>
    <section className="accounts-grid">
        <article className="card account-settings-card">
          <div className="account-card-head">
            <div>
              <p className="eyebrow">Profil</p>
              <h3>Contact et preferences</h3>
            </div>
            <span className="badge badge-muted">
              {accountSettings.riskProfile || "balanced"}
            </span>
          </div>

          <div className="account-form-grid">
            <Field label="Nom du profil">
              <input
                value={accountSettings.profileName}
                onChange={updateField("profileName")}
                placeholder="Compte principal"
              />
            </Field>
            <Field
              label="Email alertes"
              helper="Utilise uniquement si le canal email est active cote backend."
            >
              <input
                type="email"
                value={accountSettings.email}
                onChange={updateField("email")}
                placeholder="trader@example.com"
              />
            </Field>
            <Field label="Profil de risque">
              <select
                value={accountSettings.riskProfile}
                onChange={updateField("riskProfile")}
              >
                {RISK_OPTIONS.map((option) => (
                  <option key={option.value} value={option.value}>
                    {option.label}
                  </option>
                ))}
              </select>
            </Field>
            <label className="account-toggle">
              <input
                type="checkbox"
                checked={accountSettings.pushEnabled}
                onChange={updateField("pushEnabled")}
              />
              <span>
                <strong>Notifications push</strong>
                <small>Prepare le dashboard pour enregistrer un device/token push.</small>
              </span>
            </label>
          </div>
        </article>
        <article className="card account-settings-card">
          <div className="account-card-head">
            <div>
              <p className="eyebrow">Wallet</p>
              <h3>Adresse et reseau par defaut</h3>
            </div>
            <button type="button" className="ghost" onClick={importCurrentWallet} disabled={!wallet.account && !window.ethereum?.selectedAddress}>
              Importer wallet navigateur
            </button>
          </div>

          <div className="account-form-grid">
            <Field
              label="Adresse wallet publique"
              helper="Adresse publique uniquement. Ne jamais saisir de seed phrase ou cle privee."
            >
              <input
                value={accountSettings.defaultWalletAddress}
                onChange={updateField("defaultWalletAddress")}
                placeholder="0x..."
              />
            </Field>
            <Field label="Reseau par defaut">
              <select
                value={accountSettings.defaultNetwork}
                onChange={updateField("defaultNetwork")}
              >
                {NETWORK_OPTIONS.map((option) => (
                  <option key={option.value} value={option.value}>
                    {option.label}
                  </option>
                ))}
              </select>
            </Field>
          </div>
        </article>
        <article className="card account-settings-card">
          <div className="account-card-head">
            <div>
              <p className="eyebrow">Alertes</p>
              <h3>API et stockage</h3>
            </div>
          </div>

          <div className="account-form-grid">
            <Field label="Endpoint alertes">
              <input
                value={accountSettings.alertsEndpoint}
                onChange={updateField("alertsEndpoint")}
                placeholder="/api/alerts"
              />
            </Field>
            <Field label="Supabase URL">
              <input
                value={accountSettings.supabaseUrl}
                onChange={updateField("supabaseUrl")}
                placeholder="https://project.supabase.co"
              />
            </Field>
            <Field label="Table Supabase">
              <input
                value={accountSettings.supabaseAlertsTable}
                onChange={updateField("supabaseAlertsTable")}
                placeholder="alerts"
              />
            </Field>
          </div>
        </article>
        <article className="card account-settings-card account-settings-card-wide">
          <div className="account-card-head">
            <div>
              <p className="eyebrow">DCA</p>
              <h3>Execution et planification</h3>
            </div>
          </div>

          <div className="account-form-grid three-columns">
            <Field label="Stable de base">
              <input
                value={accountSettings.dcaStable}
                onChange={updateField("dcaStable")}
                placeholder="USDC"
              />
            </Field>
            <Field label="Endpoint execution">
              <input
                value={accountSettings.dcaExecutionEndpoint}
                onChange={updateField("dcaExecutionEndpoint")}
                placeholder="/api/execute-dca"
              />
            </Field>
            <Field label="Endpoint planning">
              <input
                value={accountSettings.dcaScheduleEndpoint}
                onChange={updateField("dcaScheduleEndpoint")}
                placeholder="/api/dca-plans"
              />
            </Field>
          </div>
        </article>
    </section>
    <section className="settings-reset card"><h2>Réinitialiser les préférences</h2><p>Les positions, favoris et relevés de valeur seront conservés.</p>{!confirmReset ? <button type="button" className="ghost" onClick={() => setConfirmReset(true)}>Réinitialiser les préférences</button> : <><p>Remettre les préférences et les adresses de services à leurs valeurs par défaut ?</p><button type="button" onClick={() => { setAccountSettings(DEFAULT_ACCOUNT_SETTINGS); setConfirmReset(false); }}>Confirmer la réinitialisation</button><button className="ghost" type="button" onClick={() => setConfirmReset(false)}>Annuler</button></>}</section>
  </div>;
}
