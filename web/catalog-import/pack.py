"""Build the attributed catalog and its shared WebP gallery from the three source exports."""
import argparse
import hashlib
import json
import os
import re
import time
from collections import defaultdict
from concurrent.futures import ThreadPoolExecutor, as_completed
from datetime import date
from io import BytesIO
from itertools import zip_longest
from pathlib import Path
from urllib.parse import quote, urlsplit, urlunsplit
from urllib.robotparser import RobotFileParser

import httpx
from PIL import AvifImagePlugin, Image, ImageChops, ImageDraw, ImageFilter, ImageOps, ImageStat

AvifImagePlugin.DEFAULT_MAX_THREADS = 1

ROOT = Path(__file__).resolve().parents[2]
GALLERY = ROOT / 'storefront' / 'public' / 'catalog-data'
SOURCES = {'tiamo': 'Ti Amo', 'sofiva': 'SofiVa', 'your-gold': 'Your Gold'}
HOSTS = {'tiamo-jewelry.com', 'www.tiamo-jewelry.com', 'sofiva-products.hb.ru-msk.vkcloud-storage.ru'}
PAPER = (247, 245, 240)
SIZE = (600, 750)
LIMIT = 24 * 1024 * 1024
KINDS = {
    'earrings': r'серьг|серьги|сереж|серёж|серег|кафф|earrings?|studs?|hoops?',
    'bracelet': r'браслет|bracelets?|bangles?|бр[эе]слет',
    'pendant': r'кулон|подвес|шарм|pendants?|charms?',
    'necklace': r'колье|ожерель|цепоч|цепь|цепи|чокер|necklaces?|chains?|chokers?',
    'ring': r'кольц|обруч|перст|колец|\brings?\b|wedding bands?|engagement',
}


def web_url(url):
    part = urlsplit(url)
    return urlunsplit((part.scheme, part.netloc, quote(part.path, safe='/%:@!$&()*+,;=-._~'),
                        quote(part.query, safe='%=&!?$/:,+@;-._~'), ''))


def atomic_json(path, value):
    path.parent.mkdir(parents=True, exist_ok=True)
    tmp = path.with_suffix('.tmp')
    tmp.write_text(json.dumps(value, ensure_ascii=False, separators=(',', ':')) + '\n')
    os.replace(tmp, path)


