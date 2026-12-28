import { mkdir, readdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { createMemoryHistory, RouterProvider } from "@tanstack/react-router";
import { runnerImport } from "vite";

const outputDir = path.resolve(process.argv[2] ?? "dist");
const origin = "https://karkas-invest.ru";
const template = await readFile(path.join(outputDir, "index.html"), "utf8");
const sitemap = await readFile(path.join(outputDir, "sitemap.xml"), "utf8");
const pageHead = /<!-- page:start -->[\s\S]*?<!-- page:end -->/;
const root = '<div id="root"></div>';
if (!pageHead.test(template) || !template.includes(root)) {
  throw new Error("В шаблоне Pages отсутствует блок page:start…page:end или пустой #root");
}

const sochi = [{ "@type": "City", name: "Сочи" }];
const delivery = [{ "@type": "Country", name: "Россия" }, "СНГ"];
const contractors = "Строительные организации и подрядчики";
const allCustomers = "Организации и частные заказчики";

const routes = {
  "/": {}, // У главной собственные метаданные и preload изображения в index.html.
  "/karkasy-bns/": {
    image: ["/assets/karkas-yard.webp", 1280, 1280, "Готовые каркасы буронабивных свай"],
    service: "Изготовление арматурных каркасов для буронабивных свай",
    audience: contractors,
    area: delivery,
  },
  "/metallokonstruktsii/": {
    image: ["/assets/karkas-production.webp", 1013, 760, "Производственная площадка в Адлере"],
    service: "Изготовление и монтаж металлоконструкций",
    audience: contractors,
    area: delivery,
  },
  "/arenda-spetstehniki/": {
    image: ["/assets/excavator-hero.webp", 1961, 802, "Аренда спецтехники в Сочи"],
    service: "Аренда спецтехники и грузового транспорта",
    audience: allCustomers,
    area: sochi,
  },
  "/chastnym/": {
    service: "Изготовление металлоизделий на заказ",
    audience: "Частные лица",
    area: sochi,
  },
  "/metalloobrabotka/": {
    service: "Металлообработка и изготовление металлоизделий",
    audience: allCustomers,
    area: sochi,
  },
  "/svarochnye-raboty/": {
    service: "Изготовление и монтаж сварных металлоизделий",
    audience: allCustomers,
    area: sochi,
  },
  "/vacancies/": {
    image: ["/assets/vacancy-crane-rigger.webp", 1536, 1024, "Крановщик-стропальщик в цехе"],
  },
};

function metadata(url, { title, description, ogTitle, ogDescription, image }) {
  const [src, width, height, alt] = image ?? ["/og-image.png", 1200, 630, "Каркас Инвест"];
  const tags = [
    createElement("title", null, title),
    createElement("link", { rel: "canonical", href: url }),
    createElement("meta", { name: "description", content: description }),
    createElement("meta", { property: "og:url", content: url }),
    createElement("meta", { property: "og:title", content: ogTitle ?? title }),
    createElement("meta", { property: "og:description", content: ogDescription ?? description }),
    createElement("meta", { property: "og:image", content: origin + src }),
    createElement("meta", { property: "og:image:width", content: width }),
    createElement("meta", { property: "og:image:height", content: height }),
    createElement("meta", { property: "og:image:alt", content: alt }),
    createElement("meta", { name: "twitter:title", content: title }),
    createElement("meta", { name: "twitter:description", content: description }),
    createElement("meta", { name: "twitter:image", content: origin + src }),
  ];
  return tags.map((tag) => renderToStaticMarkup(tag)).join("\n    ");
}

function jsonLd(data) {
  const json = JSON.stringify({ "@context": "https://schema.org", ...data }).replaceAll(
    "<",
    "\\u003c",
  );
  return `<script type="application/ld+json">${json}</script>`;
}

function serviceLd(url, { service, description, area, audience }) {
  if (!service) return "";
  return jsonLd({
    "@type": "Service",
    name: service,
    serviceType: service,
    description,
    url,
    provider: { "@id": origin + "/#organization" },
    areaServed: area,
    audience: { "@type": "Audience", audienceType: audience },
  });
}

// Вопросы и ответы берём из статической разметки Faq, чтобы не хранить копии текста.
function faqLd(html) {
  const section = html.match(/<section\b[^>]* id="faq"[^>]*>(.*?)<\/section>/s);
  if (!section) return "";
  const pairs = section[1].matchAll(
    /<details\b[^>]*>\s*<summary\b[^>]*>([^<]+)(?:<svg\b.*?<\/svg>)?<\/summary>\s*<p\b[^>]*>([^<]+)<\/p>\s*<\/details>/gs,
  );
  const text = (value) =>
    value
      .trim()
      .replaceAll("&quot;", '"')
      .replaceAll("&#x27;", "'")
      .replaceAll("&lt;", "<")
      .replaceAll("&gt;", ">")
      .replaceAll("&amp;", "&");
  const mainEntity = Array.from(pairs, ([, question, answer]) => ({
    "@type": "Question",
    name: text(question),
    acceptedAnswer: { "@type": "Answer", text: text(answer) },
  }));
  return mainEntity.length ? jsonLd({ "@type": "FAQPage", mainEntity }) : "";
}

// Vite загружает тот же граф TSX, что и клиент, без запуска сервера или записи SSR-бандла.
const {
  module: { getRouter },
} = await runnerImport(path.resolve("src/router.tsx"), {
  resolve: { alias: { "@": path.resolve("src") } },
});

async function prerender(pathname) {
  const router = getRouter();
  router.routeTree.update({ shellComponent: undefined });
  router.update({
    history: createMemoryHistory({ initialEntries: [pathname] }),
    trailingSlash: "always",
    scrollRestoration: false,
  });
  await router.load();
  const leaf = router.state.matches.at(-1);
  if (router.state.statusCode !== 200 || leaf?.pathname !== (pathname.slice(0, -1) || "/")) {
    throw new Error(`Не удалось загрузить маршрут ${pathname}`);
  }
  const html = renderToStaticMarkup(createElement(RouterProvider, { router }));
  if (!html.includes("<h1") || /<(?:html|head|body)\b/i.test(html)) {
    throw new Error(`Некорректный HTML маршрута ${pathname}`);
  }
  const meta = leaf.meta ?? [];
  const title = meta.find((tag) => tag.title)?.title;
  const description = meta.find((tag) => tag.name === "description")?.content;
  if (pathname !== "/" && (!title || !description)) {
    throw new Error(`У маршрута ${pathname} отсутствует title или description`);
  }
  return {
    // React 19 добавляет preload для картинок. Приоритетные ресурсы уже указаны в <head>.
    body: html.replace(/^(?:<link rel="preload" as="image" [^>]+>)+/, ""),
    title,
    description,
    ogTitle: meta.find((tag) => tag.property === "og:title")?.content,
    ogDescription: meta.find((tag) => tag.property === "og:description")?.content,
  };
}

for (const [pathname, config] of Object.entries(routes)) {
  const url = origin + pathname;
  if (!sitemap.includes(`<loc>${url}</loc>`)) throw new Error(`${url} отсутствует в sitemap.xml`);
  const { body, ...meta } = await prerender(pathname);
  const route = { ...config, ...meta };
  const page = pathname === "/" ? template : template.replace(pageHead, () => metadata(url, route));
  const html = page
    .replace("</head>", () => serviceLd(url, route) + faqLd(body) + "</head>")
    .replace(root, () => `<div id="root">${body}</div>`);
  const directory = path.join(outputDir, pathname);
  await mkdir(directory, { recursive: true });
  await writeFile(path.join(directory, "index.html"), html);
}

// Подключаем тот же счётчик к статическим формам. Загрузка аналитики не блокирует форму.
const assets = await readdir(path.join(outputDir, "assets"));
const tracking = assets.find((name) => /^form-entry-[\w-]+\.js$/.test(name));
if (!tracking) throw new Error("Сборка аналитики форм отсутствует");
for (const form of ["request", "vacancy-request"]) {
  const file = path.join(outputDir, form, "index.html");
  const html = await readFile(file, "utf8");
  await writeFile(
    file,
    html.replace("</head>", `<script type="module" src="/assets/${tracking}"></script></head>`),
  );
}
