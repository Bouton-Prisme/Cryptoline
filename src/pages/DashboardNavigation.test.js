import ReactDOM from "react-dom";
import { act, Simulate } from "react-dom/test-utils";
import App from "../App";

jest.mock("../context/AuthContext", () => ({
  AuthProvider: ({ children }) => children,
  useAuth: () => ({ user: null, session: null, profile: {}, status: "idle" }),
}));
jest.mock("../hooks/useMarketData", () => {
  const { MARKET_UNIVERSE } = jest.requireActual("../hooks/useMarketData");
  const coins = Object.entries(MARKET_UNIVERSE).map(([symbol, meta]) => ({
    ...meta, symbol, price: 100, priceUpdatedAt: Date.now(), change24h: 1, change7d: 2, volume24h: 1000,
  }));
  const market = { coins, coinsMap: Object.fromEntries(coins.map(coin => [coin.symbol, coin])), orderBooks: {}, status: "ready", refresh: jest.fn() };
  return { __esModule: true, MARKET_UNIVERSE, default: () => market };
});
jest.mock("../hooks/useWalletBridge", () => {
  const { useState } = require("react");
  return { __esModule: true, default: () => {
    const [connected, setConnected] = useState(false);
    return { account: connected ? "0x1111111111111111111111111111111111111111" : null,
      status: connected ? "connected" : "disconnected", network: "Ethereum", balances: {},
      connectors: [{ id: "test", label: "Test wallet" }], connect: () => setConnected(true),
      disconnect: () => setConnected(false), refresh: jest.fn(), sendSwapQuote: jest.fn() };
  } };
});
jest.mock("../hooks/useCustodianHoldings", () => {
  const custody = { positions: [], holdingsMap: null, status: "idle", refresh: jest.fn() };
  return { __esModule: true, default: () => custody };
});
jest.mock("../hooks/useAlerts", () => {
  const alerts = { alerts: [], events: [1, 4, 2, 5, 3].map(day => ({ id: day, label: `Signal ${day}`, symbol: "BTC", created_at: `2026-11-0${day}T12:00:00Z` })), status: "ready" };
  return { __esModule: true, default: () => alerts };
});
jest.mock("../hooks/usePriceHistory", () => ({ __esModule: true, default: () => ({ prices: [], status: "loading" }) }));
jest.mock("recharts", () => Object.fromEntries(["AreaChart", "Area", "XAxis", "YAxis", "CartesianGrid", "ResponsiveContainer", "Tooltip"].map(name => [name, () => null])));

let container, originalFetch;
beforeEach(() => {
  localStorage.clear();
  localStorage.setItem("cryptoline-holdings", JSON.stringify({ BTC: 0.45, ETH: 3.5, XMR: 18, SOL: 20 }));
  window.history.replaceState({}, "", "/");
  window.scrollTo = jest.fn();
  window.matchMedia = () => ({ matches: true });
  Element.prototype.scrollIntoView = jest.fn();
  originalFetch = global.fetch;
  global.fetch = jest.fn(async url => ({ ok: true, json: async () => url.startsWith("/api/research-feed")
    ? { items: [1, 2, 3, 4].map(id => ({ id, title: `News ${id}`, tag: "macro" })) }
    : url.startsWith("/api/macro-signals") ? {} : [] }));
  container = document.createElement("div");
  document.body.appendChild(container);
});
afterEach(() => {
  act(() => { ReactDOM.unmountComponentAtNode(container); });
  container.remove();
  global.fetch = originalFetch;
});
async function mount() { await act(async () => { ReactDOM.render(<App />, container); }); }
async function click(element) { await act(async () => { Simulate.click(element, { button: 0 }); }); }

