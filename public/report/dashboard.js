import { presetRange, selectCampaign, summarize } from "./stats.js";

const $ = (id) => document.getElementById(id);
const esc = (value) =>
  String(value ?? "")
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
const num = (n) =>
  Number.isFinite(n) ? n.toLocaleString("ru-RU", { maximumFractionDigits: 2 }) : "—";
const rub = (n) => (Number.isFinite(n) ? num(n) + " ₽" : "—");
const pct = (n) => (Number.isFinite(n) ? num(n) + " %" : "—");
const shortDate = (iso) => iso.slice(5, 10).split("-").reverse().join(".");
const longDate = (iso) => shortDate(iso) + "." + iso.slice(0, 4);
const dayName = (iso) =>
  new Date(iso + "T12:00Z").toLocaleDateString("ru-RU", {
    day: "numeric",
    month: "short",
    timeZone: "Europe/Moscow",
  });
const msk = (value) =>
  new Date(value).toLocaleString("ru-RU", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    timeZone: "Europe/Moscow",
  });
const duration = (n) =>
  n == null ? "—" : Math.floor(Math.round(n) / 60) + " мин " + (Math.round(n) % 60) + " с";
const icon = (d) =>
  `<svg class="icon" viewBox="0 0 24 24" aria-hidden="true"><path d="${d}"/></svg>`;
const calendar = icon(
  "M4 5H20Q21 5 21 6V20Q21 21 20 21H4Q3 21 3 20V6Q3 5 4 5ZM3 10H21M7 3V7M17 3V7M8 14H9M14 14H15M8 17H9",
);
const chevron = icon("m6 9 6 6 6-6");
const cage = `<g transform="rotate(-26 34 27)">${[0, 9, 18, 27, 36, 45].map((x) => `<ellipse cx="${12 + x}" cy="27" rx="8.5" ry="15"/>`).join("")}<path d="M12 12h45M5 19h45M3.5 27h45M5 35h45M12 42h45M18 38h45M20.5 27h45M18 16h45"/></g>`;
const digger =
  '<rect x="4" y="40" width="38" height="10" rx="5" /><path d="M9 45h28M13 40v-4h18v4M3 36v-9h13V16h10l4 11v9ZM16 27h14M21 16v11M3 31h9M26 16l12-12 5 1 11 8 7 22-4 1-8-19-9-5-10 15M28 31l9-15M42 8l7 1 5 4M57 35l-7 6h-6l9 5q9 2 10-5l-2-6M41 49h24"/>';
const profile = (d) => `<svg class="profile" viewBox="0 0 68 54" aria-hidden="true">${d}</svg>`;
const periods = {
  today: "Сегодня",
  yesterday: "Вчера",
  "7d": "7 дней",
  week: "Эта неделя",
  "prev-week": "Прошлая неделя",
  month: "Этот месяц",
  "30d": "30 дней",
};
const metric = (title, val, hint = "") =>
  `<div><dt>${title}</dt><dd>${val}</dd>${hint ? `<small>${hint}</small>` : ""}</div>`;
const pctWidth = (n) => Math.min(100, Math.max(0, n || 0));

