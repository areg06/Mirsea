# Mirséa

A working brand studio for a custom gold and silver jewelry project centered on Akhaltsikhe, Georgia. The first edition explores wedding bands and engraving through the choices a customer makes with the jeweler, from the profile of a band to its final surface.

**[Download all brand files and the social launch kit](https://areg06.github.io/Mirsea/brand/Mirsea-Brand-Files.zip)** · **[Read the 18-page brand book](brand/Mirsea-Brand-Book.pdf)** · [Հայերեն ամփոփում և քննարկման հարցեր](office/founder-review.hy.md) · [Open the studio workboard](office/workboard.md)

![Mirséa master wordmark, drawing, commission note and working colors](brand/identity/identity-sheet.png)

## Storefront

The public catalog is available in [English](https://areg06.github.io/Mirsea/), [Հայերեն](https://areg06.github.io/Mirsea/hy.html), [ქართული](https://areg06.github.io/Mirsea/ka.html) and [Русский](https://areg06.github.io/Mirsea/ru.html).

The [partner catalog](https://areg06.github.io/Mirsea/catalog.html) brings together Ti Amo, SofiVa and Your Gold. Search by a piece name or SKU, filter by jewelry type and shop, and open the gallery for the original listing. Shared designs show both partner links. [Catalog sources and refresh workflow](web/catalog-import/README.md)

In the [3D ring constructor](https://areg06.github.io/Mirsea/band-studio.html), start with a plain band, a signet, or a solitaire. Choose the band profile, width, finish and metal. A solitaire adds a faceted stone in a bezel setting. For a signet, crop your own drawing or monogram, preview the raised areas and apply the design to its face. For an isolated photograph of a plain band with its opening visible, the studio can suggest a band and a metal tone. The customer reviews and applies the suggestion. Both tools run locally.

Compare two designs at the same scale, share the ring settings, download a brief, or export the shape as an STL in millimeters. The STL includes applied relief geometry. The written brief records the metal, finish, stone color and optional inscription. Share links contain only the public ring settings. The [wedding band guide](https://areg06.github.io/Mirsea/guide/en.html) opens the pictured 2, 5 and 8 mm bands directly in the constructor.

The storefront opens with four photographic jewelry categories. The ring studio groups its tools under Design, Personalize and Save. GitHub Pages also hosts the three illustrated workshop studies. The full ordering service carries the selected study, metal, profile and width into a private inquiry. The buyer can attach a reference, receive a receipt and follow progress in all four languages. At `/workshop/`, the maker can review a brief, quote the work and record milestones. Configured Telegram alerts link to the inquiry. Public ordering awaits a connected service. Partner listings carry their source photography and credits. The Mirséa campaign and workshop illustrations are labeled concept studies.

Run with Node 24 using `npm ci --ignore-scripts` and `npm start`. The [setup and operator guide](storefront/README.md) covers private storage, notifications and tracking. [Russian ring studio](web/preview/band-studio-ru.webp) · [Desktop preview](web/preview/storefront-desktop.webp) · [Phone preview](web/preview/storefront-phone.webp) · [Georgian storefront](web/preview/storefront-georgian-phone.webp) · [Private desk with sample data](web/preview/workshop-desk.webp)

## Workshop admin and Telegram

Open the [workshop admin](https://areg06.github.io/Mirsea/admin/) to explore the dashboard with fictional orders. When the owner connects the private service, the same URL opens the authenticated desk. Its inbox tracks incoming inquiries and confirmed orders. Both events can notify the operator’s chosen Telegram chat.

The service runs from the [Node 24 Dockerfile](Dockerfile) with a persistent data volume. The [deployment and Telegram guide](storefront/README.md#deploy-the-private-service) walks through the server, private bot setup, Pages connection and a test inquiry from receipt to order confirmation.

## Workspaces

| Team | Working materials |
| --- | --- |
| Research | [How six jewelry websites help buyers choose a band](research/jewelry-website-review.md) · [Market map, 12 alternatives and primary sources](research/market-map.md) · [Instagram audit](research/instagram-audit.md) · [SofiVa reference](research/sofiva-reference.md) · [Founder brief](office/founder-brief.md) |
| Brand and editorial | [Brand book PDF](brand/Mirsea-Brand-Book.pdf) · [Editable HTML edition](brand/brand-book.html) · [Decisions and owner handoffs](office/workboard.md) |
| Design | [Illustrated logobook](brand/Mirsea-Logobook.pdf) · [Logo masters](brand/identity/signatures/) · [Visual identity guide](brand/visual-system.md) · [Wordmark and artwork masters](brand/identity/) · [Design tokens](brand/identity/design-tokens.css) |
| Marketing, SMM and discovery | [Four-week social launch and finished grid](https://areg06.github.io/Mirsea/social/) · [Daily calendar and results workbook](channels/launch/Mirsea-Social-Calendar.xlsx) · [Captions in four languages](channels/launch/post-copy.md) · [Channel and discovery playbook](channels/channel-playbook.md) |
| Web and QA | [Commission flow, Telegram notifications and tracking](web/build-brief.md) · [Open-source engineering workflows](web/engineering-skills.md) · [Project Unslop skill](.agents/skills/mirsea-unslop/SKILL.md) |

## Use the office

The [ten project-scoped Codex roles](.codex/agents/) cover research, brand management, design, editing, marketing, social, local and answer-engine discovery, frontend, backend and QA. The [workboard](office/workboard.md) gives each role a deliverable and a handoff. To run a review in a compatible Codex client, open this repository and ask, for example, “Have the designer and editor review the first three Instagram assets against the brand book.” Each role can also be assigned to a human using the same brief.

For the first founder review, open the book to the positioning, logo and Instagram pages. Record which design choices to adopt, which to test, and which real commission the studio can document first. Track current assignments in [GitHub Issues](https://github.com/areg06/Mirsea/issues).

The original call stays private. This workspace contains an edited business brief and public research. The storefront hero, its three piece images and the tabletop study are generated art-direction concepts, used to review composition and the inquiry journey. The line drawings and social examples are concept artwork. A real sale listing requires the maker’s verified piece information and images cleared for that use.

The first edition is dated 12 December 2026. Open the HTML edition from a checkout with its sibling assets, or read the PDF directly. Fonts carry their accompanying licenses. Credits and revisions for third-party skills are in the engineering references.
