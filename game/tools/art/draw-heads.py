"""Original indexed pixel cels. Coordinates are native texels. Rebuild the marked
head data in canary-art.js with Python + Pillow. No runtime image loading."""
from pathlib import Path
import json, re
from PIL import Image, ImageDraw

# Separate honey, skin and eyelash outlines let interior edges turn in the light.
palette = dict(K='#473044', a='#7c4850', b='#af6350', h='#d98a50', H='#f4b852',
               Y='#ffdc78', L='#fff0aa', S='#ffdab7', s='#e9a78e', t='#c98278',
               r='#f1afa1', B='#45354c', E='#38628b', P='#70b9d3', Q='#fff5df',
               m='#a45961', j='#e6ac55')
def face(view, emotion, cut='flick'):
    im=Image.new('L',(36,34)); d=ImageDraw.Draw(im)
    def coords(s): return [tuple(map(int,q.split(','))) for q in s.split()]
    def shape(c,s): d.polygon(coords(s),fill=ord(c))
    def stroke(c,s): d.line(coords(s),fill=ord(c))
    # The near ear and angled cheek are exposed under the side-light.
    if view=='profile':
        shape('K','7,9 14,6 24,6 29,10 30,14 29,19 32,21 31,22 29,22 28,26 25,28 20,29 18,32 12,31 13,27 8,25 5,18')
        shape('s','8,10 22,8 28,12 28,19 30,21 28,22 27,26 23,27 18,28 17,31 13,30 14,26 9,24')
        shape('S','15,12 27,12 27,18 30,21 27,22 27,25 24,27 20,27 14,24 13,18')
        stroke('r','21,23 24,23'); stroke('m','26,24 28,23' if emotion=='smirk' else '26,24 28,24')
        eyes=[(22,16,6)]
    else:
        shift=3 if view=='quarter' else 0
        shape('K','5,11 11,6 23,6 29,10 31,17 29,23 27,26 21,29 19,32 14,32 13,29 8,26 5,21')
        shape('s','6,12 14,8 24,8 29,13 29,21 27,25 21,28 18,29 18,31 15,31 14,28 9,26 7,22')
        shape('S','9,14 21,10 28,13 29,20 27,24 22,27 17,28 11,25 9,21')
        stroke('r',f'{9+shift},23 {12+shift},23');stroke('r','25,22 27,22')
        stroke('s',f'{17+shift},21 {18+shift},21')
        stroke('m',f'{16+shift},25 {19+shift},25 {20+shift},{24 if emotion=="smirk" else 25}')
        eyes=[(10+shift,16,6),(22+shift,16,4 if shift else 6)]
    for x,y,w in eyes:
        if emotion in ('blink','ko','hurt'):
            stroke('B',f'{x-1},{y+2} {x+1},{y+3} {x+w-2},{y+2}')
            if emotion=='hurt': stroke('m',f'{x},{y} {x+3},{y+1}')
            continue
        stroke('a',f'{x},{y-2} {x+2},{y-3} {x+w-2},{y-2}')
        shape('Q',f'{x},{y+1} {x+w-1},{y} {x+w-2},{y+4} {x+1},{y+4}')
        d.rectangle((x+2,y,x+w-2,y+3),fill=ord('E'));stroke('P',f'{x+2},{y+4} {x+w-2},{y+3}')
        stroke('B',f'{x-2},{y-1} {x},{y} {x+w-1},{y}')
        if emotion=='focus': stroke('B',f'{x-1},{y-1} {x+3},{y+1}')
        d.point((x+2,y+1),fill=ord('Q'))
    if view=='rear':
        d.rectangle((0,0,35,33),fill=0)
        shape('s','13,25 22,25 19,31 15,31')
        shape('a','3,12 8,6 17,4 26,6 31,12 32,21 29,26 27,24 26,28 22,27 19,30 15,27 11,29 10,25 7,27 6,22 3,22')
        shape('h','5,12 12,6 23,6 30,11 30,21 27,25 27,21 24,25 23,23 19,28 18,24 13,26 13,22 9,25 8,20 5,22')
        for x,y in [(8,15),(16,18),(23,16)]:
            stroke('H',f'{x},12 {x+2},{y} {x},{y+5}')
    # Fringe is painted as three interlocking locks; the crown flick has its own negative space.
    if cut=='bob':
        outline='3,14 4,9 8,5 16,3 23,4 29,7 31,12 32,17 27,14 25,11 23,14 19,16 20,12 13,17 12,22 9,26 6,24 5,29 3,24'
    elif cut=='part':
        outline='2,18 4,11 8,7 12,5 20,4 25,6 29,6 33,9 30,10 34,14 31,15 25,12 22,9 18,13 13,16 9,18 8,23 5,25 5,21 2,23'
    else:
        outline='2,18 3,12 6,8 11,5 16,4 14,3 10,3 13,1 17,1 21,4 25,4 29,6 32,9 30,9 34,13 35,15 31,14 32,17 28,15 25,11 24,15 19,18 20,14 16,16 11,18 11,22 8,26 7,22 4,25 4,20 1,22'
    shape('a',outline)
    if cut=='flick':
        shape('H','3,18 5,11 11,7 17,5 15,3 13,2 17,2 20,5 25,5 29,7 32,12 29,10 32,15 28,13 25,9 23,14 21,16 22,12 15,16 10,18 10,21 8,24 8,19 5,23 6,18 3,20')
        shape('Y','5,14 7,10 13,7 19,5 23,6 19,8 14,10 12,12 14,11 12,14 8,16 7,19 7,15')
        shape('L','7,11 11,8 14,8 11,10 8,12')
        shape('Y','22,6 25,6 28,8 30,11 26,9')
        stroke('h','11,17 15,14 17,11');stroke('b','23,14 22,16 20,17')
    else:
        shape('H','4,18 6,11 11,7 17,5 23,5 28,8 31,13 26,11 22,8 19,12 12,15 8,19 6,23 6,19')
        shape('Y','6,13 9,9 15,7 20,6 15,9 12,12 8,15')
    if view=='rear':
        shape('H','7,11 13,7 23,7 29,12 29,16 27,19 26,15 24,19 21,22 22,17 17,21 15,23 16,18 10,20 8,22')
        shape('Y','9,10 14,7 21,6 24,8 18,9 13,12 9,13')
        stroke('h','19,17 17,20 16,22')
    if view in ('profile','quarter'):
        shape('s','10,19 12,18 14,19 14,21 12,23 10,22')
        stroke('t','11,20 13,20 12,21');d.point((12,23),fill=ord('L'))
        stroke('Q','6,14 10,12');stroke('j','6,16 10,14')
    if emotion=='hurt' and view!='rear':stroke('m','24,25 26,24' if view=='profile' else '17,26 20,25')
    return [''.join(chr(v) if v else '.' for v in list(im.crop((0,y,im.width,y+1)).getdata())) for y in range(im.height)]

if __name__=='__main__':
    root=Path(__file__).resolve().parents[2]
    data={view:{e:face(view,e) for e in ('side','focus','smirk','blink','hurt','ko')} for view in ('profile','quarter','front','rear')}
    js=root/'docs/js/canary-art.js';s=js.read_text().split('// Canary II indexed head plates')[0].rstrip()
    js.write_text(s+'\n// Canary II indexed head plates\nFT.CanaryArt.plates = '+json.dumps(data,indent=1)+';\nFT.CanaryArt.pigments = '+json.dumps(palette,indent=2)+';\n')