def prepare_image(content):
    with Image.open(BytesIO(content)) as source:
        if source.width * source.height > 60_000_000:
            raise ValueError('oversized source image')
        frame = ImageOps.exif_transpose(source).convert('RGBA')
    frame.thumbnail((1250, 1250), Image.Resampling.LANCZOS)
    w, h = frame.size
    alpha = frame.getchannel('A')
    bounds = None
    if alpha.getextrema()[0] < 255:
        # A supplier's cutout distinguishes a white pearl from its transparent surround.
        # Keep every nonzero alpha value, including transparent shadows and watermarks.
        bounds = alpha.getbbox()
        if bounds is None:
            raise ValueError('source image is fully transparent')
        layer = Image.new('RGB', frame.size, PAPER)
        layer.paste(frame, mask=alpha)
    else:
        layer = frame.convert('RGB')
        n = max(1, min(12, w // 12, h // 12))
        corners = [(0, 0, n, n), (w-n, 0, w, n), (0, h-n, n, h), (w-n, h-n, w, h)]
        tones = [ImageStat.Stat(layer.crop(box)) for box in corners]
        backdrop = tuple(tones[0].median)
        # Trim only a near-white, uniform studio sweep. Preserve an editorial frame in full.
        studio = min(backdrop) >= 248 and max(backdrop) - min(backdrop) <= 4 and all(
            max(sample.stddev) <= 2 and max(abs(c - ref) for c, ref in zip(sample.median, backdrop)) <= 1
            for sample in tones
        )
        if studio:
            diff = ImageChops.difference(layer, Image.new('RGB', layer.size, backdrop))
            bounds = diff.getbbox()
            if bounds is None:
                raise ValueError('uniform source image has no visible subject')

    if bounds:
        margin = max(4, round(min(w, h) * .035))
        left, top, right, bottom = bounds
        box = (max(0, left - margin), max(0, top - margin),
               min(w, right + margin), min(h, bottom + margin))
        if alpha.getextrema()[0] == 255:
            # Blend the empty outer margin into the paper. Preserve the entire original
            # rectangle that contains the piece, its lightest highlights and any watermark.
            mask = Image.new('L', layer.size, 0)
            draw = ImageDraw.Draw(mask)
            pad = margin // 2
            draw.rectangle((left-pad, top-pad, right-1+pad, bottom-1+pad), fill=255)
            mask = mask.filter(ImageFilter.GaussianBlur(max(1, margin / 6)))
            ImageDraw.Draw(mask).rectangle((left, top, right-1, bottom-1), fill=255)
            layer = Image.composite(layer, Image.new('RGB', layer.size, PAPER), mask)
        layer = layer.crop(box)
    # All subjects share a 4:5 plate. Never stretch a piece or crop its silhouette.
    art = ImageOps.contain(layer, (548, 690), Image.Resampling.LANCZOS)
    photo = Image.new('RGB', SIZE, PAPER)
    photo.paste(art, ((SIZE[0]-art.width)//2, (SIZE[1]-art.height)//2))
    return photo


def local_photo(url):
    key = hashlib.sha256(url.encode()).hexdigest()[:24]
    return 'photos/' + key[:2] + '/' + key[2:] + '.webp'


def can_mirror(client, images):
    permitted = set()
    for host in sorted({urlsplit(url).hostname for url in images} & HOSTS):
        rules = RobotFileParser()
        try:
            response = client.get('https://' + host + '/robots.txt')
            if response.status_code in (404, 410):
                rules.parse([])
            else:
                response.raise_for_status()
                rules.parse(response.text.splitlines())
        except httpx.HTTPError:
            continue
        for url in images:
            if urlsplit(url).hostname == host and rules.can_fetch('Mirsea-Catalog', url):
                permitted.add(url)
    return permitted


def mirror(client, url, dest):
    path = dest / local_photo(url)
    if path.is_file() and path.stat().st_size:
        return None
    if urlsplit(url).scheme != 'https' or urlsplit(url).hostname not in HOSTS:
        return 'unrecognized media origin'
    for attempt in range(3):
        try:
            with client.stream('GET', web_url(url)) as response:
                response.raise_for_status()
                data = bytearray()
                for chunk in response.iter_bytes():
                    data.extend(chunk)
                    if len(data) > LIMIT:
                        raise ValueError('source larger than limit')
            photo = prepare_image(data)
            path.parent.mkdir(parents=True, exist_ok=True)
            tmp = path.with_suffix('.partial')
            photo.save(tmp, format='WEBP', quality=80, method=3)
            tmp.replace(path)
            return None
        except (httpx.HTTPError, OSError, ValueError) as exc:
            if isinstance(exc, httpx.HTTPStatusError) and exc.response.status_code in (401,403,404,410):
                break
            if attempt < 2:
                time.sleep(min(15, 2**attempt * 2))
        except Image.DecompressionBombError:
            return 'oversized source image'
    return 'source image could not be read'


def kind_for(row):
    category = row.get('category')
    if category == 'Crosses':
        return 'pendant'
    # Ti Amo uses a shared section for necklaces and pendants; its title can distinguish them.
    labels = (row['title'], category) if category == 'Pendants & Necklaces' else (category, row['title'])
    for text in labels:
        for kind, pattern in KINDS.items():
            if re.search(pattern, str(text or ''), re.IGNORECASE):
                return kind
    return 'other'


def text_value(value):
    if isinstance(value, list):
        return ', '.join(str(v) for v in value if v)
    return str(value).strip() if value is not None else ''


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('input', type=Path, help='directory holding the normalized source exports')
    parser.add_argument('--output', type=Path, default=GALLERY)
    parser.add_argument('--workers', type=int, default=6)
    parser.add_argument('--source', choices=SOURCES, action='append')
    parser.add_argument('--media-only', action='store_true', help='warm the local WebP cache without publishing partial indexes')
    args = parser.parse_args()
    selection = args.source or SOURCES
    records = {key: json.loads((args.input / (key + '.json')).read_text()) for key in selection}
    images = list(dict.fromkeys(url for rows in records.values() for row in rows for url in row['images']))
    failed = {}
    with httpx.Client(timeout=httpx.Timeout(35, connect=15), follow_redirects=True,
                      headers={'User-Agent':'Mirsea-Catalog/1.0 (partner media import)'}) as client:
        allowed = can_mirror(client, images)
        print(f'{len(allowed)} images to prepare locally, {len(images)-len(allowed)} served by their source', flush=True)
        with ThreadPoolExecutor(max_workers=args.workers) as pool:
            pending = {pool.submit(mirror,client,url,args.output): url for url in images if url in allowed}
            for count, task in enumerate(as_completed(pending), 1):
                error = task.result()
                if error:
                    failed[pending[task]] = error
                if count % 100 == 0:
                    print(f'{count}/{len(allowed)} checked; {len(failed)} unavailable', flush=True)
    local = allowed - failed.keys()
    print(f'{len(local)}/{len(images)} prepared locally', flush=True)
    if failed:
        atomic_json(args.input / ('media-errors-' + '-'.join(selection) + '.json'), failed)
    if args.media_only:
        return
    if set(selection) != set(SOURCES):
        parser.error('use all three source exports to publish the catalog; use --media-only to cache one')
    manifest = {'updated': date.today().isoformat(), 'sources': []}
    shared_brands = {row.get('brandId'): row.get('brand') for row in records['your-gold'] if row.get('brandId')}
    groups = set()
    for key in selection:
        items, seen = [], set()
        for original in records[key]:
            row = dict(original)
            row['id'] = str(row['id'])
            if row['id'] in seen or not row.get('title') or not row.get('url'):
                raise ValueError(f'Duplicate or incomplete {key} entry {row["id"]}')
            seen.add(row['id'])
            row['source'] = key
            row['images'] = list(dict.fromkeys(row['images']))
            row['photos'] = [local_photo(url) if url in local else url for url in row['images']]
            row['kind'] = kind_for(row)
            row['stones'] = text_value(row.get('stones'))
            if key == 'sofiva' and row.get('brand') in shared_brands:
                row['brandId'] = row['brand']
                row['brand'] = 'SofiVa' if row['brandId'] == 'sofiva' else shared_brands[row['brandId']]
            if row.get('currency') == '$':
                row['currencySymbol'], row['currency'] = '$', None
            # These retailers share a product feed. Keep both partner listings and prices.
            # Group only if the original ID and lead photograph agree across them.
            common = key in ('sofiva','your-gold') and row['images']
            identity = ('shared|' + row['id'] + '|' + row['images'][0]) if common else key + '|' + row['id']
            row['group'] = hashlib.sha256(identity.encode()).hexdigest()[:20]
            groups.add(row['group'])
            items.append({k:v for k,v in row.items() if v is not None and v != ''})
        filename = key + '.json'
        sections = defaultdict(list)
        for item in items:
            sections[item['kind']].append(item)
        kinds = ['ring', 'earrings', 'pendant', 'bracelet', 'necklace', 'other']
        if key != 'tiamo':
            kinds = kinds[3:5] + kinds[:3] + kinds[5:]
        display_order = [item for group in zip_longest(*(sections[kind] for kind in kinds))
                         for item in group if item is not None]
        atomic_json(args.output / filename, display_order)
        manifest['sources'].append({'id':key,'name':SOURCES[key],'file':filename,'count':len(items)})
    manifest.update(designs=len(groups), listed=sum(len(rows) for rows in records.values()), images=len(images), localImages=len(local))
    atomic_json(args.output / 'index.json', manifest)
    print(manifest, flush=True)


if __name__ == '__main__':
    main()
