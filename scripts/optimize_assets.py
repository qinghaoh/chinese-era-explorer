"""
Generates the small images and fonts used by the site.

Run this script after adding an avatar, or changing the data or the text of the site:

    pip install pillow fonttools brotli numpy
    python scripts/optimize_assets.py

- Avatars: every PNG in src/assets/avatars is converted to a small WebP with the
  same name. The site only uses the WebP, so the PNG can be deleted afterwards.
  Name the file after the emperor's id in src/data/emperors.json, e.g. 明-朱元璋.png.
- Fonts: only the characters used by the site are kept. Each font is split into two files:
  the characters of the home page, and all the others, which are only loaded when needed.
  The original fonts are downloaded to scripts/.cache.
- Painting: the silk of scripts/images/streams-and-mountains.jpg is blended into the color of
  the page, and two parts of it are saved.
"""

import json
import re
import urllib.request
from pathlib import Path

import numpy as np
from fontTools import subset
from fontTools.ttLib import TTFont
from fontTools.varLib import instancer
from PIL import Image, ImageFilter

ROOT = Path(__file__).resolve().parent.parent
SRC_DIR = ROOT / "src"
DATA_DIR = SRC_DIR / "data"
AVATARS_DIR = SRC_DIR / "assets" / "avatars"
IMAGES_DIR = SRC_DIR / "assets" / "images"
FONTS_DIR = SRC_DIR / "assets" / "fonts"
CACHE_DIR = ROOT / "scripts" / ".cache"
# Lists the characters requested for the fonts. A test compares it with the data.
FONT_CHARS_FILE = ROOT / "scripts" / "fonts" / "characters.txt"
FAMOUS_ERAS_FILE = SRC_DIR / "components" / "FamousEras" / "FamousEras.tsx"
SOURCE_PAINTING = ROOT / "scripts" / "images" / "streams-and-mountains.jpg"

GOOGLE_FONTS = "https://raw.githubusercontent.com/google/fonts/d50d12f162efc7bde4ce60f64b03949c56c9f317/ofl/"
BRUSH_URL = GOOGLE_FONTS + "yujiboku/YujiBoku-Regular.ttf"
SERIF_URL = GOOGLE_FONTS + "notoseriftc/NotoSerifTC%5Bwght%5D.ttf"
# The brush font is Japanese, and only has these variants of some characters
VARIANTS = dict(zip("吳啟歲查", "呉啓歳査"))
# The title, the headings, and the example in the search field
BRUSH_TEXT = "中國年號查詢著名年號搜索結果例如：永樂三年"
NUMBERS = "〇零一二三四五六七八九十百千"

# Avatars are displayed at 56px, or 168px on screens with 3x pixel density.
AVATAR_SIZE = 168
# --silk in src/index.css
PAGE_COLOR = (184, 165, 131)


def convert_avatars():
    for png in sorted(AVATARS_DIR.glob("*.png")):
        with Image.open(png) as image:
            avatar = image.convert("RGBA")
            # Only shrinks images, and keeps the aspect ratio
            avatar.thumbnail((AVATAR_SIZE, AVATAR_SIZE), Image.Resampling.LANCZOS)
            avatar.save(png.with_suffix(".webp"), quality=85, method=6)
        print(f"Converted {png.name}")


def download(url: str, filename: str) -> Path:
    path = CACHE_DIR / filename
    if not path.exists():
        CACHE_DIR.mkdir(parents=True, exist_ok=True)
        print(f"Downloading {filename}")
        with urllib.request.urlopen(url) as response:
            path.write_bytes(response.read())
    return path


def save_font(font: TTFont, chars: set[str], filename: str):
    options = subset.Options(flavor="woff2")
    subsetter = subset.Subsetter(options)
    subsetter.populate(text="".join(chars))
    subsetter.subset(font)
    FONTS_DIR.mkdir(parents=True, exist_ok=True)
    subset.save_font(font, str(FONTS_DIR / filename), options)
    size = (FONTS_DIR / filename).stat().st_size // 1024
    print(f"Saved {filename} with {len(chars)} characters ({size} KB)")


