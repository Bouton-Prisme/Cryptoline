import ReactDOM from "react-dom";
import { act, Simulate } from "react-dom/test-utils";
import AssetSearch from "./AssetSearch";

const assets = [
  { symbol: "BTC", name: "Bitcoin" },
  { symbol: "ETH", name: "Ethereum" },
  { symbol: "XMR", name: "Monero" },
];
let container;
let onSelect;

beforeEach(() => {
  container = document.createElement("div");
  document.body.appendChild(container);
  onSelect = jest.fn();
  act(() => { ReactDOM.render(<AssetSearch assets={assets} onSelect={onSelect} />, container); });
});

afterEach(() => {
  act(() => { ReactDOM.unmountComponentAtNode(container); });
  container.remove();
});

test("Ctrl K focuses search; a name query selects its asset with Enter", () => {
  act(() => { window.dispatchEvent(new KeyboardEvent("keydown", { key: "k", ctrlKey: true, cancelable: true })); });
  const input = container.querySelector("input");
  expect(document.activeElement).toBe(input);
  act(() => Simulate.change(input, { target: { value: "monero" } }));
  expect(container.querySelectorAll('[role="option"]')).toHaveLength(1);
  expect(container.querySelector('[role="option"]').textContent).toContain("XMR");
  act(() => Simulate.keyDown(input, { key: "Enter" }));
  expect(onSelect).toHaveBeenCalledWith("XMR");
  expect(input.getAttribute("aria-expanded")).toBe("false");
});

test("arrow navigation selects the highlighted result and Escape dismisses results", () => {
  const input = container.querySelector("input");
  act(() => input.focus());
  act(() => Simulate.keyDown(input, { key: "ArrowDown" }));
  expect(container.querySelector('[aria-selected="true"]').textContent).toContain("ETH");
  act(() => Simulate.keyDown(input, { key: "Enter" }));
  expect(onSelect).toHaveBeenCalledWith("ETH");
  act(() => Simulate.keyDown(input, { key: "ArrowDown" }));
  act(() => Simulate.keyDown(input, { key: "Escape" }));
  expect(container.querySelector('[role="listbox"]')).toBeNull();
});

test("an unknown asset cannot select a stale result", () => {
  const input = container.querySelector("input");
  act(() => input.focus());
  act(() => Simulate.change(input, { target: { value: "unknown-asset" } }));
  act(() => Simulate.keyDown(input, { key: "ArrowDown" }));
  act(() => Simulate.keyDown(input, { key: "Enter" }));
  expect(onSelect).not.toHaveBeenCalled();
  expect(container.textContent).toContain("Aucun actif trouvé");
});
