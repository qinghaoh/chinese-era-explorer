"""
Generates the small images and font used by the site.

Run this script after adding an avatar or changing the dynasty names:

    pip install pillow fonttools brotli
    python scripts/optimize_assets.py

- Avatars: every PNG in src/assets/avatars is converted to a small WebP with the
  same name. The site only uses the WebP, so the PNG can be deleted afterwards.
  Name the file after the emperor's id in src/data/emperors.json, e.g. 明-朱元璋.png.
- Font: scripts/fonts/Chinese_characters.ttf is reduced to the characters used in
  the dynasty names, which is the only text displayed in this font.
- Card background: the texture in scripts/images is converted to a smaller WebP.
"""

import json
from pathlib import Path

from fontTools import subset
from PIL import Image

ROOT = Path(__file__).resolve().parent.parent
AVATARS_DIR = ROOT / "src" / "assets" / "avatars"
EMPERORS_FILE = ROOT / "src" / "data" / "emperors.json"
SOURCE_FONT = ROOT / "scripts" / "fonts" / "Chinese_characters.ttf"
# Lists the characters requested for the subset. A test compares it with the data.
FONT_CHARS_FILE = SOURCE_FONT.with_suffix(".txt")
OUTPUT_FONT = ROOT / "src" / "assets" / "fonts" / "Chinese_characters.woff2"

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


def subset_font():
    emperors = json.loads(EMPERORS_FILE.read_text(encoding="utf-8"))
    chars = "".join(sorted({c for e in emperors for c in e["dynasty_name"]}))

    options = subset.Options(flavor="woff2")
    # This optional table is malformed in the source font
    options.drop_tables += ["gasp"]
    font = subset.load_font(str(SOURCE_FONT), options)
    cmap = font.getBestCmap()
    # Some glyphs in the source font are blank. Leave them out, so that the browser
    # displays the characters in a fallback font.
    available = [
        c
        for c in chars
        if ord(c) in cmap and font["glyf"][cmap[ord(c)]].numberOfContours != 0
    ]
    missing = [c for c in chars if c not in available]
    if missing:
        print(f"Warning: not in the source font: {''.join(missing)}")

    subsetter = subset.Subsetter(options)
    subsetter.populate(text="".join(available))
    subsetter.subset(font)
    OUTPUT_FONT.parent.mkdir(parents=True, exist_ok=True)
    subset.save_font(font, str(OUTPUT_FONT), options)
    FONT_CHARS_FILE.write_text(chars + "\n", encoding="utf-8", newline="\n")
    print(f"Saved {OUTPUT_FONT.name} with {len(available)} characters")


if __name__ == "__main__":
    convert_avatars()
    convert_background()
    subset_font()