test("a new portfolio starts empty and the dropdown can open the default asset", async () => {
  localStorage.removeItem("cryptoline-holdings");
  await mount();
  expect(container.querySelectorAll("tbody tr")).toHaveLength(0);
  expect(container.querySelector(".overview-stat strong").textContent).toBe("0");
  expect(container.querySelector(".portfolio-empty").textContent).toContain("Votre portefeuille commence ici");
  act(() => { Simulate.change(container.querySelector(".dashboard-header-actions select"), { target: { value: "BTC" } }); });
  expect(document.querySelector('[role="dialog"] .coin-title').textContent).toContain("BTC");
});

test("wallet connection survives Accounts → Strategies → Dashboard and shortcuts reach their forms", async () => {
  await mount();
  await click(container.querySelector('.quick-actions a[href="/comptes#wallet-panel"]'));
  expect(window.location.pathname + window.location.hash).toBe("/comptes#wallet-panel");
  expect(document.activeElement.id).toBe("wallet-panel");
  const connect = [...container.querySelectorAll("#wallet-panel button")].find(button => button.textContent === "Connecter un wallet");
  await click(connect);
  expect(container.querySelector("#wallet-panel").textContent).toContain("0x111111");
  await click(container.querySelector('nav a[href="/strategies"]'));
  expect(container.querySelector("h1").textContent).toBe("Stratégies");
  expect(container.querySelector("#dca-panel")).not.toBeNull();
  expect(container.querySelector("#pending-orders")).not.toBeNull();
  expect(container.querySelector(".workspace-header").textContent).toContain("Gérer mon wallet");
  await click(container.querySelector('nav a[href="/"]'));
  expect(container.querySelector('.tools-panel a[href="/comptes"]').textContent).toContain("Connecté");
  expect(container.querySelector("#wallet-panel")).toBeNull();
  expect(container.querySelector("#dca-panel")).toBeNull();
  await click(container.querySelector(".portfolio-panel .outline-action"));
  expect(window.location.pathname + window.location.hash).toBe("/comptes#custody-positions");
  expect(document.activeElement.id).toBe("custody-positions");
});

test("dashboard shows summaries and routes detailed configuration to dedicated pages", async () => {
  await mount();
  expect(container.querySelector(".alert-rules")).toBeNull();
  expect(container.querySelector(".alert-editor")).toBeNull();
  expect(container.querySelectorAll(".news-item")).toHaveLength(2);
  expect(container.querySelectorAll(".market-summary-grid > div")).toHaveLength(4);
  expect(container.querySelectorAll(".overview-stat")).toHaveLength(3);
  expect(container.querySelectorAll(".dashboard-kpis > article")).toHaveLength(4);
  expect(container.querySelectorAll(".overview-stat strong")[1].textContent).toBe("—");
  expect(container.querySelector(".kpi-state").textContent).toBe("Non connecté");
  expect(container.querySelector(".portfolio-history").nextElementSibling.classList.contains("portfolio-panel")).toBe(true);
  expect(container.querySelector(".dashboard-bottom .news-panel")).not.toBeNull();
  expect(global.fetch.mock.calls.some(([url]) => url.includes("dca-quote"))).toBe(false);
  await click(container.querySelector('.quick-actions a[href="/strategies#dca-panel"]'));
  expect(document.activeElement.id).toBe("dca-panel");
  expect(container.querySelector("#purchase-panel")).toBeNull();
  const schedule = [...container.querySelectorAll("#dca-panel button")].find(button => button.textContent === "Programmer le plan");
  expect(schedule.disabled).toBe(true);
  await click(container.querySelector('nav a[href="/alertes"]'));
  expect(container.querySelector("h1").textContent).toBe("Alertes");
  expect([...container.querySelectorAll("#alert-events .alert-item strong")].map(item => item.textContent)).toEqual(["Signal 5", "Signal 4", "Signal 3", "Signal 2", "Signal 1"]);
});

