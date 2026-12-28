// Optional local preview after build:pages. Only synthetic data is embedded.
// No login script, report fetch, tokens or local session access in this preview.
import { mkdir, readFile, writeFile } from "node:fs/promises";
import demoReport from "./fixtures/report-demo.mjs";
const html = await readFile(new URL("../dist/report/index.html", import.meta.url), "utf8");
const out = new URL("../dist/report-demo/", import.meta.url);
await mkdir(out, { recursive: true });
const template = html
  .slice(0, html.indexOf('<main id="gate">'))
  .replace("<title>", "<title>Демонстрация · ");
const data = JSON.stringify(demoReport()).replaceAll("<", "\\u003c");
const demo =
  template +
  `<main class="wrap" id="app"></main>
<script type="module">
import {mountReport} from "/report/dashboard.js";
mountReport(${data}, {demo:true});
</script></body></html>`;
if (demo.includes("PIN_HASH") || demo.includes("data.json"))
  throw Error("Unexpected preview source");
await writeFile(new URL("index.html", out), demo);
