"""Renders the Campaura app icon, Android adaptive icon, splash icon and favicon.

Run from mobile/: python3 scripts/generate-icons.py (needs Pillow).
"""
import math
from pathlib import Path

from PIL import Image, ImageDraw, ImageFilter

SCALE = 4
SIZE = 1024 * SCALE
PINK = (249, 168, 212)
PURPLE = (168, 85, 247)
DEEP = (126, 34, 206)
OUT = str(Path(__file__).resolve().parent.parent / 'assets') + '/'


def gradient(size):
    img = Image.new('RGB', (size, size))
    px = img.load()
    for y in range(size):
        for x in range(size):
            t = (x + y) / (2 * (size - 1))
            px[x, y] = tuple(round(PINK[i] + (PURPLE[i] - PINK[i]) * t) for i in range(3))
    return img


def gradient_fast(size):
    return gradient(256).resize((size, size), Image.BICUBIC)


def draw_glyph(layer, cx, cy, s, heart_color):
    """House inside two aura rings, centered at (cx, cy), scaled by s."""
    d = ImageDraw.Draw(layer)
    for radius, alpha, width in ((350, 90, 20), (270, 150, 20)):
        r = radius * s
        d.ellipse((cx - r, cy - r, cx + r, cy + r), outline=(255, 255, 255, alpha), width=round(width * s))

    roof_top = cy - 175 * s
    eave_y = cy - 40 * s
    base_y = cy + 165 * s
    half_roof = 175 * s
    half_wall = 130 * s
    white = (255, 255, 255, 255)
    d.polygon([(cx, roof_top), (cx + half_roof, eave_y), (cx - half_roof, eave_y)], fill=white)
    # The wall starts under the roof so its rounded top corners stay hidden.
    d.rounded_rectangle((cx - half_wall, eave_y - 30 * s, cx + half_wall, base_y), radius=round(22 * s), fill=white)

    hx, hy, hs = cx, cy + 62 * s, 5.2 * s
    points = []
    for i in range(240):
        t = 2 * math.pi * i / 240
        x = 16 * math.sin(t) ** 3
        y = 13 * math.cos(t) - 5 * math.cos(2 * t) - 2 * math.cos(3 * t) - math.cos(4 * t)
        points.append((hx + x * hs, hy - y * hs))
    d.polygon(points, fill=heart_color)


def icon():
    base = gradient_fast(SIZE).convert('RGBA')
    glyph = Image.new('RGBA', (SIZE, SIZE), (0, 0, 0, 0))
    draw_glyph(glyph, SIZE / 2, SIZE / 2 + 20 * SCALE, SCALE, PURPLE + (255,))
    shadow = glyph.split()[3].point(lambda a: a * 0.18).filter(ImageFilter.GaussianBlur(14 * SCALE))
    shadow_layer = Image.new('RGBA', (SIZE, SIZE), DEEP + (0,))
    shadow_layer.putalpha(shadow)
    base.alpha_composite(shadow_layer, (0, 10 * SCALE))
    base.alpha_composite(glyph)
    return base.resize((1024, 1024), Image.LANCZOS).convert('RGB')


def foreground(scale):
    layer = Image.new('RGBA', (SIZE, SIZE), (0, 0, 0, 0))
    draw_glyph(layer, SIZE / 2, SIZE / 2, SCALE * scale, PURPLE + (255,))
    return layer.resize((1024, 1024), Image.LANCZOS)


def notification_icon():
    """Android tints this, so it must be white on transparent: the house with the heart cut out."""
    layer = Image.new('RGBA', (SIZE, SIZE), (0, 0, 0, 0))
    draw_glyph(layer, SIZE / 2, SIZE / 2 + 10 * SCALE, SCALE * 2.3, (0, 0, 0, 0))
    house = Image.new('RGBA', (SIZE, SIZE), (0, 0, 0, 0))
    house.putalpha(layer.split()[3].point(lambda a: 255 if a == 255 else 0))
    white = Image.new('RGBA', (SIZE, SIZE), (255, 255, 255, 255))
    white.putalpha(house.split()[3])
    return white.resize((96, 96), Image.LANCZOS)


def splash():
    tile = icon().convert('RGBA').resize((640, 640), Image.LANCZOS)
    mask = Image.new('L', (640 * SCALE, 640 * SCALE), 0)
    ImageDraw.Draw(mask).rounded_rectangle((0, 0, 640 * SCALE - 1, 640 * SCALE - 1), radius=144 * SCALE, fill=255)
    tile.putalpha(mask.resize((640, 640), Image.LANCZOS))
    out = Image.new('RGBA', (1024, 1024), (0, 0, 0, 0))
    out.alpha_composite(tile, (192, 192))
    return out


app_icon = icon()
app_icon.save(OUT + 'icon.png')
app_icon.resize((48, 48), Image.LANCZOS).save(OUT + 'favicon.png')
foreground(0.85).save(OUT + 'adaptive-icon.png')
splash().save(OUT + 'splash-icon.png')
notification_icon().save(OUT + 'notification-icon.png')
