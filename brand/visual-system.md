# Mirséa visual identity

![Mirséa identity sheet showing the wordmark, workshop mark, a commission note, an illustrated band and four colors](identity/identity-sheet.png)

A customer may arrive with a photograph, a pencil line or a few words. The workshop turns that starting point into a form it can consider in CAD and wax, then finish in gold or silver. The identity takes its cues from that working conversation. A precise drawing can sit beside a large, personal question. The commission note gives the customer space to name one detail worth keeping.

## Signature

The illustrated logobook gives print-size proofs, clear-space diagrams, co-branding examples and four-language layouts. It also shows the signature on a box, enclosure, avatar and browser tab. [Logobook PDF](Mirsea-Logobook.pdf) · [Editable source](logobook.html) · [Production signatures](identity/signatures/)

Write **Mirséa**, with the acute accent, in running text. The custom wordmark has wide shoulders on the capital M, ink-like terminals, and a cut diagonal on the é. The compact M lifts that same diagonal above its right shoulder. Use the standalone mark for the profile picture, a small sticker or a single-color stamp. Give the complete wordmark the first prominent appearance on a site or printed piece.

| Asset | Composition | Working minimum |
|---|---|---|
| [Wordmark](identity/wordmark.svg) | Display in ink on paper or drawing blue. Recolor all paths together to paper on ink or wax. Keep empty space of at least one lowercase **i** stem width on every side. | 100 CSS px on screen or 27 mm in print |
| [Workshop mark](identity/mark.svg) | Set upright in a square. Allow at least one stroke width outside the silhouette. For an avatar, center within the middle 60% of a square so a circular crop preserves the accent. | 20 CSS px or 7 mm. Test the accent at the intended stamp size. |
| [Commission note](identity/commission-note.svg) | Print on uncoated pale stock and write in the piece, metal and detail discussed. Available as an original flat vector. | 150 × 82 mm at the source proportions |
| [Identity sheet](identity/identity-sheet.svg) | Share with printers, site designers and social editors. All visible lettering in the sheet and logo masters uses vectors. | Landscape, 10:7 ratio |

## Color and type

| Name | sRGB | Typical use |
|---|---|---|
| Ink | `#182735` | Wordmark, body copy, technical linework, dark field for the finish study |
| Paper | `#FAF6EB` | Main reading surface, light text over ink or wax |
| Wax | `#B7422D` | Inquiry button, wax model, occasional full-bleed post |
| Drawing blue | `#BBD6DC` | CAD sheet, material comparisons, conversation prompts |

Ink on paper measures 14.1:1, ink on drawing blue 10.0:1 and paper on wax 5.1:1 in sRGB. Use those pairs for running copy and button labels. Separate material choices with text names as well as color. Pick a real metal swatch under a consistent light to discuss a finish. A screen tint is an illustration of the choice.

| Use | Typeface | Starting scale |
|---|---|---|
| Editorial title | Spectral Regular | 44–72 px desktop, 32–46 px phone, line height 1.05–1.15 |
| Reading and forms | System sans | 16–18 px, line height 1.5. Keep input labels visible while typing. |
| Bench labels | IBM Plex Mono Regular | 12–14 px on screen. Use short labels, with a little tracking for Latin capitals. |
| Georgian and Armenian | Noto Serif Georgian / Armenian for titles, Noto Sans Georgian / Armenian for copy and labels, then the platform fallback | Preserve normal sentence case and natural spacing. Check the actual localized headline and its line breaks on a phone. |

Spectral and IBM Plex Mono Regular are included as WOFF2 alongside their SIL Open Font Licenses. The local-script families are fallback names in the CSS. Install or serve those families when the target platform lacks suitable coverage. Keep the Latin Mirséa wordmark as drawn in every language. [CSS tokens and type declarations](identity/design-tokens.css) · [Spectral license](identity/fonts/Spectral-OFL.txt) · [IBM Plex Mono license](identity/fonts/IBM-Plex-Mono-OFL.txt)

## Imagery and layout

Use a one-pixel technical rule, a single wide margin and space for handwriting. When a process drawing appears, give it a short caption describing the action. In the three linked studies, the same band keeps its orientation through CAD, wax and finish. The crosshairs establish a common viewpoint. Label these examples **Form study** in their caption or on the graphic. The drawings demonstrate the process and are available as scalable vectors. [CAD drawing](identity/cad-study.svg) · [Wax illustration](identity/wax-study.svg) · [Finish illustration](identity/finish-study.svg)

For a completed commission, photograph the actual piece with permission. Capture a face-on view, a side profile and one close detail by a neutral window. Include a scale cue where it helps a customer judge size. Wipe the piece first, keep the white balance fixed and check the metal against the real object. For a process post, photograph the same angle at the wax and finish stages when available. Frame enough space around the object for portrait and square crops.

## Opening Instagram grid

![Nine Mirséa posts. A continuous central column follows one illustrated band through CAD, wax and finish.](identity/instagram-grid.png)

The middle column follows one band from geometry to surface. Either side answers a commission question. Each tile contains its own message, so the profile still reads when a later post displaces the opening pattern.

| Profile row | Left | Center | Right |
|---|---|---|---|
| Top | Made to order | CAD form study | Start with a sketch |
| Middle | Gold or silver? | Wax form study | Engraving |
| Bottom | Akhaltsikhe, Georgia | Finish form study | Send a reference |

The nine PNGs are 1080 × 1350 px (4:5). Numbers in the filenames follow the **finished profile** from top left to bottom right. To assemble this arrangement in a chronological profile, post 09 first and 01 last. Check the preview crop in the app before release. Main headlines and diagrams sit inside a centered square. The top and bottom rules are secondary details. Write the stage and the action in the caption and describe each drawing in alt text.

The final post masters contain outlined lettering for consistent rendering. To make a new text tile, open the editable text template in a vector editor, change the headline and subject, then export at 1080 × 1350. Use two lines for a short invitation. Reflow longer translations and keep at least 20 units of clear margin in the 320-unit design grid. Install the two typefaces for a native editor or open the template beside its `fonts/` folder in a browser. [Nine post pairs](identity/social/) · [Editable SVG template](identity/social-type-template.svg) · [Grid master](identity/instagram-grid.svg)
