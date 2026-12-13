"""Rebuild the neutral public catalog from its licensed, immutable Git snapshot, offline."""

import argparse
import hashlib
import json
import os
import re
import subprocess
import tarfile
import tempfile
from collections import Counter
from itertools import zip_longest
from pathlib import Path
from urllib.parse import urlsplit


ROOT = Path(__file__).resolve().parents[2]
SNAPSHOT = 'e902e38de5b1ae0ece3ba6c836e9b0361c7c7297'
DATA = 'storefront/public/catalog-data'
RETAILERS = ('tiamo', 'sofiva', 'your-gold')
RETAILER_LABEL = re.compile(r'\b(?:sofiva|your[ -]?gold|ti[ -]?amo)\b', re.I)
LOCAL_PHOTO = re.compile(r'photos/[0-9a-f]{2}/[0-9a-f]{22}\.webp')
REMOTE_HOST = 'sofiva-products.hb.ru-msk.vkcloud-storage.ru'


def snapshot(path):
    return json.loads(subprocess.check_output(
        ['git', 'show', f'{SNAPSHOT}:{DATA}/{path}'], cwd=ROOT))


def alias(value):
    return hashlib.sha256(value.encode()).hexdigest()[:24]


def material_tags(material):
    material = material.lower().replace('ё', 'е')
    if 'золот' in material or 'gold' in material:
        return [key + '-gold' for key, stem in
                [('white', 'бел'), ('yellow', 'желт'), ('rose', 'розов')]
                if key in material or stem in material]
    return ['platinum'] if 'платин' in material or 'platinum' in material else []


def stone_tags(row):
    details = row.get('stoneDetails', [])
    other = False
    tags = set()
    if row.get('specifications', {}).get('Diamonds'):
        tags.add('diamond')
    gemstones = row.get('specifications', {}).get('Gemstones', '')
    names = [stone['name'].lower() for stone in details]
    names.extend(part.strip().split(' - ')[0].lower() for part in gemstones.split(',') if part.strip())
    for name in names:
        if 'керамик' in name or 'эмал' in name:
            continue
        if 'бриллиант' in name or 'diamond' in name:
            tags.add('diamond')
        elif re.search(r'[сc]апфир|sapphire', name):
            tags.add('sapphire')
        elif 'изумруд' in name or 'emerald' in name:
            tags.add('emerald')
        elif 'рубин' in name or 'ruby' in name:
            tags.add('ruby')
        elif name == 'pearl' or 'жемчуг' in name:
            tags.add('pearl')
        else:
            # Mother-of-pearl and other recorded decorative stones have their own raw descriptions.
            other = True
    if other:
        tags.add('other')
    return sorted(tags)


def public_record(row):
    product = {'id': 'm-' + row['group'], 'kind': row['kind'], 'language': row.get('language', 'ru'),
               'title': re.sub(r'\s+,', ',', RETAILER_LABEL.sub('', row['title'])).strip(),
               'category': row['category'], 'photos': row['photos']}
    for name in ('sku', 'material', 'stones', 'specifications', 'price', 'currency', 'currencySymbol', 'dimensions'):
        if row.get(name) is not None:
            product[name] = row[name]
    if row.get('brand') and not RETAILER_LABEL.search(row['brand']):
        product['brand'] = row['brand']
    if row.get('stoneDetails'):
        product['stoneDetails'] = [{k: v for k, v in detail.items() if v not in (None, '', 'string')}
                                   for detail in row['stoneDetails']]
    weight = row.get('weightGrams', row.get('weight'))
    if weight and weight > 0:
        product['weightGrams'] = weight
    sizes = [size for size in row.get('sizes', row.get('size', [])) if size > 0]
    if sizes:
        product['sizes'] = sizes
    weights = {size: grams for size, grams in row.get('weightsBySizeGrams', row.get('weights', {})).items()
               if float(size) > 0 and grams > 0}
    if weights:
        product['weightsBySizeGrams'] = weights
    product['metalTags'] = material_tags(product['material'])
    product['stoneTags'] = stone_tags(product)
    return product


def gather():
    streams = [snapshot(retailer + '.json') for retailer in RETAILERS]
    catalog, aliases = {}, {}
    # Interleave the archived category-balanced sets for a varied first page.
    for rows in zip_longest(*streams):
        for row in filter(None, rows):
            item = public_record(row)
            key = item['id']
            if not re.fullmatch(r'm-[a-f0-9]{20}', key):
                raise ValueError('Invalid archived group')
            if key in catalog and catalog[key] != item:
                raise ValueError(f'Conflicting product facts for {key}; review before publishing')
            catalog[key] = item
            legacy = alias(row['source'] + '/' + row['id'])
            if legacy in aliases:
                raise ValueError('Duplicate legacy item key')
            aliases[legacy] = key
    return list(catalog.values()), aliases


def galleries(items):
    local, remote = set(), set()
    for item in items:
        if not item['photos']:
            raise ValueError(f'Missing gallery for {item["id"]}')
        for photo in item['photos']:
            if LOCAL_PHOTO.fullmatch(photo):
                local.add(photo)
                continue
            url = urlsplit(photo)
            if (url.scheme != 'https' or url.netloc != REMOTE_HOST or not url.path.startswith('/')
                    or url.fragment or url.query):
                raise ValueError('Unrecognized archived gallery location')
            remote.add(photo)
    return local, remote


