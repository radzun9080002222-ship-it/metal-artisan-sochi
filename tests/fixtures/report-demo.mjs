// Вымышленный ноябрь для локального просмотра. Нет обращений к файлам отчёта или API.
const round = (n, digits = 2) => Number(n.toFixed(digits));
const sum = (rows, key) => rows.reduce((total, row) => total + row[key], 0);

function campaign(rental) {
  const id = rental ? 202 : 101;
  const phrases = rental
    ? [
        "аренда экскаватора",
        "манипулятор в Адлере",
        "аренда ямобура",
        "грузовик с водителем",
        "перевозка металла",
      ]
    : [
        "каркасы для свай",
        "арматурные каркасы БНС",
        "каркасы по чертежам",
        "армирование буронабивных свай",
        "сварка каркасов в Сочи",
      ];
  const goals = [
    [rental ? "Заявка на аренду" : "Успешная заявка", "lead"],
    ["Клик по телефону", "contact"],
    ["Переход в Telegram", "contact"],
    ["Переход в WhatsApp", "contact"],
    ["Переход в MAX", "contact"],
    ...(rental
      ? [
          ["Открытие формы аренды", "request"],
          ["Подбор по задаче", "filter"],
        ]
      : []),
  ].map(([name, kind], i) => ({ id: id * 10 + i, name, kind }));

  const queries = [];
  const daily = Array.from({ length: 30 }, (_, i) => {
    const date = "2026-11-" + String(i + 1).padStart(2, "0");
    const n = i + (rental ? 6 : 0);
    const clicks = n === 13 ? 0 : (rental ? 12 : 7) + ((n * 7) % 13) + Math.floor(i / 4);
    const visits = Math.max(0, clicks - 1 - (n % 3));
    const cpc = (rental ? 53 : 73) + ((n * 13) % 43);
    if (clicks) {
      const first = Math.ceil(clicks * 0.65);
      [first, clicks - first].forEach((count, j) => {
        const query = phrases[(n + j + 1) % phrases.length];
        queries.push({
          date,
          query,
          keyword: query,
          impressions: null,
          clicks: count,
          spend: count * cpc,
          leads: null,
        });
      });
    }
    const leads = Math.floor(visits / 14) + Number(visits > 0 && n % 4 === 0);
    const counts = [
      leads,
      Math.floor(visits / 10),
      n % 2,
      Number(n % 3 === 1),
      Number(n % 5 === 1),
      Math.ceil(visits / 5),
      Math.ceil(visits / 2),
    ];
    const events = Object.fromEntries(goals.map((goal, j) => [goal.id, visits ? counts[j] : 0]));
    return {
      date,
      clicks,
      spend: clicks * cpc,
      impressions: null,
      visits,
      users: visits ? visits - (n % 2) : 0,
      bounce_rate: visits ? round((100 * Math.floor(visits / 5)) / visits, 1) : null,
      page_depth: visits ? round(1.7 + (n % 9) / 5) : null,
      avg_duration_sec: visits ? 55 + ((n * 17) % 131) : null,
      goals: events,
      leads,
      contact_actions: goals.reduce((s, g) => s + (g.kind === "contact" ? events[g.id] : 0), 0),
    };
  });

  const spend = sum(daily, "spend"),
    clicks = sum(daily, "clicks");
  const visits = sum(daily, "visits"),
    leads = sum(daily, "leads");
  const weighted = (key, digits) =>
    round(daily.reduce((s, day) => s + day[key] * day.visits, 0) / visits, digits);
  const bounce = weighted("bounce_rate", 1);
  // 30 ноября — понедельник. На текущей неделе в выборке один день.
  const monday = daily.at(-1);
  return {
    meta: {
      campaign_id: id,
      campaign_name: rental ? "Демо · Аренда спецтехники" : "Демо · Каркасы БНС",
      counter_id: 100,
      updated_at: "2026-12-01T07:00:00+03:00",
      period_from: daily[0].date,
      period_to: monday.date,
      week_from: monday.date,
      budget_week: rental ? 12500 : 14500,
      cpc_cap: rental ? 110 : 130,
      schedule: "Ежедневно",
      geo: rental ? "Сочи и Адлер" : "Краснодарский край",
      status: "Демонстрационные данные",
      data_source: "Вымышленный пример",
      filter_granularity: "day",
    },
    totals: {
      spend,
      impressions: null,
      clicks,
      ctr: null,
      cpc: round(spend / clicks),
      leads_total: leads,
      contact_actions_total: sum(daily, "contact_actions"),
      conversion_rate: round((100 * leads) / visits),
      cpl: round(spend / leads),
      bounce_rate: bounce,
    },
    weekly: { spend: monday.spend, clicks: monday.clicks },
    metrika: {
      visits,
      users: sum(daily, "users"),
      bounce_rate: bounce,
      page_depth: weighted("page_depth", 2),
      avg_duration_sec: weighted("avg_duration_sec", 0),
    },
    goals: goals.map((goal) => {
      const count = daily.reduce((s, day) => s + day.goals[goal.id], 0);
      return { ...goal, count, cpl: count ? round(spend / count) : null };
    }),
    daily,
    queries,
    notes: ["Все показатели и поисковые фразы вымышлены."],
  };
}

export default function demoReport() {
  return { ...campaign(false), rental: campaign(true), rental_status: "ready" };
}
