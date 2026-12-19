import ReactDOM from "react-dom";
import { act } from "react-dom/test-utils";
import usePriceHistory from "./usePriceHistory";

let container, originalFetch, requests, state;
function Probe({ symbol, days }) {
  state = usePriceHistory(symbol, days);
  return <div>{state.status}</div>;
}
beforeEach(() => {
  container = document.createElement("div");
  originalFetch = global.fetch;
  requests = [];
  global.fetch = jest.fn((url, options) => new Promise(resolve => requests.push({ url, options, resolve })));
});
afterEach(() => {
  act(() => { ReactDOM.unmountComponentAtNode(container); });
  global.fetch = originalFetch;
});
const render = (symbol, days) => act(() => { ReactDOM.render(<Probe symbol={symbol} days={days} />, container); });
const finish = async (index, prices) => act(async () => {
  requests[index].resolve({ ok: true, json: async () => ({ prices, source: "Kraken" }) });
});

test("changing asset or range clears the curve and ignores late responses", async () => {
  render("BTC", 1);
  render("XMR", 365);
  expect(requests[0].options.signal.aborted).toBe(true);
  await finish(1, [[1, 100], [2, 200]]);
  expect(state.prices).toEqual([[1, 100], [2, 200]]);
  await finish(0, [[1, 10], [2, 20]]);
  expect(state.prices).toEqual([[1, 100], [2, 200]]);
  render("XMR", 30);
  expect(state.status).toBe("loading");
  expect(state.prices).toEqual([]);
  expect(requests[2].url).toBe("/api/market-chart?symbol=XMR&days=30");
});

test("an empty provider response is an error, not an empty successful chart", async () => {
  render("ADA", 365);
  await finish(0, []);
  expect(state.status).toBe("error");
  expect(state.prices).toEqual([]);
});
