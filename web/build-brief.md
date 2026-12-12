# Mirséa storefront and commissions

**Build objective.** Help someone arriving from Instagram, Facebook or the Akhaltsikhe community find a gold or silver piece, or describe an original commission, and receive a reply from the workshop. The founder wants new requests to reach Telegram and buyers to be able to follow a confirmed order. This brief proposes an inquiry-first launch while prices, payment terms and delivery coverage are settled.

## Three customer journeys

| Entry | What the buyer should see and do | Completion |
| --- | --- | --- |
| A photo shared from a collection | Land on that exact piece. Inspect the finish, a view that shows scale, material, size choices and availability. Select an option and use **Ask about this piece**. Keep the piece and selection attached when the inquiry opens. | A receipt gives the request reference and the chosen reply channel. |
| A wedding band or a new idea | Open **Commission a piece**. Describe the object or attach a reference, choose gold or silver if known, give ring size or select “I need help with sizing,” and enter optional engraving exactly as desired. | The workshop receives a brief it can discuss. The buyer can correct a size or spelling before approving a quote. |
| An existing customer | Open the private tracking link provided when the workshop confirms the order, or enter the tracking code on **Track an order**. | The buyer sees the latest confirmed workshop milestone and date. Carrier tracking appears when a parcel has been handed over and a tracking link exists. |

## Pages and product assets

- **Home and collection.** Lead with a real Mirséa piece and visible paths to the collection and commissions. For a small launch catalog, a single grid segmented by piece type or metal is enough. Give every shareable product a stable URL, its own title and an approved social-preview crop. Preserve the intended crop on a small phone.
- **Piece detail.** Show an overall view, a close view of construction or finish, and a worn or measured view when available. Record product ID, title, material, fineness when verified, dimensions, finish, any stones, sizing, availability, care and the rights holder for the images. Show price and currency only when confirmed. A made-to-order piece can use **Request a quote**.
- **Commission inquiry.** Collect the preferred reply channel and just the details needed to use it, a short description or optional reference photo, and optional size, material, target date and budget with currency. Accept a request without a photo. Explain what happens after sending it. Include file limits, replace/remove controls and a clear error if an upload fails.
- **Workshop and contact.** Show approved workshop photographs, verified business contacts and useful directions once supplied. The founder describes a family craft history dating to 1985. Confirm who worked where and which dates the family wants on record before publishing that story. Use original Mirséa work in the catalog and check authorship and permissions for each image.
- **Tracking and policy pages.** Explain the difference between a request, an approved quote and an active order. Publish the confirmed payment, resizing, custom engraving, return and delivery terms. Offer WhatsApp, Telegram, email and social links only for channels the team monitors. The founder favors a `.com` domain.

## From inquiry to workshop

1. **Save before sending.** Validate input, store the inquiry and a pending Telegram notification in one transaction. Give the submission a unique retry key so a double tap or a network retry returns the same receipt. Keep the optional reference private, validate its actual image format and size, remove location metadata, and allow access only to the assigned team.
2. **Notify the founder.** The backend sends a short message to the configured private operator chat containing the request reference, piece or commission type and a link to an authenticated order record. Keep the bot token server-side. The record holds the customer's contact, reference and private notes. A queued request stays visible to staff if Telegram is down. Retry transient failures with backoff, honor rate limits, and surface persistent failures for manual follow-up. If Telegram accepted a message but its response was lost, a second alert can arrive with the same reference. Both open the same record. [Telegram Bot API](https://core.telegram.org/bots/api#sendmessage)
3. **Quote and confirm.** The operator contacts the buyer in their selected channel, confirms original design, sizing and exact engraving, then records the quote, currency, delivery estimate and the customer's decision. Generate a trackable order only when terms are accepted and any agreed deposit condition is met. An inquiry can also be closed without an order.
4. **Update progress.** Suggested public stages are **Confirmed → In the workshop → Ready → Dispatched → Delivered**. A pickup order goes from **Ready** to **Collected**. Persist each change with a timestamp and the responsible staff account. Agree on who records cancellations and corrections. Gate public tracking behind a high-entropy code, limit guesses and provide the same helpful response for an unknown or expired code. Expose only dated public milestones and a carrier link when supplied. Exclude contact details, exact addresses, quotes, private photos and staff notes.

