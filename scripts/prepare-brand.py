"""Export approved raster artwork without redrawing or moving individual letters.

Asset preparation only: Python 3 + Pillow. Originals stay outside public/.
Run from the repository root after placing the supplied PNGs in the originals folder.
"""

from hashlib import sha256
import json
from pathlib import Path

from PIL import Image, ImageChops

SOURCE = Path('design-exploration/brand/originals')
PUBLIC = Path('public')
ARTWORK = {
    'logo': ('JEDV Futuristic Monochrome Logo.png', (448, 217, 1738, 495)),
    'jd': ('Bold JD Monogram Icon.png', (265, 444, 984, 784)),
}


def approved_mask(filename, crop):
    image = Image.open(SOURCE / filename).convert('RGBA')
    # Isolate the approved white fill; discard the unwanted dark halo and texture.
    # Preserve source edge coverage as alpha, never as grey/coloured logo pixels.
    luminance = image.convert('L').point(lambda value: round(max(0, min(255, (value - 160) * 255 / 80))))
    alpha = image.getchannel('A').point(lambda value: 255 if value >= 128 else 0)
    return ImageChops.multiply(luminance, alpha).crop(crop)


def monochrome(mask, color):
    image = Image.new('RGBA', mask.size, color)
    image.putalpha(mask)
    return image


def icon(mask, size, fraction=0.875):
    width = round(size * fraction)
    height = round(width * mask.height / mask.width)
    mark = monochrome(mask.resize((width, height), Image.Resampling.LANCZOS), '#FFFFFF')
    tile = Image.new('RGBA', (size, size), '#000000')
    tile.alpha_composite(mark, ((size - width) // 2, (size - height) // 2))
    return tile.convert('RGB')


if __name__ == '__main__':
    logo = approved_mask(*ARTWORK['logo'])
    jd = approved_mask(*ARTWORK['jd'])
    for name, color in [('white', '#FFFFFF'), ('black', '#000000')]:
        monochrome(logo, color).save(PUBLIC / f'logo-{name}.png', optimize=True)
    master = icon(jd, 256)
    master.save(PUBLIC / 'favicon.png', optimize=True)
    for size in [16, 32, 48]:
        master.resize((size, size), Image.Resampling.LANCZOS).save(PUBLIC / f'favicon-{size}x{size}.png', optimize=True)
    icon(jd, 180, 0.8).save(PUBLIC / 'apple-touch-icon.png', optimize=True)
    master.save(PUBLIC / 'favicon.ico', sizes=[(16, 16), (32, 32), (48, 48), (64, 64), (128, 128), (256, 256)])
    inspection = {}
    for key, (filename, crop) in ARTWORK.items():
        image = Image.open(SOURCE / filename)
        inspection[key] = {
            'source': filename,
            'sha256': sha256((SOURCE / filename).read_bytes()).hexdigest(),
            'sourceDimensions': list(image.size),
            'sourceMode': image.mode,
            'crop': list(crop),
            'artworkDimensions': [crop[2] - crop[0], crop[3] - crop[1]],
        }
    (SOURCE.parent / 'asset-inspection.json').write_text(json.dumps(inspection, indent=2) + '\n')
