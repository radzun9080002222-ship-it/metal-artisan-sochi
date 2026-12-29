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

// Каналы доступны до отправки и при сбое. Данные из полей в ссылки не передаём.
const links = document.getElementById("direct-links");
if (links) {
  for (const [name, url] of channels) {
    const link = document.createElement("a");
    link.target = "_blank";
    link.rel = "noreferrer";
    link.href = url;
    link.textContent = name;
    links.append(link);
  }
  links.parentElement?.removeAttribute("hidden");
}
