"""Build the readable handoff and archives from the approved workspace files.

Run from the repository checkout with Python 3, xlsxwriter and pandoc installed:
    python3 channels/launch/source/prepare_handoff.py
"""
import csv
import html
import re
import subprocess
from datetime import datetime
from pathlib import Path
from zipfile import ZIP_DEFLATED, ZIP_STORED, ZipFile

import xlsxwriter

LAUNCH = Path(__file__).resolve().parents[1]
REPO = LAUNCH.parents[1]
PUBLIC = "https://areg06.github.io/Mirsea/"
SOURCE = "https://github.com/areg06/Mirsea/blob/main/"
RELEASE = ("Mirsea-Social-Launch.zip", "Mirsea-Brand-Files.zip")
INK = "#182735"
WAX = "#973C29"
PAPER = "#FAF6EB"


def read_calendar():
    with (LAUNCH / "calendar.csv").open(encoding="utf-8-sig", newline="") as stream:
        return list(csv.DictReader(stream))


def make_workbook(rows):
    with xlsxwriter.Workbook(LAUNCH / "Mirsea-Social-Calendar.xlsx",
                            {"strings_to_urls": False, "strings_to_formulas": False}) as book:
        book.set_properties({"title": "Mirséa · Social launch calendar", "author": "Mirséa Studio"})
        head = book.add_format({"bold": True, "font_color": PAPER, "bg_color": INK, "valign": "vcenter", "text_wrap": True})
        cell = book.add_format({"text_wrap": True, "valign": "top"})
        entry = book.add_format({"bg_color": "#E7F1F0", "valign": "top", "text_wrap": True})
        number = book.add_format({"bg_color": "#E7F1F0", "num_format": "0", "valign": "top"})
        rate = book.add_format({"num_format": "0.0%", "valign": "top"})
        date = book.add_format({"num_format": "dd mmm yyyy", "valign": "top"})
        time = book.add_format({"num_format": "hh:mm", "valign": "top"})
        hyperlink = book.add_format({"font_color": WAX, "underline": 1, "valign": "top"})
        title = book.add_format({"font_name": "Georgia", "font_size": 24, "font_color": INK})
        caption = book.add_format({"bold": True, "text_wrap": True, "valign": "top", "font_color": WAX})
        readme = book.add_worksheet("Start here")
        readme.set_column("A:A", 24)
        readme.set_column("B:B", 86)
        readme.merge_range("A1:B1", "Mirséa · Social launch", title)
        readme.set_row(0, 40)
        for i, (key, val) in enumerate([
                ("Window", "14 December 2026 to 10 January 2027. Proposed organic schedule, Asia/Tbilisi. The channel owner chooses when to publish."),
                ("Calendar", "Filter by date, channel or owner. The light blue cells hold your publication status and the final post URL. The asset column uses filenames from the social pack."),
                ("Results", "Make a private working copy before entering performance. Each row represents a single planned platform placement. Use the platform's reported figure for that placement and period. Leave unavailable metrics blank."),
                ("Timing", "Take feed measurements 48 hours after publication and capture Stories before expiry. Record the measurement date and any anomaly in your notes. The plan gives the weekly review decisions."),
                ("Rates", "Save rate = saves / accounts reached. Poll participation = total poll votes / reach of that Story frame. The cells stay blank until both inputs are available. Use placement-level reach. Repeated viewers can appear in more than one placement."),
                ("Customer information", "Count questions in aggregate. Keep private conversations and identifying details in the owner’s private records. The public ring studio supplies no visitor or download counts."),
                ("Plan and captions", PUBLIC + "social/")], 2):
            readme.write(i, 0, key, caption)
            readme.write(i, 1, val, cell)
            readme.set_row(i, 46)
        readme.write_url(i, 1, PUBLIC + "social/", hyperlink, "Open the launch collection")
        schedule = book.add_worksheet("Calendar")
        columns = [
            ("date", "Date", 15), ("time", "Time", 9), ("weekday", "Day", 13),
            ("status", "Status", 14), ("channel", "Channel", 18), ("placement", "Placement", 26),
            ("item_id", "Item", 15), ("asset", "Creative file", 20), ("copy_or_prompt", "Copy or prompt", 52),
            ("purpose", "Purpose", 36), ("url", "Destination URL", 32), ("link_placement", "Link placement", 38),
            ("owner", "Owner", 23), ("check_or_measure", "Check or measure", 46), ("permalink", "Published URL", 36),
            ("timezone", "Timezone", 17)]
        for col, (_, label, width) in enumerate(columns):
            schedule.write(0, col, label, head)
            schedule.set_column(col, col, width)
        for i, row in enumerate(rows, 1):
            for col, (key, _, _) in enumerate(columns):
                if key == "date":
                    schedule.write_datetime(i, col, datetime.strptime(row[key], "%Y-%m-%d"), date)
                elif key == "time":
                    schedule.write_datetime(i, col, datetime.strptime(row[key], "%H:%M").time(), time)
                elif key == "status":
                    schedule.write(i, col, "Planned", entry)
                elif key == "permalink":
                    schedule.write_blank(i, col, None, entry)
                elif key == "url" and row[key]:
                    schedule.write_url(i, col, row[key], hyperlink, "Open destination")
                else:
                    schedule.write(i, col, row.get(key, ""), cell)
            schedule.set_row(i, 58)
        schedule.data_validation(1, 3, len(rows), 3, {"validate": "list", "source": ["Planned", "Ready", "Published", "Skipped", "Completed"]})
        schedule.autofilter(0, 0, len(rows), len(columns) - 1)
        schedule.freeze_panes(1, 4)

        results = book.add_worksheet("Results")
        headers = [
            ("Date planned", 16), ("Item", 14), ("Channel", 20), ("Placement", 26), ("Reach", 13),
            ("Saves", 12), ("Poll votes", 13), ("Link taps", 12), ("Questions", 13), ("Save rate", 14),
            ("Poll participation", 18), ("Observed on", 17), ("Notes", 45)]
        for col, (label, width) in enumerate(headers):
            results.write(0, col, label, head)
            results.set_column(col, col, width)
        placements = [r for r in rows if r["channel"] not in ("Studio", "Private inbox")]
        for i, row in enumerate(placements, 1):
            results.write_datetime(i, 0, datetime.strptime(row["date"], "%Y-%m-%d"), date)
            results.write_row(i, 1, [row["item_id"], row["channel"], row["placement"]], cell)
            for col in range(4, 9):
                results.write_blank(i, col, None, number)
            n = i + 1
            for col, numerator in [(9, "F"), (10, "G")]:
                formula = f'=IF(OR(E{n}="",E{n}<=0,{numerator}{n}=""),"",{numerator}{n}/E{n})'
                results.write_formula(i, col, formula, rate, "")
            results.write_blank(i, 11, None, date)
            results.write_blank(i, 12, None, entry)
        results.data_validation(1, 4, len(placements), 8, {"validate": "integer", "criteria": ">=", "value": 0})
        results.freeze_panes(1, 2)
        results.autofilter(0, 0, len(placements), len(headers) - 1)
        for sheet in [readme, schedule, results]:
            sheet.hide_gridlines(2)
            sheet.set_tab_color(WAX if sheet == schedule else INK)
            sheet.set_landscape()
            sheet.fit_to_pages(1, 0)
        for sheet in [schedule, results]:
            sheet.set_row(0, 29)
            sheet.repeat_rows(0)


