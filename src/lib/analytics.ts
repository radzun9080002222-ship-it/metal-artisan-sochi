const METRIKA_ID = Number(import.meta.env.VITE_YANDEX_METRIKA_ID || "110755114");

const UTM_KEYS = [
  "utm_source",
  "utm_medium",
  "utm_campaign",
  "utm_content",
  "utm_term",
  "yclid",
] as const;

type Attribution = Partial<Record<(typeof UTM_KEYS)[number], string>>;
type MetrikaFunction = ((...args: unknown[]) => void) & {
  a?: unknown[][];
  l?: number;
};

declare global {
  interface Window {
    ym?: MetrikaFunction;
    __karkasAnalyticsBound?: boolean;
    __karkasFormGoal?: typeof reachGoal;
    __karkasAttribution?: Attribution;
  }
}

function analyticsEnabled() {
  return (
    typeof window !== "undefined" &&
    ["https://karkas-invest.ru", "https://www.karkas-invest.ru"].includes(window.location.origin) &&
    Number.isInteger(METRIKA_ID) &&
    METRIKA_ID > 0
  );
}

export function reachGoal(goal: string, params: Record<string, unknown> = {}) {
  if (!analyticsEnabled()) return;
  window.ym?.(METRIKA_ID, "reachGoal", goal, params);
}

export function initAnalytics() {
  if (!analyticsEnabled() || window.__karkasAnalyticsBound) return;
  window.__karkasAnalyticsBound = true;
  window.__karkasFormGoal = reachGoal;

  if (!window.ym) {
    const queue: MetrikaFunction = (...args: unknown[]) => {
      (queue.a ||= []).push(args);
    };
    queue.l = Date.now();
    window.ym = queue;
  }

  const scriptSource = `https://mc.yandex.ru/metrika/tag.js?id=${METRIKA_ID}`;
  if (!document.querySelector(`script[src="${scriptSource}"]`)) {
    const script = document.createElement("script");
    script.async = true;
    script.src = scriptSource;
    document.head.appendChild(script);
  }

  window.ym(METRIKA_ID, "init", {
    clickmap: true,
    trackLinks: true,
    accurateTrackBounce: true,
    webvisor: true,
  });

  bindContactGoals(reachGoal);
}

export function bindContactGoals(report: typeof reachGoal) {
  document.addEventListener("click", (event) => {
    if (!(event.target instanceof Element)) return;
    const link = event.target.closest<HTMLAnchorElement>("a[href]");
    if (!link) return;

    if (link.protocol === "tel:") report("click_phone", { channel: "phone" });
    if (link.hostname === "max.ru") {
      const service = link.dataset.estimateService;
      report("click_max", { channel: "max", ...(service && { place: "estimate", service }) });
    }
    if (link.hostname === "wa.me") report("click_whatsapp", { channel: "whatsapp" });
    if (link.hostname === "t.me") report("click_telegram", { channel: "telegram" });
  });
}

export function readAttribution(): Attribution {
  if (typeof window === "undefined") return {};

  const current: Attribution = {};
  const search = new URLSearchParams(window.location.search);
  for (const key of UTM_KEYS) {
    const value = search.get(key);
    if (value) current[key] = value;
  }

  // При новом рекламном входе старый yclid и недостающие UTM не относятся к этой кампании.
  try {
    if (Object.keys(current).length) {
      sessionStorage.setItem("lead_attribution", JSON.stringify(current));
    } else {
      const saved = JSON.parse(sessionStorage.getItem("lead_attribution") || "{}");
      for (const key of UTM_KEYS) {
        if (typeof saved?.[key] === "string" && saved[key]) current[key] = saved[key];
      }
    }
  } catch {
    // Даже при выключенном хранилище форма получит метки текущего URL.
  }
  window.__karkasAttribution = current;
  return current;
}
