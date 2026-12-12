# Mirséa

A working brand studio for a custom gold and silver jewelry project centered on Akhaltsikhe, Georgia. The first edition explores wedding bands and engraving through the choices a customer makes with the jeweler, from the profile of a band to its final surface.

**[Read the 18-page brand book](brand/Mirsea-Brand-Book.pdf)** · [Հայերեն ամփոփում և քննարկման հարցեր](office/founder-review.hy.md) · [Open the studio workboard](office/workboard.md)

![Mirséa master wordmark, drawing, commission note and working colors](brand/identity/identity-sheet.png)

## Storefront

**[Browse the public Mirséa catalog](https://areg06.github.io/Mirsea/)** in Georgian, Armenian or English. GitHub Pages serves the design studies. Customer submissions and private tracking open once an ordering service is connected.

The first working edition lets a visitor browse three original design studies, choose a metal, and submit a private commission inquiry in Georgian, Armenian or English. The receipt and private tracking history can be read in each language. At `/workshop/`, the maker can unlock a browser desk, review the original brief and photo, record a quote, and update the buyer’s milestone. Configured Telegram alerts can take the operator directly to the inquiry. Customer-facing Georgian copy is ready for a local editor’s sign-off. The catalog illustrations are concept studies awaiting maker-approved product photography.

Run with Node 24 using `npm ci --ignore-scripts` and `npm start`. The [setup and operator guide](storefront/README.md) covers private storage, notifications and tracking. [Desktop preview](web/preview/storefront-desktop.webp) · [Phone preview](web/preview/storefront-phone.webp) · [Georgian storefront](web/preview/storefront-georgian-phone.webp) · [Private desk with sample data](web/preview/workshop-desk.webp)

## Workspaces

| Team | Working materials |
| --- | --- |
| Research | [Market map, 12 alternatives and primary sources](research/market-map.md) · [Instagram audit](research/instagram-audit.md) · [SofiVa reference](research/sofiva-reference.md) · [Founder brief](office/founder-brief.md) |
| Brand and editorial | [Brand book PDF](brand/Mirsea-Brand-Book.pdf) · [Editable HTML edition](brand/brand-book.html) · [Decisions and owner handoffs](office/workboard.md) |
| Design | [Illustrated logobook](brand/Mirsea-Logobook.pdf) · [Logo masters](brand/identity/signatures/) · [Visual identity guide](brand/visual-system.md) · [Wordmark and artwork masters](brand/identity/) · [Design tokens](brand/identity/design-tokens.css) |
| Marketing, SMM and discovery | [Launch plan, captions, local search and GEO](channels/channel-playbook.md) · [Instagram grid](brand/identity/instagram-grid.png) · [Nine editable designs and exports](brand/identity/social/) |
| Web and QA | [Commission flow, Telegram notifications and tracking](web/build-brief.md) · [Open-source engineering workflows](web/engineering-skills.md) · [Project Unslop skill](.agents/skills/mirsea-unslop/SKILL.md) |

## Use the office

The [ten project-scoped Codex roles](.codex/agents/) cover research, brand management, design, editing, marketing, social, local and answer-engine discovery, frontend, backend and QA. The [workboard](office/workboard.md) gives each role a deliverable and a handoff. To run a review in a compatible Codex client, open this repository and ask, for example, “Have the designer and editor review the first three Instagram assets against the brand book.” Each role can also be assigned to a human using the same brief.

For the first founder review, open the book to the positioning, logo and Instagram pages. Record which design choices to adopt, which to test, and which real commission the studio can document first. Track current assignments in [GitHub Issues](https://github.com/areg06/Mirsea/issues).

The original call stays private. This workspace contains an edited business brief and public research. The storefront hero, its three piece images and the tabletop study are generated art-direction concepts, used to review composition and the inquiry journey. The line drawings and social examples are concept artwork. A real sale listing requires the maker’s verified piece information and images cleared for that use.

The first edition is dated 12 December 2026. Open the HTML edition from a checkout with its sibling assets, or read the PDF directly. Fonts carry their accompanying licenses. Credits and revisions for third-party skills are in the engineering references.
