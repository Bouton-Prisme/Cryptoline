import ReactDOM from "react-dom";
import { act, Simulate } from "react-dom/test-utils";
import DcaPendingPanel from "./DcaPendingPanel";
import { rememberTransaction } from "../lib/submittedTransactions";

let container, originalFetch;
const account = "0x1111111111111111111111111111111111111111";
const txHash = "0x" + "a".repeat(64);
beforeEach(() => {
  container = document.createElement("div");
  originalFetch = global.fetch;
  global.fetch = jest.fn();
});
afterEach(() => {
  act(() => { ReactDOM.unmountComponentAtNode(container); });
  global.fetch = originalFetch;
});
function mount(props = {}) {
  const defaults = { authToken: "test-session", walletAccount: account, orders: [{ id: "pending", account }],
    status: "ready", sendSwapQuote: jest.fn(), refreshWallet: jest.fn(), onRefresh: jest.fn(), ...props };
  act(() => { ReactDOM.render(<DcaPendingPanel {...defaults} />, container); });
  return defaults;
}

test("a pending order cannot be signed with a different connected wallet", () => {
  const props = mount({ walletAccount: "0x2222222222222222222222222222222222222222" });
  expect(container.querySelector(".primary-action").disabled).toBe(true);
  expect(props.sendSwapQuote).not.toHaveBeenCalled();
  expect(global.fetch).not.toHaveBeenCalled();
});

test("retrying a submitted order only synchronizes its hash and never sends it again", async () => {
  rememberTransaction("already-submitted", txHash);
  global.fetch.mockResolvedValueOnce({ ok: false }).mockResolvedValueOnce({ ok: true });
  const props = mount({ orders: [{ id: "already-submitted", account }] });
  await act(async () => { Simulate.click(container.querySelector(".primary-action")); });
  expect(container.textContent).toContain("ne la renvoie pas");
  await act(async () => { Simulate.click(container.querySelector(".primary-action")); });
  expect(props.sendSwapQuote).not.toHaveBeenCalled();
  expect(global.fetch).toHaveBeenCalledTimes(2);
  for (const [url, options] of global.fetch.mock.calls) {
    expect(url).toBe("/api/dca-executions/already-submitted");
    expect(options.method).toBe("PATCH");
    expect(JSON.parse(options.body)).toEqual({ status: "submitted", tx_hash: txHash });
  }
  expect(container.querySelector(".primary-action")).toBeNull();
});

test("an order loading error cannot appear as an empty successful list", () => {
  mount({ orders: [], status: "error", error: new Error("Suivi indisponible") });
  expect(container.textContent).toContain("Suivi indisponible");
  expect(container.textContent).not.toContain("Aucun ordre en attente");
});