def reading_page(source_name, target_name, title):
    source = LAUNCH / source_name
    fragment = subprocess.check_output(["pandoc", "-f", "gfm", "-t", "html5", "--wrap=none", str(source)], text=True)
    fragment = fragment.replace("<table>", '<div class="table-scroll"><table>').replace("</table>", "</table></div>")
    def page_link(match):
        address = html.unescape(match.group(1))
        if address.startswith(("http:", "https:", "#", "mailto:")):
            return match.group()
        path, _, anchor = address.partition("#")
        replacements = {"social-plan.md": "plan.html", "post-copy.md": "captions.html",
                        "feed/": "index.html#grid-title", "vertical/": "index.html#stories"}
        if path in replacements:
            new_path = replacements[path]
        elif path.endswith(".md"):
            new_path = SOURCE + (LAUNCH / path).resolve().relative_to(REPO).as_posix()
        else:
            return match.group()
        return 'href="' + html.escape(new_path + ("#" + anchor if anchor else ""), quote=True) + '"'
    fragment = re.sub(r'href="([^"]*)"', page_link, fragment)
    if target_name == "captions.html":
        for label, lang in [("Հայերեն", "hy"), ("ქართული", "ka"), ("Русский", "ru"), ("English", "en"),
                            ("Հայերեն այլընտրանքային տեքստ", "hy")]:
            fragment = fragment.replace(f"<p><strong>{label}</strong></p>\n<p>", f'<p lang="{lang}"><strong>{label}</strong></p>\n<p lang="{lang}">')
    (LAUNCH / target_name).write_text(f'''<!doctype html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>{html.escape(title)} · Mirséa</title><link rel="stylesheet" href="index.css"></head><body>
<header class="mast"><a href="index.html"><img src="../assets/wordmark.svg" alt="Mirséa launch collection" width="148" height="40"></a><nav aria-label="Campaign"><a href="index.html">Opening grid</a><a href="plan.html">Social plan</a><a href="captions.html">Captions</a></nav></header>
<main class="reading">{fragment}</main>
<footer><a href="index.html">Back to the launch collection</a><a href="../brand/Mirsea-Brand-Book.pdf">Brand book</a></footer>
</body></html>''', encoding="utf-8")


