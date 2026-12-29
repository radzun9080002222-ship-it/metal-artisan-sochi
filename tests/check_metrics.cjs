#!/usr/bin/env node
// Use the actual Pages bundle, including the production host checks. No sockets or real leads.
const fs = require("node:fs");
const path = require("node:path");
const assert = require("node:assert/strict");
// Optional integration test after build:pages. Requires Node 22+, Playwright and local Chrome.
const { chromium } = require("playwright");
const dist = path.resolve(__dirname, "../dist");
const origin = "https://karkas-invest.ru";
const endpoint = fs
  .readFileSync(path.join(dist, "request/index.html"), "utf8")
  .match(/const endpoint = "(https:\/\/[^"]+\/api\/leads)"/)?.[1];
assert.ok(endpoint, "Built lead endpoint missing");
const firstCampaign = {
  utm_source: "test-yandex",
  utm_medium: "cpc",
  utm_campaign: "test-bns",
  utm_term: "test-keyword",
  utm_content: "test-ad",
  yclid: "55555",
};
const secondCampaign = { utm_source: "test-other", utm_campaign: "test-hiring" };
const failures = [],
  posts = [],
  observed = new Set();
const checks = (condition, message) => {
  if (!condition) failures.push(message);
};
const channels = {
  max: "https://max.ru/",
  telegram: "https://t.me/",
  whatsapp: "https://wa.me/",
  phone: "tel:",
};
let success = false,
  tagCount = 0,
  pageCount = 0;

async function intercept(route) {
  const req = route.request(),
    url = new URL(req.url());
  if (url.origin === origin && req.method() === "GET") {
    const file = path.resolve(
      dist,
      "." + decodeURIComponent(url.pathname),
      url.pathname.endsWith("/") ? "index.html" : "",
    );
    if (file.startsWith(dist + path.sep) && fs.existsSync(file) && fs.statSync(file).isFile()) {
      return route.fulfill({ path: file });
    }
  }
  if (
    url.origin === "https://mc.yandex.ru" &&
    url.pathname === "/metrika/tag.js" &&
    req.method() === "GET"
  ) {
    tagCount++;
    return route.fulfill({ contentType: "application/javascript", body: "/* use ym.a */" });
  }
  if (
    url.href.startsWith("https://max.ru/u/") &&
    req.isNavigationRequest() &&
    req.method() === "GET"
  ) {
    return route.fulfill({ contentType: "text/html", body: "<title>Mock MAX</title>" });
  }
  if (url.href === endpoint && ["POST", "OPTIONS"].includes(req.method())) {
    const headers = {
      "Access-Control-Allow-Origin": origin,
      "Access-Control-Allow-Methods": "POST, OPTIONS",
      "Access-Control-Allow-Headers": "content-type, accept",
    };
    if (req.method() === "OPTIONS") return route.fulfill({ status: 204, headers });
    const fields = await new Response(req.postDataBuffer(), {
      headers: { "content-type": req.headers()["content-type"] },
    }).formData();
    posts.push(Object.fromEntries(fields));
    return route.fulfill({
      status: success ? 200 : 503,
      headers,
      json: { success, message: success ? "OK" : "Тестовая ошибка" },
    });
  }
  failures.push(
    "Blocked unexpected " +
      req.method() +
      " " +
      url.hostname +
      (url.origin === origin ? url.pathname : ""),
  );
  return route.abort("blockedbyclient");
}

