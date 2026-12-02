"""Generate static assets: placeholder logo and favicon.

Run with the bundled Python runtime:
  python scripts/make_assets.py
"""
from pathlib import Path

from PIL import Image, ImageDraw, ImageFont

ROOT = Path(__file__).resolve().parents[1]
PUBLIC = ROOT / "public"
PUBLIC.mkdir(exist_ok=True)

NAVY = (18, 42, 68, 255)
COPPER = (164, 107, 42, 255)
LINE = (201, 194, 180, 255)
MUTED = (107, 124, 143, 255)


def font(size: int, bold: bool = False) -> ImageFont.FreeTypeFont:
    candidates = [
        r"C:\Windows\Fonts\timesbd.ttf" if bold else r"C:\Windows\Fonts\times.ttf",
        r"C:\Windows\Fonts\arialbd.ttf" if bold else r"C:\Windows\Fonts\arial.ttf",
    ]
    for candidate in candidates:
        if Path(candidate).exists():
            return ImageFont.truetype(candidate, size)
    return ImageFont.load_default()


def placeholder() -> None:
    width, height = 360, 132
    image = Image.new("RGBA", (width, height), (0, 0, 0, 0))
    draw = ImageDraw.Draw(image)
    draw.rounded_rectangle(
        [(2, 2), (width - 3, height - 3)], radius=10, outline=LINE, width=3
    )
    draw.rounded_rectangle(
        [(18, 22), (84, 110)], radius=6, outline=COPPER, width=3
    )
    small = font(15, bold=True)
    draw.text((51, 66), "GV", font=small, fill=COPPER, anchor="mm")
    title = font(38, bold=True)
    draw.text((170, 58), "LOGO", font=title, fill=NAVY, anchor="mm")
    caption = font(13, bold=False)
    draw.text((170, 88), "COMPANY LOGO", font=caption, fill=MUTED, anchor="mm")
    image.save(PUBLIC / "logo-placeholder.png", optimize=True)
    print("wrote", PUBLIC / "logo-placeholder.png", image.size)


def favicon() -> None:
    size = 64
    image = Image.new("RGBA", (size, size), (0, 0, 0, 0))
    draw = ImageDraw.Draw(image)
    draw.rounded_rectangle([(0, 0), (size - 1, size - 1)], radius=14, fill=NAVY)
    draw.text((32, 33), "GV", font=font(26, bold=True), fill=(251, 247, 239, 255), anchor="mm")
    image.save(PUBLIC / "favicon.png", optimize=True)
    print("wrote", PUBLIC / "favicon.png", image.size)


if __name__ == "__main__":
    placeholder()
    favicon()
