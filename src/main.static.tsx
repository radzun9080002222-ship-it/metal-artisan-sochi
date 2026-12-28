import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { RouterProvider, type RootRouteOptions } from "@tanstack/react-router";

import { getRouter } from "./router";
import "./styles.css";

const rootElement = document.getElementById("root");

if (!rootElement) {
  throw new Error("Root element #root was not found");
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
