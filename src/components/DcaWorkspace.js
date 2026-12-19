import { useEffect, useMemo, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { useAppPreferences } from "../context/AppPreferencesContext";
import { usePortfolioData } from "../context/PortfolioDataContext";
import { MARKET_UNIVERSE } from "../hooks/useMarketData";
import { rememberTransaction } from "../lib/submittedTransactions";

const ZEROX_QUOTE_ENDPOINT =
  process.env.REACT_APP_ZEROX_QUOTE || "/api/dca-quote";
const DEFAULT_DCA_BASE_STABLE = process.env.REACT_APP_DCA_STABLE || "USDC";
const DEFAULT_EXECUTIONS_ENDPOINT =
  process.env.REACT_APP_EXECUTIONS_ENDPOINT || "/api/execute-dca";
const DEFAULT_DCA_SCHEDULE_ENDPOINT =
  process.env.REACT_APP_DCA_SCHEDULE_ENDPOINT || "/api/dca-plans";
const DEFAULT_CHAIN_ID = 1;

const DCA_TOKEN_REGISTRY = {
  1: {
    ETH: {
      symbol: "ETH",
      address: "0xeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeee",
      decimals: 18,
      native: true,
    },
    USDC: {
      symbol: "USDC",
      address: "0xA0b86991c6218b36c1d19D4a2e9Eb0cE3606eB48",
      decimals: 6,
    },
    USDT: {
      symbol: "USDT",
      address: "0xdAC17F958D2ee523a2206206994597C13D831ec7",
      decimals: 6,
    },
    DAI: {
      symbol: "DAI",
      address: "0x6B175474E89094C44Da98b954EedeAC495271d0F",
      decimals: 18,
    },
    WBTC: {
      symbol: "WBTC",
      address: "0x2260FAC5E5542a773Aa44fBCfeDf7C193bc2C599",
      decimals: 8,
    },
  },
  137: {
    USDC: {
      symbol: "USDC",
      address: "0x2791Bca1f2de4661ED88A30C99A7a9449Aa84174",
      decimals: 6,
    },
    USDT: {
      symbol: "USDT",
      address: "0xc2132D05D31c914a87C6611C10748AEb04B58e8F",
      decimals: 6,
    },
  },
  42161: {
    ETH: {
      symbol: "ETH",
      address: "0xeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeee",
      decimals: 18,
      native: true,
    },
    USDC: {
      symbol: "USDC",
      address: "0xaf88d065e77c8cC2239327C5EDb3A432268e5831",
      decimals: 6,
    },
    USDT: {
      symbol: "USDT",
      address: "0xFd086bC7CD5C481DCC9C85ebE478A1C0b69FCbb9",
      decimals: 6,
    },
    WBTC: {
      symbol: "WBTC",
      address: "0x2f2a2543B76A4166549F7aaB2e75Bef0aefC5B0f",
      decimals: 8,
    },
  },
  8453: {
    ETH: {
      symbol: "ETH",
      address: "0xeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeee",
      decimals: 18,
      native: true,
    },
    USDC: {
      symbol: "USDC",
      address: "0x833589fCD6eDb6E08f4c7C32D4f71b54bdA02913",
      decimals: 6,
    },
  },
};

function resolveDcaToken(token, chainId = DEFAULT_CHAIN_ID) {
  const registry = DCA_TOKEN_REGISTRY[Number(chainId) || DEFAULT_CHAIN_ID] || {};
  const symbol = String(token || "").trim().toUpperCase();
  if (registry[symbol]) return registry[symbol];
  const address = String(token || "").trim().toLowerCase();
  return Object.values(registry).find((entry) => entry.address.toLowerCase() === address) || null;
}

function decimalToUnits(value, decimals) {
  const normalized = String(value ?? "").trim().replace(",", ".");
  if (!/^\d+(\.\d+)?$/.test(normalized)) return "0";
  const [whole, fractional = ""] = normalized.split(".");
  const paddedFractional = fractional.slice(0, decimals).padEnd(decimals, "0");
  return `${whole}${paddedFractional}`.replace(/^0+(?=\d)/, "") || "0";
}

export default function DcaWorkspace({ onChanged, mode = "plan", initialSymbol, onBusy, onNavigate }) {
  const purchase = mode === "purchase";
  const { session, user } = useAuth();
  const userId = user?.id || null;
  const authToken = session?.access_token || null;
  const { selected, accountSettings } = useAppPreferences();
  const { wallet, selectionUniverse, market: { coins, coinsMap } } = usePortfolioData();
  const { account: walletAccount, connectorId: walletConnectorId, chainId: walletChainId,
    balances: walletBalances, refresh: refreshWallet, sendSwapQuote } = wallet;
  const [quoteRefreshTick, setQuoteRefreshTick] = useState(0);
  const [dcaAmount, setDcaAmount] = useState(200);
  const [dcaMonths, setDcaMonths] = useState(12);
  const [dcaFrequency, setDcaFrequency] = useState("hebdo");
  const [dcaSlippage, setDcaSlippage] = useState(0.3);
  const [dcaTargetSymbol, setDcaTargetSymbol] = useState(initialSymbol || selected || "BTC");
  const [dcaSymbolTouched, setDcaSymbolTouched] = useState(false);
  const dcaProvider = "0x";
  const [dcaStartDate, setDcaStartDate] = useState(() =>
    new Date().toISOString().slice(0, 10),
  );
  const [dcaQuote, setDcaQuote] = useState(null);
  const [quoteScope, setQuoteScope] = useState(null);
  const [quoteExpiresAt, setQuoteExpiresAt] = useState(0);
  const [clock, setClock] = useState(Date.now);
  const [isFetchingQuote, setIsFetchingQuote] = useState(false);
  const [dcaQuoteError, setDcaQuoteError] = useState(null);
  const [isExecutingDca, setIsExecutingDca] = useState(false);
  const [isSchedulingDca, setIsSchedulingDca] = useState(false);
  const [dcaExecutionMessage, setDcaExecutionMessage] = useState(null);
  const [dcaScheduleMessage, setDcaScheduleMessage] = useState(null);
  const dcaBaseStable =
    accountSettings.dcaStable || DEFAULT_DCA_BASE_STABLE;
  const executionsEndpoint =
    accountSettings.dcaExecutionEndpoint || DEFAULT_EXECUTIONS_ENDPOINT;
  const dcaScheduleEndpoint =
    accountSettings.dcaScheduleEndpoint || DEFAULT_DCA_SCHEDULE_ENDPOINT;
  const dcaChainId = Number(walletChainId || DEFAULT_CHAIN_ID);
  const dcaSellToken = resolveDcaToken(dcaBaseStable, dcaChainId);
  const currentScope = JSON.stringify([authToken, walletAccount, dcaChainId, dcaTargetSymbol, dcaAmount, dcaSlippage, dcaBaseStable]);
  const latestScope = useRef(currentScope);
  latestScope.current = currentScope;
  useEffect(() => { const timer = setInterval(() => setClock(Date.now()), 5000); return () => clearInterval(timer); }, []);

  useEffect(() => {
    if (dcaSymbolTouched || initialSymbol) return;
    if (selected) {
      setDcaTargetSymbol(selected);
    }
  }, [selected, dcaSymbolTouched, initialSymbol]);

  const dcaTargetCoin = useMemo(() => {
    return (
      coinsMap[dcaTargetSymbol] ||
      coins.find((item) => item.symbol === dcaTargetSymbol) ||
      null
    );
  }, [coins, coinsMap, dcaTargetSymbol]);

  const dcaBuyToken = useMemo(() => {
    const meta = MARKET_UNIVERSE[dcaTargetSymbol];
    return meta?.swapToken ? resolveDcaToken(meta.swapToken, dcaChainId) : null;
  }, [dcaTargetSymbol, dcaChainId]);

  const dcaPlanPreview = useMemo(() => {
    if (!dcaAmount || dcaAmount <= 0) {
      return { occurrences: 0, totalInvested: 0, projectedTokens: 0 };
    }
    const runsPerMonth =
      dcaFrequency === "quotidien"
        ? 30
        : dcaFrequency === "hebdo"
          ? 4
          : dcaFrequency === "mensuel"
            ? 1
            : 2;
    const occurrences = Math.max(1, Math.round(dcaMonths * runsPerMonth));
    const totalInvested = occurrences * dcaAmount;
    const price = dcaTargetCoin?.price || 0;
    const projectedTokens = price > 0 ? totalInvested / price : 0;
    return { occurrences, totalInvested, projectedTokens };
  }, [dcaAmount, dcaMonths, dcaFrequency, dcaTargetCoin]);

  const dcaQuoteMetrics = useMemo(() => {
    if (!dcaQuote) return null;
    const buyDecimals = Number(dcaQuote.buyTokenDecimals ?? 18);
    const sellDecimals = Number(dcaQuote.sellTokenDecimals ?? 6);
    const buyAmountTokens = Number(dcaQuote.buyAmount) / 10 ** buyDecimals;
    const sellAmountUnits = Number(dcaQuote.sellAmount) / 10 ** sellDecimals;
    const sources = Array.isArray(dcaQuote.sources)
      ? dcaQuote.sources.filter((source) => Number(source.proportion) > 0)
      : [];
    return {
      buyAmountTokens,
      sellAmountUnits,
      price: Number(dcaQuote.price),
      guaranteedPrice: Number(dcaQuote.guaranteedPrice),
      estimatedGas: dcaQuote.estimatedGas,
      sources,
    };
  }, [dcaQuote]);

  useEffect(() => {
    if (
      !purchase || !authToken || !walletAccount ||
      !dcaTargetSymbol ||
      !dcaAmount ||
      !Number.isFinite(dcaAmount) || dcaAmount < 10 || dcaSlippage < 0.05 || dcaSlippage > 5 ||
      dcaProvider !== "0x"
    ) {
      setDcaQuote(null);
      setIsFetchingQuote(false);
      setDcaQuoteError(null);
      return undefined;
    }

    const meta = MARKET_UNIVERSE[dcaTargetSymbol];
    if (!meta?.swapToken || !dcaBuyToken || !dcaSellToken) {
      setDcaQuote(null);
      setIsFetchingQuote(false);
      setDcaQuoteError(new Error("Paire ou reseau non supporte pour l'execution 0x."));
      return undefined;
    }

    let cancelled = false;
    const controller = new AbortController();

    const loadQuote = async () => {
      setDcaQuote(null);
      setIsFetchingQuote(true);
      setDcaQuoteError(null);
      try {
        const params = new URLSearchParams({
          sellToken: dcaSellToken.address,
          buyToken: dcaBuyToken.native ? dcaBuyToken.symbol : dcaBuyToken.address,
          sellAmount: decimalToUnits(dcaAmount, dcaSellToken.decimals),
          slippagePercentage: (Number(dcaSlippage) / 100).toString(),
          chainId: String(dcaChainId),
        });
        if (walletAccount) params.append("takerAddress", walletAccount);

        const response = await fetch(
          `${ZEROX_QUOTE_ENDPOINT}?${params.toString()}`,
          {
            headers: { Accept: "application/json", Authorization: `Bearer ${authToken}` },
            signal: controller.signal,
          },
        );
        if (!response.ok) {
          const failure = await response.json().catch(() => ({}));
          const message = failure.error || (
            response.status === 404
              ? "Aucune route 0x disponible pour cet actif ou ce montant. Essaie un autre actif, augmente le montant ou desactive 0x."
              : `Quote 0x indisponible (${response.status}). Reessaie plus tard ou verifie la paire selectionnee.`);
          throw new Error(message);
        }
        const payload = await response.json();
        if (cancelled) return;
        setDcaQuote(payload);
        setQuoteScope(currentScope);
        setQuoteExpiresAt(Date.now() + 30000);
      } catch (err) {
        if (cancelled) return;
        console.error("[dca] quote error", err);
        setDcaQuote(null);
        setDcaQuoteError(
          err instanceof Error ? err : new Error("0x quote error"),
        );
      } finally {
        if (!cancelled) {
          setIsFetchingQuote(false);
        }
      }
    };

    loadQuote();

    return () => {
      cancelled = true;
      controller.abort();
    };
  }, [purchase, currentScope, dcaTargetSymbol, dcaAmount, dcaSlippage, dcaProvider, dcaBuyToken, dcaSellToken, walletAccount, dcaChainId, authToken, quoteRefreshTick]);

  const availableStableBalance = walletBalances[dcaBaseStable];
  const validInputs = Number.isFinite(dcaAmount) && dcaAmount >= 10 && Number.isFinite(dcaSlippage) && dcaSlippage >= 0.05 && dcaSlippage <= 5;
  const canExecuteDca = Boolean(
    validInputs && userId && authToken &&
    purchase && walletAccount && dcaQuote && quoteScope === currentScope && clock < quoteExpiresAt && dcaSellToken && dcaBuyToken && !isExecutingDca && !isFetchingQuote,
  );
  const canScheduleDca = Boolean(
    !purchase && validInputs && Number.isInteger(dcaMonths) && dcaMonths >= 1 && dcaMonths <= 36 && Boolean(dcaStartDate) && userId && authToken &&
    walletAccount &&
      dcaPlanPreview.occurrences &&
      dcaSellToken &&
      dcaBuyToken &&
      !isSchedulingDca,
  );

  async function executeDcaNow() {
    if (!canExecuteDca || !dcaQuote || Date.now() >= quoteExpiresAt) return;
    setDcaExecutionMessage(null);
    setIsExecutingDca(true);
    onBusy?.(true);
    let submittedHash = null;
    try {
      if (!sendSwapQuote) {
        throw new Error("Wallet incompatible avec l'execution de transaction.");
      }
      const payload = {
        account: walletAccount,
        user_id: userId,
        connector: walletConnectorId,
        provider: dcaProvider,
        quote: dcaQuote,
        metadata: {
          targetSymbol: dcaTargetSymbol,
          sellToken: dcaQuote.sellTokenAddress,
          sellTokenAddress: dcaQuote.sellTokenAddress,
          buyToken: dcaQuote.buyTokenAddress,
          buyTokenAddress: dcaQuote.buyTokenAddress,
          sellAmount: dcaQuote.sellAmount,
          buyAmount: dcaQuote.buyAmount,
          chainId: dcaChainId,
        },
      };

      const response = await fetch(executionsEndpoint, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          ...(authToken ? { Authorization: `Bearer ${authToken}` } : {}),
        },
        body: JSON.stringify(payload),
      });
      if (!response.ok) {
        throw new Error(`Execution API ${response.status}`);
      }
      const prepared = await response.json();
      if (latestScope.current !== currentScope) throw new Error("Le compte ou les paramètres ont changé. Actualise le devis avant de signer.");
      setDcaExecutionMessage("Ordre prepare. Signature wallet requise...");
      setDcaQuote(null);

      const txHash = await sendSwapQuote(prepared.quote);
      submittedHash = txHash;
      rememberTransaction(prepared.id, txHash);
      setDcaQuote(null);

      if (prepared?.id) {
        const statusResponse = await fetch(`/api/dca-executions/${prepared.id}`, {
          method: "PATCH",
          headers: {
            "Content-Type": "application/json",
            ...(authToken ? { Authorization: `Bearer ${authToken}` } : {}),
          },
          body: JSON.stringify({
            status: "submitted",
            tx_hash: txHash,
            user_id: userId,
          }),
        });
        if (!statusResponse.ok) throw new Error("Statut non synchronise.");
      }

      setDcaExecutionMessage(`Transaction envoyee: ${txHash}`);
      refreshWallet();
      onChanged?.();
    } catch (err) {
      console.error("[dca] execute error", err);
      setDcaExecutionMessage(
        submittedHash ? `Transaction envoyee : ${submittedHash}. Statut non synchronise ; ne la renvoie pas.` : (err instanceof Error ? err.message : "Execution impossible."),
      );
    } finally {
      setIsExecutingDca(false);
      onBusy?.(false);
    }
  }

  async function scheduleDcaPlan() {
    if (!canScheduleDca) return;
    setDcaScheduleMessage(null);
    setIsSchedulingDca(true);
    try {
      const payload = {
        account: walletAccount,
        user_id: userId,
        provider: dcaProvider,
        symbol: dcaTargetSymbol,
        amountPerRun: dcaAmount,
        frequency: dcaFrequency,
        occurrences: dcaPlanPreview.occurrences,
        startDate: dcaStartDate,
        slippage: dcaSlippage,
        chainId: dcaChainId,
        baseStable: dcaSellToken?.symbol || dcaBaseStable,
        sellToken: dcaSellToken?.address,
        buyToken: dcaBuyToken?.address,
      };
      const response = await fetch(dcaScheduleEndpoint, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          ...(authToken ? { Authorization: `Bearer ${authToken}` } : {}),
        },
        body: JSON.stringify(payload),
      });
      if (!response.ok) {
        throw new Error(`Plan API ${response.status}`);
      }
      const result = await response.json();
      onChanged?.();
      setDcaScheduleMessage(
        result?.message || "Plan DCA programme via le backend.",
      );
    } catch (err) {
      console.error("[dca] schedule error", err);
      setDcaScheduleMessage(
        err instanceof Error ? err.message : "Planification impossible.",
      );
    } finally {
      setIsSchedulingDca(false);
    }
  }

  return <section className="card dca-panel workspace-panel" id={purchase ? "purchase-panel" : "dca-panel"} aria-label={purchase ? "Achat ponctuel" : "Investissement programmé"}>
    <div className="dca-head"><h2>{purchase ? "Préparer un achat unique" : "Configurer un plan DCA"}</h2></div>
    <p className="helper-text">{purchase ? "Un seul achat, signé dans ton wallet. Aucun plan récurrent ne sera créé." : "Choisis le montant et le calendrier. Les ordres préparés seront à signer dans ton wallet."}</p>
    <fieldset disabled={isExecutingDca || isSchedulingDca}>
      <div className="dca-fields advanced">
        <label>Actif cible<select value={dcaTargetSymbol} onChange={event => { setDcaSymbolTouched(true); setDcaTargetSymbol(event.target.value); }}>{selectionUniverse.map(item => <option key={item.symbol} value={item.symbol}>{item.name} ({item.symbol})</option>)}</select></label>
        <label>{purchase ? "Montant" : "Montant par achat"} ({dcaBaseStable})<input type="number" min="10" step="any" value={dcaAmount} onChange={event => setDcaAmount(Number(event.target.value) || 0)} /></label>
        {!purchase && <>
          <label>Fréquence<select value={dcaFrequency} onChange={event => setDcaFrequency(event.target.value)}><option value="quotidien">Quotidienne</option><option value="hebdo">Hebdomadaire</option><option value="bimensuel">Tous les quinze jours</option><option value="mensuel">Mensuelle</option></select></label>
          <label>Durée (mois)<input type="number" min="1" max="36" value={dcaMonths} onChange={event => setDcaMonths(Number(event.target.value) || 0)} /></label>
          <label>Date de début<input type="date" value={dcaStartDate} onChange={event => setDcaStartDate(event.target.value)} /></label>
        </>}
      </div>
      <details className="technical-details"><summary>Options avancées</summary><label>Glissement de prix maximal (%)<input type="number" min="0.05" max="5" step="0.05" value={dcaSlippage} onChange={event => setDcaSlippage(Number(event.target.value) || 0)} /></label></details>
    </fieldset>
    <p>Réseau : {wallet.network || (walletChainId ? `n° ${walletChainId}` : "Connecte un wallet pour choisir le réseau")}</p>
    {dcaBuyToken && <p className="helper-text">Actif reçu : <strong>{dcaBuyToken.symbol}</strong>{dcaBuyToken.symbol !== dcaTargetSymbol ? ` (version tokenisée de ${dcaTargetSymbol})` : ""}. Paiement en {dcaBaseStable}.</p>}
    {(!dcaBuyToken || !dcaSellToken) && <p className="error-text">Cette paire n’est pas disponible sur le réseau sélectionné. Choisis un actif et un réseau compatibles.</p>}
    {!validInputs && <p className="error-text">Saisis un montant d’au moins 10 {dcaBaseStable} et un glissement compris entre 0,05 % et 5 %.</p>}
    <p className="helper-text">Solde disponible : {Number.isFinite(availableStableBalance) ? `${availableStableBalance.toLocaleString("fr-FR")} ${dcaBaseStable}` : "indisponible"}.</p>
    {(!authToken || !walletAccount) && <p className="helper-text"><Link to="/comptes#wallet-panel" onClick={onNavigate}>Connecter mon compte et mon wallet</Link> pour continuer.</p>}
    {!purchase && <div className="dca-summary"><strong>{dcaPlanPreview.occurrences} achats prévus</strong><p>Budget total indicatif : {dcaPlanPreview.totalInvested.toLocaleString("fr-FR")} {dcaBaseStable}.</p><p className="helper-text">Le nombre d’achats est estimé à partir de la fréquence et de la durée. La quantité reçue dépendra du cours de chaque exécution.</p><button type="button" className="primary-action" disabled={!canScheduleDca} onClick={scheduleDcaPlan}>{isSchedulingDca ? "Programmation…" : "Programmer le plan"}</button></div>}
    {purchase && <div className="dca-section execution"><h3>Devis d’achat</h3>
      <button type="button" className="ghost" disabled={!authToken || !walletAccount || isFetchingQuote || isExecutingDca} onClick={() => setQuoteRefreshTick(tick => tick + 1)}>Actualiser le devis</button>
      {isFetchingQuote && <p role="status">Recherche d’un devis…</p>}
      {dcaQuoteMetrics && quoteScope === currentScope && <div className="quote-grid"><div><small>Montant payé</small><strong>{dcaQuoteMetrics.sellAmountUnits.toLocaleString("fr-FR")} {dcaBaseStable}</strong></div><div><small>Quantité estimée</small><strong>{dcaQuoteMetrics.buyAmountTokens.toLocaleString("fr-FR", { maximumFractionDigits: 8 })} {dcaBuyToken?.symbol}</strong></div><div><small>Gas estimé (unités)</small><strong>{dcaQuoteMetrics.estimatedGas || "—"}</strong></div></div>}
      {dcaQuote && clock >= quoteExpiresAt && <p role="status">Devis expiré : actualise-le avant de confirmer.</p>}
      {dcaQuoteError && <p role="alert" className="error-text">{dcaQuoteError.message}</p>}
      <button type="button" className="primary-action" disabled={!canExecuteDca} onClick={executeDcaNow}>{isExecutingDca ? "Signature en cours…" : "Confirmer l’achat dans mon wallet"}</button>
      <p className="helper-text">Le wallet présente la transaction et les frais avant signature.</p>
      {dcaExecutionMessage && <p role="status" className="info-text">{dcaExecutionMessage}</p>}
    </div>}
    {dcaScheduleMessage && <p role="status" className="info-text">{dcaScheduleMessage}</p>}
  </section>;
}
