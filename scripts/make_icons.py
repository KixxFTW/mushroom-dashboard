import os
from PIL import Image, ImageDraw

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))

LEAF = (74, 93, 67)
LEAF_DEEP = (58, 74, 54)
CREAM = (251, 248, 240)
STEM = (214, 190, 140)


def draw_leaf(img, size, cx, cy, length, width, angle=-45, color=CREAM, vein=STEM):
    layer = Image.new("RGBA", (size, size), (0, 0, 0, 0))
    d = ImageDraw.Draw(layer)
    leaf_len = int(length)
    leaf_w = int(width)
    d.ellipse([cx - leaf_w / 2, cy - leaf_len / 2, cx + leaf_w / 2, cy + leaf_len / 2], fill=color + (255,))
    stem_len = int(size * 0.10)
    d.line([cx, cy + leaf_len / 2, cx, cy + leaf_len / 2 + stem_len], fill=vein + (255,), width=max(4, int(size * 0.022)))
    layer = layer.rotate(angle, resample=Image.BICUBIC, center=(cx, cy))
    img.alpha_composite(layer)


def leaf_icon(size, maskable=False):
    img = Image.new("RGBA", (size, size), (0, 0, 0, 0))
    d = ImageDraw.Draw(img)
    bg = LEAF_DEEP if maskable else LEAF
    if maskable:
        d.rectangle([0, 0, size - 1, size - 1], fill=bg + (255,))
    else:
        box = int(size * 0.02)
        d.rounded_rectangle([box, box, size - box - 1, size - box - 1], radius=int(size * 0.22), fill=bg + (255,))
    draw_leaf(img, size, size / 2, size * (0.56 if maskable else 0.52), size * (0.66 if maskable else 0.6), size * 0.34)
    return img


def foreground(size):
    img = Image.new("RGBA", (size, size), (0, 0, 0, 0))
    draw_leaf(img, size, size / 2, size * 0.54, size * 0.62, size * 0.32)
    return img


def main():
    icons_dir = os.path.join(ROOT, "public", "icons")
    os.makedirs(icons_dir, exist_ok=True)

    for size, name in [(192, "icon-192.png"), (512, "icon-512.png")]:
        leaf_icon(size).save(os.path.join(icons_dir, name))
    leaf_icon(512, maskable=True).save(os.path.join(icons_dir, "icon-maskable-512.png"))

    app_dir = os.path.join(ROOT, "src", "app")
    for src_name, dst_name in [("icon-192.png", "icon.png"), ("icon-192.png", "apple-icon.png")]:
        Image.open(os.path.join(icons_dir, src_name)).resize((180 if "apple" in dst_name else 192, 180 if "apple" in dst_name else 192)).save(os.path.join(app_dir, dst_name))

    mipmap = os.path.join(ROOT, "android", "app", "src", "main", "res")
    densities = {
        "mipmap-mdpi": 48, "mipmap-hdpi": 72, "mipmap-xhdpi": 96,
        "mipmap-xxhdpi": 144, "mipmap-xxxhdpi": 192,
    }
    for folder, px in densities.items():
        path = os.path.join(mipmap, folder)
        os.makedirs(path, exist_ok=True)
        leaf_icon(px).save(os.path.join(path, "ic_launcher.png"))
        leaf_icon(px).save(os.path.join(path, "ic_launcher_round.png"))

    fg_sizes = {"mdpi": 108, "hdpi": 162, "xhdpi": 216, "xxhdpi": 324, "xxxhdpi": 432}
    for density, px in fg_sizes.items():
        path = os.path.join(mipmap, f"mipmap-{density}")
        os.makedirs(path, exist_ok=True)
        foreground(px).save(os.path.join(path, "ic_launcher_foreground.png"))

    bg_xml = os.path.join(mipmap, "values", "ic_launcher_background.xml")
    os.makedirs(os.path.dirname(bg_xml), exist_ok=True)
    with open(bg_xml, "w", encoding="utf-8") as f:
        f.write('<?xml version="1.0" encoding="utf-8"?>\n<resources>\n    <color name="ic_launcher_background">#3A4A36</color>\n</resources>\n')

    print("icons generated")


if __name__ == "__main__":
    main()