function chart(rows, events) {
  const plot = $("plot"),
    label = $("readout");
  const bar = events ? "requests" : "spend";
  const line = events ? "leads" : "clicks";
  if (!rows.some((r) => r[bar] || r[line])) {
    plot.innerHTML = events
      ? '<p class="empty">За выбранный период форму аренды ещё не открывали и заявок не поступало.</p>'
      : '<p class="empty">В выбранные дни не было расходов и кликов.</p>';
    return;
  }
  const nice = (max) => {
    const step = 10 ** Math.floor(Math.log10(Math.max(1, max / 4)));
    return Math.max(4, Math.ceil(max / (step * 4)) * step * 4);
  };
  const count = rows.length;
  const maxBar = nice(Math.max(...rows.map((r) => r[bar])));
  const maxLine = nice(Math.max(...rows.map((r) => r[line])));
  const pos = (i) => ((i + 0.5) / count) * 100;
  const y = (r, k, top) => 100 - 100 * (r[k] / top);
  const guide = [0, 1, 2, 3, 4]
    .map(
      (n) =>
        `<div class="gridline" style="bottom:${n * 25}%"><span>${num((maxBar * n) / 4)}</span><span>${num((maxLine * n) / 4)}</span></div>`,
    )
    .join("");
  const dates = rows
    .map((r, i) => `<span class="tick" style="left:${pos(i)}%">${shortDate(r.date)}</span>`)
    .join("");
  plot.innerHTML = `${guide}
 <div class="columns">${rows.map((r) => `<i style="height:${100 - y(r, bar, maxBar)}%"></i>`).join("")}</div>
 <svg class="line" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true"><polyline vector-effect="non-scaling-stroke" points="${rows.map((r, i) => `${pos(i)},${y(r, line, maxLine)}`).join(" ")}"/></svg>
 ${rows.map((r, i) => `<i class="point" style="top:${y(r, line, maxLine)}%;left:${pos(i)}%"></i>`).join("")}
 ${dates}<i class="cursor" id="cursor"></i>
 <input type="range" min="0" max="${count - 1}" value="${count - 1}" aria-label="День на графике" id="inspect">`;
  const input = $("inspect"),
    cursor = $("cursor");
  const ticks = [...plot.querySelectorAll(".tick")];
  function spaceTicks() {
    const slots = Math.max(2, Math.floor(plot.clientWidth / 62));
    const visible = new Set(
      Array.from({ length: slots }, (_, n) => Math.round((n * (count - 1)) / (slots - 1))),
    );
    ticks.forEach((tick, i) => {
      tick.hidden = !visible.has(i);
      tick.style.transform =
        count === 1
          ? "translateX(-50%)"
          : i === 0
            ? "translateX(-12%)"
            : i === count - 1
              ? "translateX(-88%)"
              : "translateX(-50%)";
    });
  }
  spaceTicks();
  const observer = new ResizeObserver(spaceTicks);
  observer.observe(plot);
  function inspect(i) {
    const r = rows[i];
    input.value = i;
    label.textContent = events
      ? `${dayName(r.date)}  ·  Открытия ${num(r.requests)}  ·  Заявки ${num(r.leads)}`
      : `${dayName(r.date)}  ·  ${rub(r.spend)}  ·  Клики ${num(r.clicks)}`;
    input.setAttribute("aria-valuetext", label.textContent);
    cursor.style.left = pos(i) + "%";
  }
  const pick = (e) => {
    const rect = plot.getBoundingClientRect();
    inspect(
      Math.max(0, Math.min(count - 1, Math.floor(((e.clientX - rect.left) / rect.width) * count))),
    );
  };
  input.addEventListener("input", () => inspect(+input.value));
  input.addEventListener("pointermove", pick);
  input.addEventListener("click", pick);
  inspect(count - 1);
  return () => observer.disconnect();
}

function budget(s, m) {
  const cap = m.budget_week;
  const share = cap && s.weekSpend != null ? (100 * s.weekSpend) / cap : null;
  const weeks =
    s.weekFrom === s.to ? shortDate(s.to) : `${shortDate(s.weekFrom)} – ${shortDate(s.to)}`;
  return `<section class="panel budget">
 <div class="panel-title"><h2>Бюджет недели</h2><small>${weeks}</small></div>
 <div class="balance"><b>${rub(s.weekSpend)}</b>${cap ? `<span>из ${rub(cap)}</span>` : ""}${share != null ? `<strong>${pct(share)}</strong>` : ""}</div>
 ${share != null ? `<div class="track"><i style="width:${pctWidth(share)}%"></i></div>` : ""}
 <p>${s.weekSpend == null ? "Начало недели вне доступного периода." : !cap ? "Недельный лимит не задан." : s.weekSpend > cap ? "Сверх лимита " + rub(s.weekSpend - cap) : "Осталось " + rub(cap - s.weekSpend)}</p>
 </section>`;
}

function goalPanel(s, rent) {
  const group = s.goals.filter((g) => g.kind === "contact" || g.kind === "lead");
  const max = Math.max(1, ...group.map((g) => g.count || 0));
  const additional = s.goals.filter((g) => ["filter", "request"].includes(g.kind));
  return `<section class="panel channels">
  <h2>Заявки и контакты</h2>
  <div class="action-row label"><span>Действие</span><span>Всего</span><span>Цена</span></div>
  ${group.map((g) => `<div class="action-row"><div>${esc(g.name)}<div class="track"><i style="width:${pctWidth((100 * g.count) / max)}%"></i></div></div><b>${num(g.count)}</b><span>${rub(g.cost)}</span></div>`).join("")}
  <p class="muted">В заявках учтены только успешно отправленные формы.</p>
  ${rent ? `<div class="extra">${additional.length ? additional.map((g) => `<div><span>${esc(g.name)}</span><b>${num(g.count)}</b></div>`).join("") : "<p>Цели выбора задачи и открытия формы пока не подключены.</p>"}</div>` : ""}
 </section>`;
}

