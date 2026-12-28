"""Smoke checks on the GitHub Pages output. Build with npm run build:pages first."""

import json
import re
import unittest
from html.parser import HTMLParser
from pathlib import Path
from urllib.parse import urljoin, urlsplit
from xml.etree import ElementTree

BUILD = Path(__file__).resolve().parents[1] / "dist"
SITE = "https://karkas-invest.ru"


class Page(HTMLParser):
    def __init__(self, path):
        super().__init__()
        self.html = (BUILD / path.lstrip("/") / "index.html").read_text(encoding="utf-8")
        self.ids, self.links, self.canonicals, self.assets = [], [], [], []
        self.headings = 0
        self.feed(self.html)

    def handle_starttag(self, tag, attributes):
        attrs = dict(attributes)
        if "id" in attrs:
            self.ids.append(attrs["id"])
        if tag == "h1":
            self.headings += 1
        if tag == "link" and attrs.get("rel") == "canonical":
            self.canonicals.append(attrs["href"])
        if tag == "a":
            self.links.append(attrs["href"])
        if tag in {"img", "iframe", "script"} and "src" in attrs:
            self.assets.append(attrs["src"])
        if tag == "link" and attrs.get("rel") in {"stylesheet", "icon", "preload"}:
            self.assets.append(attrs["href"])


@unittest.skipUnless((BUILD / "index.html").exists(), "Run build:pages first")
class PublicSiteTests(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        locations = ElementTree.parse(BUILD / "sitemap.xml").findall(".//{*}loc")
        cls.pages = {urlsplit(loc.text).path: Page(urlsplit(loc.text).path) for loc in locations}

    def test_metadata_and_prerender(self):
        for path, page in self.pages.items():
            with self.subTest(path=path):
                self.assertEqual(page.canonicals, [SITE + path])
                self.assertEqual(page.headings, 1)
                self.assertEqual(page.html.count("<title>"), 1)
                self.assertEqual(page.html.count('name="description"'), 1)
                self.assertEqual(len(page.ids), len(set(page.ids)))
                for block in re.findall(r'<script type="application/ld\+json">(.*?)</script>', page.html, re.S):
                    self.assertIn("@type", json.loads(block))

    def test_navigation_and_assets(self):
        for path, page in self.pages.items():
            with self.subTest(path=path):
                for asset in page.assets:
                    url = urlsplit(urljoin(SITE + path, asset))
                    self.assertEqual(url.hostname, "karkas-invest.ru")
                    target = BUILD / url.path.lstrip("/")
                    self.assertTrue(target.is_file() or (target / "index.html").is_file(), asset)
                for href in page.links:
                    url = urlsplit(urljoin(SITE + path, href))
                    if url.hostname == "karkas-invest.ru":
                        self.assertIn(url.path, self.pages)
                        if url.fragment:
                            self.assertIn(url.fragment, self.pages[url.path].ids)
                if path != "/privacy/":
                    self.assertIn("/arenda-spetstehniki/", page.links)
                    self.assertIn("/karkasy-bns/", page.links)

    def test_catalogue(self):
        page = self.pages["/arenda-spetstehniki/"]
        self.assertEqual(page.html.count('class="machine"'), 6)
        self.assertEqual(len(set(src for src in page.assets if "/assets/fleet/" in src)), 6)
        for model in ["SWE135E-3H", "SWE90UF", "53215-15", "KOLUMAN S-3", "ГАЗель", "Соболь"]:
            self.assertIn(model, page.html)
