# Catalog snapshot and provenance

The 13 December 2026 catalog contains 1,726 distinct designs from 2,631 partner listings. Mirséa’s owner confirmed permission to publish the partners’ product photographs. The immutable archive preserves the shops, original product pages, source gallery URLs and specifications. Prices are dated catalog information.

| Shop | Listings | Gallery coverage |
| --- | ---: | --- |
| [Ti Amo](https://tiamo-jewelry.com/) | 821 | 856 distinct photographs from the English product galleries. The published information includes product codes and materials. The source did not list prices. |
| [SofiVa](https://sofiva.ru/catalog) | 905 | The public catalog and Your Gold share a feed. Each piece retains its shop listing, price symbol and all available views. |
| [Your Gold](https://your-gold.ru/catalog) | 905 | The sitemap and feed agree. The two shops share 2,343 distinct image URLs. One test record with the literal title `string` was excluded from each shop. |

The catalog groups listings only when their shared product ID and lead photo match. The archive retains both shop listings where applicable. Source prices marked with a dollar sign retain the symbol. The source did not specify an ISO currency.

Ti Amo photographs use local 600 × 750 WebP plates with the original aspect ratio and transparent edges preserved. The historical export used the shared gallery’s published image URLs for SofiVa and Your Gold. The host excludes automated crawling. [Gallery host access rules](https://sofiva-products.hb.ru-msk.vkcloud-storage.ru/robots.txt)

## Rebuild the current storefront data

The public catalog is generated offline from Git commit `e902e38de5b1ae0ece3ba6c836e9b0361c7c7297`. Run these commands from the repository root with that Git object available. The converter reads the archived JSON and restores the original WebP bytes.

```sh
python3 web/catalog-import/restore.py
python3 -m unittest discover -s web/catalog-import -p 'test*.py'
```

`storefront/public/catalog-data/products.json` contains 1,726 distinct products. A shared product ID and identical lead photograph identified the 905 pairs of duplicate listings. The converter verifies that each pair's normalized facts agree before publishing it. A repeated SKU can identify different photographed variants and is insufficient to merge them. Opaque product IDs keep the archived group identity. `aliases.json` maps the SHA-256 digest of a previous bookmark key (first 24 hexadecimal characters) to its current ID.

The neutral dataset preserves the original local or remote gallery order, title and specifications, including quoted prices where present, supplied designer/brand names, metal fineness, stone details, positive weights and available sizes. Retailer names and shop URLs are omitted from product fields. A supplied retailer-branded title keeps its remaining design description. Zero weights and sizes and the literal color placeholder `string` have no published measurement or color. Of 1,726 designs, 905 have a quoted price with the original `$` symbol and 821 have a product code but no price. No currency code or quote is inferred.

The archive contains 856 local WebPs and 2,343 different HTTPS photo URLs on the shared gallery host. The gallery host returned `User-agent: *` and `Disallow: /` at capture. An existing QA cache holds 373 prepared 600 × 750 WebPs originally keyed by the digest of the gallery URL. Their checksums are recorded in `recovered-photos.sha256`. The converter verifies those local bytes and substitutes their paths at the original gallery positions. A normal checkout contains all the verified WebPs. An original cache can also be provided with `--recovery-dir PATH`. The restored data serves 1,229 distinct images locally and retains 1,970 remote image references. A supplier file export or publisher-provided mirror would allow these remaining images to be served locally. Source retailer URLs and original item IDs remain available in the historical Git snapshot and the source notes here. Neither is a navigation destination in product data. [Archived source catalog tree](https://github.com/areg06/Mirsea/tree/e902e38de5b1ae0ece3ba6c836e9b0361c7c7297/storefront/public/catalog-data) [Gallery host access rules](https://sofiva-products.hb.ru-msk.vkcloud-storage.ru/robots.txt)

## Historical research commands

Run the Python importers from the repository root with `lxml`, `httpx` and an AVIF-capable `Pillow` installed. Keep the intermediate catalog and HTML caches outside the public directory. The packer writes to a temporary research directory. The offline storefront converter above uses the pinned historical data.

```sh
mkdir -p /tmp/mirsea-imports
python web/catalog-import/tiamo.py --output /tmp/mirsea-imports/tiamo.json
python web/catalog-import/sofiva.py --output /tmp/mirsea-imports/sofiva.json
python web/catalog-import/your_gold.py --output /tmp/mirsea-imports/your-gold.json
python web/catalog-import/pack.py /tmp/mirsea-imports
python -m unittest discover -s web/catalog-import -p 'test*.py'
```

Research snapshots and coverage reports belong outside the storefront.
