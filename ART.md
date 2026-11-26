# Adding your art

The colored test figures all share a moveset. You can draw one fighter first and test it in P1 while the other seats keep their test figures.

## First sprite

1. Draw a transparent, right-facing 64 × 64 PNG. Put the middle of the fighter's feet at pixel (32, 56).
2. Save it as docs/art/p1.png.
3. Add this line at the end of docs/art/manifest.js, then refresh the browser.

    window.FightTabArt.fighters[0].image = "art/p1.png";

A one-frame image will work for every pose. For a sheet, use equal-size cells in row-major order. Frame zero is the top left. The renderer mirrors the image when the fighter faces left. The foot anchor stays at the simulation position.

## Animation sheet

For a 512 × 128 sheet with eight 64 × 64 cells per row, the following example uses frames 0 through 13. Add the mapping at the end of the manifest.

    const p1 = window.FightTabArt.fighters[0];
    p1.image = "art/p1.png";
    p1.columns = 8;
    p1.animations = {
      idle: { frames: [0, 1], ticks: 12, loop: true },
      run:  { frames: [2, 3, 4, 5], ticks: 4, loop: true },
      jump: { frames: [6], ticks: 1 },
      fall: { frames: [7], ticks: 1 },
      jab:  { frames: [8, 9, 10], ticks: 3, loop: false },
      hit:  { frames: [11], ticks: 1 },
      rise: { frames: [12, 13], ticks: 4, loop: false }
    };

| Pose group | Exact keys |
| --- | --- |
| Movement and reactions | idle, run, jump, fall, dodge, hit |
| Light attacks | jab, upLight, downLight, aerial |
| Heavy attacks | smash, upSmash, sweep, spike |
| Specials | burst, rise |

One tick is 1/60 second. Attack frames advance with the move and pause during hitstop. An unmapped pose uses the idle animation. P2, P3 and P4 use manifest indices 1, 2 and 3. Each seat supports its own sheet dimensions, anchor, scale and animation mapping.

## Stage

Draw a 640 × 360 PNG and save it as docs/art/stage.png. Add this line to the manifest.

    window.FightTabArt.stage = "art/stage.png";

The following are the default walkable tops. Coordinates start in the top-left corner of the stage. The background fills the whole canvas, so draw the platforms into your stage artwork.

| Surface | Left X | Top Y | Width |
| --- | ---: | ---: | ---: |
| Main deck | 110 | 252 | 420 |
| Upper left | 162 | 196 | 104 |
| Upper right | 374 | 196 | 104 |
| Top center | 272 | 145 | 96 |

Turn on **Hitboxes** to overlay green platform tops, blue hurtboxes and orange active attacks on your drawings. To change how an attack reaches or where a platform catches a landing, edit the corresponding numbers in docs/js/rules.js. Sprite size and transparent margins only affect drawing.
