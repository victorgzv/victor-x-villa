#!/usr/bin/env python3
"""
Generate Explora Bangkok favicons from the stacked (vertical) wordmark.

Victor asked for the vertical logo in white as the browser-tab favicon.
There is no separate white asset in the repo — we recolor
`public/images/logo-explora-bangkok.png` to white (preserving alpha), then
composite it onto a brand-blue (#2457D6) square with padding so the mark
stays legible on both light and dark browser chrome.
"""

from __future__ import annotations

import struct
import zlib
from pathlib import Path

from PIL import Image, ImageDraw

ROOT = Path(__file__).resolve().parents[1]
SRC_LOGO = ROOT / "public/images/logo-explora-bangkok.png"
OUT_DIR = ROOT / "public"
IMAGES_DIR = ROOT / "public/images"

# Site brand blue (same as SITE.brandBlue / --blue)
BRAND_BLUE = (36, 87, 214, 255)  # #2457D6
# Keep logo clear of the edges; slightly tighter at tiny sizes so the mark fills the tab.
PAD_RATIO = 0.14
PAD_RATIO_SMALL = 0.10  # ≤48px


def to_white_preserving_alpha(im: Image.Image) -> Image.Image:
    """Turn opaque logo pixels pure white; keep original alpha (anti-alias)."""
    rgba = im.convert("RGBA")
    r, g, b, a = rgba.split()
    white = Image.new("L", rgba.size, 255)
    return Image.merge("RGBA", (white, white, white, a))


def trim_transparent(im: Image.Image, pad: int = 0) -> Image.Image:
    bbox = im.getbbox()
    if not bbox:
        return im
    cropped = im.crop(bbox)
    if pad <= 0:
        return cropped
    canvas = Image.new("RGBA", (cropped.width + pad * 2, cropped.height + pad * 2), (0, 0, 0, 0))
    canvas.paste(cropped, (pad, pad), cropped)
    return canvas


def rounded_rect_mask(size: int, radius: int) -> Image.Image:
    mask = Image.new("L", (size, size), 0)
    draw = ImageDraw.Draw(mask)
    draw.rounded_rectangle((0, 0, size - 1, size - 1), radius=radius, fill=255)
    return mask


