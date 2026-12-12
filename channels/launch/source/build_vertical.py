"""Build the Armenian Reel and three Stories with the production Band Studio renderer."""
import argparse
import base64
import io
import math
import os
from pathlib import Path
import re
import shutil
import subprocess
import tempfile
from functools import lru_cache

from PIL import Image, ImageDraw, ImageFont, ImageOps
from playwright.sync_api import sync_playwright

SOURCE = Path(__file__).resolve().parent
LAUNCH = SOURCE.parent
PUBLIC = LAUNCH.parents[1] / "storefront" / "public"
FONTS = SOURCE / "fonts"
FRAME = (1080, 1920)
FPS = 24
DURATION = 9
PAPER, INK, WAX = "#FAF6EB", "#182735", "#B7422D"
BLUE, GRAY = "#BBD6DC", "#52616A"


@lru_cache(maxsize=None)
def get_font(size, face, armenian):
    if armenian:
        filename = "NotoSerifArmenian-Regular.ttf" if face == "serif" else "NotoSansArmenian-Regular.ttf"
    else:
        filename = "Spectral-Regular.ttf" if face == "serif" else "IBM-Plex-Mono-Regular.ttf"
    return ImageFont.truetype(str(FONTS / filename), size)


def draw_label(image, x, baseline, text, size, color=INK, face="sans", max_width=950, align="left"):
    # These Armenian fonts contain no Latin digits. Put each script on the same baseline.
    runs = re.findall(r"[\u0530-\u058f\ufb13-\ufb17]+|[^\u0530-\u058f\ufb13-\ufb17]+", text)
    while size > 0:
        segments = [(run, get_font(size, face, "\u0530" <= run[0] <= "\u058f" or "\ufb13" <= run[0] <= "\ufb17")) for run in runs]
        width = sum(font.getlength(run) for run, font in segments)
        if width <= max_width:
            break
        size -= 1
    if align == "right":
        x -= width
    elif align == "center":
        x -= width / 2
    draw = ImageDraw.Draw(image)
    for run, font in segments:
        draw.text((round(x), baseline), run, fill=color, font=font, anchor="ls")
        x += font.getlength(run)


def studio_sheet(background=PAPER, reversed_type=False):
    image = Image.new("RGB", FRAME, background)
    ink = PAPER if reversed_type else INK
    with Image.open(SOURCE / "wordmark.png") as original:
        mark = original.convert("RGBA")
    mark.thumbnail((280, 82), Image.Resampling.LANCZOS)
    image.paste(ink, (74, 179, 74 + mark.width, 179 + mark.height), mark.getchannel("A"))
    draw_label(image, 1006, 232, "Դիզայնի էտյուդ", 32, ink, align="right")
    ImageDraw.Draw(image).line((74, 285, 1006, 285), fill=ink, width=2)
    return image


def place_comparison(image, left, right, labels, text_color, font_size):
    for x, render, label in zip((0, 543), (left, right), labels):
        image.paste(ImageOps.fit(render, (537, 600), method=Image.Resampling.LANCZOS), (x, 665))
        draw_label(image, x + 265, 1348, label, font_size, text_color, align="center")


def save_story(image, destination):
    image.save(destination, "JPEG", quality=94, subsampling=0, optimize=True)


def build_stories(stills, output):
    metal = studio_sheet()
    draw_label(metal, 74, 466, "Ոսկի՞, թե՞ արծաթ։", 89, face="serif", max_width=935)
    draw_label(metal, 74, 555, "Նույն մատանին՝ երկու մետաղով։", 43, max_width=924)
    place_comparison(metal, stills["gold", 5], stills["silver", 5], ("Ոսկի", "Արծաթ"), INK, 47)
    save_story(metal, output / "s01.jpg")

    width = studio_sheet(INK, reversed_type=True)
    draw_label(width, 74, 465, "Բարա՞կ, թե՞ լայն։", 90, PAPER, "serif", 930)
    draw_label(width, 74, 555, "Մատանու նույն ձևը՝ երկու լայնությամբ։", 42, PAPER, max_width=932)
    place_comparison(width, stills["gold", 2], stills["gold", 8], ("2 մմ", "8 մմ"), PAPER, 54)
    save_story(width, output / "s02.jpg")

    brief = studio_sheet(BLUE)
    draw_label(brief, 74, 443, "Պահպանեք ձեր", 86, face="serif")
    draw_label(brief, 74, 551, "էսքիզը։", 90, face="serif")
    with Image.open(PUBLIC / "assets" / "soft-edge.webp") as study:
        photo = ImageOps.fit(study.convert("RGB"), (374, 540), method=Image.Resampling.LANCZOS, centering=(.49, .51))
    brief.paste(photo, (74, 645))
    draw = ImageDraw.Draw(brief)
    draw.rectangle((448, 645, 1006, 1185), fill=PAPER)
    draw_label(brief, 478, 722, "Mirsea-hy-5mm.txt", 34, max_width=488)
    draw.line((478, 759, 975, 759), INK, 2)
    for index, (key, value) in enumerate([("Մետաղ", "Ոսկի"), ("Արտաքին պրոֆիլ", "Կլորավուն"), ("Մատանու լայնություն", "5 մմ")]):
        draw_label(brief, 478, 820 + index * 121, key, 31, GRAY, max_width=493)
        draw_label(brief, 478, 878 + index * 121, value, 48, INK, "serif", 493)
    draw_label(brief, 74, 1290, "Ներբեռնեք նկարագրությունը։", 47, max_width=930)
    draw_label(brief, 74, 1360, "Ֆայլի հղումով կրկին բացեք նույն էսքիզը։", 38, max_width=930)
    save_story(brief, output / "s03.jpg")


