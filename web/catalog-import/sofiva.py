"""Enumerate the public SofiVa catalog and its gallery URLs using only Python's standard library."""
import argparse
from collections import Counter
from datetime import datetime, timezone
from html.parser import HTMLParser
import json
from pathlib import Path
import re
import tempfile
import time
from urllib.error import HTTPError
from urllib.parse import quote, urlencode, urljoin, urlsplit
from urllib.request import Request, urlopen
from urllib.robotparser import RobotFileParser

CATALOG = "https://sofiva.ru/catalog"
PRODUCTS = "https://sofiva-api.ru/products"
# The catalog's gallery formatter resolves relative photo paths against this media origin.
MEDIA_BASE = "https://sofiva.onrender.com/"
USER_AGENT = "MirseaCatalogResearch/1.0"
BATCH = 100


def read_url(url):
    request = Request(url, headers={"User-Agent": USER_AGENT, "Accept": "*/*"})
    with urlopen(request, timeout=40) as response:
        return response.read()


def robots(origin):
    url = urljoin(origin, "/robots.txt")
    parser = RobotFileParser(url)
    try:
        lines = read_url(url).decode("utf-8-sig").splitlines()
        status = 200
    except HTTPError as error:
        if error.code not in (404, 410):
            raise
        lines = []
        status = error.code
    parser.parse(lines)
    return parser, {"url": url, "httpStatus": status}


class CatalogPage(HTMLParser):
    def __init__(self):
        super().__init__()
        self.footer = []
        self.footer_depth = 0
        self.links = set()

    def handle_starttag(self, tag, attrs):
        if tag == "footer":
            self.footer_depth += 1
        if tag == "a":
            href = dict(attrs).get("href")
            if href:
                self.links.add(urljoin(CATALOG, href))

    def handle_endtag(self, tag):
        if tag == "footer":
            self.footer_depth -= 1

    def handle_data(self, data):
        if self.footer_depth and "©" in data:
            self.footer.append(" ".join(data.split()))


def normalize(item):
    # One API fixture exposes these literal Swagger-style placeholders across the identity fields.
    if all(item.get(key) == "string" for key in ("id", "name", "category", "material")):
        return None
    product_id = item["id"]
    title = item["name"]
    if not product_id or not title:
        raise ValueError("Public product is missing its catalog identifier or title.")
    images = []
    for path in item["photos"] or []:
        url = urljoin(MEDIA_BASE, path)
        if urlsplit(url).scheme not in ("http", "https"):
            raise ValueError(f"Unexpected photo URL scheme for {product_id}")
        if url not in images:
            images.append(url)
    details = item.get("stones") or []
    price = item.get("price")
    return {
        "id": product_id, "title": title,
        "url": urljoin(CATALOG, "/product/" + quote(product_id, safe="")),
        "category": item.get("category"), "images": images, "sku": item.get("sku"),
        "brand": item.get("brand"), "material": item.get("material"),
        "stones": list(dict.fromkeys(stone["name"] for stone in details if stone.get("name"))),
        "stoneDetails": details, "size": item.get("size"), "weight": item.get("weight"),
        "weights": item.get("weights"),
        # Product cards and detail pages print "$". No ISO currency code is supplied by the feed.
        "price": price, "currency": item.get("currency") or ("$" if price is not None else None),
        "source": "sofiva",
    }


def save_json(path, data):
    path.parent.mkdir(parents=True, exist_ok=True)
    with tempfile.NamedTemporaryFile("w", encoding="utf-8", dir=path.parent, delete=False) as handle:
        tmp = Path(handle.name)
        try:
            json.dump(data, handle, ensure_ascii=False, indent=2, allow_nan=False)
            handle.write("\n")
        except BaseException:
            tmp.unlink(missing_ok=True)
            raise
    try:
        tmp.replace(path)
    finally:
        tmp.unlink(missing_ok=True)


def collect():
    page_rules, page_robot_info = robots(CATALOG)
    feed_rules, feed_robot_info = robots(PRODUCTS)
    if not page_rules.can_fetch(USER_AGENT, CATALOG):
        raise ValueError("The site's robots.txt disallows this catalog.")
    catalog = CatalogPage()
    catalog.feed(read_url(CATALOG).decode("utf-8"))
    page_count = offset = 0
    total = None
    records = {}
    excluded = []
    seen_ids = set()
    delay = max(0.5, feed_rules.crawl_delay(USER_AGENT) or 0)
    # The public Nuxt catalog's own getProducts requests 100 items at a time using limit/offset.
    while total is None or offset < total:
        url = PRODUCTS + "?" + urlencode({"limit": BATCH, "offset": offset})
        if not feed_rules.can_fetch(USER_AGENT, url):
            raise ValueError("The product service's robots.txt disallows its catalog feed.")
        if page_count:
            time.sleep(delay)
        batch = json.loads(read_url(url))
        page_count += 1
        total = batch["total"] if total is None else total
        items = batch["items"]
        if batch["total"] != total or batch["offset"] != offset or (not items and offset != total):
            raise ValueError("Catalog pagination changed during extraction. Rerun for a consistent snapshot.")
        for item in items:
            product_id = item["id"]
            if product_id in seen_ids:
                raise ValueError(f"Overlapping catalog pages contain {product_id!r}. Rerun the snapshot.")
            seen_ids.add(product_id)
            record = normalize(item)
            if record is None:
                excluded.append({"id": product_id, "reason": "Literal upstream placeholder fields"})
            else:
                records[product_id] = record
        offset += len(items)
    if offset != total or len(records) + len(excluded) != total:
        raise ValueError("The number of collected records differs from the published listing total.")
    rows = list(records.values())
    photos = [url for row in rows for url in row["images"]]
    unique_photos = set(photos)
    summary = {
        "fetchedAt": datetime.now(timezone.utc).isoformat(), "catalog": CATALOG, "feed": PRODUCTS,
        "robots": [page_robot_info, feed_robot_info], "feedTotal": total, "pages": page_count,
        "products": len(rows), "excluded": excluded, "imageReferences": len(photos),
        "uniqueImageUrls": len(unique_photos), "productsWithoutImages": sum(not row["images"] for row in rows),
        "imageHosts": dict(Counter(urlsplit(url).netloc for url in unique_photos).most_common()),
        "imageExtensions": dict(Counter(Path(urlsplit(url).path).suffix.lower() for url in unique_photos).most_common()),
        "categories": dict(Counter(row["category"] for row in rows).most_common()),
        "missingPrices": sum(row["price"] is None for row in rows),
        "currencyEvidence": "Product cards and detail pages append $. The feed does not specify an ISO code.",
        "rights": {"source": CATALOG, "footer": catalog.footer,
                   "publicLicenseClaim": None,
                   "termsLinksOnCatalog": sorted(link for link in catalog.links if re.search(
                       r"privacy|policy|terms|license|agreement|oferta|offer|uslovi", link, re.I))},
        "mediaHandling": "Only image URLs are read. Gallery files are not requested.",
    }
    return rows, summary


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--output", type=Path, default=Path("/tmp/mirsea-imports/sofiva.json"))
    args = parser.parse_args()
    rows, summary = collect()
    save_json(args.output, rows)
    save_json(args.output.with_suffix(".summary.json"), summary)
    print(json.dumps(summary, ensure_ascii=False, indent=2))
