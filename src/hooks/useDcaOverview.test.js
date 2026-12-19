import ReactDOM from "react-dom";
import { act } from "react-dom/test-utils";
import useDcaOverview from "./useDcaOverview";
import { activePlans, nextPlanDate } from "../utils/dcaOverview";

let mockToken = null;
jest.mock("../context/AuthContext", () => ({ useAuth: () => ({ session: mockToken ? { access_token: mockToken } : null }) }));
jest.mock("../context/AppPreferencesContext", () => ({ useAppPreferences: () => ({ accountSettings: {} }) }));
let container, state, originalFetch, requests;
function Probe() { state = useDcaOverview(); return null; }
beforeEach(() => {
  jest.useFakeTimers();
  mockToken = null;
  requests = [];
  container = document.createElement("div");
  originalFetch = global.fetch;
  global.fetch = jest.fn((url, options) => new Promise(resolve => requests.push({ url, options, resolve })));
});
afterEach(() => {
  act(() => { ReactDOM.unmountComponentAtNode(container); });
  jest.useRealTimers();
  global.fetch = originalFetch;
});
const render = () => act(() => { ReactDOM.render(<Probe />, container); });
const settle = async (index, body, ok = true) => act(async () => {
  requests[index].resolve({ ok, json: async () => body });
});

test("signed-out overview does not fetch; account changes abort old loads and clear private data", async () => {
  render();
  expect(global.fetch).not.toHaveBeenCalled();
  mockToken = "alice-session";
  render();
  expect(requests[0].options.headers.Authorization).toBe("Bearer alice-session");
  mockToken = "bob-session";
  render();
  expect(requests[0].options.signal.aborted).toBe(true);
  await settle(2, [{ id: "bob-plan" }]);
  await settle(3, []);
  expect(state.plans[0].id).toBe("bob-plan");
  await settle(0, [{ id: "alice-plan" }]);
  await settle(1, []);
  expect(state.plans[0].id).toBe("bob-plan");
  mockToken = null;
  render();
  expect(state.plans).toEqual([]);
  expect(state.status).toBe("idle");
});

test("partial failures keep pending signatures visible and offer an explicit error; refresh reloads", async () => {
  mockToken = "session";
  render();
  await settle(0, {}, false);
  await settle(1, [{ id: "pending", status: "prepared" }]);
  expect(state.status).toBe("error");
  expect(state.orders).toHaveLength(1);
  expect(state.error).toBeInstanceOf(Error);
  act(() => state.refresh());
  await settle(2, []);
  await settle(3, []);
  expect(state.status).toBe("ready");
  expect(state.error).toBeNull();
});

test("next due plan excludes completed plans and sorts missing dates last", () => {
  const plans = [
    { id: "unknown", status: "scheduled" },
    { id: "completed", status: "completed", next_run_at: "2026-01-01" },
    { id: "later", status: "scheduled", next_run_at: "2026-11-22" },
    { id: "next", status: "scheduled", next_run_at: "2026-11-19" },
  ];
  expect(activePlans(plans).map(plan => plan.id)).toEqual(["next", "later", "unknown"]);
  expect(nextPlanDate({ next_run_at: "invalid" })).toBeNull();
});
