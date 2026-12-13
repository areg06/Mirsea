# Partner catalog

The 13 December 2026 catalog contains 1,726 distinct designs from 2,631 partner listings. Mirséa’s owner confirmed permission to publish the partners’ product photographs. Public records preserve the shop, original product page, source gallery URLs and source-language specifications. Prices are dated catalog information.

| Shop | Listings | Gallery coverage |
| --- | ---: | --- |
| [Ti Amo](https://tiamo-jewelry.com/) | 821 | 856 distinct photographs from the English product galleries. The published information includes product codes and materials. The source did not list prices. |
| [SofiVa](https://sofiva.ru/catalog) | 905 | The public catalog and Your Gold share a feed. Each piece retains its shop listing, price symbol and all available views. |
| [Your Gold](https://your-gold.ru/catalog) | 905 | The sitemap and feed agree. The two shops share 2,343 distinct image URLs. One test record with the literal title `string` was excluded from each shop. |

The catalog groups listings only when their shared product ID and lead photo match. A shop filter opens that shop’s version. The detail view links to both shops where applicable. Source prices marked with a dollar sign retain the symbol. The source did not specify an ISO currency.

Ti Amo photographs use local 600 × 750 WebP plates with the original aspect ratio and transparent edges preserved. SofiVa and Your Gold photographs load from the photographer’s published gallery URLs inside the same 4:5 frame. Their shared gallery host excludes automated crawling, so the packer leaves those images on the host. [Gallery host access rules](https://sofiva-products.hb.ru-msk.vkcloud-storage.ru/robots.txt)

## Refresh

Run the Python importers from the repository root with `lxml`, `httpx` and an AVIF-capable `Pillow` installed. Keep the intermediate catalog and HTML caches outside the public directory. The website and Pages builds use the checked-in snapshot and require no source-store network access.

```sh
mkdir -p /tmp/mirsea-imports
python web/catalog-import/tiamo.py --output /tmp/mirsea-imports/tiamo.json
python web/catalog-import/sofiva.py --output /tmp/mirsea-imports/sofiva.json
python web/catalog-import/your_gold.py --output /tmp/mirsea-imports/your-gold.json
python web/catalog-import/pack.py /tmp/mirsea-imports
python -m unittest discover -s web/catalog-import -p 'test*.py'
npm run build:pages
```

Review the importer coverage reports, the catalog manifest, a pale or transparent piece and a worn photograph before publishing an updated snapshot. The original image and source listing are linked from each gallery.
