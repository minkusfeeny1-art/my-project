# Draw the app icons with Pillow.
# Run: python scripts/make-icons.py
from pathlib import Path
from PIL import Image, ImageDraw, ImageFont

OUT = Path(__file__).resolve().parent.parent / "assets" / "icons"
OUT.mkdir(parents=True, exist_ok=True)

TOP = (99, 102, 241)
BOTTOM = (67, 56, 202)


def gradient(size):
    img = Image.new("RGB", (size, size), TOP)
    draw = ImageDraw.Draw(img)
    for y in range(size):
        t = y / max(size - 1, 1)
        c = tuple(int(TOP[i] + (BOTTOM[i] - TOP[i]) * t) for i in range(3))
        draw.line([(0, y), (size, y)], fill=c)
    return img


def tag(size):
    s = size
    img = gradient(s)
    draw = ImageDraw.Draw(img, "RGBA")
    # rounded white card
    pad = int(s * 0.18)
    draw.rounded_rectangle(
        [pad, pad, s - pad, s - pad], radius=int(s * 0.12), fill=(255, 255, 255, 46)
    )
    # price tag shape
    left = int(s * 0.28)
    right = int(s * 0.72)
    top = int(s * 0.30)
    bottom = int(s * 0.70)
    notch = int(s * 0.10)
    points = [
        (left, top),
        (right - notch, top),
        (right, top + notch),
        (right, bottom),
        (left, bottom),
    ]
    draw.polygon(points, fill=(255, 255, 255, 235))
    # hole
    cx, cy, r = left + int(s * 0.06), (top + bottom) // 2, int(s * 0.035)
    draw.ellipse([cx - r, cy - r, cx + r, cy + r], fill=(79, 70, 229))
    # percent sign
    try:
        font = ImageFont.truetype("arialbd.ttf", int(s * 0.20))
    except OSError:
        font = ImageFont.load_default()
    text = "%"
    box = draw.textbbox((0, 0), text, font=font)
    tw, th = box[2] - box[0], box[3] - box[1]
    tx = left + int((right - left) * 0.52) - tw // 2
    ty = (top + bottom) // 2 - th // 2 - box[1]
    draw.text((tx, ty), text, font=font, fill=(79, 70, 229))
    return img


for size in (192, 512):
    path = OUT / ("icon-%d.png" % size)
    tag(size).save(path, "PNG", optimize=True)
    print("wrote", path)
