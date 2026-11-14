"""Rebuild web images from the original JD A-Z project photos.
Usage: python3 scripts/optimize_images.py <source_dir>
Auto-orients, crops to target ratio around a focal point, strips all
metadata (EXIF/GPS), and writes WebP at two widths + a JPEG OG image."""
import sys, os
from PIL import Image, ImageOps, ImageEnhance

SRC = sys.argv[1]
OUT = os.path.join(os.path.dirname(__file__), '..', 'images')

# name: (source file, aspect w/h, focal x, focal y, widths, enhance)
JOBS = {
  'hero':             ('jd_Az_services_202526.jpg', 16/9, 0.70, 0.45, (1920, 1080), False),
  'lawn-mowing':      ('jd_Az_services_20259.jpg',   4/3, 0.50, 0.55, (800, 1200), False),
  'hedge-trimming':   ('jd_Az_services_202533.jpg',  4/3, 0.55, 0.50, (800, 1200), False),
  'garden-cleanup':   ('jd_Az_services_202520.jpg',  4/3, 0.50, 0.50, (800, 1200), False),
  'seasonal-cleanup': ('IMG_9194.jpeg',              4/3, 0.50, 0.38, (800, 1200), True),
  'patio-outdoor':    ('IMG_9231.jpeg',              4/3, 0.50, 0.45, (800, 1200), True),
  'owner':            ('jd_Az_services_202516.jpg',  4/5, 0.53, 0.45, (600, 900),  False),
  'g-hedges-finished':('jd_Az_services_20253.jpg',   4/3, 0.40, 0.55, (900,),      False),
  'g-trimmer-detail': ('jd_Az_services_202534.jpg',  4/3, 0.60, 0.50, (900,),      False),
  'g-string-trim':    ('jd_Az_services_202523.jpg',  3/4, 0.50, 0.55, (700,),      False),
  'g-hedge-shaping':  ('jd_Az_services_202527.jpg',  3/4, 0.50, 0.55, (700,),      False),
  'g-fall-leaves':    ('IMG_9210.jpeg',              3/4, 0.50, 0.60, (700,),      True),
  'g-patio-clear':    ('IMG_9246.jpeg',              3/4, 0.50, 0.60, (700,),      True),
  'grass-texture':    ('texturegrassfield.jpg',     16/9, 0.50, 0.50, (1400,),     False),
}

def crop(im, ratio, fx, fy):
    w, h = im.size
    if w / h > ratio:
        nw = int(h * ratio); x = min(max(int(fx * w - nw / 2), 0), w - nw)
        return im.crop((x, 0, x + nw, h))
    nh = int(w / ratio); y = min(max(int(fy * h - nh / 2), 0), h - nh)
    return im.crop((0, y, w, y + nh))

for name, (f, ratio, fx, fy, widths, enh) in JOBS.items():
    im = ImageOps.exif_transpose(Image.open(os.path.join(SRC, f))).convert('RGB')
    im = crop(im, ratio, fx, fy)
    if enh:  # phone shots: gentle lift to match the DSLR set
        im = ImageEnhance.Contrast(im).enhance(1.06)
        im = ImageEnhance.Color(im).enhance(1.05)
        im = ImageEnhance.Sharpness(im).enhance(1.05)
    for w in widths:
        r = im.resize((w, round(w / ratio)), Image.LANCZOS)
        suffix = '' if w == widths[0] else f'-{w}'
        r.save(os.path.join(OUT, f'{name}{suffix}.webp'), 'WEBP', quality=(55 if name=='grass-texture' else 70 if enh else 78), method=6)

# Social share image 1200x630 (JPEG for widest crawler support)
og = crop(ImageOps.exif_transpose(Image.open(os.path.join(SRC, JOBS['hero'][0]))).convert('RGB'), 1200/630, .7, .45)
og.resize((1200, 630), Image.LANCZOS).save(os.path.join(OUT, 'og-image.jpg'), quality=82, optimize=True, progressive=True)
print('done')