test("quick operations open drawers in place and market/settings navigation retains preferences", async () => {
  await mount();
  await click(container.querySelector(".quick-actions button"));
  expect(window.location.pathname).toBe("/");
  expect(document.querySelector("#purchase-panel")).not.toBeNull();
  expect(document.querySelector('#purchase-panel input[type="date"]')).toBeNull();
  await click(document.querySelector('[aria-label="Fermer le panneau"]'));
  await click(container.querySelector(".tools-panel > button"));
  expect(document.querySelector(".alert-editor")).not.toBeNull();
  act(() => { document.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape", bubbles: true })); });
  await click(container.querySelector('nav a[href="/marche"]'));
  expect(container.querySelectorAll(".market-asset")).toHaveLength(6);
  await click(container.querySelector('button[aria-label="Suivre XMR"]'));
  expect(JSON.parse(localStorage.getItem("cryptoline-watchlist"))).toContain("XMR");
  await click(container.querySelector('nav a[href="/parametres"]'));
  const nameInput = [...container.querySelectorAll("label")].find(label => label.textContent.includes("Nom du profil")).querySelector("input");
  act(() => { Simulate.change(nameInput, { target: { value: "Corentin" } }); });
  await click(container.querySelector('nav a[href="/"]'));
  expect(container.querySelector("h1").textContent).toBe("Bonjour Corentin");
  expect(container.querySelector(".watchlist-grid").textContent).toContain("XMR");
});

test("watchlist opens asset details without changing holdings and restores keyboard focus", async () => {
  await mount();
  const holdings = localStorage.getItem("cryptoline-holdings");
  const trigger = container.querySelector(".watchlist-grid button");
  trigger.focus();
  await click(trigger);
  let dialog = document.querySelector('[role="dialog"]');
  expect(dialog).not.toBeNull();
  expect(dialog.querySelector(".coin-title").textContent).toContain("BTC");
  expect(document.body.style.overflow).toBe("hidden");
  await click(dialog.querySelector('button[aria-label="Retirer de la watchlist"]'));
  expect(JSON.parse(localStorage.getItem("cryptoline-watchlist"))).not.toContain("BTC");
  expect(localStorage.getItem("cryptoline-holdings")).toBe(holdings);
  await click(dialog.querySelector('button[aria-label="Ajouter à la watchlist"]'));
  // The ticker is recreated after removing it: use a stable selector as the next trigger.
  act(() => { document.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape", bubbles: true })); });
  expect(document.querySelector('[role="dialog"]')).toBeNull();
  expect(document.body.style.overflow).toBe("");
  const nextTrigger = container.querySelector(".watchlist-grid button");
  nextTrigger.focus();
  await click(nextTrigger);
  act(() => { document.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape", bubbles: true })); });
  expect(document.activeElement).toBe(nextTrigger);
  expect(container.querySelector(".portfolio-history")).not.toBeNull();
});

test("portfolio route filters positions and links management to the selected asset", async () => {
  await mount();
  await click(container.querySelector(".portfolio-more"));
  expect(window.location.pathname).toBe("/portefeuille");
  expect(container.querySelector("h1").textContent).toBe("Portefeuille");
  expect(container.querySelectorAll("tbody tr")).toHaveLength(4);
  const search = container.querySelector('input[type="search"]');
  act(() => { Simulate.change(search, { target: { value: "xmr" } }); });
  expect(container.querySelectorAll("tbody tr")).toHaveLength(1);
  expect(container.querySelector("tbody").textContent).toContain("XMR");
  act(() => { Simulate.change(search, { target: { value: "absent" } }); });
  expect(container.querySelector(".portfolio-empty").textContent).toContain("Aucune correspondance");
  act(() => { Simulate.change(search, { target: { value: "xmr" } }); });
  await click(container.querySelector('button[aria-label="Gérer XMR"]'));
  expect(window.location.pathname + window.location.search + window.location.hash).toBe("/comptes?actif=XMR#custody-positions");
  expect(container.querySelector("#custody-positions select").value).toBe("XMR");
});
