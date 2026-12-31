"""
Generates the small images and font used by the site.

Run this script after adding an avatar or changing the dynasty names:

    pip install pillow fonttools brotli
    python scripts/optimize_assets.py

- Avatars: every PNG in src/assets/avatars is converted to a small WebP with the
  same name. The site only uses the WebP, so the PNG can be deleted afterwards.
  Name the file after the emperor's id in src/data/emperors.json, e.g. 明-朱元璋.png.
- Font: scripts/fonts/Chinese_characters.ttf is split into two small files, which are
  described in src/assets/fonts/fonts.css. The first has the title, the header and the
  dynasty names. The second has the rest of the era names, and is only loaded by the pages
  that display them.
- Card background: the texture in scripts/images is converted to a smaller WebP.
- Textures: the stone, silk and worn edges are drawn by this script.
"""

import json
import random
from pathlib import Path

from fontTools import subset
from PIL import Image, ImageChops, ImageFilter

ROOT = Path(__file__).resolve().parent.parent
AVATARS_DIR = ROOT / "src" / "assets" / "avatars"
DATA_DIR = ROOT / "src" / "data"
INSCRIPTION_FILE = ROOT / "src" / "components" / "Hero" / "inscription.json"
SOURCE_FONT = ROOT / "scripts" / "fonts" / "Chinese_characters.ttf"
# Lists the characters requested for the subset. A test compares it with the data.
FONT_CHARS_FILE = SOURCE_FONT.with_suffix(".txt")
OUTPUT_FONTS_DIR = ROOT / "src" / "assets" / "fonts"
TITLE_CHARS = "中國年號查詢紀元"
# The font is Japanese, and only has these variants of some characters. They were also
# used in the clerical script of the Han dynasty, or only differ in small details.
VARIANTS = dict(zip("吳啟寬德曆歷歲緣繡黃黑查", "呉啓寛徳暦歴歳縁繍黄黒査"))

IMAGES_DIR = ROOT / "src" / "assets" / "images"
SOURCE_BACKGROUND = (
    ROOT / "scripts" / "images" / "grunge-stained-old-paper-texture.jpg"
)
OUTPUT_BACKGROUND = (
    ROOT / "src" / "assets" / "images" / "grunge-stained-old-paper-texture.webp"
)

# Avatars are displayed at 56px. This is sharp on screens with a pixel ratio of 3.
AVATAR_SIZE = 168
# Cards are at most 400px wide, and the texture is faded behind the text.
BACKGROUND_SIZE = (1200, 800)


def convert_avatars():
    for png in sorted(AVATARS_DIR.glob("*.png")):
        with Image.open(png) as image:
            avatar = image.convert("RGBA")
            # Only shrinks images, and keeps the aspect ratio
            avatar.thumbnail((AVATAR_SIZE, AVATAR_SIZE), Image.Resampling.LANCZOS)
            avatar.save(png.with_suffix(".webp"), quality=85, method=6)
        print(f"Converted {png.name}")


def convert_background():
    with Image.open(SOURCE_BACKGROUND) as image:
        image.thumbnail(BACKGROUND_SIZE, Image.Resampling.LANCZOS)
        OUTPUT_BACKGROUND.parent.mkdir(parents=True, exist_ok=True)
        image.save(OUTPUT_BACKGROUND, quality=75, method=6)
    print(f"Saved {OUTPUT_BACKGROUND.name}")


def has_glyph(font, char: str) -> bool:
    # Some glyphs in the source font are blank
    name = font.getBestCmap().get(ord(char))
    return name is not None and font["glyf"][name].numberOfContours != 0


def save_font(chars: list[str], filename: str) -> str:
    """Saves a subset of the source font, and returns the CSS that loads it."""
    options = subset.Options(flavor="woff2")
    # This optional table is malformed in the source font
    options.drop_tables += ["gasp"]
    font = subset.load_font(str(SOURCE_FONT), options)
    glyphs = font.getBestCmap()
    for char in chars:
        if not has_glyph(font, char):
            for table in font["cmap"].tables:
                if table.isUnicode():
                    table.cmap[ord(char)] = glyphs[ord(VARIANTS[char])]

    subsetter = subset.Subsetter(options)
    subsetter.populate(text="".join(chars))
    subsetter.subset(font)
    OUTPUT_FONTS_DIR.mkdir(parents=True, exist_ok=True)
    subset.save_font(font, str(OUTPUT_FONTS_DIR / filename), options)
    print(f"Saved {filename} with {len(chars)} characters")

    codes = ",\n    ".join(f"U+{ord(char):X}" for char in chars)
    return f"""@font-face {{
  font-family: Lishu;
  src: url('./{filename}') format('woff2');
  font-display: swap;
  unicode-range:
    {codes};
}}
"""


