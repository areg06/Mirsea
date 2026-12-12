"""Build nine Armenian editorial feed plates and their profile contact sheet.

Run with Python 3.10+ and Pillow 9.2+ from any working directory.
Colors are sRGB. Coordinates are final pixels on a 1080 × 1350 plate.
"""
from functools import lru_cache
from itertools import groupby
from pathlib import Path
from random import Random

from PIL import Image, ImageCms, ImageDraw, ImageFilter, ImageFont, ImageOps

SOURCE = Path(__file__).resolve().parent
CAMPAIGN = SOURCE.parent
CATALOG = SOURCE.parents[2] / "storefront" / "public" / "assets"
SIZE = (1080, 1350)
INK = "#182735"
PAPER = "#FAF6EB"
BLUE = "#BBD6DC"
WAX = "#A4422F"
STUDY = "Դիզայնի էսքիզ"
LANCZOS = Image.Resampling.LANCZOS
SRGB = ImageCms.ImageCmsProfile(ImageCms.createProfile("sRGB")).tobytes()


@lru_cache(maxsize=None)
def font(style, size, armenian):
    face = {
        ("serif", True): "NotoSerifArmenian-Regular",
        ("sans", True): "NotoSansArmenian-Regular",
        ("serif", False): "Spectral-Regular",
        ("sans", False): "IBM-Plex-Mono-Regular",
    }[style, armenian]
    return ImageFont.truetype(str(SOURCE / "fonts" / (face + ".ttf")), size)


def type_line(sheet, text, x, baseline, size, color=INK, style="serif", align="left"):
    """Draw mixed-script runs on one baseline using the bundled fonts."""
    runs = []
    for armenian, letters in groupby(text, lambda c: 0x0530 <= ord(c) <= 0x058F):
        run = "".join(letters)
        face = font(style, size, armenian)
        runs.append((run, face, face.getlength(run)))
    advance = sum(item[2] for item in runs)
    if align == "right":
        x -= advance
    if align == "center":
        x -= advance / 2
    if x < 24 or x + advance > SIZE[0] - 24:
        raise ValueError(f"Text outside safe horizontal margins: {text}")
    draw = ImageDraw.Draw(sheet)
    for run, face, width in runs:
        draw.text((x, baseline), run, font=face, fill=color, anchor="ls")
        x += width


def stock(color, size=SIZE):
    sheet = Image.new("RGB", size, color)
    rng = Random(455)
    grain = Image.frombytes("L", (180, 180), rng.randbytes(180 * 180))
    pattern = Image.new("L", size)
    for top in range(0, size[1], grain.height):
        for left in range(0, size[0], grain.width):
            pattern.paste(grain, (left, top))
    return Image.blend(sheet, pattern.convert("RGB"), 0.026)


def photo(name, size, center=(0.5, 0.5)):
    return ImageOps.fit(Image.open(CATALOG / (name + ".webp")).convert("RGB"), size, LANCZOS, centering=center)


def mark(sheet, x, y, width, color=INK):
    alpha = Image.open(SOURCE / "wordmark.png").getchannel("A")
    alpha = alpha.resize((width, round(width * alpha.height / alpha.width)), LANCZOS)
    sheet.paste(color, (x, y, x + alpha.width, y + alpha.height), alpha)


def mast(sheet, color=INK, label=STUDY):
    mark(sheet, 64, 159, 186, color)
    type_line(sheet, label, 1016, 194, 25, color, "sans", "right")


def rule(sheet, x1, y, x2, color, weight=2):
    ImageDraw.Draw(sheet).line((x1, y, x2, y), fill=color, width=weight)


def gradient(sheet, top, bottom, color, start_opacity, end_opacity):
    height = bottom - top
    strip = Image.new("L", (1, height))
    strip.putdata([round(start_opacity + (end_opacity - start_opacity) * y / (height - 1)) for y in range(height)])
    mask = strip.resize((sheet.width, height))
    sheet.paste(color, (0, top, sheet.width, bottom), mask)


