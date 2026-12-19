import { useMemo, useState } from "react";
import { useAuth } from "../context/AuthContext";
import { useAppPreferences } from "../context/AppPreferencesContext";
import { usePortfolioData } from "../context/PortfolioDataContext";
import { MARKET_UNIVERSE } from "../hooks/useMarketData";
import { formatMoney } from "../utils/formatters";

export default function WalletBalancesPanel({ onSaved }) {
  const { session, user } = useAuth();
  const userId = user?.id || null;
  const authToken = session?.access_token || null;
  const { holdings, setHoldings } = useAppPreferences();
  const { wallet, custody, selectionUniverse, market: { coinsMap } } = usePortfolioData();
  const [walletSaveStatus, setWalletSaveStatus] = useState("idle");
  const [walletSaveMessage, setWalletSaveMessage] = useState(null);
  const {
    connectors: walletConnectors,
    connectorId: walletConnectorId,
    status: walletStatus,
    account: walletAccount,
    network: walletNetwork,
    chainId: walletChainId,
    balances: walletBalances,
    error: walletError,
    connect: connectWallet,
    disconnect: disconnectWallet,
    refresh: refreshWallet,
  } = wallet;
  const {
    positions: custodianPositions,
    holdingsMap: custodianHoldingsMap,
    status: custodyStatus,
    error: custodyError,
    lastUpdated: custodyLastUpdated,
    refresh: refreshCustody,
  } = custody;
  const custodyPositionMap = useMemo(() => {
    return custodianPositions.reduce((acc, position) => {
      acc[position.symbol] = position;
      return acc;
    }, {});
  }, [custodianPositions]);

  const walletHoldingsList = useMemo(() => {
    return selectionUniverse.map((item) => {
      const walletAmount = walletBalances[item.symbol] ?? 0;
      const custodyAmount = holdings[item.symbol] ?? 0;
      const livePrice = coinsMap[item.symbol]?.price ?? 0;
      const totalValue = livePrice * custodyAmount;
      return {
        symbol: item.symbol,
        walletAmount,
        custodyAmount,
        totalValue,
        price: livePrice,
        provider: custodyPositionMap[item.symbol]?.provider || "Custodian",
      };
    });
  }, [
    selectionUniverse,
    walletBalances,
    holdings,
    coinsMap,
    custodyPositionMap,
  ]);

  async function saveConnectedWalletToHub() {
    if (!walletAccount || !userId) return;
    setWalletSaveStatus("saving");
    setWalletSaveMessage(null);
    try {
      const providerLabel =
        walletConnectors.find((connector) => connector.id === walletConnectorId)?.label ||
        walletConnectorId ||
        "wallet";
      const response = await fetch("/api/wallets", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          ...(authToken ? { Authorization: `Bearer ${authToken}` } : {}),
        },
        body: JSON.stringify({
          user_id: userId,
          name: `${providerLabel} ${walletNetwork || "EVM"}`,
          wallet_type: "self-custody",
          provider: walletConnectorId || "walletconnect",
          address: walletAccount,
          network: String(walletNetwork || "ethereum").toLowerCase(),
          chain_family: "evm",
          connection_status: "connected",
          metadata: {
            source: "accounts-connected-wallet",
            chainId: walletChainId,
          },
        }),
      });
      if (!response.ok) {
        const payload = await response.json().catch(() => ({}));
        throw new Error(payload?.error || `Wallet API ${response.status}`);
      }
      onSaved?.();
      setWalletSaveMessage("Wallet enregistre dans le hub.");
      setWalletSaveStatus("ready");
    } catch (err) {
      setWalletSaveMessage(err instanceof Error ? err.message : "Enregistrement impossible.");
      setWalletSaveStatus("error");
    }
  }

  function handleSyncHoldingFromWallet(symbol) {
    if (!walletBalances || walletBalances[symbol] === undefined) return;
    updateHolding(symbol, walletBalances[symbol]);
  }

  function handleSyncHoldingFromCustody(symbol) {
    if (!custodianHoldingsMap || custodianHoldingsMap[symbol] === undefined)
      return;
    updateHolding(symbol, custodianHoldingsMap[symbol]);
  }

  function handleBulkSync(source = "custody") {
    if (source === "wallet" && walletBalances) {
      Object.entries(walletBalances).forEach(([symbol, value]) => {
        if (MARKET_UNIVERSE[symbol]) {
          updateHolding(symbol, value);
        }
      });
      return;
    }
    if (source === "custody" && custodianHoldingsMap) {
      Object.entries(custodianHoldingsMap).forEach(([symbol, value]) => {
        updateHolding(symbol, value);
      });
    }
  }

  function updateHolding(rawSymbol, nextValue) {
    const symbol = rawSymbol.toUpperCase();
    setHoldings((prev) => ({
      ...prev,
      [symbol]: Number(nextValue) || 0,
    }));
  }

  return (
            <section className="card execution-panel workspace-panel" id="wallet-panel" aria-label="Wallets et soldes">
              <div className="execution-head">
                <div>
                  <p className="eyebrow">Wallet / Custodian</p>
                  <h3>Connexion et synchronisation</h3>
                </div>
                <div className="wallet-badges">
                  <span
                    className={`badge ${
                      walletStatus === "connected"
                        ? "badge-success"
                        : walletStatus === "error"
                          ? "badge-danger"
                          : "badge-muted"
                    }`}
                  >
                    Wallet: {walletStatus}
                  </span>
                  <span
                    className={`badge ${
                      custodyStatus === "ready"
                        ? "badge-success"
                        : custodyStatus === "error"
                          ? "badge-danger"
                          : "badge-muted"
                    }`}
                  >
                    Custodian: {custodyStatus}
                  </span>
                </div>
              </div>

              <div className="wallet-primary-row">
                <div>
                  <small>Compte actif</small>
                  <strong>{walletAccount || "Non connecte"}</strong>
                  <p>{walletNetwork || "Reseau non detecte"}</p>
                </div>
                {walletStatus === "connected" ? (
                  <div className="wallet-actions">
                    <button
                      type="button"
                      className="ghost"
                      onClick={saveConnectedWalletToHub}
                      disabled={!userId || walletSaveStatus === "saving"}
                    >
                      {walletSaveStatus === "saving" ? "Enregistrement..." : "Enregistrer ce wallet"}
                    </button>
                    <button
                      type="button"
                      className="primary-action"
                      onClick={() => {
                        refreshWallet();
                        refreshCustody();
                      }}
                      disabled={
                        custodyStatus === "loading" ||
                        custodyStatus === "refreshing"
                      }
                    >
                      Synchroniser
                    </button>
                  </div>
                ) : (
                  <button
                    type="button"
                    className="primary-action"
                    onClick={() => connectWallet(walletConnectors[0]?.id)}
                    disabled={!walletConnectors[0] || walletStatus === "connecting"}
                  >
                    Connecter un wallet
                  </button>
                )}
              </div>
              {walletError && (
                <p className="error-text">Wallet: {walletError.message}</p>
              )}
              {custodyError && (
                <p className="error-text">Custodian: {custodyError.message}</p>
              )}
              {custodyLastUpdated && (
                <p className="helper-text small">
                  Derniere synchro custodian:{" "}
                  {custodyLastUpdated.toLocaleString("fr-FR", {
                    hour: "2-digit",
                    minute: "2-digit",
                    day: "2-digit",
                    month: "short",
                  })}
                </p>
              )}
              {walletSaveMessage && (
                <p className={walletSaveStatus === "error" ? "error-text" : "info-text"}>
                  {walletSaveMessage}
                </p>
              )}

              <details className="technical-details">
                <summary>Connecteurs disponibles</summary>
                <div className="connector-grid compact">
                  {walletConnectors.map((connector) => (
                    <button
                      key={connector.id}
                      type="button"
                      className={`connector-card ${
                        walletConnectorId === connector.id ? "active" : ""
                      }`}
                      onClick={() => connectWallet(connector.id)}
                      disabled={
                        walletStatus === "connecting" &&
                        walletConnectorId === connector.id
                      }
                    >
                      <strong>{connector.label}</strong>
                      <p>{connector.description}</p>
                    </button>
                  ))}
                  {walletStatus === "connected" && (
                    <button
                      type="button"
                      className="connector-card ghost"
                      onClick={disconnectWallet}
                    >
                      Deconnecter
                    </button>
                  )}
                </div>
              </details>

              <div className="wallet-holdings-grid">
                <div className="wallet-row wallet-row-head">
                  <span>Actif</span>
                  <span>Wallet</span>
                  <span>Custodian</span>
                  <span>Valeur</span>
                  <span>Actions</span>
                </div>
                {walletHoldingsList.map((item) => (
                  <div key={item.symbol} className="wallet-row">
                    <strong>{item.symbol}</strong>
                    <span>
                      {(item.walletAmount || 0).toLocaleString("fr-FR", {
                        maximumFractionDigits: 4,
                      })}
                    </span>
                    <span>
                      {(item.custodyAmount || 0).toLocaleString("fr-FR", {
                        maximumFractionDigits: 4,
                      })}
                    </span>
                    <span>{formatMoney(item.totalValue || 0)}</span>
                    <div className="row-actions">
                      <select
                        className="action-menu"
                        defaultValue=""
                        onChange={(event) => {
                          if (event.target.value === "wallet") {
                            handleSyncHoldingFromWallet(item.symbol);
                          }
                          if (event.target.value === "custody") {
                            handleSyncHoldingFromCustody(item.symbol);
                          }
                          event.target.value = "";
                        }}
                      >
                        <option value="">Action</option>
                        <option value="wallet">Depuis wallet</option>
                        <option value="custody">Depuis custodian</option>
                      </select>
                    </div>
                  </div>
                ))}
              </div>

              <div className="wallet-sync-actions">
                <button
                  type="button"
                  className="ghost"
                  onClick={() => {
                    handleBulkSync("custody");
                    handleBulkSync("wallet");
                  }}
                  disabled={!custodianHoldingsMap && !walletBalances}
                >
                  Importer tous les soldes disponibles
                </button>
              </div>
            </section>


  );
}
