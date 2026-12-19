import ReactDOM from "react-dom";
import { act } from "react-dom/test-utils";
import usePortfolioHistory from "./usePortfolioHistory";
import { summarizePortfolio } from "../utils/portfolioHistory";

let container, result;
const valuation = (amount = 1) => summarizePortfolio({ BTC: amount }, { BTC: { price: 100, priceUpdatedAt: Date.now() } });
function Probe({ scope, value, enabled = true }) {
  result = usePortfolioHistory(scope, value, enabled);
  return null;
}
beforeEach(() => {
  jest.useFakeTimers("modern");
  jest.setSystemTime(new Date("2026-11-19T12:00:00Z"));
  localStorage.clear();
  container = document.createElement("div");
  document.body.appendChild(container);
});
afterEach(() => {
  act(() => { ReactDOM.unmountComponentAtNode(container); });
  container.remove();
  jest.restoreAllMocks();
  jest.useRealTimers();
});
function render(scope, value, enabled = true) {
  act(() => { ReactDOM.render(<Probe scope={scope} value={value} enabled={enabled} />, container); });
}

test("observations persist across mounts, resume after five minutes, and stay isolated by account", () => {
  render("account-a", valuation());
  expect(result.points).toHaveLength(1);
  const first = result.points[0];
  act(() => { ReactDOM.unmountComponentAtNode(container); });
  act(() => { jest.advanceTimersByTime(300000); });
  render("account-a", valuation(2));
  expect(result.points.map(point => point.value)).toEqual([100, 200]);
  expect(result.points[0]).toEqual(first);
  render("account-b", valuation(3));
  expect(result.points.map(point => point.value)).toEqual([300]);
  render("account-a", valuation(2));
  expect(result.points.map(point => point.value)).toEqual([100, 200]);
});

test("disabled or stale valuations never add observations on timer ticks", () => {
  const value = valuation();
  render("local", value, false);
  expect(result.points).toHaveLength(0);
  render("local", value);
  expect(result.points).toHaveLength(1);
  act(() => { jest.advanceTimersByTime(360000); });
  // At five minutes the quote is still valid; at six it is stale.
  expect(result.points).toHaveLength(1);
  render("local", valuation());
  expect(result.points).toHaveLength(2);
});

test("storage failure keeps the live history and reports that it cannot be saved", () => {
  jest.spyOn(Storage.prototype, "setItem").mockImplementation(() => { throw new Error("storage full"); });
  render("local", valuation());
  expect(result.points).toHaveLength(1);
  expect(result.storageAvailable).toBe(false);
});