def make_badge(logo_white: Image.Image, size: int, *, rounded: bool = True) -> Image.Image:
    """White vertical logo centered on brand-blue square with padding."""
    canvas = Image.new("RGBA", (size, size), BRAND_BLUE)
    pad = PAD_RATIO_SMALL if size <= 48 else PAD_RATIO
    max_w = int(size * (1 - 2 * pad))
    max_h = int(size * (1 - 2 * pad))
    lw, lh = logo_white.size
    scale = min(max_w / lw, max_h / lh)
    new_size = (max(1, int(lw * scale)), max(1, int(lh * scale)))
    # High-quality downscale for small favicons
    resample = Image.Resampling.LANCZOS
    scaled = logo_white.resize(new_size, resample)
    x = (size - scaled.width) // 2
    y = (size - scaled.height) // 2
    canvas.alpha_composite(scaled, (x, y))

    if rounded and size >= 48:
        # Soft corner for larger icons; iOS also applies its own mask to apple-touch
        radius = max(4, size // 5)
        mask = rounded_rect_mask(size, radius)
        out = Image.new("RGBA", (size, size), (0, 0, 0, 0))
        out.paste(canvas, (0, 0), mask)
        return out

    return canvas


def png_chunk(tag: bytes, data: bytes) -> bytes:
    return struct.pack(">I", len(data)) + tag + data + struct.pack(">I", zlib.crc32(tag + data) & 0xFFFFFFFF)


def write_ico(path: Path, images: list[Image.Image]) -> None:
    """Write a multi-size ICO with embedded PNGs (crisp on modern browsers)."""
    pngs: list[bytes] = []
    for im in images:
        from io import BytesIO

        buf = BytesIO()
        im.save(buf, format="PNG")
        pngs.append(buf.getvalue())

    count = len(images)
    offset = 6 + 16 * count
    header = struct.pack("<HHH", 0, 1, count)
    entries = b""
    blobs = b""
    for im, data in zip(images, pngs):
        w = 0 if im.width >= 256 else im.width
        h = 0 if im.height >= 256 else im.height
        entries += struct.pack("<BBBBHHII", w, h, 0, 0, 1, 32, len(data), offset)
        blobs += data
        offset += len(data)
    path.write_bytes(header + entries + blobs)


def main() -> None:
    if not SRC_LOGO.exists():
        raise SystemExit(f"Missing source logo: {SRC_LOGO}")

    logo = Image.open(SRC_LOGO)
    white = to_white_preserving_alpha(logo)
    white = trim_transparent(white)

    # Canonical white vertical wordmark (transparent) for reuse / design handoff
    white_master = white.copy()
    # Reasonable master size (keep aspect, ~1040-wide source after trim)
    master_path = IMAGES_DIR / "logo-explora-bangkok-vertical-white.png"
    white_master.save(master_path, format="PNG", optimize=True)
    print(f"wrote {master_path.relative_to(ROOT)} {white_master.size}")

    sizes = {
        "favicon-16.png": 16,
        "favicon-32.png": 32,
        "favicon-48.png": 48,
        "favicon.png": 32,
        "apple-touch-icon.png": 180,
        "icon-192.png": 192,
        "icon-512.png": 512,
    }

    generated: dict[str, Image.Image] = {}
    for name, size in sizes.items():
        # Small favicons: square blue (no rounded mask — reads clearer at 16px)
        rounded = size >= 180
        # apple-touch / PWA: opaque blue square (no transparency)
        if size >= 180:
            badge = make_badge(white, size, rounded=False).convert("RGB")
        else:
            badge = make_badge(white, size, rounded=False)
        out = OUT_DIR / name
        if badge.mode == "RGB":
            badge.save(out, format="PNG", optimize=True)
        else:
            badge.save(out, format="PNG", optimize=True)
        generated[name] = badge if isinstance(badge, Image.Image) else Image.open(out)
        print(f"wrote {out.relative_to(ROOT)} {size}x{size}")

    # ICO: 16 + 32 (+ 48)
    ico_images = [
        make_badge(white, 16, rounded=False),
        make_badge(white, 32, rounded=False),
        make_badge(white, 48, rounded=False),
    ]
    ico_path = OUT_DIR / "favicon.ico"
    write_ico(ico_path, ico_images)
    print(f"wrote {ico_path.relative_to(ROOT)} (16/32/48)")

    # SVG favicon: brand-blue rounded square + embedded white vertical wordmark
    from io import BytesIO
    import base64

    logo_only = white.copy()
    max_w, max_h = int(128 * (1 - 2 * PAD_RATIO)), int(128 * (1 - 2 * PAD_RATIO))
    scale = min(max_w / logo_only.width, max_h / logo_only.height)
    lw = max(1, int(logo_only.width * scale))
    lh = max(1, int(logo_only.height * scale))
    logo_scaled = logo_only.resize((lw, lh), Image.Resampling.LANCZOS)
    buf = BytesIO()
    logo_scaled.save(buf, format="PNG")
    b64_logo = base64.b64encode(buf.getvalue()).decode("ascii")
    x = (128 - lw) / 2
    y = (128 - lh) / 2
    svg = f"""<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 128 128" role="img" aria-label="Explora Bangkok">
  <rect width="128" height="128" rx="24" fill="#2457D6"/>
  <image href="data:image/png;base64,{b64_logo}" x="{x:.2f}" y="{y:.2f}" width="{lw}" height="{lh}"/>
</svg>
"""
    svg_path = OUT_DIR / "favicon.svg"
    svg_path.write_text(svg, encoding="utf-8")
    print(f"wrote {svg_path.relative_to(ROOT)}")


if __name__ == "__main__":
    main()
