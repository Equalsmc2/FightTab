# Before/after GIF: the same scripted clip from two builds, side by side, labelled.
#   python3 tests/side-by-side.py <beforeDir> <afterDir> <out.gif> [labelBefore] [labelAfter] [frameMs]
import sys, glob
from PIL import Image, ImageDraw
a = sys.argv; fb = sorted(glob.glob(a[1] + "/*.png")); fa = sorted(glob.glob(a[2] + "/*.png"))
lb = a[4] if len(a) > 4 else "v1.4.2"; la = a[5] if len(a) > 5 else "v1.5.0 Motion Reforged"; ms = int(a[6]) if len(a) > 6 else 20
n = min(len(fb), len(fa)); frames = []
for i in range(n):
    x, y = Image.open(fb[i]).convert("RGB").crop((70, 20, 330, 250)), Image.open(fa[i]).convert("RGB").crop((70, 20, 330, 250))
    o = Image.new("RGB", (x.width * 2 + 6, x.height + 18), "#14161d"); o.paste(x, (0, 18)); o.paste(y, (x.width + 6, 18))
    d = ImageDraw.Draw(o); d.text((6, 3), lb, fill="#c9ccd6"); d.text((x.width + 12, 3), la, fill="#efd078"); d.text((o.width - 46, 3), f"t{i:03d}", fill="#8a8fa0")
    frames.append(o.quantize(colors=128, method=Image.Quantize.MEDIANCUT, dither=Image.Dither.NONE))
frames[0].save(a[3], save_all=True, append_images=frames[1:], duration=ms, loop=0, disposal=1); print(a[3], n)
