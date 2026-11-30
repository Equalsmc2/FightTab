# Assemble the frames from browser-gifs.cjs into GIFs: one at 50 fps (every 60 Hz tick shown, 0.83x speed)
# and a quarter-speed copy for inspection.   python3 tests/make-gifs.py <dir>
import sys, os, glob
from PIL import Image
root = sys.argv[1]
for name in sorted(os.listdir(root)):
    d = os.path.join(root, name)
    if not os.path.isdir(d): continue
    fr = [Image.open(f).convert("RGB") for f in sorted(glob.glob(d + "/*.png"))]
    if not fr: continue
    q = [im.quantize(colors=128, method=Image.Quantize.MEDIANCUT, dither=Image.Dither.NONE) for im in fr]
    q[0].save(os.path.join(root, name + ".gif"), save_all=True, append_images=q[1:], duration=20, loop=0, disposal=1)
    q[0].save(os.path.join(root, name + "_quarter.gif"), save_all=True, append_images=q[1:], duration=67, loop=0, disposal=1)
    print(name, len(fr))
