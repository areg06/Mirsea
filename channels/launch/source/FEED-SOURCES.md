# Building the Instagram feed

From the project root, run `python channels/launch/source/build_feed.py` with Python 3.10 or newer and Pillow 9.2 or newer. The generator works offline and resolves paths relative to its own file. It writes one sRGB-profiled JPEG at 1080 × 1350 for each post in `channels/launch/feed/`, then assembles `channels/launch/grid.jpg` at 1628 × 2033. Post numbers are in publishing order. The grid reads P09 through P01, left to right, top to bottom.

Each composition has its own named function. Change its Armenian strings, positions, type sizes or material callouts, then rebuild. The script keeps the wordmark and study label within the square preview. A 3:4 profile crop can remove about 34 px from either side of a 1080 × 1350 image. The artwork keeps at least a further 28 px between that cut and the main text.

| Source | Use and provenance |
|---|---|
| `storefront/public/assets/soft-edge.webp`, `parallel-bands.webp`, `fold-pendant.webp`, `hero.webp` | Original photographic-style catalog and collection concept artwork, reused with the visible Armenian design-study label. The first image also acts as the example reference for P08. |
| `engraving-study.webp` | New generated photographic-style concept artwork for P06. The sample inscription Ա · Մ is fictional. |
| `gold-rounded-2.webp`, `gold-rounded-5.webp`, `gold-rounded-8.webp`, `gold-flat-5.webp`, `silver-rounded-5.webp` | Transparent full-resolution captures of the studio's own band mesh, before the display background and shadow were composited. Their filenames specify the metal, profile and width in model millimeters. Both profile specimens show the 5 mm model. |
| `wordmark.png` | Transparent 1,150 px raster export of the original outlined master in `brand/identity/wordmark.svg`. The generator recolors that silhouette to keep it readable on light and dark fields. |
| `fonts/` | Embedded Armenian and Latin typefaces for offline composition. Noto Serif Armenian and Noto Sans Armenian are the Debian Noto regular releases. Spectral and IBM Plex Mono Regular preserve the outlines in the approved brand's WOFF2 files. SIL Open Font Licenses are alongside the font files. |

## Visible text and creative direction

All nine plates carry the Mirséa wordmark and «Դիզայնի էսքիզ». The product imagery illustrates a proposed design. Customer photos, personal inscriptions and order details are absent from the files.

| Post | Armenian plate text | Composition |
|---|---|---|
| P01 | «Մեղմ եզր» · «Ոսկեգույն մատանի՝ կլորավուն եզրով» | A satin-finish gold-colored band rests on pale porous stone above an ivory title panel. |
| P02 | «Ոսկի՞, թե՞ արծաթ» · «Ոսկի» · «Արծաթ» | Matching models on warm paper and drawing blue isolate the change in metal color. |
| P03 | «Նույն մատանին, երկու լայնություն» · «2 մմ» · «8 մմ» | Stacked gold-colored renderings show the narrow and wide bands beside their measurements. |
| P04 | «Զուգահեռ մատանիներ» · «Արծաթի երանգով զույգ» | Two brushed silver-colored bands lean into each other, under a slate-blue title block. |
| P05 | «Ո՞ր պրոֆիլը» · «Կլորավուն» · «Հարթ» | Two gold-colored models on a dark drawing sheet. An outline below each shows the outside surface in section. |
| P06 | «Ներսի գրությունը» · «Ա · Մ» | Macro view inside a warm gold-colored band with two fictional initials engraved in its interior surface. |
| P07 | «Ծալք» · «Կախազարդ՝ բարակ շղթայով» | Gold-colored pendant with a folded face on a fine chain, against burgundy velvet. |
| P08 | «Լուսանկարն ու մոդելը» · «Օրինակ լուսանկար» · «Մատանու 3D էսքիզ» · «Համեմատեք դրանք ձեր սարքում։» | Two offset paper-framed study cards place an illustrative catalog reference beside the adjustable band model. |
| P09 | «3D ստուդիա» · «Ձեր մատանու էսքիզը» · «Ընտրեք ձևն ու լայնությունը։» · «Ներբեռնեք էսքիզի նկարագրությունը։» | A hand holds the concept band against warm bench light. An ivory studio invitation explains how to save the brief. |
