#!/usr/bin/env python3
"""Generate the social card and the icons.

    python3 scripts/make-og.py

Produces:
    public/assets/og.png            1200×630 — the link preview
    public/assets/logo.png          512×512
    public/apple-touch-icon.png     180×180
    public/favicon.ico              32×32

Optional: the site builds without them. Run it by hand when the wordmark changes.
Requires Pillow (pip install pillow) and the macOS system fonts.
"""

from pathlib import Path

from PIL import Image, ImageDraw, ImageFilter, ImageFont

W, H = 1200, 630
BG = (8, 9, 12)
FG = (238, 241, 247)
MINT = (110, 231, 183)
DIM = (154, 162, 177)
FAINT = (107, 115, 130)

ROOT = Path(__file__).resolve().parent.parent
ASSETS = ROOT / "public" / "assets"

SANS_BOLD = "/System/Library/Fonts/Supplemental/Arial Bold.ttf"
SANS = "/System/Library/Fonts/Supplemental/Arial.ttf"
MONO = "/System/Library/Fonts/Supplemental/Courier New Bold.ttf"

if not Path(SANS_BOLD).exists():
    raise SystemExit("expected macOS system fonts; adjust the paths in this script")


def font(path, size):
    return ImageFont.truetype(path, size)


def hexagon(size, width):
    """The olog mark: a hexagon with a tick inside."""
    img = Image.new("RGBA", (size, size), (0, 0, 0, 0))
    d = ImageDraw.Draw(img)
    m = size * 0.12
    c = size / 2
    r = size / 2 - m
    pts = []
    for i in range(6):
        import math

        angle = math.radians(60 * i - 90)
        pts.append((c + r * math.cos(angle), c + r * math.sin(angle)))
    d.line(pts + [pts[0]], fill=MINT + (255,), width=width, joint="curve")
    # the tick
    d.line(
        [
            (c - r * 0.38, c + r * 0.02),
            (c - r * 0.10, c + r * 0.32),
            (c + r * 0.42, c - r * 0.34),
        ],
        fill=MINT + (255,),
        width=width,
        joint="curve",
    )
    return img


def glow(img, box, radius=90, strength=70):
    """A soft mint glow behind the mark."""
    layer = Image.new("RGBA", img.size, (0, 0, 0, 0))
    d = ImageDraw.Draw(layer)
    d.ellipse(box, fill=MINT + (strength,))
    layer = layer.filter(ImageFilter.GaussianBlur(radius))
    return Image.alpha_composite(img.convert("RGBA"), layer)


def make_og() -> None:
    img = Image.new("RGBA", (W, H), BG + (255,))
    img = glow(img, (60, 60, 560, 460))

    d = ImageDraw.Draw(img)

    # the mark and the wordmark
    mark = hexagon(78, 9)
    img.alpha_composite(mark, (72, 66))
    d = ImageDraw.Draw(img)
    d.text((172, 82), "olog", font=font(SANS_BOLD, 46), fill=FG)
    tw = d.textlength("olog", font=font(SANS_BOLD, 46))
    d.text((172 + tw + 6, 92), ".cc", font=font(SANS, 40), fill=FAINT)

    # the headline
    d.text((72, 218), "The log", font=font(SANS_BOLD, 92), fill=FG)
    d.text((72, 322), "is the state machine.", font=font(SANS_BOLD, 92), fill=MINT)

    # the subtitle
    d.text((76, 452), "Ontology-organized logging for the AI era.", font=font(SANS, 34), fill=DIM)

    # a couple of real event lines — the shape is the argument
    mono = font(MONO, 22)
    d.text((76, 512), '{"type":"Request","id":"req-7","op":"running"}', font=mono, fill=FAINT)
    d.text((76, 546), '{"type":"Request","id":"req-7","op":"failed"}', font=mono, fill=DIM)

    ASSETS.mkdir(parents=True, exist_ok=True)
    img.convert("RGB").save(ASSETS / "og.png", "PNG")


def make_logo() -> None:
    size = 512
    img = Image.new("RGBA", (size, size), BG + (255,))
    mark = hexagon(int(size * 0.92), 40)
    img.alpha_composite(mark, (int(size * 0.04), int(size * 0.04)))
    ASSETS.mkdir(parents=True, exist_ok=True)
    img.convert("RGB").save(ASSETS / "logo.png", "PNG")


def make_icons() -> None:
    # apple touch icon — the mark on the dark ground, no transparency
    size = 180
    img = Image.new("RGBA", (size, size), BG + (255,))
    mark = hexagon(int(size * 0.8), 16)
    img.alpha_composite(mark, (int(size * 0.1), int(size * 0.1)))
    img.convert("RGB").save(ROOT / "public" / "apple-touch-icon.png", "PNG")

    # favicon — the mark alone, small
    small = Image.new("RGBA", (64, 64), (0, 0, 0, 0))
    small.alpha_composite(hexagon(64, 6), (0, 0))
    small.save(ROOT / "public" / "favicon.ico", format="ICO", sizes=[(16, 16), (32, 32), (48, 48)])


def main() -> None:
    make_og()
    make_logo()
    make_icons()
    print("wrote public/assets/og.png, public/assets/logo.png,")
    print("      public/apple-touch-icon.png, public/favicon.ico")


if __name__ == "__main__":
    main()
