#!/usr/bin/env python3
"""Build public, sanitized certificate previews from private originals.

Originals stay outside the repository. This script reads them from the
owner-only directory, permanently paints over signatures, instructor names and
verification codes, strips metadata by re-encoding, and writes optimized WebP
previews for the certificate modal.

Usage:
  python3 scripts/sanitize-certificates.py \
    --source ~/.local/share/jedvportfolio-private/certificate-scans \
    --output public/certs
"""
from __future__ import annotations

import argparse
from pathlib import Path

from PIL import Image, ImageDraw

# Rectangles are in full-resolution source pixels and are intentionally
# hard-coded to the supplied certificate scans so a re-run cannot miss a
# signature or verification code if the layout changes.
REDACTIONS: dict[str, list[tuple[int, int, int, int]]] = {
    # Cisco: handwritten signatures. Printed corporate signatory names stay.
    "cisco-ai-fundamentals-ibm.jpg": [(140, 970, 650, 1095)],
    "cisco-data-analytics-essentials.jpg": [(140, 970, 650, 1105)],
    "cisco-data-science.jpg": [(140, 970, 650, 1095)],
    "cisco-english-it-1.jpg": [(140, 970, 650, 1095)],
    "cisco-english-it-2.jpg": [(140, 970, 650, 1095)],
    "cisco-modern-ai.jpg": [(140, 970, 650, 1095)],
    "cisco-packet-tracer.jpg": [(140, 1000, 660, 1090)],
    # Cisco: private instructor name (no handwritten signature on these two).
    "cisco-apply-ai-reviews.jpg": [(140, 1085, 450, 1135)],
    "cisco-ccna.jpg": [(140, 1085, 450, 1135)],
    # IT Specialist: handwritten signature and the credential verification code.
    "its-data-analytics.jpg": [(100, 800, 520, 930), (920, 870, 1140, 935)],
    "its-databases.jpg": [(100, 800, 520, 930), (920, 870, 1140, 935)],
    "its-device-configuration.jpg": [(100, 800, 520, 930), (920, 870, 1140, 935)],
}

WIDTH = 1280
REDACTION_COLOUR = (24, 26, 24)


def build(source: Path, output: Path) -> None:
    output.mkdir(parents=True, exist_ok=True)
    for name, boxes in REDACTIONS.items():
        original = source / name
        if not original.exists():
            raise SystemExit(f"Missing private original: {original}")
        image = Image.open(original).convert("RGB")
        draw = ImageDraw.Draw(image)
        for box in boxes:
            draw.rectangle(box, fill=REDACTION_COLOUR)
        height = round(image.height * WIDTH / image.width)
        image = image.resize((WIDTH, height), Image.Resampling.LANCZOS)
        target = output / f"{Path(name).stem}.webp"
        # No exif/icc payload is passed, so the preview carries no source metadata.
        image.save(target, "WEBP", quality=84, method=6)
        print(f"{target.name}: {image.width}x{image.height}, {target.stat().st_size} bytes")


def main() -> None:
    parser = argparse.ArgumentParser()
    parser.add_argument("--source", type=Path, required=True)
    parser.add_argument("--output", type=Path, default=Path("public/certs"))
    args = parser.parse_args()
    build(args.source.expanduser(), args.output)


if __name__ == "__main__":
    main()
