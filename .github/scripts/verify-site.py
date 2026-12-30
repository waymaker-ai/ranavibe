"""Check rendered public entry pages and sitemap without contacting a live site."""
import sys
from html.parser import HTMLParser
from pathlib import Path
from xml.etree import ElementTree

PAGES = ("", "/assessment", "/governance", "/checklist", "/playground", "/docs/quick-start", "/docs/mcp", "/blog")
ORIGIN = "https://cofounder.cx"


class Page(HTMLParser):
    def __init__(self):
        super().__init__()
        self.titles = []
        self.heading_count = 0
        self.in_title = False
        self.canonical = []
        self.descriptions = []
        self.noindex = False

    def handle_starttag(self, tag, attrs):
        fields = dict(attrs)
        if tag == "title":
            self.in_title = True
            self.titles.append("")
        elif tag == "h1":
            self.heading_count += 1
        elif tag == "link" and fields.get("rel") == "canonical":
            self.canonical.append(fields.get("href"))
        elif tag == "meta":
            name = (fields.get("name") or "").lower()
            value = (fields.get("content") or "").strip()
            if name == "description":
                self.descriptions.append(value)
            if name in ("robots", "googlebot") and "noindex" in value.lower():
                self.noindex = True

    def handle_data(self, data):
        if self.in_title:
            self.titles[-1] += data

    def handle_endtag(self, tag):
        if tag == "title":
            self.in_title = False


def verify(build):
    sitemap = ElementTree.parse(build / "sitemap.xml.body")
    locations = [node.text for node in sitemap.findall(".//{*}loc")]
    failures = []
    for route in PAGES:
        path = build / ((route.lstrip("/") or "index") + ".html")
        page = Page()
        page.feed(path.read_text(encoding="utf-8"))
        page.close()
        url = ORIGIN + route
        checks = {
            "page title": len(page.titles) == 1 and page.titles[0].strip(),
            "main heading": page.heading_count == 1,
            "description": len(page.descriptions) == 1 and page.descriptions[0],
            "canonical": page.canonical == [url],
            "indexing": not page.noindex,
            "sitemap": locations.count(url) == 1,
        }
        for field, ok in checks.items():
            if not ok:
                failures.append(f"{route or '/'} failed the {field} check")
    if failures:
        raise SystemExit("\n".join(failures))
    print(f"Verified titles, headings, descriptions, canonicals, indexing directives and sitemap entries for {len(PAGES)} pages.")


if __name__ == "__main__":
    verify(Path(sys.argv[1] if len(sys.argv) > 1 else "website/.next/server/app"))
