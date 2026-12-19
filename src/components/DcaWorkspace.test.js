import ReactDOM from "react-dom";
import { act, Simulate } from "react-dom/test-utils";
import DcaWorkspace from "./DcaWorkspace";

const mockWallet = { account: "0x1111111111111111111111111111111111111111", chainId: 1, network: "Ethereum", balances: { USDC: 1000 }, refresh: jest.fn(), sendSwapQuote: jest.fn() };
jest.mock("../context/AuthContext", () => ({ useAuth: () => ({ user: { id: "user-1" }, session: { access_token: "test-token" } }) }));
jest.mock("../context/AppPreferencesContext", () => ({ useAppPreferences: () => ({ selected: "BTC", accountSettings: {} }) }));
jest.mock("../context/PortfolioDataContext", () => ({ usePortfolioData: () => ({ wallet: mockWallet,
  selectionUniverse: [{ symbol: "BTC", name: "Bitcoin" }, { symbol: "ETH", name: "Ethereum" }, { symbol: "XMR", name: "Monero" }], market: { coins: [], coinsMap: {} } }) }));
jest.mock("../lib/submittedTransactions", () => ({ rememberTransaction: jest.fn() }));

let container, originalFetch;
const quote = { price: "1", guaranteedPrice: "0.99", buyAmount: "100000", sellAmount: "200000000", buyTokenDecimals: 8, sellTokenDecimals: 6, estimatedGas: 1234 };
beforeEach(() => {
  jest.useFakeTimers("modern");
  originalFetch = global.fetch;
  global.fetch = jest.fn(async (url, options) => ({ ok: true, json: async () => options?.method === "POST" ? { id: "order-1", quote } : quote }));
  mockWallet.sendSwapQuote.mockReset().mockResolvedValue("0xtransaction");
  container = document.createElement("div"); document.body.appendChild(container);
});
afterEach(() => {
  act(() => { ReactDOM.unmountComponentAtNode(container); }); container.remove();
  global.fetch = originalFetch; jest.useRealTimers(); jest.restoreAllMocks();
});
async function mount(props = {}) { await act(async () => { ReactDOM.render(<DcaWorkspace {...props} />, container); }); }
const confirm = () => [...container.querySelectorAll("button")].find(button => button.textContent === "Confirmer l’achat dans mon wallet");
async function click(button) { await act(async () => { Simulate.click(button); }); }

test("scheduled plans have their own form and never fetch a purchase quote", async () => {
  await mount();
  expect(container.querySelector('input[type="date"]')).not.toBeNull();
  expect(confirm()).toBeUndefined();
  expect(global.fetch).not.toHaveBeenCalled();
  await click([...container.querySelectorAll("button")].find(button => button.textContent === "Programmer le plan"));
  expect(global.fetch.mock.calls[0][0]).toBe("/api/dca-plans");
  expect(mockWallet.sendSwapQuote).not.toHaveBeenCalled();
});

test("a purchase has no schedule and sends one transaction only after confirmation", async () => {
  await mount({ mode: "purchase", initialSymbol: "BTC" });
  expect(container.querySelector('input[type="date"]')).toBeNull();
  expect(container.textContent).toContain("WBTC");
  expect(global.fetch.mock.calls.every(([, options]) => !options.method)).toBe(true);
  expect(mockWallet.sendSwapQuote).not.toHaveBeenCalled();
  await click(confirm());
  expect(mockWallet.sendSwapQuote).toHaveBeenCalledTimes(1);
  expect(global.fetch.mock.calls.filter(([url, options]) => url === "/api/execute-dca" && options.method === "POST")).toHaveLength(1);
  expect(global.fetch.mock.calls.some(([url, options]) => url === "/api/dca-executions/order-1" && options.method === "PATCH")).toBe(true);
  expect(global.fetch.mock.calls.some(([url]) => url === "/api/dca-plans")).toBe(false);
  expect(confirm().disabled).toBe(true);
});

test("an expired quote cannot be executed", async () => {
  await mount({ mode: "purchase" });
  expect(confirm().disabled).toBe(false);
  act(() => { jest.advanceTimersByTime(35000); });
  expect(confirm().disabled).toBe(true);
  await click(confirm());
  expect(mockWallet.sendSwapQuote).not.toHaveBeenCalled();
  expect(container.textContent).toContain("Devis expiré");
});

test("changing to an unsupported asset invalidates the previous quote", async () => {
  await mount({ mode: "purchase" });
  await act(async () => { Simulate.change(container.querySelector("select"), { target: { value: "XMR" } }); });
  expect(confirm().disabled).toBe(true);
  expect(container.textContent).toContain("Cette paire n’est pas disponible");
  expect(container.querySelector(".quote-grid")).toBeNull();
  expect(mockWallet.sendSwapQuote).not.toHaveBeenCalled();
});

test("status persistence failure after broadcast cannot immediately resubmit the purchase", async () => {
  jest.spyOn(console, "error").mockImplementation(() => {});
  global.fetch.mockImplementation(async (url, options) => ({ ok: options?.method !== "PATCH", json: async () => options?.method === "POST" ? { id: "order-1", quote } : quote }));
  await mount({ mode: "purchase" });
  await click(confirm());
  expect(container.textContent).toContain("ne la renvoie pas");
  expect(confirm().disabled).toBe(true);
  await click(confirm());
  expect(mockWallet.sendSwapQuote).toHaveBeenCalledTimes(1);
});