function table(title, cols, rows, empty) {
  return `<section class="panel detail"><div class="panel-title"><h2>${title}</h2><small>Всего ${rows.length}</small></div>
 ${
   rows.length
     ? `<div class="scroll" tabindex="0" role="region" aria-label="${title}"><table><thead><tr>${cols.map((c) => `<th scope="col">${c}</th>`).join("")}</tr></thead>
 <tbody>${rows.map((cells) => `<tr>${cells.map((c) => `<td>${c}</td>`).join("")}</tr>`).join("")}</tbody></table></div>`
     : `<p class="empty">${empty}</p>`
 }
 </section>`;
}

function summary(d, s, rent) {
  const m = d.meta,
    heading = rent ? "Аренда спецтехники" : "Каркасы БНС";
  const cap = m.cpc_cap ? `Лимит ${rub(m.cpc_cap)}` : "";
  return `<section class="overview">
 <div class="hero ${rent ? "excavator" : "weld"}">
 <p class="eyebrow">${heading}${m.geo ? " · " + esc(m.geo) : ""}</p>
 <dl class="headline">${metric("Расход", rub(s.spend))}${metric("Заявки", num(s.leads))}${metric("Цена заявки", rub(s.cpl))}</dl>
 </div>
 <dl class="strip">
 ${metric("Клики", num(s.clicks))}${metric("Цена клика", rub(s.cpc), cap)}${metric("Визиты", num(s.visits))}${metric("Конверсия в заявку", pct(s.conversion))}${metric("Клики по контактам", num(s.contacts))}
 </dl></section>
 <div class="grid">
 <section class="panel chart">
 <div class="panel-title"><h2>Расход и клики</h2><div class="legend"><span>Расход, ₽</span><span>Клики</span></div></div>
 <div id="plot" role="group" aria-label="Динамика расходов и кликов по дням"></div>
 <output id="readout" for="inspect"></output>
 </section>
 ${goalPanel(s, rent)}
 <section class="panel audience">
 <h2>Поведение на сайте</h2>
 <dl class="strip">${metric(s.unique ? "Посетители" : "Посетители по дням", num(s.users))}${metric("Отказы", pct(s.bounce))}${metric("Глубина", num(s.depth))}${metric("Время на сайте", duration(s.duration))}</dl>
 ${s.unique ? "" : '<p class="muted">Посетители суммируются по дням. Один человек может учитываться несколько раз.</p>'}
 </section>
 ${budget(s, m)}
 </div>
 <div class="details-grid">
 ${table(
   "По дням",
   ["Дата", "Расход", "Клики", "Визиты", "Заявки"],
   [...s.rows]
     .reverse()
     .map((r) => [longDate(r.date), rub(r.spend), num(r.clicks), num(r.visits), num(r.leads)]),
   "Нет данных по дням.",
 )}
 ${table(
   "Поисковые запросы",
   ["Запрос", "Клики", "Расход"],
   s.queries.map((q) => [esc(q.query), num(q.clicks), rub(q.spend)]),
   s.partialQueries
     ? "В этой выгрузке запросы доступны только за полный период."
     : "За выбранный период запросов нет.",
 )}
 </div>
 <details class="notes"><summary>Источники и настройки кампании ${chevron}</summary>
 <p>${esc(m.campaign_name)} · № ${esc(m.campaign_id)} · Счётчик ${esc(m.counter_id)}</p>
 <p>${esc([m.data_source, m.schedule].filter(Boolean).join(" · "))}</p>
 <ul>${(d.notes || []).map((n) => `<li>${esc(n)}</li>`).join("")}</ul>
 </details>`;
}