def subset_fonts():
    eras = json.loads((DATA_DIR / "eras.json").read_text(encoding="utf-8"))
    emperors = json.loads((DATA_DIR / "emperors.json").read_text(encoding="utf-8"))
    dynasties = json.loads((DATA_DIR / "dynasties.json").read_text(encoding="utf-8"))
    titles = {emperor["id"]: emperor.get("title", "") for emperor in emperors}
    famous = re.findall(r"\['(\S+)', '(\S+)'\]", FAMOUS_ERAS_FILE.read_text(encoding="utf-8"))

    def chars_of(items, *keys):
        return {c for item in items for key in keys for c in item.get(key) or "" if c > " "}

    # The brush font
    home = set(BRUSH_TEXT + NUMBERS) | {c for name, _ in famous for c in name}
    names = chars_of(eras, "name") | chars_of(emperors, "dynasty_name")
    path = download(BRUSH_URL, "YujiBoku-Regular.ttf")
    glyphs = TTFont(path).getBestCmap()
    missing = {c for c in names | home if ord(VARIANTS.get(c, c)) not in glyphs}
    if missing:
        print(f"Displayed in the serif font: {''.join(sorted(missing))}")
    for chars, filename in [
        (home - missing, "brush.woff2"),
        (names - home - missing, "brush-more.woff2"),
    ]:
        font = TTFont(path)
        for table in font["cmap"].tables:
            if table.isUnicode():
                table.cmap.update(
                    {ord(c): glyphs[ord(v)] for c, v in VARIANTS.items() if c in chars}
                )
        save_font(font, chars, filename)

    # The serif font, in the weights of the text and of the highlighted text
    files = [p for p in SRC_DIR.rglob("*.ts*") if ".test." not in p.name]
    source = "".join(p.read_text(encoding="utf-8") for p in files)
    ui = {c for c in source if c > "⺀"} | set(NUMBERS) | set(map(chr, range(33, 127)))
    ui |= {c for _, emperor in famous for c in titles[emperor]}
    highlighted = names | chars_of(eras, "start", "end") | chars_of(emperors, "title", "name")
    everything = highlighted | chars_of(eras, "remark")
    everything |= chars_of(emperors, "first_regnal_year", "final_regnal_year")
    everything |= chars_of(dynasties, "name", "group", "display_name")
    path = download(SERIF_URL, "NotoSerifTC.ttf")
    glyphs = TTFont(path).getBestCmap()
    missing = {c for c in everything | ui if ord(c) not in glyphs}
    print(f"Displayed in the fonts of the system: {''.join(sorted(missing))}")
    for weight, more in [(400, everything), (600, highlighted)]:
        for chars, name in [(ui, "serif"), (more - ui, "serif-more")]:
            font = instancer.instantiateVariableFont(TTFont(path), {"wght": weight})
            save_font(font, chars - missing, f"{name}-{weight}.woff2")

    all_chars = "".join(sorted(names | everything | ui))
    FONT_CHARS_FILE.write_text(all_chars + "\n", encoding="utf-8", newline="\n")


def smooth(values: np.ndarray, radius: int) -> np.ndarray:
    """The moving average of each column."""
    padded = np.pad(values, ((radius, radius), (0, 0)), "edge")
    sums = np.cumsum(np.vstack([np.zeros((1, values.shape[1])), padded]), 0)
    return (sums[2 * radius + 1 :] - sums[: -2 * radius - 1]) / (2 * radius + 1)


def ease(values: np.ndarray) -> np.ndarray:
    values = np.clip(values, 0, 1)
    return values * values * (3 - 2 * values)


def blend_painting():
    with Image.open(SOURCE_PAINTING) as image:
        pixels = np.asarray(image.convert("RGB")).astype(float)
    height, width, _ = pixels.shape
    page = np.array(PAGE_COLOR, float)

    # The bare silk is the bright part of each row. Make it as bright as the page.
    light = pixels.mean(2)
    silk = np.array([row[l > np.percentile(l, 62)].mean(0) for row, l in zip(pixels, light)])
    pixels *= (page / smooth(silk, height // 24))[:, None, :]

    # The silk fades into the page over a longer distance than the ink and the red seals
    dark = np.clip((0.8 - pixels.mean(2) / page.mean()) / 0.18, 0, 1)
    red, green = pixels[..., 0], pixels[..., 1]
    seal = np.clip(((red - green) / np.maximum(red, 1) - 0.17) / 0.08, 0, 1)
    ink = Image.fromarray(np.uint8(np.maximum(dark, seal) * 255))
    ink = np.asarray(ink.filter(ImageFilter.GaussianBlur(2))).astype(float) / 255
    y = np.arange(height)[:, None]
    bottom = ease((height - 1 - y) / (height * 0.12))
    of_silk = ease(y / (height * 0.42)) * bottom
    of_ink = ease(y / (height * 0.03)) * bottom
    opacity = (of_silk + (of_ink - of_silk) * ink)[..., None]
    pixels = pixels * opacity + page * (1 - opacity)
    painting = Image.fromarray(np.uint8(np.clip(pixels, 0, 255)))

    IMAGES_DIR.mkdir(parents=True, exist_ok=True)
    left = round(width * 0.005)
    header = painting.crop((left, 0, round(width * 0.47), height))
    footer = painting.crop((round(width * 0.545), 0, round(width * 0.99), height))
    # The part of the header that is visible on phones
    phone = header.crop((490, 0, 2304, height))
    phone = phone.resize((round(phone.width * 900 / height), 900), Image.Resampling.LANCZOS)
    # The small sizes are for screens with a normal pixel density
    for image, name in [
        (header, "streams-header"),
        (header.reduce(2), "streams-header-small"),
        (phone, "streams-header-phone"),
        (footer, "streams-footer"),
        (footer.reduce(2), "streams-footer-small"),
    ]:
        path = IMAGES_DIR / f"{name}.webp"
        image.save(path, quality=80, method=6)
        print(f"Saved {path.name}: {image.size}, {path.stat().st_size // 1024} KB")


if __name__ == "__main__":
    convert_avatars()
    subset_fonts()
    blend_painting()