async function run(browser) {
  const context = await browser.newContext({
    offline: true,
    serviceWorkers: "block",
    reducedMotion: "reduce",
    viewport: { width: 1370, height: 900 },
  });
  await context.route("**/*", intercept);
  const page = await context.newPage();
  page.setDefaultTimeout(4500);
  page.on("pageerror", (e) => failures.push("Uncaught " + e.message));
  const calls = () => page.evaluate(() => window.ym.a);
  let cursor = 0;
  async function goals(label, expected = {}) {
    const queue = await calls();
    const events = queue.filter((x) => x[1] === "reachGoal");
    const added = events.slice(cursor);
    cursor = events.length;
    const actual = added
      .map((x) => x[2])
      .sort()
      .join(",");
    const names = Object.keys(expected).sort().join(",");
    checks(actual === names, label + ": expected [" + names + "], got [" + actual + "]");
    const init = queue.filter((x) => x[1] === "init");
    checks(init.length === 1, label + ": duplicate or missing init");
    for (const [id, , name, params] of added) {
      observed.add(name);
      checks(id === init[0]?.[0], label + ": wrong counter for " + name);
      for (const [key, value] of Object.entries(expected[name] || {})) {
        checks(params?.[key] === value, label + ": incorrect " + name + "." + key);
      }
    }
  }
  async function goto(url) {
    if (pageCount) await goals("before navigation");
    await page.goto(origin + url);
    await page.waitForFunction(() => window.ym?.a?.some((x) => x[1] === "init"));
    const vacancy = url.startsWith("/vacancies/");
    if (vacancy)
      await page.waitForFunction(() => window.ym.a.some((x) => x[2] === "vacancy_page_view"));
    await page.waitForLoadState("networkidle");
    cursor = 0;
    pageCount++;
    const settings = (await calls()).find((x) => x[1] === "init")[2];
    for (const key of ["clickmap", "trackLinks", "accurateTrackBounce", "webvisor"]) {
      checks(settings[key] === true, "Missing " + key);
    }
    await goals(url, vacancy ? { vacancy_page_view: { page: "vacancies" } } : {});
    console.log("Checked page", new URL(origin + url).pathname);
  }
  async function click(locator) {
    await locator.evaluate((el) => {
      // Install in the final document of each iframe. Never launch a phone or chat app.
      if (el.matches("a[href]") && el.origin !== location.origin) {
        el.addEventListener("click", (event) => event.preventDefault(), { once: true });
      }
      el.scrollIntoView({ block: "center", behavior: "instant" });
    });
    await locator.click();
  }
  async function contacts(selector, list, pageName) {
    for (const channel of list) {
      const link = page.locator(selector + ' a[href^="' + channels[channel] + '"]');
      if ((await link.count()) !== 1) {
        failures.push(selector + " missing or duplicate " + channel);
        continue;
      }
      await click(link);
      const expected = { ["click_" + channel]: { channel } };
      if (pageName) expected.b2c_messenger_click = { page: pageName, channel };
      await goals(selector + " " + channel, expected);
    }
  }
  async function estimate(service, pageName) {
    const link = page.locator(".controls a.action").filter({ hasText: "Рассчитать стоимость" });
    const max = await page
      .locator('.quick-contact a[href^="https://max.ru/u/"]')
      .getAttribute("href");
    assert.equal(await link.getAttribute("href"), max);
    assert.equal(await link.getAttribute("target"), "_blank");
    const [chat] = await Promise.all([
      context.waitForEvent("page", { timeout: 4500 }),
      link.click(),
    ]);
    await chat.waitForURL(max, { timeout: 4500 });
    assert.equal(await chat.title(), "Mock MAX");
    await chat.close();
    assert.equal(await page.getByRole("dialog").count(), 0);
    const expected = { click_max: { channel: "max", place: "estimate", service } };
    if (pageName) {
      expected.b2c_cta_click = { page: pageName, place: "hero" };
      expected.b2c_messenger_click = { page: pageName, channel: "max" };
    }
    await goals("MAX " + service, expected);
  }
  async function submit({ pageName, source, campaign, rent = false, vacancy, error = false }) {
    const frame = page.url().includes("request/") ? page : page.frameLocator("iframe");
    for (const channel of ["whatsapp", "telegram", "max"]) {
      const link = frame.locator('#direct-links a[href^="' + channels[channel] + '"]');
      await link.waitFor({ state: "visible" });
      assert.equal(new URL(await link.getAttribute("href")).search, "");
    }
    if (vacancy) {
      await frame.locator("select#vacancy").waitFor();
      assert.equal(await frame.locator("#vacancy").inputValue(), vacancy);
    }
    await frame.locator('[name="name"]').fill("Тест");
    await frame.locator('[name="phone"]').fill("+70000000000");
    if (rent) {
      await frame.locator("#place").fill("Тестовая площадка");
      await frame.locator("#delivery").fill("2035-02-01");
      await frame.locator("#duration").fill("3 смены");
    }
    await frame.locator('[name="consent"]').check();
    const send = frame.locator("#submit-button");
    const submitted = posts.length;
    if (error) {
      success = false;
      await send.click();
      const fallback = frame.locator('#form-error a[href^="tel:"]');
      await fallback.waitFor();
      assert.equal(posts.length, submitted + 1, "duplicate failed POST");
      await goals(pageName + " failed submission");
      await click(fallback);
      await goals(pageName + " fallback phone", { click_phone: { channel: "phone" } });
      for (const channel of ["whatsapp", "telegram", "max"]) {
        const alternative = frame.locator('#form-error a[href^="' + channels[channel] + '"]');
        assert.equal(new URL(await alternative.getAttribute("href")).search, "");
        await click(alternative);
        await goals(pageName + " fallback " + channel, { ["click_" + channel]: { channel } });
      }
    }
    success = true;
    await send.click();
    await frame.locator("#form-success").waitFor();
    assert.equal(posts.length, submitted + (error ? 2 : 1), "duplicate successful POST");
    const data = posts.at(-1);
    assert.equal(data.consent, "1");
    assert.equal(data.page_url, page.url());
    for (const payload of posts.slice(submitted)) {
      for (const key of Object.keys(firstCampaign)) {
        checks(payload[key] === campaign[key], pageName + ": incorrect campaign field " + key);
      }
    }
    if (rent) {
      assert.match(data.service, /КАМАЗ/);
      assert.match(data.details, /Тестовая площадка[\s\S]*01.02.2035[\s\S]*3 смены/);
    }
    if (vacancy) assert.equal(data.vacancy, vacancy);
    await goals(
      pageName + " submission",
      vacancy
        ? { vacancy_form_submit_success: { vacancy, source } }
        : {
            [rent ? "rental_lead_submit_success" : "lead_submit_success"]: {
              page: pageName,
              source,
              service: data.service,
            },
          },
    );
    console.log("Checked form", pageName, error ? "(error, phone, retry)" : "(success)");
  }

  await goto("/?" + new URLSearchParams(firstCampaign));
  await estimate("Металлоконструкции и каркасы БНС");
  await click(page.getByRole("button", { name: "Следующий слайд" }));
  await estimate("Каркасы БНС");
  await click(page.getByRole("button", { name: "Следующий слайд" }));
  assert.equal(await page.locator(".mast a.action").getAttribute("href"), "/arenda-spetstehniki/");
  await contacts(".quick-contact", ["max", "phone"]);
  const messengers = ["max", "telegram", "whatsapp"];
  await contacts("footer", [...messengers, "phone"]);
  await contacts(".contact .messengers", messengers);
  await click(page.locator(".contact button.action").first());
  await goals("home CTA");
  await submit({ pageName: "index", source: "site_form", campaign: firstCampaign, error: true });

  await goto("/metalloobrabotka/");
  await estimate("Металлообработка", "metalloobrabotka");
  await contacts(".quick-contact", ["max"], "metalloobrabotka");
  await contacts(".contact .messengers", messengers, "metalloobrabotka");
  await contacts("footer .messengers", messengers, "metalloobrabotka");
  await click(page.locator(".drawing button.more").first());
  await goals("B2C CTA", { b2c_cta_click: { page: "metalloobrabotka" } });
  await submit({ pageName: "metalloobrabotka", source: "b2c_form", campaign: firstCampaign });

  await goto("/arenda-spetstehniki/");
  await click(page.locator(".filters button").filter({ hasText: "Перевозка" }));
  await goals("catalog filter", { rental_filter: { task: "Перевозка" } });
  await click(page.locator("#kamaz button.more"));
  await goals("equipment CTA", { rental_request_click: {} });
  await submit({
    pageName: "rent",
    source: "site_form",
    rent: true,
    error: true,
    campaign: firstCampaign,
  });

  await goto("/vacancies/?" + new URLSearchParams(secondCampaign));
  await click(page.locator('#vacancies a[href="#apply"]').nth(1));
  await goals("apply", { vacancy_apply_click: { vacancy: "electrician" } });
  await click(page.locator('#contacts a[href^="tel:"]').first());
  await goals("HR phone", {
    vacancy_phone_click: { vacancy: "electrician" },
    click_phone: { channel: "phone" },
  });
  await submit({
    pageName: "vacancies",
    source: "vacancy_form",
    vacancy: "electrician",
    campaign: secondCampaign,
    error: true,
  });

  await page.setViewportSize({ width: 390, height: 844 });
  await goto("/chastnym/");
  await estimate("Частным лицам", "chastnym");
  await goto("/svarochnye-raboty/");
  await estimate("Сварные изделия для дома", "svarochnye-raboty");
  await goto("/metallokonstruktsii/");
  await estimate("Изготовление металлоконструкций");
  await goto("/karkasy-bns/");
  await estimate("Арматурные каркасы БНС");
  await page.setViewportSize({ width: 1370, height: 900 });
  await click(page.locator(".contact button.action"));
  await goals("BNS form");
  await submit({ pageName: "index", source: "site_form", campaign: secondCampaign });
  await goto("/request/?" + new URLSearchParams(firstCampaign));
  await submit({ pageName: "index", source: "site_form", campaign: firstCampaign, error: true });
  await goto("/vacancy-request/?vacancy=welder&yclid=000999111222333444555");
  await submit({
    pageName: "vacancies",
    source: "vacancy_form",
    vacancy: "welder",
    campaign: { yclid: "000999111222333444555" },
  });
  await goals("last page");
  checks(tagCount === pageCount, "Expected exactly one mocked tag request per page");
  checks(observed.size === 14, "Missing or unexpected goals");
  console.log(
    pageCount,
    "pages,",
    tagCount,
    "stubbed scripts,",
    posts.length,
    "stubbed POSTs,",
    observed.size,
    "distinct goals",
  );
  if (failures.length) throw Error([...new Set(failures)].join("\n"));
  console.log("PASS. Offline interception only.");
}

async function main() {
  const browser = await chromium.launch({
    channel: "chrome",
    headless: true,
    args: ["--disable-background-networking", "--host-resolver-rules=MAP * ~NOTFOUND"],
  });
  try {
    await run(browser);
  } finally {
    await browser.close();
  }
}
main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
