"""Index the public Ti Amo English catalog and galleries, without fetching image bytes.

Requires Python 3.10+ and lxml. Run: python tiamo.py --output /tmp/tiamo.json
The sibling manifest records coverage, omissions, source rights and observation time.
"""

import argparse
from collections import Counter
from concurrent.futures import ThreadPoolExecutor
from datetime import datetime, timezone
from email.utils import parsedate_to_datetime
import hashlib
import json
import os
from pathlib import Path
import re
import threading
import time
from urllib.error import HTTPError, URLError
from urllib.parse import parse_qsl, urljoin, urlsplit, urlunsplit
from urllib.request import build_opener, HTTPRedirectHandler, Request
from urllib.robotparser import RobotFileParser

from lxml import html

ORIGIN = "https://tiamo-jewelry.com"
AGENT = "MirseaCatalogResearch/1.0"
LISTING = re.compile(r"/en(?:/(?:collections(?:/[^/]+)?|jewelry(?:/[^/]+)?|gifts(?:/[^/]+)?|engagement-rings|wedding-bands))?/?$")
PRODUCT = re.compile(r"/en/product/(\d+)/?$")


def has_class(name):
    return "contains(concat(' ', normalize-space(@class), ' '), ' " + name + " ')"


def text(element):
    return " ".join(element.text_content().split())


def source_url(href, base):
    url = urlsplit(urljoin(base, href))
    if url.netloc.lower() != "tiamo-jewelry.com" or url.scheme not in {"https", "http"}:
        return None
    return urlunsplit(("https", "tiamo-jewelry.com", url.path, url.query, ""))


class SameOriginRedirect(HTTPRedirectHandler):
    def redirect_request(self, req, fp, code, msg, headers, newurl):
        if not source_url(newurl, req.full_url):
            raise ValueError("Redirect outside Ti Amo")
        return super().redirect_request(req, fp, code, msg, headers, newurl)


class Reader:
    def __init__(self, cache):
        self.cache = cache
        cache.mkdir(parents=True, exist_ok=True)
        self.next_fetch = 0
        self.lock = threading.Lock()
        self.interval = 0.22
        self.client = build_opener(SameOriginRedirect())
        self.policy = RobotFileParser()
        robot_url = ORIGIN + "/robots.txt"
        with self.client.open(Request(robot_url, headers={"User-Agent": AGENT}), timeout=25) as response:
            self.raw_policy = response.read().decode("utf-8", "replace")
        self.policy.parse(self.raw_policy.splitlines())
        rate = self.policy.request_rate(AGENT)
        self.interval = max(self.interval, self.policy.crawl_delay(AGENT) or 0,
                            rate.seconds / rate.requests if rate and rate.requests else 0)

    def read(self, url):
        if not self.policy.can_fetch(AGENT, url):
            raise ValueError("Disallowed by robots.txt")
        cached = self.cache / (hashlib.sha256(url.encode()).hexdigest() + ".html")
        if cached.is_file():
            return cached.read_bytes()
        for attempt in range(3):
            with self.lock:
                delay = max(0, self.next_fetch - time.monotonic())
                self.next_fetch = time.monotonic() + delay + self.interval
            time.sleep(delay)
            try:
                with self.client.open(Request(url, headers={"User-Agent": AGENT, "Accept-Language": "en"}), timeout=35) as response:
                    if response.headers.get_content_type() != "text/html":
                        raise ValueError("Expected HTML")
                    body = response.read()
                cached.write_bytes(body)
                return body
            except (HTTPError, URLError, TimeoutError) as error:
                status = getattr(error, "code", 0)
                if attempt == 2 or (status and status not in {429, 500, 502, 503, 504}):
                    raise
                retry_after = error.headers.get("Retry-After") if isinstance(error, HTTPError) else None
                if retry_after:
                    try:
                        pause = int(retry_after)
                    except ValueError:
                        pause = max(0, parsedate_to_datetime(retry_after).timestamp() - time.time())
                else:
                    pause = 2 ** (attempt + 1)
                with self.lock:
                    self.next_fetch = max(self.next_fetch, time.monotonic() + pause)
                time.sleep(pause)


def document(body):
    return html.fromstring(body, parser=html.HTMLParser(encoding="utf-8"))


def route_set(doc, url):
    listings, products = set(), set()
    for href in doc.xpath("//a/@href"):
        target = source_url(href, url)
        if not target:
            continue
        parts = urlsplit(target)
        if PRODUCT.fullmatch(parts.path):
            products.add(ORIGIN + parts.path.rstrip("/"))
        elif LISTING.fullmatch(parts.path) and all(k in {"page", "p"} and v.isdigit() for k, v in parse_qsl(parts.query, keep_blank_values=True)):
            listings.add(target.rstrip("/"))
    return listings, products