function rentalEvents(meta, s) {
  const daily = table(
    "По дням",
    ["Дата", "Подбор", "Открытия", "Заявки"],
    [...s.rows]
      .reverse()
      .map((r) => [longDate(r.date), num(r.filters), num(r.requests), num(r.leads)]),
    "Нет данных по дням.",
  );
  const trend =
    s.rows.length > 1 && (s.requests || s.leads)
      ? `<section class="panel chart">
      <div class="panel-title"><h2>Форма аренды</h2><div class="legend"><span>Открытия</span><span>Заявки</span></div></div>
      <div id="plot" role="group" aria-label="Открытия формы и заявки по дням"></div>
      <output id="readout" for="inspect"></output>
      </section>`
      : "";
  return `<section class="overview">
    <div class="hero excavator">
      <p class="eyebrow">Аренда · Все источники</p>
      <dl class="headline">${metric("Открытия формы", num(s.requests))}${metric("Заявки", num(s.leads))}${metric("Подбор техники", num(s.filters))}</dl>
    </div>
    <div class="event-source">
      <strong>Яндекс Метрика · Счётчик ${esc(meta.counter_id)}</strong>
      <p class="muted">Учитываем действия на сайте с ${esc(longDate(meta.tracking_from))}. Расходы и цена заявки появятся после подключения отдельной кампании аренды в Директе.</p>
    </div>
  </section>
  <div class="details-grid">
    ${trend || daily}
    ${
      trend
        ? daily
        : `<section class="panel event-help">
      <h2>Как считаем действия</h2>
      <p><b>Подбор техники</b> — нажатие на фильтр в каталоге.</p>
      <p><b>Открытие формы</b> — запрос условий аренды или цены машины.</p>
      <p><b>Заявка</b> — сервер подтвердил приём формы аренды. Звонки и переписка сюда не входят.</p>
    </section>`
    }
  </div>`;
}

function unavailable(status) {
  const copy = {
    invalid: [
      "Проверьте настройки аренды",
      "Не удалось определить рекламную кампанию или её цели. Проверьте идентификаторы и повторите выгрузку.",
    ],
    error: [
      "Данные временно недоступны",
      "Не удалось получить статистику аренды. Попробуйте открыть отчёт после следующей выгрузки.",
    ],
    unconfigured: [
      "Кампания ещё не подключена",
      "Для отчёта нужны номер кампании аренды в Директе и номер цели отправки заявки в Метрике.",
    ],
  };
  const [title, text] = Object.hasOwn(copy, status) ? copy[status] : copy.unconfigured;
  return `<section class="hero excavator missing">
 <p class="eyebrow">Аренда спецтехники</p>
 <h2>${title}</h2><p>${text}</p>
 <a href="/arenda-spetstehniki/" class="primary">Открыть каталог ${icon("M5 19 19 5M6 5H19V18")}</a>
 </section>`;
}