def reel_sheet():
    background = studio_sheet()
    draw_label(background, 74, 446, "Մատանու", 93, face="serif")
    draw_label(background, 74, 553, "լայնությունը։", 94, face="serif")
    ImageDraw.Draw(background).line((74, 1447, 1006, 1447), INK, 2)
    draw_label(background, 74, 1537, "Ոսկի · Կլորավուն պրոֆիլ", 41, max_width=910)
    return background


def reel_frame(background, rendered, width):
    frame = background.copy()
    frame.paste(rendered, (0, 606))
    draw_label(frame, 74, 1706, f"{width} մմ", 107, face="serif", max_width=325)
    draw = ImageDraw.Draw(frame)
    x0, x1, y = 421, 1006, 1668
    for value in range(2, 9):
        x = x0 + (x1 - x0) * (value - 2) / 6
        draw.line((round(x), y - 26, round(x), y + 8), WAX if value <= width else GRAY, 4 if value == width else 2)
        if value in (2, 8):
            draw_label(frame, x, y + 57, str(value), 30, align="center")
    draw.line((x0, y, x1, y), INK, 2)
    draw.line((x0, y, x0 + (x1 - x0) * (width - 2) / 6, y), WAX, 6)
    return frame


def start_studio(browser):
    page = browser.new_page(viewport={"width": 1100, "height": 900}, device_scale_factor=1)
    # Playwright fulfils both URLs from memory. Capture works without an account or network service.
    page.route("https://studio.invalid/", lambda route: route.fulfill(
        content_type="text/html", body='<canvas id="band" style="width:1080px;height:780px;display:block"></canvas>'))
    page.route("https://studio.invalid/band-renderer.js", lambda route: route.fulfill(
        content_type="text/javascript", path=PUBLIC / "band-renderer.js"))
    page.goto("https://studio.invalid/")
    page.evaluate("""async () => {
      const {createBandRenderer} = await import('/band-renderer.js');
      window.captureBand = createBandRenderer(document.getElementById('band'));
    }""")
    return page


def capture(page, metal, width, delta, reset=False):
    jpeg = page.evaluate("""async ({metal, width, delta, reset}) => {
      if (reset) window.captureBand.reset();
      window.captureBand.set({metal, width, profile: 'rounded'});
      window.captureBand.rotate(delta);
      await new Promise(requestAnimationFrame);
      return document.getElementById('band').toDataURL('image/jpeg', 0.98).split(',')[1];
    }""", {"metal": metal, "width": width, "delta": delta, "reset": reset})
    with Image.open(io.BytesIO(base64.b64decode(jpeg))) as image:
        return image.convert("RGB")


def build_reel(page, destination):
    command = [
        "ffmpeg", "-y", "-hide_banner", "-loglevel", "error", "-f", "rawvideo", "-pix_fmt", "rgb24",
        "-s", "1080x1920", "-r", str(FPS), "-i", "pipe:0", "-an", "-vf", "scale=out_color_matrix=bt709,format=yuv420p",
        "-c:v", "libx264", "-threads", "4", "-preset", "fast", "-crf", "18", "-pix_fmt", "yuv420p",
        "-color_primaries", "bt709", "-colorspace", "bt709", "-color_trc", "bt709", "-map_metadata", "-1",
        "-movflags", "+faststart", str(destination),
    ]
    background = reel_sheet()
    total = FPS * DURATION
    previous_angle = 0
    with subprocess.Popen(command, stdin=subprocess.PIPE) as encoder:
        try:
            for frame_number in range(total):
                width = min(8, 2 + max(0, math.floor(frame_number / FPS - .5)))
                angle = -32 + 170 * (1 - math.cos(math.pi * frame_number / (total - 1))) / 2
                rendered = capture(page, "gold", width, angle - previous_angle, reset=frame_number == 0)
                encoder.stdin.write(reel_frame(background, rendered, width).tobytes())
                previous_angle = angle
        finally:
            encoder.stdin.close()
        if encoder.wait() != 0:
            raise RuntimeError("FFmpeg could not finish the Reel.")


def main():
    args = argparse.ArgumentParser(description=__doc__)
    args.add_argument("--out", type=Path, default=LAUNCH / "vertical", help="Folder for r01.mp4 and s01.jpg–s03.jpg")
    output = args.parse_args().out
    output.mkdir(parents=True, exist_ok=True)
    with tempfile.TemporaryDirectory(dir=output) as tmp, sync_playwright() as playwright:
        staging = Path(tmp)
        chromium = os.getenv("CHROMIUM_PATH") or shutil.which("chromium")
        browser = playwright.chromium.launch(executable_path=chromium, args=[
            "--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader"
        ])
        page = start_studio(browser)
        stills = {(metal, width): capture(page, metal, width, -14, reset=True)
                  for metal, width in [("gold", 2), ("gold", 5), ("gold", 8), ("silver", 5)]}
        build_stories(stills, staging)
        build_reel(page, staging / "r01.mp4")
        browser.close()
        for asset in staging.iterdir():
            asset.replace(output / asset.name)


if __name__ == "__main__":
    main()
