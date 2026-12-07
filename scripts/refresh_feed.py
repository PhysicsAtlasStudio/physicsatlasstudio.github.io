"""Collect a small, field-balanced reading list from the public arXiv RSS feeds."""

from datetime import datetime, timezone
from email.utils import parsedate_to_datetime
import json
from pathlib import Path
import re
import sys
import time
from urllib.error import URLError
from urllib.request import Request, urlopen
from xml.etree import ElementTree


FEED = Path(__file__).resolve().parents[1] / "feed.json"
# Quotas give quantum papers extra space and keep smaller fields visible.
SOURCES = [
    ("quant-ph", "Quantum physics", 6),
    ("astro-ph", "Astrophysics", 2),
    ("cond-mat", "Condensed matter", 2),
    ("gr-qc", "Gravitation", 2),
    ("hep-ex+hep-ph+hep-th+hep-lat", "Particle physics", 2),
    ("nucl-ex+nucl-th", "Nuclear physics", 2),
    ("physics.optics", "Optics", 2),
    ("physics.flu-dyn", "Fluid dynamics", 2),
    ("physics.plasm-ph", "Plasma physics", 2),
    ("physics.bio-ph", "Biophysics", 2),
    ("nlin", "Nonlinear dynamics", 2),
    ("physics.ao-ph+physics.geo-ph", "Earth and atmosphere", 2),
    ("physics.class-ph+math-ph+physics.comp-ph", "Classical and mathematical physics", 2),
]


def fetch(category, field):
    request = Request("https://rss.arxiv.org/rss/" + category,
                      headers={"User-Agent": "PhysicsAtlas/1.0 (educational RSS reader)"})
    with urlopen(request, timeout=30) as response:
        channel = ElementTree.parse(response).find("channel")
    if channel is None:
        raise ValueError("Missing RSS channel")
    papers = []
    for item in channel.findall("item"):
        kind = item.findtext("{http://arxiv.org/schemas/atom}announce_type")
        if kind not in ("new", "cross"):
            continue
        url = item.findtext("link", "").strip()
        title = " ".join(item.findtext("title", "").split())
        if not title or not re.fullmatch(r"https://arxiv\.org/abs/[0-9]{4}\.[0-9]{4,5}(?:v\d+)?", url):
            continue
        date = parsedate_to_datetime(item.findtext("pubDate")).date().isoformat()
        papers.append({"title": title, "field": field, "url": url, "date": date})
    return papers


def main():
    old = json.loads(FEED.read_text(encoding="utf-8")) if FEED.exists() else {"items": []}
    items, seen = [], set()
    successful = 0
    for index, (category, field, limit) in enumerate(SOURCES):
        if index:
            time.sleep(3)
        try:
            candidates = fetch(category, field)
            successful += 1
        except (OSError, URLError, ValueError, TypeError, ElementTree.ParseError) as error:
            print(f"{category}: {error}", file=sys.stderr)
            candidates = []
        # Empty weekend feeds and a temporarily unavailable source retain prior papers.
        candidates.extend(item for item in old["items"] if item["field"] == field)
        selected = 0
        for item in candidates:
            if item["url"] not in seen:
                seen.add(item["url"])
                items.append(item)
                selected += 1
                if selected == limit:
                    break
    if successful == 0 or not items:
        raise SystemExit("No feeds available. Retaining the previous snapshot.")
    if items == old["items"]:
        return
    stamp = datetime.now(timezone.utc).date().isoformat()
    payload = json.dumps({"updated": stamp, "items": items}, indent=2, ensure_ascii=False)
    temp = FEED.with_suffix(".tmp")
    temp.write_text(payload + "\n", encoding="utf-8")
    temp.replace(FEED)


if __name__ == "__main__":
    main()
