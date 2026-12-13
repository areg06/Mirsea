import hashlib
import json
import unittest
from collections import Counter

from PIL import Image

import restore


class RestoredCatalogTest(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.directory = restore.ROOT / restore.DATA
        cls.manifest = json.loads((cls.directory / 'index.json').read_text())
        cls.items = json.loads((cls.directory / cls.manifest['products']).read_text())
        cls.by_id = {item['id']: item for item in cls.items}
        cls.aliases = json.loads((cls.directory / cls.manifest['aliases']).read_text())

    def test_distinct_designs_and_quoted_prices(self):
        self.assertEqual((len(self.items), len(self.by_id), self.manifest['count']), (1726, 1726, 1726))
        counts = Counter(p['kind'] for p in self.items)
        self.assertEqual(counts, {'ring': 544, 'pendant': 476, 'earrings': 396, 'bracelet': 266, 'necklace': 44})
        self.assertEqual(counts, self.manifest['kinds'])
        priced = [p for p in self.items if 'price' in p]
        self.assertEqual(len(priced), 905)
        self.assertTrue(all(p.get('currencySymbol') == '$' and 'currency' not in p and p['price'] > 0 for p in priced))
        self.assertEqual(sum('sku' in p for p in self.items), 821)
        local = self.by_id['m-938a1fa2e438f0101fbe']
        self.assertEqual((local['title'], local['sku'], len(local['photos'])), ('Pulse bracelet', 'TAB3429', 3))
        self.assertNotIn('price', local)
        remote = self.by_id['m-9b3a276da13837f6c927']
        self.assertEqual((remote['brand'], remote['price'], len(remote['photos'])), ('Van Cleef & Arpels', 950, 4))
        self.assertEqual((remote['stoneDetails'][0]['count'], remote['stoneDetails'][0]['carat']), (25, 0.21))
        self.assertEqual(self.by_id['m-40736c309aa4685415dc']['weightsBySizeGrams'], {'17': 4.0})

    def test_original_gallery_coverage_and_local_bytes(self):
        local, remote = restore.galleries(self.items)
        self.assertEqual(len(local), self.manifest['localImages'])
        self.assertEqual(len(remote), self.manifest['remoteImages'])
        self.assertEqual((len(local), len(remote)), (1229, 1970))
        files = {p.relative_to(self.directory).as_posix() for p in self.directory.rglob('*') if p.is_file()}
        self.assertEqual(files, local | {'index.json', 'products.json', 'aliases.json'})
        recovered = restore.recovered_checksums()
        self.assertEqual(len(recovered), 373)
        inventory = hashlib.sha256()
        for photo in sorted(local):
            content = (self.directory / photo).read_bytes()
            self.assertEqual((content[:4], content[8:12]), (b'RIFF', b'WEBP'))
            name = photo.removeprefix('photos/').replace('/', '')
            if name in recovered:
                self.assertEqual(hashlib.sha256(content).hexdigest(), recovered[name])
                with Image.open(self.directory / photo) as image:
                    self.assertEqual(image.size, (600, 750))
                    image.verify()
            else:
                inventory.update(photo.encode() + b'\0' + hashlib.sha256(content).digest())
        self.assertEqual(inventory.hexdigest(), '502b1d2b6f8f8f7d38592f36d4cbcffcf91a770900552e5d9dd3530ce599ff12')

    def test_ordered_gallery_identities_and_recovered_covers(self):
        # The archived identity of each of the 3,283 positions is independent of where the image is served.
        archived = hashlib.sha256()
        for row in self.items:
            keys = [restore.alias(photo) if photo.startswith('https://') else
                    photo.removeprefix('photos/').removesuffix('.webp').replace('/', '') for photo in row['photos']]
            archived.update((row['id'] + ' ' + ' '.join(keys) + '\n').encode())
        self.assertEqual(archived.hexdigest(), '33a4c17a0b44b0755dae5e71489664b37107991e5e08f42d3ab0437387c95387')
        self.assertEqual(sum(p['photos'][0].startswith('photos/') for p in self.items), 950)
        self.assertEqual(sum(all(s.startswith('photos/') for s in p['photos']) for p in self.items), 947)

    def test_private_source_labels_and_bookmarks(self):
        self.assertEqual(len(self.aliases), 2631)
        self.assertEqual(set(self.aliases.values()), set(self.by_id))
        for key in self.aliases:
            self.assertRegex(key, r'^[a-f0-9]{24}$')
        old = 'bracelet-van-cleef-frivole-white-gold'
        for source in ('sofiva', 'your-gold'):
            digest = hashlib.sha256(f'{source}/{old}'.encode()).hexdigest()[:24]
            self.assertEqual(self.aliases[digest], 'm-9b3a276da13837f6c927')
        for row in self.items:
            fields = {k: v for k, v in row.items() if k != 'photos'}
            self.assertFalse({'source', 'url', 'images', 'brandId'} & fields.keys())
            self.assertNotRegex(json.dumps(fields, ensure_ascii=False), restore.RETAILER_LABEL)
            self.assertNotIn('://', str(fields))
            self.assertRegex(row['id'], r'^m-[a-f0-9]{20}$')

    def test_recorded_facets_and_missing_measurements(self):
        # A mixed metal has multiple facets. Mother-of-pearl and cut shapes are not pearls.
        self.assertEqual(restore.material_tags('Белое и желтое золото 750°'), ['white-gold', 'yellow-gold'])
        self.assertEqual(restore.stone_tags({'specifications': {'Gemstones': 'Mother of pearl - 0.4ct'}}), ['other'])
        self.assertEqual(restore.stone_tags({'stoneDetails': [{'name': 'Черная керамика'}]}), [])
        self.assertEqual(restore.stone_tags({'stoneDetails': [{'name': 'Бриллиант', 'shape': 'Emerald'}]}), ['diamond'])
        self.assertEqual(sum('weightGrams' in p for p in self.items), 616)
        self.assertEqual(sum('sizes' in p for p in self.items), 370)
        self.assertTrue(all(p.get('weightGrams', 1) > 0 for p in self.items))
        self.assertTrue(all(x > 0 for p in self.items for x in p.get('sizes', [])))


if __name__ == '__main__':
    unittest.main()
