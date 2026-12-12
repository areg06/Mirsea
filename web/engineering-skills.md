# Web engineering references

Use these four workflows when the storefront is designed, built and tested. Each link resolves to a reviewed source revision. The local Unslop adaptation runs as a text workflow. The other entries are references for a developer or agent and require no installation to read.

| Work | Use on Mirséa | Source |
| --- | --- | --- |
| Visual design review | Invoke `$mirsea-unslop` on a product detail or commission form. Record the buyer's task, a product-specific composition, and the observed result at phone and desktop sizes. | [Local skill](../.agents/skills/mirsea-unslop/SKILL.md) · [Damir Sokolovsky’s Unslop, CC BY 4.0](https://github.com/heydamir/unslop/tree/896748a3220f50b16070b065941d9abba9e9b4f3) |
| Accessible frontend | Use Addy Osmani’s accessibility skill to review the catalog's image descriptions, variant controls, form labels, focus order, error announcements and zoom. Record a keyboard walkthrough from a social deep link through inquiry confirmation. | [Web Quality Skills, MIT](https://github.com/addyosmani/web-quality-skills/blob/afa8da942115f2961fdbfa80807ea0b232ff6c00/skills/accessibility/SKILL.md) |
| Database and delivery queue | If PostgreSQL is selected, use Supabase’s guide for order constraints, user access, migrations and locking. Prove the inquiry transaction, unique retry key and worker lease survive a retry on the same submission. These design checks also apply when another datastore is chosen. | [Supabase Postgres Best Practices, MIT](https://github.com/supabase/agent-skills/blob/c9be0e931b7930f7d02126d04774d904c381e7d7/skills/supabase-postgres-best-practices/SKILL.md) |
| Browser QA | Use Microsoft’s Playwright workflow to exercise catalog, request and tracking pages. Capture evidence with synthetic customers, mock the Telegram endpoint and verify a timeout before a successful retry. Run the phone journey in WebKit and Chromium. | [Playwright CLI skill, Apache 2.0](https://github.com/microsoft/playwright-cli/blob/9d4d8e9a9070b2cb3438e64477b2f2674f52bce0/skills/playwright-cli/SKILL.md) |

When updating a source pin, review the upstream changes and license, then record the new revision here. Third-party credits describe those referenced works. Mirséa's brand and customer materials have separate ownership.
