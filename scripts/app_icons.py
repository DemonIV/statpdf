"""Draws the iOS app icon and launch image from the site's logo mark.

The mark is the one in src/lib/og/assets.ts (logoMarkUri): a page with a
folded corner and a density curve, in a 32-unit box. It is drawn here with
Pillow at four times the size and scaled down, so the result is smooth.

The App Store rejects icons with an alpha channel, so every image is RGB.

Run from the repository root: python3 scripts/app_icons.py
"""

from pathlib import Path

from PIL import Image, ImageDraw

PAPER = (0xF6, 0xF8, 0xFB)
SURFACE = (0xFF, 0xFF, 0xFF)
INK = (0x16, 0x23, 0x3B)
COBALT = (0x27, 0x47, 0xC7)
MARK = (0xFF, 0xE5, 0x5C)

ASSETS = Path("ios/App/App/Assets.xcassets")
SS = 4  # supersampling factor


def cubic(p0, p1, p2, p3, steps=48):
    out = []
    for i in range(steps + 1):
        t = i / steps
        u = 1 - t
        out.append(
            (
                u**3 * p0[0] + 3 * u * u * t * p1[0] + 3 * u * t * t * p2[0] + t**3 * p3[0],
                u**3 * p0[1] + 3 * u * u * t * p1[1] + 3 * u * t * t * p2[1] + t**3 * p3[1],
            )
        )
    return out


# "M10 24.5c3 0 3.6-10 6.5-10s3.5 10 6.5 10": two cubic segments, the
# second with its first control point mirrored.
BELL = cubic((10, 24.5), (13, 24.5), (13.6, 14.5), (16.5, 14.5)) + cubic(
    (16.5, 14.5), (19.4, 14.5), (20, 24.5), (23, 24.5)
)[1:]
SHEET = [(7, 2.5), (19.5, 2.5), (26, 9), (26, 29.5), (7, 29.5)]
FOLD = [(19.5, 2.5), (19.5, 9), (26, 9)]


def draw_mark(draw, left, top, size):
    """Draws the mark's 32-unit box at (left, top), `size` pixels wide."""
    k = size / 32

    def pts(points):
        return [(left + x * k, top + y * k) for x, y in points]

    def stroke(points, width, color, closed=False):
        p = pts(points)
        if closed:
            p = p + p[:1]
        draw.line(p, fill=color, width=round(width * k), joint="curve")
        # Round caps and joins at the ends, as stroke-linecap/linejoin="round".
        r = width * k / 2
        for x, y in (p[0], p[-1]) if not closed else p:
            draw.ellipse((x - r, y - r, x + r, y + r), fill=color)

    draw.polygon(pts(SHEET), fill=SURFACE)
    stroke(SHEET, 1.6, INK, closed=True)
    stroke(FOLD, 1.6, INK)
    draw.polygon(pts(BELL), fill=MARK)
    stroke(BELL, 1.8, COBALT)


def render(size, mark):
    big = Image.new("RGB", (size * SS, size * SS), PAPER)
    m = mark * SS
    offset = (size * SS - m) / 2
    draw_mark(ImageDraw.Draw(big), offset, offset, m)
    return big.resize((size, size), Image.LANCZOS)


def main():
    # Same proportions as the website's apple-icon (132 px mark on 180 px).
    render(1024, round(1024 * 132 / 180)).save(ASSETS / "AppIcon.appiconset/AppIcon-512@2x.png", optimize=True)
    # The launch screen fills the screen with this square (aspect fill), so the
    # mark sits in the middle of every device.
    splash = render(2732, 560)
    for name in ("splash-2732x2732.png", "splash-2732x2732-1.png", "splash-2732x2732-2.png"):
        splash.save(ASSETS / "Splash.imageset" / name, optimize=True)


if __name__ == "__main__":
    main()
