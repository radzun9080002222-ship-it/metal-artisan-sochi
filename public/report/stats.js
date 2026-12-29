// Календарные дни кампании уже приведены к московскому времени в выгрузке.
const date = (value) => new Date(value + "T12:00:00Z");
export const shift = (value, n) => {
  const d = date(value);
  d.setUTCDate(d.getUTCDate() + n);
  return d.toISOString().slice(0, 10);
};
const monday = (value) => shift(value, -((date(value).getUTCDay() + 6) % 7));
const span = (start, end) => 1 + Math.round((date(end) - date(start)) / 86400000);
const within = (rows, start, end) => rows.filter((row) => row.date >= start && row.date <= end);
const total = (rows, key) =>
  rows.length && rows.every((row) => Number.isFinite(row[key]))
    ? rows.reduce((acc, row) => acc + row[key], 0)
    : null;

export function presetRange(meta, key) {
  const { period_from: first, period_to: end } = meta;
  const previous = shift(monday(end), -1);
  const [from, to] = {
    today: [end, end],
    yesterday: [shift(end, -1), shift(end, -1)],
    "7d": [shift(end, -6), end],
    week: [monday(end), end],
    "prev-week": [monday(previous), previous],
    month: [end.slice(0, 8) + "01", end],
  }[key] || [first, end];
  if (to < first) return null;
  return [from < first ? first : from, to];
}

export function selectCampaign(data, rental) {
  if (!rental) return data;
  const candidate = data.rental;
  if (["events", "events_stale"].includes(data.rental_status)) {
    return candidate?.meta?.scope === "rental_events" &&
      candidate.meta.counter_id === data.meta.counter_id &&
      !candidate.meta.campaign_id &&
      candidate.meta.tracking_from &&
      candidate.meta.period_from &&
      candidate.meta.period_to &&
      Array.isArray(candidate.daily) &&
      candidate.daily.length
      ? candidate
      : null;
  }
  if (
    !candidate?.meta?.campaign_id ||
    !Array.isArray(candidate.daily) ||
    String(candidate.meta.campaign_id) === String(data.meta.campaign_id) ||
    !["ready", "stale"].includes(data.rental_status)
  )
    return null;
  return candidate;
}

export function summarize(data, from, to) {
  const { meta, daily, totals = {}, metrika = {}, queries = [] } = data;
  const full = from === meta.period_from && to === meta.period_to;
  const rows = within(daily, from, to);
  const complete = rows.length === span(from, to);
  if (meta.scope === "rental_events") {
    const valid =
      complete &&
      rows.every(
        (r, i) =>
          r.date === shift(from, i) &&
          [r.leads, r.requests, r.filters].every((v) => Number.isInteger(v) && v >= 0),
      );
    return {
      rows,
      from,
      to,
      complete: valid,
      leads: valid ? total(rows, "leads") : null,
      requests: valid ? total(rows, "requests") : null,
      filters: valid ? total(rows, "filters") : null,
    };
  }
  const sum = (key, overall) =>
    full && Number.isFinite(overall) ? overall : complete ? total(rows, key) : null;
  const spend = sum("spend", totals.spend),
    clicks = sum("clicks", totals.clicks);
  const leads = sum("leads", totals.leads_total),
    contacts = sum("contact_actions", totals.contact_actions_total);
  const visits = sum("visits", metrika.visits);
  // Уникальных посетителей за несколько дней нельзя сложить без повторов.
  const users = sum("users", metrika.users);
  const unique = (full && Number.isFinite(metrika.users)) || from === to;
  const weighted = (key) => {
    if (!visits) return null;
    if (full && Number.isFinite(metrika[key])) return metrika[key];
    if (!complete || rows.some((r) => r.visits && !Number.isFinite(r[key]))) return null;
    return rows.reduce((acc, row) => acc + (row[key] || 0) * row.visits, 0) / visits;
  };
  const goals = data.goals.map((goal) => {
    const counts = rows.map((row) => ({ n: row.goals?.[goal.id] }));
    const count =
      full && Number.isFinite(goal.count) ? goal.count : complete ? total(counts, "n") : null;
    return { ...goal, count, cost: count && spend != null ? spend / count : null };
  });
  const hasDates = queries.every((q) => q.date);
  const selected = full ? queries : hasDates ? within(queries, from, to) : [];
  const grouped = new Map();
  for (const q of selected) {
    const item = grouped.get(q.query) || { query: q.query, clicks: 0, spend: 0 };
    item.clicks += q.clicks;
    item.spend += q.spend;
    grouped.set(q.query, item);
  }
  const weekFrom = monday(to);
  const weekRows = within(daily, weekFrom, to);
  const weekSpend =
    to === meta.period_to && weekFrom === meta.week_from && Number.isFinite(data.weekly?.spend)
      ? data.weekly.spend
      : weekRows.length === span(weekFrom, to)
        ? total(weekRows, "spend")
        : null;
  return {
    from,
    to,
    rows,
    complete,
    full,
    spend,
    clicks,
    leads,
    contacts,
    visits,
    users,
    unique,
    goals,
    weekFrom,
    weekSpend,
    cpc: clicks && spend != null ? spend / clicks : null,
    cpl: leads && spend != null ? spend / leads : null,
    conversion: visits && leads != null ? (leads / visits) * 100 : null,
    depth: weighted("page_depth"),
    bounce: weighted("bounce_rate"),
    duration: weighted("avg_duration_sec"),
    partialQueries: !full && !hasDates,
    queries: [...grouped.values()].sort((a, b) => b.clicks - a.clicks || b.spend - a.spend),
  };
}
