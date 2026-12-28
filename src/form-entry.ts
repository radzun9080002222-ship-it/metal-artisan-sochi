import { bindContactGoals, initAnalytics, readAttribution } from "./lib/analytics";
import { channels } from "./lib/channels";

// В самостоятельной форме нужен свой счётчик. В iframe события получает страница сайта.
if (window.parent === window) {
  readAttribution();
  initAnalytics();
} else {
  bindContactGoals((goal, params) => {
    try {
      window.parent.__karkasFormGoal?.(goal, params);
    } catch {
      // Сторонняя страница не получает события формы.
    }
  });
}

// После сбоя оставляем поля на месте. Ссылки не содержат данных клиента.
const error = document.getElementById("form-error");
error?.addEventListener("delivery-error", () => {
  const links = document.createElement("span");
  for (const [name, url] of channels) {
    const link = document.createElement("a");
    link.target = "_blank";
    link.rel = "noreferrer";
    link.href = url;
    link.textContent = name;
    links.append(link);
  }
  error.append(links);
});
