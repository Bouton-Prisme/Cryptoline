export function nextPlanDate(plan) {
  const value = plan.next_run_at || plan.nextRunAt || plan.startDate || plan.start_date;
  const timestamp = value ? Date.parse(value) : NaN;
  return Number.isFinite(timestamp) ? timestamp : null;
}

export function activePlans(plans) {
  return plans.filter(plan => (plan.status || "scheduled") === "scheduled")
    .sort((a, b) => (nextPlanDate(a) ?? Infinity) - (nextPlanDate(b) ?? Infinity));
}

export function formatPlanDate(plan) {
  const timestamp = nextPlanDate(plan);
  return timestamp === null ? "Date à confirmer" : new Date(timestamp).toLocaleString("fr-FR", {
    day: "numeric", month: "short", hour: "2-digit", minute: "2-digit",
  });
}