def model(sheet, *, metal="gold", profile="rounded", width=5, draw_width, cx, floor):
    asset = Image.open(SOURCE / f"{metal}-{profile}-{width}.webp").convert("RGBA")
    asset = asset.resize((draw_width, round(draw_width * asset.height / asset.width)), LANCZOS)
    left = round(cx - asset.width / 2)
    shadow = Image.new("L", sheet.size)
    # Contact point lies left of the center on these oblique model captures.
    center = cx - draw_width * 0.12
    rx, ry = draw_width * 0.35, max(3, draw_width * 0.018)
    ImageDraw.Draw(shadow).ellipse((center-rx, floor-ry, center+rx, floor+ry), fill=95)
    shadow = shadow.filter(ImageFilter.GaussianBlur(max(3, draw_width * 0.025)))
    sheet.paste("#483E32", (0, 0, sheet.width, sheet.height), shadow)
    sheet.paste(asset, (left, round(floor - asset.height)), asset)


def soft_edge():
    sheet = stock(PAPER)
    sheet.paste(photo("soft-edge", (1080, 965), (0.5, 0.51)), (0, 0))
    mast(sheet)
    type_line(sheet, "Մեղմ եզր", 62, 1109, 123)
    type_line(sheet, "Ոսկեգույն մատանի՝ կլորավուն եզրով", 68, 1178, 30, INK, "sans")
    return sheet


def metal_comparison():
    sheet = stock("#F4E9D7")
    sheet.paste(stock("#BFD0D3", (540, 1350)), (540, 0))
    mast(sheet)
    type_line(sheet, "Ոսկի՞, թե՞ արծաթ", 540, 415, 84, INK, align="center")
    for cx, metal, name in [(280, "gold", "Ոսկի"), (800, "silver", "Արծաթ")]:
        model(sheet, metal=metal, draw_width=462, cx=cx, floor=918)
        rule(sheet, cx - 161, 1012, cx + 161, "#748283")
        type_line(sheet, name, cx, 1093, 51, align="center")
    return sheet


def band_width():
    sheet = stock("#F3ECDC")
    mast(sheet)
    type_line(sheet, "Նույն մատանին,", 64, 337, 72)
    type_line(sheet, "երկու լայնություն", 64, 416, 72)
    for upper, mm, floor in [(481, 2, 778), (835, 8, 1156)]:
        rule(sheet, 66, upper, 1014, "#B9AA92")
        type_line(sheet, str(mm), 80, upper + 207, 177, WAX)
        type_line(sheet, "մմ", 216, upper + 195, 56)
        model(sheet, width=mm, draw_width=348, cx=747, floor=floor)
    return sheet


def parallel():
    sheet = stock("#51636B")
    sheet.paste(photo("parallel-bands", (1080, 981), (0.51, 0.35)), (0, 369))
    mast(sheet, PAPER)
    type_line(sheet, "Զուգահեռ մատանիներ", 65, 294, 64, PAPER)
    type_line(sheet, "Արծաթի երանգով զույգ", 69, 341, 26, PAPER, "sans")
    return sheet


def section_symbol(sheet, cx, y, rounded):
    # Traces the outer profile above the same dashed construction line.
    draw = ImageDraw.Draw(sheet)
    x = cx - 74
    for tick in range(0, 150, 16):
        draw.line((x + tick, y + 26, x + tick + 7, y + 26), fill="#BBD6DC", width=2)
    if rounded:
        draw.arc((x, y - 21, x + 148, y + 73), 180, 360, fill=PAPER, width=5)
    else:
        draw.line([(x, y + 25), (x + 8, y - 16), (x + 140, y - 16), (x + 148, y + 25)], fill=PAPER, width=5, joint="curve")


def profiles():
    sheet = stock("#283E45")
    mast(sheet, PAPER)
    type_line(sheet, "Ո՞ր պրոֆիլը", 64, 378, 98, PAPER)
    for cx, shape, name in [(282, "rounded", "Կլորավուն"), (800, "flat", "Հարթ")]:
        model(sheet, profile=shape, draw_width=420, cx=cx, floor=882)
        section_symbol(sheet, cx, 978, shape == "rounded")
        type_line(sheet, name, cx, 1110, 50, PAPER, align="center")
    return sheet