def product(doc, url):
    product_id = PRODUCT.fullmatch(urlsplit(url).path).group(1)
    variants = [json.loads(value) for value in doc.xpath("//*[@data-product]/@data-product")]
    item = next((v for v in variants if str(v.get("entity_id")) == product_id), None)
    if item is None:
        raise ValueError("Linked product has no matching public material option")
    local = item["entity_data_lang"]
    values = item["entity_data"]
    title = local.get("edl_title")
    if not title:
        raise ValueError("Missing product title")
    base = next(iter(doc.xpath("//base/@href")), url)
    # Collect only photos attached to this variant; the recommendations and
    # navigation have their own images in the same HTML.
    gallery = [values.get("ed_image")] + [img.get("eg_path") for img in item.get("entity_gallery", [])]
    primary_view = doc.xpath("//*[@data-material=$variant and " + has_class("gallery-carousel-container") + "]//img/@src", variant=product_id)
    images = list(dict.fromkeys(source_url(src, base) for src in gallery + primary_view if src))
    images = [src for src in images if src and urlsplit(src).path.startswith("/media/")]
    categories = [text(a) for a in doc.xpath("//ul[" + has_class("breadcrumb") + "]//a") if "/en/jewelry/" in a.get("href", "")]
    details = {}
    for row in doc.xpath("//div[" + has_class("product-details__info") + "]"):
        spans = row.xpath("./span")
        if len(spans) == 2 and text(spans[1]):
            details[text(spans[0])] = text(spans[1])
    stone_details = [label + ": " + value for label, value in details.items()
                     if re.search(r"diamonds?|gemstones?|stones?|ruby|pearls?|sapphires?|emeralds?", label, re.I)]
    price = next(iter(doc.xpath("//*[@itemprop='price']/@content")), None)
    currency = next(iter(doc.xpath("//*[@itemprop='priceCurrency']/@content")), None)
    if price is None:
        price = next((value for label, value in details.items() if label.casefold() == "price"), None)
    if price and not currency:
        code = re.search(r"\b(AMD|USD|EUR|RUB|TMT|GEL)\b", price)
        if code:
            currency = code.group(1)
    variants_linked = {str(v["entity_id"]) for v in variants if re.fullmatch(r"\d+", str(v.get("entity_id", "")))}
    record = {
        "source": "tiamo", "id": product_id, "title": title, "url": url, "category": next(iter(categories), None),
        "images": images, "sku": values.get("ed_char_1") or details.get("Product code"),
        "material": local.get("edl_char_1"), "stones": "; ".join(stone_details) or None,
        "price": price, "currency": currency, "language": "en",
    }
    if details:
        record["specifications"] = details
    return record, variants_linked


def atomic_json(path, data):
    temp = path.with_name(path.name + "." + str(os.getpid()) + ".part")
    temp.write_text(json.dumps(data, indent=2, ensure_ascii=False) + "\n", encoding="utf-8")
    temp.replace(path)


def run(out, cache):
    out.parent.mkdir(parents=True, exist_ok=True)
    reader = Reader(cache)
    seen_lists, seen_items, product_urls = set(), set(), set()
    todo = {ORIGIN + "/en"}
    records, errors = {}, {}
    locales = set()
    def page(url):
        try:
            return url, document(reader.read(url)), None
        except (OSError, ValueError, TimeoutError) as error:
            return url, None, str(error)

    def checkpoint(complete=False):
        ordered = [records[i] for i in sorted(records, key=int)]
        atomic_json(out, ordered)
        atomic_json(out.with_name(out.stem + "-manifest.json"), {
            "source": ORIGIN, "observed_at": datetime.now(timezone.utc).isoformat(), "complete": complete,
            "listing_pages": len(seen_lists), "discovered_product_pages": len(product_urls),
            "attempted_product_pages": len(seen_items), "records": len(ordered),
            "records_with_images": sum(bool(row["images"]) for row in ordered),
            "unique_image_urls": len({img for row in ordered for img in row["images"]}),
            "records_with_price": sum(row["price"] is not None for row in ordered),
            "categories": dict(sorted(Counter(row["category"] or "Uncategorized" for row in ordered).items())),
            "advertised_languages": sorted(locales), "errors": errors,
            "routes": sorted(seen_lists), "robots": reader.raw_policy.strip(),
            "rights": "The public footer states All Rights Reserved. Publication permission is provided separately by the Mirséa owner.",
            "contact": ORIGIN + "/en/contact",
            "scope": "Publicly linked English jewelry, collection, gift and bridal listings, related products and selectable material variants; no unpublished ID enumeration.",
        })

    with ThreadPoolExecutor(max_workers=3) as pool:
        while todo:
            urls = sorted(todo - seen_lists)
            todo = set()
            for url, doc, error in pool.map(page, urls):
                seen_lists.add(url)
                if error:
                    errors[url] = error
                    continue
                more, found = route_set(doc, url)
                todo.update(more - seen_lists)
                product_urls.update(found)
                locales.update(doc.xpath("//html/@lang | //link[@rel='alternate']/@hreflang"))
        checkpoint()
        print(f"{len(seen_lists)} listing pages, {len(product_urls)} linked product pages", flush=True)
        while product_urls - seen_items:
            urls = sorted(product_urls - seen_items, key=lambda url: int(url.rsplit("/", 1)[1]))
            for url, doc, error in pool.map(page, urls):
                seen_items.add(url)
                if error:
                    errors[url] = error
                else:
                    _, related = route_set(doc, url)
                    product_urls.update(related)
                    try:
                        record, variants = product(doc, url)
                        records[record["id"]] = record
                        product_urls.update(ORIGIN + "/en/product/" + key for key in variants)
                    except (ValueError, TypeError, KeyError) as exception:
                        errors[url] = str(exception)
                if len(seen_items) == 1 or len(seen_items) % 20 == 0:
                    checkpoint()
                    print(f"{len(seen_items)}/{len(product_urls)} product pages; {len(records)} records", flush=True)
    checkpoint(complete=True)
    print(f"Final: {len(seen_lists)} listings, {len(records)} records, {len(errors)} failures", flush=True)
    return bool(errors)


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--output", type=Path, required=True)
    parser.add_argument("--cache", type=Path, help="Private HTML cache, reusable for a single dated import")
    args = parser.parse_args()
    raise SystemExit(run(args.output, args.cache or args.output.parent / ("tiamo-pages-" + datetime.now(timezone.utc).date().isoformat())))
