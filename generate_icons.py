#!/usr/bin/env python3
import os
from PIL import Image, ImageDraw

BASE_RES = os.path.join(os.path.dirname(os.path.abspath(__file__)), "app", "src", "main", "res")
DENSITIES = {
    "mipmap-mdpi": 48,
    "mipmap-hdpi": 72,
    "mipmap-xhdpi": 96,
    "mipmap-xxhdpi": 144,
    "mipmap-xxxhdpi": 192,
}


def draw_icon(size: int, circular: bool) -> Image.Image:
    # Draw at 4x resolution for crisp antialiasing
    S = 512
    img = Image.new("RGBA", (S, S), (0, 0, 0, 0))
    px = img.load()

    # Gradient background: Indigo (#4F46E5) -> Sky Blue (#0EA5E9)
    for y in range(S):
        for x in range(S):
            t = (x * 0.45 + y * 0.55) / S
            r = int(79 + (14 - 79) * t)
            g = int(70 + (165 - 70) * t)
            b = int(229 + (233 - 229) * t)
            px[x, y] = (r, g, b, 255)

    # Create mask (rounded square or circle)
    mask = Image.new("L", (S, S), 0)
    md = ImageDraw.Draw(mask)
    pad = 16
    if circular:
        md.ellipse((pad, pad, S - pad, S - pad), fill=255)
    else:
        md.rounded_rectangle((pad, pad, S - pad, S - pad), radius=108, fill=255)

    bg = Image.new("RGBA", (S, S), (0, 0, 0, 0))
    bg.paste(img, (0, 0), mask)
    draw = ImageDraw.Draw(bg)

    # Subtle glossy highlight circle
    overlay = Image.new("RGBA", (S, S), (0, 0, 0, 0))
    od = ImageDraw.Draw(overlay)
    od.ellipse((260, -80, 620, 280), fill=(255, 255, 255, 28))
    od.ellipse((-90, 310, 250, 620), fill=(255, 255, 255, 18))
    bg = Image.alpha_composite(bg, overlay)
    # Re-apply outer mask so overlay stays strictly inside
    final = Image.new("RGBA", (S, S), (0, 0, 0, 0))
    final.paste(bg, (0, 0), mask)
    draw = ImageDraw.Draw(final)

    # White quiz card in center
    draw.rounded_rectangle((112, 108, 372, 396), radius=34, fill=(255, 255, 255, 245))

    # Card header bar + question lines
    draw.rounded_rectangle((146, 152, 248, 178), radius=13, fill=(79, 70, 229, 255))
    draw.rounded_rectangle((146, 206, 336, 228), radius=11, fill=(203, 213, 225, 255))
    draw.rounded_rectangle((146, 254, 306, 276), radius=11, fill=(203, 213, 225, 255))
    draw.rounded_rectangle((146, 302, 260, 324), radius=11, fill=(203, 213, 225, 255))

    # Emerald checkmark badge at bottom-right
    cx, cy, r_badge = 348, 344, 78
    draw.ellipse((cx - r_badge - 10, cy - r_badge - 10, cx + r_badge + 10, cy + r_badge + 10), fill=(79, 70, 229, 60))
    draw.ellipse((cx - r_badge, cy - r_badge, cx + r_badge, cy + r_badge), fill=(16, 185, 129, 255))

    # Crisp white checkmark inside badge
    draw.line([(cx - 34, cy + 2), (cx - 9, cy + 28), (cx + 38, cy - 26)], fill=(255, 255, 255, 255), width=20, joint="curve")

    return final.resize((size, size), Image.Resampling.LANCZOS)


def main():
    for folder, px in DENSITIES.items():
        out_dir = os.path.join(BASE_RES, folder)
        os.makedirs(out_dir, exist_ok=True)
        draw_icon(px, circular=False).save(os.path.join(out_dir, "ic_launcher.png"), "PNG")
        draw_icon(px, circular=True).save(os.path.join(out_dir, "ic_launcher_round.png"), "PNG")
    print("Generated launcher icons for all densities.")


if __name__ == "__main__":
    main()
