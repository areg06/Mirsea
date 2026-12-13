# Run the Mirséa storefront

Use Node.js 24 and npm from the repository root. The server serves the contents of `storefront/public/`, handles commission requests and private tracking, and runs its Telegram delivery worker.

```sh
npm ci --ignore-scripts
npm start
```

Open **http://127.0.0.1:4173/**. Run `npm test` for the integration tests. The tests use temporary private databases and a simulated Telegram endpoint.

## GitHub Pages catalog

The public catalog is published at [areg06.github.io/Mirsea](https://areg06.github.io/Mirsea/). Each push to `main` builds the static catalog with Node 24 and deploys `dist/pages/` through the Pages workflow. Run `npm run build:pages` locally to produce the same files. English, Armenian, Georgian and Russian each have a localized home page and shareable study URLs. For example, `/Mirsea/ru.html` opens the Russian catalog and `/Mirsea/studies/soft-edge/ru.html` opens the Russian study. Open `/Mirsea/band-studio.html?lang=ru` to explore a band’s profile and width. Before a backend is connected, commission and tracking pages explain service availability and the public admin entry shows sample records. Connecting the Node service enables the real inquiry, tracking and operator routes through the catalog.

## Deploy the private service

Use one long-running instance behind HTTPS and one persistent disk for its SQLite database. Deploy from the repository root using the [Dockerfile](../Dockerfile). The image uses Node 24 and checks the locked native image processor during the build. Its process runs as the unprivileged `node` user (UID 1000), listens on `0.0.0.0:4173` by default and receives the host’s termination signal directly.

1. On the host, mount a **persistent volume at `/data`**. The service user needs to create and update files there. An empty Docker named volume inherits the image’s directory ownership. For an existing disk, give UID 1000 read/write access to the dedicated Mirséa directory. Take a backup before upgrading an existing database.
2. Give the instance an HTTPS hostname. Set `PUBLIC_ORIGIN` to exactly its origin, with no path or credentials. Use the same hostname when opening the desk. Route HTTPS to the instance’s configured `PORT`. On a managed host, direct health checks to `/`.
3. In the host’s **runtime secrets**, set `MIRSEA_WORKSHOP_KEY` to a newly generated password-manager value (64 random hex characters works), then set `TELEGRAM_BOT_TOKEN` and `TELEGRAM_CHAT_ID` as described below. Restart or redeploy after changing the settings. Reserve enough shutdown time for an in-flight Telegram request (12-second timeout).
4. On an existing Docker server, the following is an equivalent startup. Supply the four named runtime settings from the host’s secret manager to the launch environment. The commands contain no secret values. The published port binds to loopback so the HTTPS reverse proxy on that server handles external traffic.

```sh
docker build --tag mirsea-workshop .
docker volume create mirsea-workshop-data
docker run --detach --name mirsea-workshop --restart unless-stopped \
  --mount type=volume,src=mirsea-workshop-data,dst=/data \
  --publish 127.0.0.1:4173:4173 --stop-timeout 30 \
  --env PUBLIC_ORIGIN --env MIRSEA_WORKSHOP_KEY \
  --env TELEGRAM_BOT_TOKEN --env TELEGRAM_CHAT_ID mirsea-workshop
```

Keep the same named volume when replacing the container. Run operator commands against the running instance, for example `docker exec mirsea-workshop node storefront/operator.mjs list`. If your build network verifies npm through an organization-specific certificate authority, pass its public CA bundle to the build with `--secret id=registry_ca,src=/path/to/ca-bundle.pem`. The build mounts it for the dependency installation only.

## Connect the operator’s Telegram chat

1. In Telegram, open **@BotFather**, use `/newbot` and create a bot dedicated to this studio. Store its token in the hosting secret manager as `TELEGRAM_BOT_TOKEN`. Keep the token out of browser URLs, pasted commands, source control and team chat.
2. Open the new bot’s private chat and press **Start**. For a studio group, add the bot to the intended private group and give it permission to send messages.
3. On the operator’s trusted computer, open a private terminal with Python 3 and run the snippet below. It prompts for the token without echo and shows a one-time command to send to the intended chat. It calls Telegram’s `getUpdates` over HTTPS and displays the numeric ID of the chat containing that command. In a group, address the command to the bot as shown. Use the entire signed ID, including any leading minus sign, for the host’s `TELEGRAM_CHAT_ID`.

```sh
python3 -c '
import getpass, json, secrets, urllib.error, urllib.request

token = getpass.getpass("Bot token (hidden): ").strip()
marker = "/mirsea_" + secrets.token_hex(6)
print("Send " + marker + " in the private chat, or " + marker + "@YourBotName in the studio group.")
input("Press Enter here after sending it: ")
request = urllib.request.Request(
    "https://api.telegram.org/bot" + token + "/getUpdates",
    data=json.dumps({"allowed_updates": ["message"], "timeout": 5}).encode(),
    headers={"Content-Type": "application/json"},
)
try:
    with urllib.request.urlopen(request, timeout=15) as response:
        updates = json.load(response)
except urllib.error.HTTPError as error:
    raise SystemExit("Telegram returned HTTP " + str(error.code) + ". Check the token and confirm the dedicated bot has no webhook.")
except (OSError, ValueError):
    raise SystemExit("Could not read updates from Telegram. Check connectivity and retry.")

for item in updates.get("result", []):
    message = item.get("message", {})
    if message.get("text", "").partition("@")[0] == marker:
        print("TELEGRAM_CHAT_ID =", message["chat"]["id"])
        break
else:
    raise SystemExit("No matching command. Check the target chat and bot username, then retry.")
'
```

An existing webhook or another polling client can prevent the dedicated bot’s setup update from appearing. Use the newly created bot for this procedure. The deployed worker only needs outgoing access to Telegram’s HTTPS API to send alerts. [Telegram BotFather guide](https://core.telegram.org/bots/features#botfather) · [Telegram getUpdates](https://core.telegram.org/bots/api#getupdates)

## Connect GitHub Pages and verify a real alert

1. Verify that the service hostname opens the storefront and that its `/admin/` accepts the operator’s key. On GitHub open **Settings → Secrets and variables → Actions → Variables → New repository variable**. Set `MIRSEA_SERVICE_ORIGIN` to the service’s HTTPS origin, matching `PUBLIC_ORIGIN`. This public hostname is the only service setting needed on GitHub Pages.
2. Under **Actions → Publish storefront to GitHub Pages → Run workflow**, run the workflow on `main` and wait for a successful deploy. The public admin link then opens the backend’s protected `/admin/`. Before a service is connected, the same link shows a read-only sample with fictional orders. [Public admin entry](https://areg06.github.io/Mirsea/admin/) · [Pages workflow](https://github.com/areg06/Mirsea/actions/workflows/pages.yml)
3. Open the published catalog and follow the commission path. Using a contact controlled by the operator and no customer's data, submit one clearly labelled service test. Save the receipt’s private tracking link. The intended Telegram chat should receive a new-inquiry message containing the same reference. Open the message’s link, unlock the desk and find that submission.
4. On that test record, enter a test quote and move it to **Confirmed**. Check that the second Telegram message identifies the confirmed order and opens the same record. Open the buyer’s tracking link in a fresh browser session and verify the confirmed milestone. Close the test record in the desk when finished. For real orders, record confirmation after the buyer accepts the quote and terms.

If the public sample still appears, check the repository variable and the latest Pages build. If the sign-in screen reports that the desk is unavailable, check the server-side key and restart the instance. If the desk shows the order but a notification is pending or retrying, check the bot token, exact chat ID, chat membership and outbound HTTPS. Correct the settings and restart the worker with its existing disk. The saved notice will retry. Keep the tracking code, bot token and workshop key private when reporting results.

## Storage and service settings

| Setting | Purpose |
| --- | --- |
| `HOST`, `PORT` | Defaults to `127.0.0.1` and `4173`. Use a reverse proxy with HTTPS for customers. Set the host to `0.0.0.0` when the hosting platform needs to reach a container. |
| `PUBLIC_ORIGIN` | Set to the customer-facing HTTPS origin of the studio. Homepage and study links then provide absolute canonical and Open Graph image URLs for social previews. Local previews use relative URLs when this setting is empty. Restart the process after changing templates or settings. |
| `MIRSEA_DATA_DIR` | Defaults to the ignored `.mirsea-data/` at the repository root. Set this to a private persistent volume on the server with access restricted to the operator account. Customer details, photos, tracking key, quotes and Telegram delivery records live here. Run the CLI with the same directory. |
| `MIRSEA_WORKSHOP_KEY` | Enables the single-operator browser desk. Use a randomly generated key of 32–256 printable ASCII characters without spaces. An unset or malformed key disables desk access. |
| `TELEGRAM_BOT_TOKEN`, `TELEGRAM_CHAT_ID` | Provision through the host's environment or secrets settings. Start the bot in the operator's private chat and provide its chat ID. With both settings active, pending alerts are delivered to that chat. |

Choose a host that can run a long-lived Node process with writable persistent storage. A static-only host can display the pages but cannot accept inquiries. Back up SQLite using its online backup facility or stop both the web service and operator processes before copying the complete directory. Test a restore into a separate private directory. Keep the stored tracking secret together with its records so existing client codes continue to work. Rate limits are per socket peer (15 submissions and 90 lookups per minute). Size the reverse proxy’s own client limits and the worker for the studio’s traffic.

## Open the private workshop desk

1. Generate a new secret in the operator’s password manager (for example, 64 random hex characters). Save it in the hosting platform’s secret settings as `MIRSEA_WORKSHOP_KEY` and restart each storefront process. Keep secrets out of source files, URLs and team messages.
2. Open `/admin/` on the studio’s HTTPS site and enter the key. The existing `/workshop/` route opens the same protected desk. For local development use `http://127.0.0.1:4173/admin/`. Behind a reverse proxy, set `PUBLIC_ORIGIN` to the exact HTTPS origin used to open the desk. The public sign-in page can load before access is configured.
3. Select an inquiry to see its contact, description, preferences and optional photograph. Record a quote and subsequent milestones after the operator and buyer agree on the details. Review the customer’s contact before sharing a recovered tracking code. The operator can open a record at `/admin/#REFERENCE`. Existing `/workshop/#REFERENCE` links also work. Opening that link still requires the access key.
4. Sign out or close the tab when finished. The desk authenticates each request with the key held in page memory. To revoke access, remove the secret and restart every process. To rotate it, replace it with a newly generated secret and restart every process. Previously opened desks then require the new key. Rotation preserves buyer tracking links.

Keep the operator key private to the assigned operator. It grants access to all inquiry records. The desk sends the key in an authorization header and its responses carry `Cache-Control: no-store`. Configure the proxy to exclude authorization headers and private request/response bodies from its logs.

### Workshop HTTP API

Use `Authorization: Bearer <workshop key>` for every request below. `GET /api/workshop/overview` returns order counts and the Telegram configuration and queue totals. Each path in the table starts with `/api/workshop/inquiries`. POST bodies use JSON. Queries to the list return up to 100 rows. An authenticated desk may make 180 requests per minute per socket peer, with a separate limit of 15 failed authentication attempts per minute per peer.

| Method and path suffix | Request or response |
| --- | --- |
| `GET ?view=all&limit=30&offset=0` | Use `all`, `new`, `active` or `completed`. Lists reference, status, creation timestamp and the inquiry notice’s Telegram delivery state for each item, plus `hasMore`. |
| `GET /REF` | Returns the private brief and contact, quote, history, available next milestones, image type and per-event notification states. |
| `GET /REF/photo` | Returns the reference JPEG or PNG. A missing photo returns `404`. |
| `POST /REF/quote` | Send `{"amount":"250.00","currency":"GEL"}`. Records or revises a quote and returns refreshed detail. |
| `POST /REF/status` | Send a `status` from the record’s `nextStatuses`. For dispatch, an optional `carrierUrl` may contain the actual HTTPS tracking link. Returns refreshed detail. |
| `POST /REF/tracking` | Send `{}` to retrieve the existing private tracking code after verifying the buyer. |

The API returns `401` for missing or invalid credentials, `403` for a cross-origin browser request, `404` for an unknown record, `409` for a conflicting transition, `429` for the request limit and `503` when desk access is disabled. Public buyer tracking uses a separate, limited endpoint described below.

## Handle an inquiry from the operator terminal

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

A new inquiry and its Telegram notice commit together in SQLite. Confirming an order in the desk or through the CLI adds a separate order-confirmed notice in the same transaction as the new milestone. Each notice identifies its event and inquiry reference. When the desk is enabled and `PUBLIC_ORIGIN` is configured, the message also includes a direct link to that record in the authenticated desk. The worker uses the current configuration for pending notices, including those queued before the desk was enabled. When Telegram credentials are configured, the worker drains pending notices at startup, on submission and every ten seconds. CLI confirmations use the same persistent queue and are picked up by the running server. Failed attempts retry with backoff and honor Telegram's retry period. A lost Telegram acknowledgment can produce a second alert with the same reference. Operators can always use `list` while messaging is down.

### Return a lost tracking link

Verify the buyer through the contact already recorded on the inquiry. In a private terminal, run `npm run operator -- recover M-EXAMPLE` with their actual reference. It prints the existing tracking code. Send it in the verified conversation, either directly or appended to the studio’s HTTPS address as `/track.html#code=CODE`. The buyer’s original link will continue to work.

## HTTP contract

| Method and path | Request | Result |
| --- | --- | --- |
| `POST /api/inquiries` | JSON or multipart form. Set `Idempotency-Key` to a fresh random UUID for each new submission. Reuse the same key and fields for a network retry. | `201` with `reference`, private `trackingCode` and `status: received`. An identical retry returns the original receipt with `200`. Reusing a key for different data returns `409`. |
| `POST /api/track` | JSON object with a `code` field containing the private tracking code. | `200` with `reference`, `status`, `updatedAt` and dated `history`. An optional `carrierUrl` appears after dispatch. An unknown code returns `404`. |

The inquiry requires `description`, `replyChannel` (`email`, `whatsapp` or `telegram`) and `contact`. Optional fields are `name`, `piece`, `material`, `size`, `engraving`, `targetDate` (YYYY-MM-DD), `budget` (free text with currency), `language` (`en`, `hy`, `ka` or `ru`) and a multipart file field named `reference`. Each reference must be a readable JPEG or PNG of at most 5 MiB and 32 megapixels. The server rotates, resizes and re-encodes it to remove metadata before storing it privately. All API errors have a human-readable `error` field. Save the private tracking code or link when the form confirms receipt.

Ring studio links use `design=band-v1` for metal, profile and width. Adding a style, finish or solitaire stone colour produces a `band-v2` link. The commission form carries those choices into the private workshop record. The buyer can edit them before submitting.

| Inquiry field | Accepted values |
| --- | --- |
| `bandProfile` and `bandWidth` | Send together. Use `rounded` or `flat` and a string from `2` to `8` millimetres. |
| `bandStyle` | Optional with profile and width. Use `band`, `signet` or `solitaire`. |
| `bandFinish` | Optional with profile and width. Use `polished` or `satin`. |
| `bandStone` | Optional with `bandStyle=solitaire`. Use `clear`, `green` or `blue`. |

Shared model links contain public design choices. Buyers can add engraving text and a reference image directly in the private inquiry form.