def restore_images(local, dest):
    # Git archive keeps this a single, local Git read. Only referenced WebPs are extracted.
    prefix = DATA + '/'
    seen = set()
    command = ['git', 'archive', '--format=tar', SNAPSHOT, DATA + '/photos']
    with subprocess.Popen(command, cwd=ROOT, stdout=subprocess.PIPE) as archive:
        with tarfile.open(fileobj=archive.stdout, mode='r|') as tar:
            for member in tar:
                path = member.name.removeprefix(prefix)
                if path not in local:
                    continue
                if not member.isfile() or member.size < 12:
                    raise ValueError('Invalid archived photograph')
                data = tar.extractfile(member).read()
                if data[:4] != b'RIFF' or data[8:12] != b'WEBP':
                    raise ValueError('Archived photo is not WebP')
                target = dest / path
                target.parent.mkdir(exist_ok=True, parents=True)
                target.write_bytes(data)
                seen.add(path)
        if archive.wait():
            raise RuntimeError('Could not read the archived photo collection')
    if seen != local:
        raise ValueError('Incomplete local photo collection')


def recovered_checksums():
    checksums = {}
    for line in Path(__file__).with_name('recovered-photos.sha256').read_text().splitlines():
        digest, name = line.split()
        if (not re.fullmatch(r'[0-9a-f]{64}', digest) or not re.fullmatch(r'[0-9a-f]{24}\.webp', name)
                or name in checksums):
            raise ValueError('Invalid recovered photo inventory')
        checksums[name] = digest
    return checksums


def restore_recovered(products, remote, stage, recovery_dir):
    # Inventory keys are the original mirror packer's SHA-256 URL keys, not guesses from titles or SKUs.
    checksums = recovered_checksums()
    replacements = {}
    for url in sorted(remote):
        key = alias(url)
        name = key + '.webp'
        if name not in checksums:
            continue
        relative = 'photos/' + key[:2] + '/' + key[2:] + '.webp'
        # In a normal checkout the verified binaries are already versioned at their public paths.
        source = recovery_dir / name if recovery_dir else ROOT / DATA / relative
        if source.is_file():
            data = source.read_bytes()
        else:
            data = subprocess.check_output(['git', 'show', 'HEAD:' + DATA + '/' + relative], cwd=ROOT)
        if hashlib.sha256(data).hexdigest() != checksums[name]:
            raise ValueError(f'Recovered photograph checksum mismatch: {name}')
        target = stage / relative
        target.parent.mkdir(exist_ok=True, parents=True)
        target.write_bytes(data)
        replacements[url] = relative
    if len(replacements) != len(checksums) or len(set(replacements.values())) != len(checksums):
        raise ValueError('Recovered inventory does not match the archived image URLs')
    for product in products:
        product['photos'] = [replacements.get(photo, photo) for photo in product['photos']]


def write_json(path, value, *, rows=False):
    def encode(obj):
        return json.dumps(obj, ensure_ascii=False, separators=(',', ':'), allow_nan=False)
    text = '[\n' + ',\n'.join(map(encode, value)) + '\n]' if rows else encode(value)
    path.write_text(text + '\n', encoding='utf-8')


def publish(dest, recovery_dir=None):
    products, aliases = gather()
    local, remote = galleries(products)
    historical = snapshot('index.json')
    if (len(products), len(local), len(local) + len(remote), len(aliases)) != (
            historical['designs'], historical['localImages'], historical['images'], historical['listed']):
        raise ValueError('Restored coverage disagrees with the archive')
    dest.mkdir(parents=True, exist_ok=True)
    with tempfile.TemporaryDirectory(dir=dest.parent) as tmp:
        stage = Path(tmp)
        restore_images(local, stage)
        restore_recovered(products, remote, stage, recovery_dir)
        local, remote = galleries(products)
        if len(local) + len(remote) != historical['images']:
            raise ValueError('Recovered photographs changed the number of distinct gallery views')
        manifest = {'version': 1, 'updated': historical['updated'], 'products': 'products.json', 'aliases': 'aliases.json',
                    'count': len(products), 'localImages': len(local), 'remoteImages': len(remote),
                    'kinds': dict(sorted(Counter(item['kind'] for item in products).items()))}
        write_json(stage / 'products.json', products, rows=True)
        write_json(stage / 'aliases.json', aliases)
        write_json(stage / 'index.json', manifest)
        # Content-addressed photos are immutable. Publish indexes once the photo set is complete.
        for filename in sorted(local) + ['products.json', 'aliases.json', 'index.json']:
            path = dest / filename
            path.parent.mkdir(exist_ok=True, parents=True)
            os.replace(stage / filename, path)
    return manifest


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('destination', type=Path, nargs='?', default=ROOT / DATA)
    parser.add_argument('--recovery-dir', type=Path, help='optional original offline QA cache of URL-keyed WebPs')
    args = parser.parse_args()
    print(json.dumps(publish(args.destination, args.recovery_dir), indent=2))
