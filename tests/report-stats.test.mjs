import { test } from "node:test";
import assert from "node:assert/strict";
import { presetRange, selectCampaign, summarize } from "../public/report/stats.js";
import demoReport from "./fixtures/report-demo.mjs";

test("Периоды считаются от последнего дня конкретной выгрузки", () => {
  const m = demoReport().meta;
  for (const [preset, from, to] of [
    ["today", 30, 30],
    ["yesterday", 29, 29],
    ["7d", 24, 30],
    ["week", 30, 30],
    ["prev-week", 23, 29],
    ["month", 1, 30],
    ["30d", 1, 30],
  ])
    assert.deepEqual(
      presetRange(m, preset),
      [from, to].map((n) => "2026-11-" + String(n).padStart(2, "0")),
    );
  assert.deepEqual(presetRange({ ...m, period_from: "2026-11-25" }, "prev-week"), [
    "2026-11-25",
    "2026-11-29",
  ]);
  assert.equal(presetRange({ ...m, period_from: m.period_to }, "yesterday"), null);
});

test("Отсутствие интеграции и ошибки не подменяют аренду цифрами БНС", () => {
  const d = demoReport();
  assert.equal(selectCampaign(d, false), d);
  for (const status of ["unconfigured", "error", "invalid", undefined]) {
    assert.equal(selectCampaign({ ...d, rental_status: status }, true), null);
  }
  assert.equal(selectCampaign({ ...d, rental_status: "stale" }, true), d.rental);
  d.rental.meta.campaign_id = d.meta.campaign_id;
  assert.equal(selectCampaign(d, true), null);
});

test("События аренды считаются отдельно от расходов Директа и обрезаются по дате подключения", () => {
  const d = demoReport();
  const meta = {
    scope: "rental_events",
    counter_id: d.meta.counter_id,
    tracking_from: "2026-11-29",
    period_from: "2026-11-29",
    period_to: "2026-11-30",
  };
  d.rental_status = "events";
  assert.equal(selectCampaign(d, true), null);
  d.rental = {
    meta,
    daily: [
      { date: meta.period_from, leads: 1, filters: 3, requests: 2 },
      { date: meta.period_to, leads: 0, filters: 2, requests: 1 },
    ],
  };
  const r = selectCampaign(d, true);
  assert.equal(r, d.rental);
  assert.deepEqual(presetRange(meta, "30d"), [meta.period_from, meta.period_to]);
  const both = summarize(r, ...presetRange(meta, "7d"));
  assert.deepEqual([both.requests, both.leads, both.filters], [3, 1, 5]);
  assert.equal(both.spend, undefined);
  assert.equal(summarize(r, ...presetRange(meta, "today")).leads, 0);
  assert.equal(selectCampaign({ ...d, rental_status: "events_stale" }, true), r);
  r.daily.pop();
  assert.equal(summarize(r, ...presetRange(meta, "7d")).leads, null);
  meta.counter_id = -1;
  assert.equal(selectCampaign(d, true), null);
  assert.equal(selectCampaign(d, false), d);
});

test("За весь период берутся уникальные из Метрики, за часть — суммы по дням", () => {
  const d = demoReport();
  d.metrika.users = 121;
  const full = summarize(d, ...presetRange(d.meta, "30d"));
  assert.equal(full.users, 121);
  assert.equal(full.unique, true);
  const range = summarize(d, ...presetRange(d.meta, "7d"));
  assert.equal(range.unique, false);
  const recent = d.daily.slice(-7);
  assert.equal(
    range.users,
    recent.reduce((a, r) => a + r.users, 0),
  );
  assert.equal(
    range.bounce,
    recent.reduce((a, r) => a + r.visits * r.bounce_rate, 0) / range.visits,
  );
  assert.equal(range.weekSpend, d.weekly.spend);
  const monday = summarize(d, "2026-11-23", "2026-11-23");
  assert.equal(monday.weekSpend, d.daily[22].spend);
});

test("Расходы, заявки и клики контактов разделены, цена заявки считается по форме", () => {
  const d = demoReport();
  for (const r of [d, d.rental]) {
    const s = summarize(r, ...presetRange(r.meta, "7d"));
    assert.equal(s.cpl, s.spend / s.leads);
    assert.equal(s.cpc, s.spend / s.clicks);
    assert.equal(s.leads, s.goals.find((g) => g.kind === "lead").count);
    assert.equal(
      s.contacts,
      s.goals.filter((g) => g.kind === "contact").reduce((n, g) => n + g.count, 0),
    );
    const day = r.daily.find((r) => !r.clicks);
    const empty = summarize(r, day.date, day.date);
    assert.equal(empty.cpl, null);
    assert.equal(empty.cpc, null);
    assert.equal(empty.conversion, null);
  }
});

test("Фразы группируются за выбранный период, недатированные только за полный", () => {
  const d = demoReport().rental;
  d.queries = [
    { date: "2026-11-23", query: "бур", spend: 200, clicks: 4 },
    { date: "2026-11-24", query: "бур", spend: 100, clicks: 2 },
    { date: "2026-11-01", query: "кран", spend: 30, clicks: 1 },
  ];
  assert.deepEqual(summarize(d, ...presetRange(d.meta, "prev-week")).queries, [
    { query: "бур", spend: 300, clicks: 6 },
  ]);
  d.queries = d.queries.map(({ date, ...q }) => q);
  const partial = summarize(d, ...presetRange(d.meta, "7d"));
  assert.ok(partial.partialQueries);
  assert.equal(partial.queries.length, 0);
  assert.equal(summarize(d, ...presetRange(d.meta, "30d")).queries.length, 2);
});
