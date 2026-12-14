import os
from PIL import Image, ImageDraw

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))

RUST = (156, 74, 28)
RUST_DEEP = (124, 58, 20)
CREAM = (251, 248, 240)
CAP = (251, 248, 240)
SPOT = (156, 74, 28)
INK_SPOT = (34, 28, 17)


def draw_mushroom(d, size, cx, top, cap_w, cap_h, stem_w, stem_bot, cap_color, spot_color):
    d.pieslice([cx - cap_w / 2, top - cap_h, cx + cap_w / 2, top + cap_h], 180, 360, fill=cap_color + (255,))
    d.rectangle([cx - cap_w / 2, top, cx + cap_w / 2, top + cap_h * 0.35], fill=cap_color + (255,))
    stem_top = top + cap_h * 0.15
    if stem_w >= 30:
        d.rounded_rectangle(
            [cx - stem_w / 2, stem_top, cx + stem_w / 2, stem_bot],
            radius=int(stem_w * 0.4),
            fill=cap_color + (255,),
        )
    else:
        d.rectangle([cx - stem_w / 2, stem_top, cx + stem_w / 2, stem_bot], fill=cap_color + (255,))
    for fx, fy, fr in [(0.38, 0.40, 0.045), (0.50, 0.34, 0.055), (0.62, 0.42, 0.04), (0.55, 0.47, 0.035)]:
        r = size * fr
        d.ellipse(
            [cx + (fx - 0.5) * cap_w - r, top + (fy - 0.30) * size - r,
             cx + (fx - 0.5) * cap_w + r, top + (fy - 0.30) * size + r],
            fill=spot_color + (255,),
        )


def mushroom(size, maskable=False):
    img = Image.new("RGBA", (size, size), (0, 0, 0, 0))
    d = ImageDraw.Draw(img)
    bg = RUST_DEEP if maskable else RUST
    if maskable:
        d.rectangle([0, 0, size - 1, size - 1], fill=bg + (255,))
    else:
        box = int(size * 0.02)
        d.rounded_rectangle([box, box, size - box - 1, size - box - 1], radius=int(size * 0.22), fill=bg + (255,))

    cx = size / 2
    draw_mushroom(
        d, size, cx,
        top=size * (0.36 if maskable else 0.32),
        cap_w=size * (0.46 if maskable else 0.52),
        cap_h=size * (0.24 if maskable else 0.26),
        stem_w=size * 0.13,
        stem_bot=size * (0.72 if maskable else 0.76),
        cap_color=CAP, spot_color=SPOT,
    )
    return img


def foreground(size):
    img = Image.new("RGBA", (size, size), (0, 0, 0, 0))
    d = ImageDraw.Draw(img)
    draw_mushroom(
        d, size, size / 2,
        top=size * 0.34,
        cap_w=size * 0.44,
        cap_h=size * 0.23,
        stem_w=size * 0.12,
        stem_bot=size * 0.74,
        cap_color=CREAM, spot_color=INK_SPOT,
    )
    return img


def main():
    icons_dir = os.path.join(ROOT, "public", "icons")
    os.makedirs(icons_dir, exist_ok=True)

    for size, name in [(192, "icon-192.png"), (512, "icon-512.png")]:
        mushroom(size).save(os.path.join(icons_dir, name))
    mushroom(512, maskable=True).save(os.path.join(icons_dir, "icon-maskable-512.png"))

    mipmap = os.path.join(ROOT, "android", "app", "src", "main", "res")
    densities = {
        "mipmap-mdpi": 48, "mipmap-hdpi": 72, "mipmap-xhdpi": 96,
        "mipmap-xxhdpi": 144, "mipmap-xxxhdpi": 192,
    }
    for folder, px in densities.items():
        path = os.path.join(mipmap, folder)
        os.makedirs(path, exist_ok=True)
        mushroom(px).save(os.path.join(path, "ic_launcher.png"))
        mushroom(px).save(os.path.join(path, "ic_launcher_round.png"))

    fg_sizes = {"mdpi": 108, "hdpi": 162, "xhdpi": 216, "xxhdpi": 324, "xxxhdpi": 432}
    for density, px in fg_sizes.items():
        path = os.path.join(mipmap, f"mipmap-{density}")
        os.makedirs(path, exist_ok=True)
        foreground(px).save(os.path.join(path, "ic_launcher_foreground.png"))

    bg_xml = os.path.join(mipmap, "values", "ic_launcher_background.xml")
    with open(bg_xml, "w", encoding="utf-8") as f:
        f.write('<?xml version="1.0" encoding="utf-8"?>\n<resources>\n    <color name="ic_launcher_background">#9C4A1C</color>\n</resources>\n')

    print("icons generated")


if __name__ == "__main__":
    main()
