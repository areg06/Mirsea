# Run the Mirséa storefront

Use Node.js 24 and npm from the repository root. The server serves the contents of `storefront/public/`, handles commission requests and private tracking, and runs its Telegram delivery worker.

```sh
npm ci --ignore-scripts
npm start
```

Open **http://127.0.0.1:4173/**. Run `npm test` for the integration tests. The tests use temporary private databases and a simulated Telegram endpoint.

## Storage and service settings

| Setting | Purpose |
| --- | --- |
| `HOST`, `PORT` | Defaults to `127.0.0.1` and `4173`. Use a reverse proxy with HTTPS for customers. Set the host to `0.0.0.0` when the hosting platform needs to reach a container. |
| `PUBLIC_ORIGIN` | Set to the customer-facing HTTPS origin of the studio. Homepage and study links then provide absolute canonical and Open Graph image URLs for social previews. Local previews use relative URLs when this setting is empty. Restart the process after changing templates or settings. |
| `MIRSEA_DATA_DIR` | Defaults to the ignored `.mirsea-data/` at the repository root. Set this to a private persistent volume on the server with access restricted to the operator account. Customer details, photos, tracking key, quotes and Telegram delivery records live here. Run the CLI with the same directory. |
| `TELEGRAM_BOT_TOKEN`, `TELEGRAM_CHAT_ID` | Provision through the host's environment or secrets settings. Start the bot in the operator's private chat and provide its chat ID. With both settings active, pending alerts are delivered to that chat. |

Choose a host that can run a long-lived Node process with writable persistent storage. A static-only host can display the pages but cannot accept inquiries. Back up SQLite using its online backup facility or stop both the web service and operator processes before copying the complete directory. Test a restore into a separate private directory. Keep the stored tracking secret together with its records so existing client codes continue to work. Rate limits are per socket peer (15 submissions and 90 lookups per minute). Size the reverse proxy’s own client limits and the worker for the studio’s traffic.

## Handle an inquiry

Use the CLI in a private operator terminal. The list view shows identifiers, status, creation time and Telegram delivery state. Commands below use an illustrative reference. Substitute the identifier in the alert or the inquiry list.

```sh
npm run operator -- list
npm run operator -- show M-EXAMPLE
npm run operator -- photo M-EXAMPLE /private/path/reference.jpg
npm run operator -- quote M-EXAMPLE 250 GEL
npm run operator -- set M-EXAMPLE confirmed
npm run operator -- set M-EXAMPLE in_progress
npm run operator -- set M-EXAMPLE ready
npm run operator -- set M-EXAMPLE collected
```

The `show` command reveals the buyer's contact, selections and image type. The `photo` command writes a fresh private JPEG or PNG to the selected path and refuses to overwrite an existing file. Choose the extension shown by `photo_type`. For delivery, set `dispatched` after `ready`, optionally providing the actual HTTPS carrier URL as the last argument, then set `delivered`. Use `closed` to end a request before dispatch. The server enforces the milestone order. To revise an outstanding quote, run `quote` again while its status is `quoted`. Contact the buyer in the agreed channel to discuss price, currency, engraving and acceptance, and mark the order confirmed only once agreed. The public tracking response exposes milestones and the carrier link. Prices, reference photos and correspondence remain in the private record.

Each successful submission saves the inquiry and queues its notice in one SQLite transaction. Telegram receives only the inquiry reference. When credentials are configured, the worker drains pending notices at startup, on submission and every ten seconds. Failed attempts retry with backoff and honor Telegram's retry period. A lost Telegram acknowledgment can produce a second alert with the same reference. Operators can always use `list` while messaging is down.

### Return a lost tracking link

Verify the buyer through the contact already recorded on the inquiry. In a private terminal, run `npm run operator -- recover M-EXAMPLE` with their actual reference. It prints the existing tracking code. Send it in the verified conversation, either directly or appended to the studio’s HTTPS address as `/track.html#code=CODE`. The buyer’s original link will continue to work.

## HTTP contract

| Method and path | Request | Result |
| --- | --- | --- |
| `POST /api/inquiries` | JSON or multipart form. Set `Idempotency-Key` to a fresh random UUID for each new submission. Reuse the same key and fields for a network retry. | `201` with `reference`, private `trackingCode` and `status: received`. An identical retry returns the original receipt with `200`. Reusing a key for different data returns `409`. |
| `POST /api/track` | JSON object with a `code` field containing the private tracking code. | `200` with `reference`, `status`, `updatedAt` and dated `history`. An optional `carrierUrl` appears after dispatch. An unknown code returns `404`. |

The inquiry requires `description`, `replyChannel` (`email`, `whatsapp` or `telegram`) and `contact`. Optional fields are `name`, `piece`, `material`, `size`, `engraving`, `targetDate` (YYYY-MM-DD), `budget` (free text with currency) and a multipart file field named `reference`. Each reference must be a readable JPEG or PNG of at most 5 MiB and 32 megapixels. The server rotates, resizes and re-encodes it to remove metadata before storing it privately. All API errors have a human-readable `error` field. Save the private tracking code or link when the form confirms receipt.
