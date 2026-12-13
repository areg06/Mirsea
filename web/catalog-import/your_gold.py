"""Import public Your Gold catalog metadata. Galleries remain ordered source URLs.

Run: python web/catalog-import/your_gold.py --output /tmp/mirsea-imports/your-gold.json
The distinct data origin below is the feed loaded by the public /catalog page.
"""
import argparse
from collections import Counter
from datetime import datetime, timezone
import json
from pathlib import Path
from tempfile import NamedTemporaryFile
from time import sleep
from urllib.error import HTTPError
from urllib.parse import unquote, urlencode, urlsplit
from urllib.request import Request, urlopen
from urllib.robotparser import RobotFileParser
from xml.etree import ElementTree

SITE = "https://your-gold.ru"
FEED = "https://sofiva-api.ru"
GALLERY_HOST = "sofiva-products.hb.ru-msk.vkcloud-storage.ru"
AGENT = "MirseaCatalogImport/1.0"
BRANDS = {
    "van_cleef": "Van Cleef & Arpels", "cartier": "Cartier", "graff": "Graff", "messika": "Messika",
    "chopard": "Chopard", "bulgari": "Bulgari", "tiffany": "Tiffany & Co.", "hermes": "Hermès",
    "boucheron": "Boucheron", "chaumet": "Chaumet", "dior": "Dior", "sofiva": "YourGold",
    "harry_winston": "Harry Winston", "roberto_coin": "Roberto Coin", "mercury": "Mercury",
    "louis_vuitton": "Louis Vuitton",
}


def read_url(url):
    req = Request(url, headers={"User-Agent": AGENT})
    with urlopen(req, timeout=40) as response:
        return response.read()


def robots(origin):
    url = origin + "/robots.txt"
    policy = RobotFileParser(url)
    try:
        lines = read_url(url).decode("utf-8-sig").splitlines()
    except HTTPError as exc:
        if exc.code not in (404, 410):
            raise
        lines = []
    policy.parse(lines)
    return policy


def text(value):
    if not isinstance(value, str):
        return None
    value = value.strip()
    return value if value and value.lower() != "string" else None


def image_url(url):
    target = urlsplit(url)
    if target.scheme != "https" or target.netloc != GALLERY_HOST or not target.path.startswith("/") or target.fragment:
        raise ValueError("Unrecognized Your Gold gallery URL: " + url)
    return url


def normalized(row, canonical):
    brand = text(row.get("brand"))
    gems = [{key: value for key, value in info.items() if value is not None and value != "string"}
            for info in row.get("stones") or [] if text(info.get("name"))]
    images = list(dict.fromkeys(image_url(url) for url in row.get("photos") or []))
    return {
        "id": row["id"], "title": text(row["name"]), "url": canonical, "category": text(row.get("category")),
        "images": images, "sku": text(row.get("sku")), "material": text(row.get("material")),
        "stones": list(dict.fromkeys(gem["name"] for gem in gems)), "stoneDetails": gems,
        "price": row.get("price"), "currency": None, "currencySymbol": "$" if row.get("price") is not None else None,
        "brand": BRANDS.get(brand, brand), "brandId": brand, "sizes": row.get("size") or [],
        "weightGrams": row.get("weight"), "weightsBySizeGrams": row.get("weights") or {},
        "source": "your-gold",
    }


def write_json(path, value):
    path.parent.mkdir(parents=True, exist_ok=True)
    with NamedTemporaryFile("w", dir=path.parent, prefix=path.name + ".", encoding="utf-8", delete=False) as dest:
        temp = Path(dest.name)
        try:
            json.dump(value, dest, ensure_ascii=False, indent=2, allow_nan=False)
            dest.write("\n")
        except BaseException:
            temp.unlink(missing_ok=True)
            raise
    temp.replace(path)


