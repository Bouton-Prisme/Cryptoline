import { createContext, useContext, useEffect, useMemo, useState } from "react";
import useMarketData, { MARKET_UNIVERSE } from "../hooks/useMarketData";
import useWalletBridge from "../hooks/useWalletBridge";
import useCustodianHoldings from "../hooks/useCustodianHoldings";
import { useAuth } from "./AuthContext";
import { useAppPreferences } from "./AppPreferencesContext";
import { summarizePortfolio } from "../utils/portfolioHistory";
import usePortfolioHistory from "../hooks/usePortfolioHistory";

const PortfolioDataContext = createContext(null);
const SYMBOLS = Object.keys(MARKET_UNIVERSE);

export function PortfolioDataProvider({ children }) {
  const { user, session, status: authStatus } = useAuth();
  const { accountSettings, holdings, setHoldings } = useAppPreferences();
  const wallet = useWalletBridge({ symbols: SYMBOLS });
  const market = useMarketData({ symbols: SYMBOLS });
  const custodyAccount = wallet.account || accountSettings.defaultWalletAddress || accountSettings.custodyAccountId || "";
  const custody = useCustodianHoldings({
    account: custodyAccount,
    symbols: SYMBOLS,
    endpoint: accountSettings.custodyEndpoint || undefined,
    userId: user?.id || null,
    authToken: session?.access_token || null,
  });
  useEffect(() => {
    if (custody.holdingsMap) setHoldings(current => ({ ...current, ...custody.holdingsMap }));
  }, [custody.holdingsMap, setHoldings]);
  const selectionUniverse = useMemo(() => SYMBOLS.map(symbol => ({
    symbol, name: MARKET_UNIVERSE[symbol].name, ...market.coinsMap[symbol],
  })), [market.coinsMap]);
  const valuation = useMemo(() => summarizePortfolio(holdings, market.coinsMap), [holdings, market.coinsMap]);
  const historyScope = JSON.stringify([user?.id || "local", custodyAccount]);
  const [settledScope, setSettledScope] = useState(null);
  useEffect(() => { setSettledScope(historyScope); }, [historyScope]);
  // Wait for the new account's synchronization and for its quantities to be applied.
  const quantitiesApplied = !custody.holdingsMap || Object.entries(custody.holdingsMap)
    .every(([symbol, amount]) => Number(holdings[symbol] || 0) === Number(amount));
  const history = usePortfolioHistory(historyScope, valuation,
    settledScope === historyScope && authStatus !== "loading" && quantitiesApplied &&
    !market.error && ["ready", "refreshing"].includes(market.status) &&
    (session?.access_token ? custody.status === "ready" : custody.status === "idle"));

  return <PortfolioDataContext.Provider value={{ wallet, market, custody, custodyAccount, selectionUniverse, valuation, history }}>
    {children}
  </PortfolioDataContext.Provider>;
}

export function usePortfolioData() {
  const value = useContext(PortfolioDataContext);
  if (!value) throw new Error("usePortfolioData requires PortfolioDataProvider");
  return value;
}
