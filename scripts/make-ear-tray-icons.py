"""Regenerate the ear tray icons in src-tauri/resources.

Needs resvg (brew install resvg), numpy and scikit-image. Run from the repo
root:  python scripts/make-ear-tray-icons.py

The ear is Lucide's "ear" icon (ISC license), the same ear drawn inside
tray_recording.png, so the idle and recording states read as one family. It is
sized to match the hand icon: 46 px tall at 64x64 with a ~5 px stroke. The
warning badge is lifted from tray_idle_warning.png so both styles share it.
"""
import pathlib
import subprocess
import tempfile

import numpy as np
import skimage.io as io

RES = pathlib.Path("src-tauri/resources")
PINK = (249, 161, 201)  # the colored (Linux) icon tint, from handy.png
STROKE = 2.3

EAR = (
    '<path d="M6 8.5a6.5 6.5 0 1 1 13 0c0 6-6 6-6 10a3.5 3.5 0 1 1-7 0"/>'
    '<path d="M15 8.5a2.5 2.5 0 0 0-5 0v1a2 2 0 1 1 0 4"/>'
)


def ear_alpha(height, cx, cy):
    # Lucide's ear spans x 6..19, y 2..22 of its 24 box, centered on (12.5, 12).
    s = height / (20 + STROKE)
    tx, ty = cx - s * 12.5, cy - s * 12
    svg = (
        '<svg xmlns="http://www.w3.org/2000/svg" width="64" height="64" viewBox="0 0 64 64">'
        f'<g transform="translate({tx:.3f} {ty:.3f}) scale({s:.4f})" fill="none" '
        f'stroke="#fff" stroke-width="{STROKE}" stroke-linecap="round" '
        f'stroke-linejoin="round">{EAR}</g></svg>'
    )
    with tempfile.TemporaryDirectory() as tmp:
        src, png = pathlib.Path(tmp, "ear.svg"), pathlib.Path(tmp, "ear.png")
        src.write_text(svg)
        subprocess.run(["resvg", "-w", "64", "-h", "64", str(src), str(png)], check=True)
        return io.imread(png)[..., 3].astype(np.float32) / 255


def save(alpha, stem, colored_stem):
    a = (np.clip(alpha, 0, 1) * 255).round().astype(np.uint8)

    def rgba(rgb):
        return np.dstack([np.full_like(a, c) for c in rgb] + [a])

    io.imsave(RES / f"{stem}.png", rgba((255, 255, 255)), check_contrast=False)
    io.imsave(RES / f"{stem}_dark.png", rgba((0, 0, 0)), check_contrast=False)
    io.imsave(RES / f"{colored_stem}.png", rgba(PINK), check_contrast=False)


warn = io.imread(RES / "tray_idle_warning.png")[..., 3].astype(np.float32) / 255
yy, xx = np.mgrid[:64, :64]
d = np.hypot(yy - 46, xx - 46)
badge = np.where(d <= 17, warn, 0)
gap = np.clip(d - 19.0, 0, 1)  # anti-aliased clearance ring around the badge

save(ear_alpha(46, 32, 32), "tray_idle_ear", "ear")
# Warning: a smaller ear up and to the left so the badge only nicks it.
save(np.maximum(ear_alpha(40, 25, 25) * gap, badge), "tray_idle_warning_ear", "ear_warning")
print("wrote ear icons to", RES)
