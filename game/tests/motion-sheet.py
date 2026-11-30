# Review sheet: captured ticks of a clip, zoomed on Canary and labelled with the tick.
#   python3 tests/motion-sheet.py <clipDir> <out.png> [step] [cols] [first] [last] [zoom]
import sys, glob
from PIL import Image, ImageDraw
a = sys.argv; fs = sorted(glob.glob(a[1] + "/*.png"))
step = int(a[3]) if len(a) > 3 else 3; cols = int(a[4]) if len(a) > 4 else 10
first = int(a[5]) if len(a) > 5 else 0; last = int(a[6]) if len(a) > 6 else len(fs); Z = int(a[7]) if len(a) > 7 else 2
idx = list(range(first, min(last, len(fs)), step)); ims = [Image.open(fs[i]).crop((130, 70, 270, 220)) for i in idx]
w, h = ims[0].size; rows = (len(ims) + cols - 1) // cols
o = Image.new("RGB", (w * Z * cols, h * Z * rows), "#111"); d = ImageDraw.Draw(o)
for n, (i, im) in enumerate(zip(idx, ims)):
    x, y = (n % cols) * w * Z, (n // cols) * h * Z; o.paste(im.resize((w * Z, h * Z), Image.NEAREST), (x, y)); d.text((x + 4, y + 3), str(i), fill="#ff0")
o.save(a[2]); print(o.size)