def pack_files(all_brand):
    # Assets explicitly tied to the release. Keep workroom data and package outputs out of the archives.
    publish = [LAUNCH / x for x in ("calendar.csv", "Mirsea-Social-Calendar.xlsx", "grid.jpg", "post-copy.md", "social-plan.md")]
    publish.extend(sorted((LAUNCH / "feed").glob("p??.jpg")))
    publish.extend(LAUNCH / "vertical" / x for x in ("r01.mp4", "s01.jpg", "s02.jpg", "s03.jpg", "production.md"))
    if all_brand:
        publish.extend(p for p in (REPO / "brand").rglob("*") if p.is_file())
        publish.extend(p for p in (REPO / "research").glob("*.md"))
        publish.extend(REPO / p for p in ("office/founder-brief.md", "office/founder-review.hy.md", "office/workboard.md", "web/build-brief.md",
                                         "web/engineering-skills.md", "channels/channel-playbook.md"))
        publish.extend(p for p in (REPO / "storefront/public/assets").rglob("*") if p.is_file())
        publish.append(REPO / "storefront/public/band-renderer.js")
        publish.extend(p for p in (LAUNCH / "source").rglob("*") if p.is_file() and not any(s.startswith(".") or s == "__pycache__" for s in p.parts))
    return sorted(set(publish))


def make_pack(all_brand):
    name = RELEASE[int(all_brand)]
    files = pack_files(all_brand)
    with ZipFile(LAUNCH / name, "w", compression=ZIP_DEFLATED) as bundle:
        if all_brand:
            guide = """Mirséa | Brand and campaign files

Open brand/Mirsea-Brand-Book.pdf for the brand, and brand/Mirsea-Logobook.pdf for signature rules.
brand/identity/ contains editable logo masters, colors, type, packaging drawings and the original nine social templates.
brand/studies/masters/ holds the four full-resolution concept images for new crops.
The HTML books use the artwork beside them. Keep their folders together.
channels/launch/ contains the new four-week campaign. Start with grid.jpg, social-plan.md and the Excel calendar.
The nine feed JPEGs follow publication order (p01 first); vertical/ contains the Reel, Stories and placement notes.
channels/launch/source/ holds the creative production inputs. storefront/public/ contains the associated studio assets.
Research and the edited public founder brief provide the campaign background. Original font licenses accompany the font files.
"""
        else:
            guide = """Mirséa | Four-week social campaign

Start with grid.jpg and social-plan.md. Use Mirsea-Social-Calendar.xlsx to assign each publication.
feed/p01.jpg is the first post to publish. feed/p09.jpg is the last. The finished profile reads p09 to p01.
post-copy.md has Armenian, Georgian, Russian and English copy. Choose one language per placement.
vertical/ contains the silent Reel, three Story designs and instructions for adding native stickers.
Dates are proposed. The owner controls social posting and can adjust the calendar.
"""
        bundle.writestr("START-HERE.txt", guide + "\nOnline collection: " + PUBLIC + "social/\n")
        for path in files:
            name = path.relative_to(REPO if all_brand else LAUNCH).as_posix()
            stored = path.suffix.lower() in (".webp", ".png", ".jpg", ".mp4", ".xlsx", ".woff2", ".pdf")
            bundle.write(path, name, compress_type=ZIP_STORED if stored else ZIP_DEFLATED)


if __name__ == "__main__":
    make_workbook(read_calendar())
    reading_page("social-plan.md", "plan.html", "Social plan")
    reading_page("post-copy.md", "captions.html", "Caption bank")
    make_pack(False)
    make_pack(True)