## Ring studio and reference photos

The published ring studio lets a visitor rotate a band, study rounded and flat profiles, and compare widths of 2–8 mm in gold or silver. The browser draws the model locally. A JPEG or PNG can sit beside it as a visual reference. The downloaded brief contains the chosen dimensions and a link back to the model. Image bytes, the file name and buyer contact details stay out of that link. The full ordering service accepts the selected shape and an optional photo the buyer attaches to their inquiry. The maker confirms the dimensions and finish before making the ring. [Try the ring studio](https://areg06.github.io/Mirsea/band-studio.html)

## Photo-to-model feasibility study

The workshop's ability to model pieces and produce wax patterns is a foundation for commissions. A customer-facing preview from a single photograph is a separate feasibility question. Start with a small pilot of permissioned images, including a reflective ring, a stone setting and a difficult profile. Ask the maker to compare proportions, prongs and engraving against the source and record turnaround time, cost per usable result and corrections needed. Obtain permission before sending customer images to a third-party service and agree on deletion.

If the pilot earns the maker's approval, offer a clearly labeled concept preview after inquiry with a static image alternative and an explicit design sign-off before production. If a reference has too little depth information, the operator can ask for another angle, dimensions or a sketch. The commission path works independently of this feature.

## Acceptance checks for the build

| Scenario | Evidence to collect |
| --- | --- |
| Social link on a narrow phone | The shared piece opens with the correct title and crop. The buyer can inspect dimensions, choose an option and request it. Visible focus, text scaling and keyboard navigation work through submission and error recovery. |
| Photo or text commission | Submit a text-only request and a JPEG reference. Exercise unsupported and oversized files, interrupted upload, removal and retry. Check that the customer's description and Unicode engraving survive each step. |
| Retry and worker outage | Double-submit once, disconnect on receipt, then submit again with the same retry key. Verify one stored inquiry, a recoverable notification and a receipt with the same reference. Mock Telegram timeout, throttling and success. |
| Operator review and tracking | Quote a commission, record buyer approval and progress it through production and pickup or delivery. Check the public view with a valid and invalid code. Verify staff-only fields stay private, a carrier link appears only on dispatch, and one customer's code cannot open another customer's materials. |
| Realistic launch content | Review at least one gold piece, one silver piece and one engraved wedding band with approved photography and current availability. Test every published language and contact link on a phone. Reserve final production smoke tests for approved business accounts. |

## Decisions for the first build meeting

| Owner | Decision or material needed |
| --- | --- |
| Founder and maker | First sellable pieces and IDs, original photographs, image rights, dimensions and care notes, accuracy of the family history, example engraving and available sizing guidance. Use the [confirmed Ti Amo reference](https://www.instagram.com/tiamo_jewelry/) to discuss which two details the founder likes. |
| Founder | Initial service area around Akhaltsikhe and anywhere else in Georgia the team can reliably deliver. Confirm carriers, village coverage, pickup, insurance, costs and times. Armenia and Moscow were discussed as possibilities and need separate confirmation. |
| Founder | Site and service languages, public phone, messaging handles, email, feasible reply hours, business address or appointment arrangement, and which operator owns Telegram alerts. Confirm which contact details may be published. |
| Founder and operations | Currency, ready-to-ship stock, deposits, full-payment checkout timing, quote validity, cancellation, refund and custom-order terms. Confirm whether buyers use the website or their chosen channel to accept a quote. |
| Build team and founder | Domain and hosting ownership, who edits inventory and changes order milestones, retention of requests and reference photos, and criteria and budget for a possible 3D pilot. |

For implementation and review, use the [project engineering skills](engineering-skills.md).
