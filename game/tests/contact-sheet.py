# Builds a contact sheet from a folder of tour screenshots: python3 tests/contact-sheet.py <dir> <out.png> [cols]
import sys, glob, os
from PIL import Image, ImageDraw
d, out = sys.argv[1], sys.argv[2]; cols = int(sys.argv[3]) if len(sys.argv) > 3 else 4
fs = sorted(glob.glob(os.path.join(d, "*.png")))
W, H = 480, 270
rows = (len(fs) + cols - 1) // cols
sheet = Image.new("RGB", (W * cols, (H + 18) * rows), (24, 22, 30))
dr = ImageDraw.Draw(sheet)
for i, f in enumerate(fs):
    im = Image.open(f).convert("RGB").resize((W, H), Image.NEAREST)
    x, y = (i % cols) * W, (i // cols) * (H + 18)
    sheet.paste(im, (x, y + 18)); dr.text((x + 6, y + 3), os.path.basename(f)[:-4], fill=(240, 236, 226))
sheet.save(out)