def subset_fonts():
    def load(path):
        return json.loads(path.read_text(encoding="utf-8"))

    header = set(TITLE_CHARS) | set("".join(load(INSCRIPTION_FILE)))
    dynasties = {c for e in load(DATA_DIR / "emperors.json") for c in e["dynasty_name"]}
    era_names = {c for e in load(DATA_DIR / "eras.json") for c in e["name"]}

    source = subset.load_font(str(SOURCE_FONT), subset.Options())
    all_chars = sorted(header | dynasties | era_names)
    # Leave out the missing characters, so that the browser displays them in a fallback font
    available = [
        c for c in all_chars if has_glyph(source, c) or has_glyph(source, VARIANTS.get(c, c))
    ]
    missing = [c for c in all_chars if c not in available]
    if missing:
        print(f"Warning: not in the source font: {''.join(missing)}")

    main = [c for c in available if c in header | dynasties]
    rest = [c for c in available if c not in main]
    css = save_font(main, "Lishu.woff2") + "\n" + save_font(rest, "Lishu-eras.woff2")
    (OUTPUT_FONTS_DIR / "fonts.css").write_text(
        "/* Generated by scripts/optimize_assets.py */\n" + css,
        encoding="utf-8",
        newline="\n",
    )
    FONT_CHARS_FILE.write_text("".join(all_chars) + "\n", encoding="utf-8", newline="\n")


def noise(size: tuple[int, int], cells: tuple[int, int], seed: int) -> Image.Image:
    """Smooth gray noise that can be repeated without visible edges."""
    columns, rows = cells
    grid = Image.frombytes("L", cells, random.Random(seed).randbytes(columns * rows))
    # Resize a grid of 3 by 3 copies and keep the middle, so that the edges match
    tiled = Image.new("L", (columns * 3, rows * 3))
    for x in range(3):
        for y in range(3):
            tiled.paste(grid, (x * columns, y * rows))
    width, height = size
    large = tiled.resize((width * 3, height * 3), Image.Resampling.BICUBIC)
    return large.crop((width, height, width * 2, height * 2))


def layered_noise(size: tuple[int, int], scales: list[int], seed: int) -> Image.Image:
    """Adds up noise from coarse to fine. The scales are the sizes of the spots in pixels."""
    result = None
    for index, scale in enumerate(scales):
        cells = (max(size[0] // scale, 1), max(size[1] // scale, 1))
        layer = noise(size, cells, seed + index)
        result = layer if result is None else Image.blend(result, layer, 0.42)
    return result


def colorize(gray: Image.Image, dark: tuple, light: tuple) -> Image.Image:
    channels = [
        gray.point([round(d + (l - d) * v / 255) for v in range(256)])
        for d, l in zip(dark, light)
    ]
    return Image.merge("RGB", channels)


def levels(low: int, high: int) -> list[int]:
    """Stretches the contrast, so that `low` becomes black and `high` becomes white."""
    return [min(max(round((v - low) * 255 / (high - low)), 0), 255) for v in range(256)]


def draw_textures():
    IMAGES_DIR.mkdir(parents=True, exist_ok=True)

    # Ink rubbed on paper over a stone: black, with pale spots where the stone is damaged
    size = (1400, 700)
    blotches = layered_noise(size, [170, 60, 20, 6, 2], 1).point(levels(95, 205))
    pits = layered_noise(size, [40, 9, 3], 11).point(levels(172, 200))
    stone = ImageChops.lighter(blotches.point(lambda v: v * 0.42), pits.point(lambda v: v * 0.6))
    colorize(stone, (16, 14, 12), (150, 138, 118)).save(
        IMAGES_DIR / "stone.webp", quality=52, method=6
    )

    # Characters are masked with this, so that they look chipped. Transparent spots are chips.
    size = (900, 450)
    chips = layered_noise(size, [40, 12, 4], 21).point(levels(66, 86))
    grain = layered_noise(size, [5, 2], 31).point(levels(24, 80))
    mask = Image.new("RGBA", size, "black")
    mask.putalpha(ImageChops.multiply(chips, grain).filter(ImageFilter.GaussianBlur(0.4)))
    mask.save(IMAGES_DIR / "chipped.webp", quality=60, alpha_quality=55, method=6)

    # The torn edge between the stone and the silk
    width, height = 1200, 28
    outline = layered_noise((width, 1), [150, 60, 24], 41).point(levels(50, 205))
    edge = Image.new("L", (width, height))
    edge.putdata(
        [
            255 if y < 3 + outline.getpixel((x, 0)) / 255 * (height - 4) else 0
            for y in range(height)
            for x in range(width)
        ]
    )
    mask = Image.new("RGBA", (width, height), "black")
    mask.putalpha(edge.filter(ImageFilter.GaussianBlur(0.6)))
    mask.save(IMAGES_DIR / "torn-edge.webp", quality=50, alpha_quality=70, method=6)

    # Old silk: a fine weave with stains
    size = (600, 600)
    stains = layered_noise(size, [200, 75, 25], 51).point(levels(50, 215))
    warp = noise(size, (300, 6), 61)
    weft = noise(size, (6, 300), 71)
    silk = Image.blend(stains, Image.blend(warp, weft, 0.5), 0.45)
    colorize(silk, (139, 112, 69), (199, 172, 122)).save(
        IMAGES_DIR / "silk.webp", quality=50, method=6
    )
    print("Saved the textures")


if __name__ == "__main__":
    convert_avatars()
    convert_background()
    subset_fonts()
    draw_textures()