export function mountReport(data, { onExit, demo = false } = {}) {
  if (!data?.meta?.period_to || !Array.isArray(data.daily) || !Array.isArray(data.goals))
    throw new Error("Missing report");
  const app = $("app");
  let rent = location.hash === "#rental";
  let report, cleanupChart;
  // Не переносим границы и номера кампаний между снимками с разными датами.
  const ranges = new Map();
  app.innerHTML = `
  <div class="page-title"><h1 tabindex="-1">Отчёт по рекламе</h1>
   <div class="period" id="period">
    <div class="shortcuts">
      <button data-range="7d">7 дней</button>
      <button data-range="30d">30 дней</button>
    </div>
    <details id="chooser">
     <summary>${calendar}<span id="selectedPeriod"></span>${chevron}</summary>
     <div class="popup">
      <p class="subhead">Выбор периода</p><p class="period-note" id="periodNote"></p>
      <div class="presets">${Object.entries(periods)
        .map(([key, title]) => `<button data-range="${key}">${title}</button>`)
        .join("")}</div>
      <form id="dates">
       <div><label>Начало<input type="date" id="dateFrom" required></label><label>Конец<input type="date" id="dateTo" required></label></div>
       <p id="dateError" role="alert"></p>
       <button class="primary" type="submit">Применить даты</button>
      </form>
     </div>
    </details>
   </div>
  </div>
  <div class="tabs" role="group" aria-label="Раздел отчёта">
   <button id="campaign-bns">${profile(cage)}Каркасы БНС</button>
   <button id="campaign-rental">${profile(digger)}Аренда спецтехники</button>
  </div>
  <p id="status" role="status"></p>
  <div id="view"></div>`;
  $("session").innerHTML =
    `${demo ? '<span class="demo">Демо · вымышленные данные</span>' : ""}<span id="updated"></span>${onExit ? `<button id="exit">${icon("M9 4H4v16h5M10 12h11m-5-5 5 5-5 5")}Выйти</button>` : ""}`;
  if (onExit) $("exit").onclick = onExit;
  app.hidden = false;
  const chooser = $("chooser");
  $("dates").addEventListener("input", () => {
    $("dateError").textContent = "";
  });
  const close = () => {
    chooser.open = false;
    chooser.querySelector("summary").focus({ preventScroll: true });
  };
  const inputs = [$("dateFrom"), $("dateTo")];

  function render() {
    cleanupChart?.();
    const [key, from, to] = ranges.get(rent);
    const s = summarize(report, from, to);
    inputs[0].value = from;
    inputs[1].value = to;
    $("dateError").textContent = "";
    $("selectedPeriod").textContent =
      from === to ? longDate(from) : longDate(from) + " – " + longDate(to);
    $("period")
      .querySelectorAll("[data-range]")
      .forEach((b) => {
        b.setAttribute("aria-pressed", b.dataset.range === key);
        b.disabled = !presetRange(report.meta, b.dataset.range);
      });
    const messages = [];
    if (rent && ["stale", "events_stale"].includes(data.rental_status))
      messages.push("Последняя выгрузка аренды не удалась. Показаны сохранённые данные.");
    if (!demo && Date.now() - Date.parse(report.meta.updated_at) > 36 * 3600000)
      messages.push(
        "Снимок устарел. Последний день в отчёте — " + longDate(report.meta.period_to) + ".",
      );
    if (!s.complete) messages.push("Часть дневных показателей недоступна.");
    $("status").textContent = messages.join(" ");
    const events = report.meta.scope === "rental_events";
    $("view").innerHTML = events ? rentalEvents(report.meta, s) : summary(report, s, rent);
    if (!$("plot")) return;
    if (s.complete) cleanupChart = chart(s.rows, events);
    else
      $("plot").innerHTML =
        '<p class="empty">График недоступен. Выберите период с полными данными.</p>';
  }

  function changeCampaign() {
    cleanupChart?.();
    cleanupChart = null;
    chooser.open = false;
    $("campaign-bns").setAttribute("aria-pressed", !rent);
    $("campaign-rental").setAttribute("aria-pressed", rent);
    report = selectCampaign(data, rent);
    const events = report?.meta.scope === "rental_events";
    app.querySelector("h1").textContent = events ? "Отчёт по аренде" : "Отчёт по рекламе";
    $("period").querySelector(".shortcuts").hidden = events && report.daily.length === 1;
    $("period").hidden = !report;
    $("updated").textContent = report ? `Обновлено ${msk(report.meta.updated_at)} МСК` : "";
    if (!report) {
      $("status").textContent = "";
      $("view").innerHTML = unavailable(data.rental_status);
      return;
    }
    $("periodNote").textContent =
      "Быстрые периоды считаются от последнего дня выгрузки — " +
      longDate(report.meta.period_to) +
      ".";
    for (const input of inputs) {
      input.min = report.meta.period_from;
      input.max = report.meta.period_to;
    }
    if (!ranges.has(rent)) ranges.set(rent, ["30d", ...presetRange(report.meta, "30d")]);
    render();
  }
  for (const id of ["bns", "rental"]) {
    $("campaign-" + id).onclick = () => {
      rent = id === "rental";
      history.replaceState(history.state, "", "#" + id);
      changeCampaign();
    };
  }
  window.addEventListener("hashchange", () => {
    rent = location.hash === "#rental";
    changeCampaign();
  });
  $("period").addEventListener("click", (event) => {
    const button = event.target.closest("[data-range]");
    if (!button || !report) return;
    const key = button.dataset.range;
    ranges.set(rent, [key, ...presetRange(report.meta, key)]);
    if (chooser.open) close();
    render();
  });
  $("dates").onsubmit = (e) => {
    e.preventDefault();
    const [from, to] = inputs.map((i) => i.value);
    if (from > to) {
      $("dateError").textContent = "Начало периода должно быть раньше окончания.";
      return;
    }
    ranges.set(rent, ["custom", from, to]);
    close();
    render();
  };
  chooser.querySelector("summary").addEventListener("click", () => {
    if (chooser.open || !report) return;
    const [, from, to] = ranges.get(rent);
    inputs[0].value = from;
    inputs[1].value = to;
    $("dateError").textContent = "";
  });
  document.addEventListener("pointerdown", (e) => {
    if (!chooser.contains(e.target)) chooser.open = false;
  });
  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape" && chooser.open) close();
  });
  changeCampaign();
}
