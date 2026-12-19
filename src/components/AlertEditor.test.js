import ReactDOM from "react-dom";
import { act, Simulate } from "react-dom/test-utils";
import AlertEditor from "./AlertEditor";

jest.mock("../context/AuthContext", () => ({ useAuth: () => ({ user: { id: "u1" }, session: { access_token: "token" } }) }));
jest.mock("../context/PortfolioDataContext", () => ({ usePortfolioData: () => ({ selectionUniverse: [{ symbol: "BTC", name: "Bitcoin" }], market: { coinsMap: { BTC: { price: 100 } } } }) }));
let container, save, done, busy;
beforeEach(() => {
  container = document.createElement("div"); document.body.appendChild(container);
  save = jest.fn().mockResolvedValue({ id: "new-alert" }); done = jest.fn(); busy = jest.fn();
});
afterEach(() => { act(() => { ReactDOM.unmountComponentAtNode(container); }); container.remove(); });
function mount(copy) { act(() => { ReactDOM.render(<AlertEditor initialSymbol="BTC" copy={copy} onSave={save} onDone={done} onBusy={busy} />, container); }); }
async function submit() { await act(async () => { Simulate.submit(container.querySelector("form")); }); }

test("alert creation preserves the chosen comparison and waits for the API before closing", async () => {
  mount();
  act(() => { Simulate.change(container.querySelector('.condition-inputs select'), { target: { value: "lte" } }); });
  await submit();
  expect(save).toHaveBeenCalledWith(expect.objectContaining({ user_id: "u1", symbol: "BTC", conditions: [{ type: "price", operator: "lte", value: 100, unit: "USD" }] }));
  expect(done).toHaveBeenCalledTimes(1);
  expect(busy.mock.calls).toEqual([[true], [false]]);
});

test("failed saves keep the entered data visible and allow retry", async () => {
  save.mockRejectedValueOnce(new Error("Service indisponible"));
  mount(); await submit();
  expect(done).not.toHaveBeenCalled();
  expect(container.querySelector('[role="alert"]').textContent).toBe("Service indisponible");
  expect(container.querySelector('input[type="number"]').value).toBe("100");
  await submit();
  expect(done).toHaveBeenCalledTimes(1);
});

test("copying a rule creates a new record without mutating or deleting the source", async () => {
  const source = { id: "original", symbol: "BTC", label: "Seuil", conditions: [{ type: "price", value: 80, operator: "lte" }] };
  mount(source); await submit();
  expect(save.mock.calls[0][0].id).toBeUndefined();
  expect(save.mock.calls[0][0].label).toBe("Seuil (copie)");
  expect(source.conditions[0].value).toBe(80);
});