def engraving():
    image = Image.open(SOURCE / "engraving-study.webp").convert("RGB")
    sheet = ImageOps.fit(image, SIZE, LANCZOS)
    gradient(sheet, 0, 432, "#351B11", 90, 0)
    gradient(sheet, 1000, 1350, "#361F15", 0, 125)
    mast(sheet, PAPER)
    type_line(sheet, "Ներսի գրությունը", 64, 335, 72, PAPER)
    type_line(sheet, "Ա · Մ", 67, 1166, 58, PAPER)
    return sheet


def folded():
    sheet = photo("fold-pendant", SIZE, (0.51, 0.53))
    gradient(sheet, 0, 350, "#250F14", 80, 0)
    gradient(sheet, 870, 1350, "#260B0F", 0, 150)
    mast(sheet, PAPER)
    type_line(sheet, "Ծալք", 61, 1109, 145, PAPER)
    type_line(sheet, "Կախազարդ՝ բարակ շղթայով", 68, 1176, 30, PAPER, "sans")
    return sheet


def print_card(sheet, art, x, y, angle):
    card = ImageOps.expand(art.convert("RGB"), border=11, fill="#FFFCF4").convert("RGBA")
    card = card.rotate(angle, Image.Resampling.BICUBIC, expand=True)
    shadow = Image.new("L", SIZE)
    shadow.paste(card.getchannel("A").point(lambda a: round(a * 0.3)), (x + 4, y + 7))
    sheet.paste("#564E43", (0, 0, *SIZE), shadow.filter(ImageFilter.GaussianBlur(7)))
    sheet.paste(card, (x, y), card)


def reference():
    sheet = stock("#E4E8DE")
    mast(sheet)
    type_line(sheet, "Լուսանկարն ու մոդելը", 62, 349, 72)
    left = photo("soft-edge", (438, 505), (0.52, 0.52))
    right = stock("#C9D7D5", (438, 505))
    model(right, draw_width=350, cx=215, floor=396)
    print_card(sheet, left, 49, 414, 4)
    print_card(sheet, right, 526, 447, -3)
    type_line(sheet, "Օրինակ լուսանկար", 65, 1072, 33)
    type_line(sheet, "Մատանու 3D էսքիզ", 556, 1072, 33)
    rule(sheet, 65, 1116, 1013, "#929F97")
    type_line(sheet, "Համեմատեք դրանք ձեր սարքում։", 66, 1174, 29, INK, "sans")
    return sheet


def studio():
    sheet = stock(PAPER)
    # The hero is panoramic. The ring and fingers sit near the right edge.
    sheet.paste(photo("hero", (1080, 868), (0.94, 0.52)), (0, 0))
    gradient(sheet, 0, 306, "#2E170C", 108, 0)
    mast(sheet, PAPER)
    type_line(sheet, "3D ստուդիա", 68, 930, 25, WAX, "sans")
    type_line(sheet, "Ձեր մատանու էսքիզը", 64, 1009, 73)
    rule(sheet, 66, 1061, 1014, "#BDAE92")
    type_line(sheet, "Ընտրեք ձևն ու լայնությունը։", 67, 1121, 31, INK, "sans")
    type_line(sheet, "Ներբեռնեք էսքիզի նկարագրությունը։", 67, 1174, 31, INK, "sans")
    return sheet


def main():
    feed = CAMPAIGN / "feed"
    feed.mkdir(parents=True, exist_ok=True)
    grid_tile, gap = (540, 675), 4
    grid = Image.new("RGB", (3 * grid_tile[0] + 2 * gap, 3 * grid_tile[1] + 2 * gap), PAPER)
    posts = [soft_edge, metal_comparison, band_width, parallel, profiles, engraving, folded, reference, studio]
    for number, compose in enumerate(posts, 1):
        sheet = compose()
        sheet.save(feed / f"p{number:02}.jpg", quality=95, subsampling=0, optimize=True, icc_profile=SRGB)
        cell = 9 - number
        point = (cell % 3 * (grid_tile[0] + gap), cell // 3 * (grid_tile[1] + gap))
        grid.paste(sheet.resize(grid_tile, LANCZOS), point)
    grid.save(CAMPAIGN / "grid.jpg", quality=93, subsampling=0, optimize=True, icc_profile=SRGB)


if __name__ == "__main__":
    main()