def import_rows(sitemap_xml, batches, output, stats_path, gallery_policy):
    urls = {}
    for location in ElementTree.fromstring(sitemap_xml).iterfind(".//{*}loc"):
        url = (location.text or "").strip()
        parsed = urlsplit(url)
        if parsed.scheme == "https" and parsed.netloc == "your-gold.ru" and parsed.path.startswith("/product/"):
            slug = unquote(parsed.path.removeprefix("/product/"))
            if slug in urls:
                raise ValueError("Duplicate product URL in source sitemap: " + slug)
            urls[slug] = url

    all_rows = {}
    offset = 0
    expected_count = None
    pages = 0
    for page in batches:
        if page["offset"] != offset or (expected_count is not None and page["total"] != expected_count):
            raise ValueError("Source pagination changed during the import. Retry with a fresh snapshot.")
        expected_count = page["total"]
        pages += 1
        for row in page["items"]:
            slug = row["id"]
            if slug in all_rows:
                raise ValueError("Duplicate source product: " + slug)
            all_rows[slug] = row
        offset += len(page["items"])
    if set(all_rows) != set(urls) or expected_count != len(urls):
        raise ValueError("Public sitemap and paginated feed disagree. The previous output has been preserved.")

    records = []
    excluded = []
    for slug, url in urls.items():
        row = all_rows[slug]
        if slug == "string" and not text(row.get("name")) and not text(row.get("category")):
            excluded.append({"url": url, "reason": "Source placeholder record"})
            continue
        rec = normalized(row, url)
        if not rec["title"]:
            raise ValueError("Missing title on source product: " + url)
        records.append(rec)
    galleries = [url for rec in records for url in rec["images"]]
    stats = {
        "source": SITE + "/catalog", "fetchedUtc": datetime.now(timezone.utc).isoformat(),
        "catalogFeed": FEED + "/products", "sitemapProducts": len(urls), "feedProducts": expected_count,
        "feedPages": pages, "products": len(records), "excluded": excluded,
        "galleries": sum(bool(r["images"]) for r in records), "galleryLinks": len(galleries),
        "uniqueImageUrls": len(set(galleries)), "categories": dict(Counter(r["category"] for r in records)),
        "imageHosts": dict(Counter(urlsplit(url).hostname for url in galleries)),
        "imageExtensions": dict(Counter(Path(urlsplit(url).path).suffix for url in galleries)),
        "imageUrlsWithQuery": sum(bool(urlsplit(url).query) for url in galleries),
        "missingSku": sum(not r["sku"] for r in records),
        "robots": [SITE + "/robots.txt", FEED + "/robots.txt", "https://" + GALLERY_HOST + "/robots.txt"],
        "uniqueImageUrlsAllowedByRobots": sum(gallery_policy.can_fetch(AGENT, url) for url in set(galleries)),
        "currencyEvidence": "Catalog cards and product detail display an unqualified dollar sign. No ISO currency code in the feed or the public price formatter.",
        "rightsNotice": "© 2026 YourGold. Все права защищены.",
        "noticePages": [SITE + "/catalog", SITE + "/about-us"],
        "licenseFinding": "The public catalog and About page carry an all-rights-reserved notice. No public reuse license was linked on those pages.",
    }
    write_json(output, records)
    write_json(stats_path, stats)
    return stats


def public_batches(policy):
    offset = 0
    while True:
        url = FEED + "/products?" + urlencode({"limit": 100, "offset": offset})
        if not policy.can_fetch(AGENT, url):
            raise ValueError("The data host disallows this public feed: " + url)
        page = json.loads(read_url(url))
        yield page
        if not page["has_more"]:
            return
        count = len(page["items"])
        if not count:
            raise ValueError("Source pagination stopped advancing.")
        offset += count
        sleep(max(0.35, policy.crawl_delay(AGENT) or 0))


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--output", type=Path, default=Path("/tmp/mirsea-imports/your-gold.json"))
    args = parser.parse_args()
    catalog_policy, feed_policy = robots(SITE), robots(FEED)
    sitemap_url = SITE + "/sitemap.xml"
    for url in (SITE + "/catalog", sitemap_url):
        if not catalog_policy.can_fetch(AGENT, url):
            parser.error("The site disallows " + url)
    gallery_policy = robots("https://" + GALLERY_HOST)
    stats = import_rows(read_url(sitemap_url), public_batches(feed_policy), args.output,
                        args.output.with_suffix(".coverage.json"), gallery_policy)
    print(f"{stats['products']} products, {stats['uniqueImageUrls']} unique gallery URLs, {stats['feedPages']} catalog pages.")


if __name__ == "__main__":
    main()
