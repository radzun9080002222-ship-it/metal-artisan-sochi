import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { RouterProvider, type RootRouteOptions } from "@tanstack/react-router";

import { getRouter } from "./router";
import "./styles.css";

const rootElement = document.getElementById("root");

if (!rootElement) {
  throw new Error("Root element #root was not found");
}

// Старые закладки, внешние ссылки и рекламные объявления могут вести на index.html.
// Нормализуем только известный документ. Параметры кампании остаются в исходном виде.
const url = new URL(location.href);
const canonical = document.querySelector<HTMLLinkElement>('link[rel="canonical"]');
const canonicalPath = canonical && new URL(canonical.href).pathname;
if (
  canonicalPath &&
  (url.pathname === canonicalPath + "index.html" || url.pathname + "/" === canonicalPath)
) {
  url.pathname = canonicalPath;
  history.replaceState(history.state, "", url);
}

// В Pages за <html> и <head> отвечает статический документ.
const router = getRouter();
const rootOptions = router.routeTree.options as RootRouteOptions;
rootOptions.shellComponent = undefined;

// Сохраняем видимый HTML до готовности маршрута, в том числе при медленной загрузке.
void router.load().then(() => {
  createRoot(rootElement).render(
    <StrictMode>
      <RouterProvider router={router} />
    </StrictMode>,
  );
});
