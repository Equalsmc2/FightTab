# Drawing for FightTab

FightTab draws Maple Junction High and both fighters from integer pixel coordinates and basic shapes. Each student has a 112 × 112 yearbook portrait and a separate animated battle sprite. The yearbook, selection cards and HUD use the same portrait. Every drawing and animation is included as editable source. The art direction for this project is drawn pixels and shapes, including future contributions.

## Edit the included drawings

| File | What to edit |
| --- | --- |
| docs/art/pixels.js | Skin, hair, clothing and eye palettes for each character. Pixel drawing and lettering primitives. |
| docs/art/portraits.js | Yearbook faces, hair, jackets, accessories and features. |
| docs/art/sprites.js | Battle outfits and movement, attack, teleport, windup and hit reaction poses. The middle of a fighter's feet is (0, 0). |
| docs/art/courtyard.js | The brick gym, buses, pennants, spectators, folded note, stage and bleachers. |
| docs/js/draw.js | Time-stop clock, seal warnings, teleport trails, hit sparks, flying passes and CDs, quiz slips, recovery effects and player markers. |

Lotte uses the character ID **lotte**. Inés uses **ines**. A player's seat number and chosen character are independent. Edit a character to change her in every seat or use a seat override for a particular player port.

## Use a sprite you draw yourself

1. Draw a transparent 64 × 64 PNG facing right, with the feet centered at (32, 56).
2. Save it as docs/art/lotte.png.
3. Add the following line to the end of docs/art/manifest.js, save, and refresh. A still drawing is enough to try it in a match.

        window.FightTabArt.characters.lotte.image = "art/lotte.png";

For an animated sheet, use equal-size cells in row-major order. For example, lay four 64 × 64 cells side by side in a 256 × 64 sheet. The following setup alternates two idle drawings and two running drawings. Unmapped poses use the idle drawing.

    const student = window.FightTabArt.characters.lotte;
    student.image = "art/lotte.png";
    student.columns = 4;
    student.animations = {
      idle: { frames: [0, 1], ticks: 14, loop: true },
      run: { frames: [2, 3], ticks: 5, loop: true }
    };

| Pose | Exact keys |
| --- | --- |
| Movement and reactions | idle, run, jump, fall, dodge, hit |
| Light attacks | jab, upLight, downLight, aerial |
| Heavy attacks | smash, upSmash, sweep, spike |
| Directional specials | neutralSpecial, sideSpecial, upSpecial, downSpecial |
| Inés's Heel Drop landing | stompLand |
| Lotte's watch windup | wind |
| Inés's arrival and quick follow-up | blink, blinkJab |

An animation tick is 1/60 second. Motion and attack drawings pause appropriately during time stop and hitlag. The renderer mirrors right-facing drawings for left and keeps feet at the simulation position. A seat-specific sheet can still be assigned to window.FightTabArt.fighters[0] through [3].

## Draw your own stage

The full canvas is 640 × 360 pixels. Save your own full-scene drawing as docs/art/stage.png and add the following to the manifest.

    window.FightTabArt.stage = "art/stage.png";

Include the platforms in a replacement stage. These are their walkable top edges, measured from the top-left of the canvas.

| Surface | Left X | Top Y | Width |
| --- | ---: | ---: | ---: |
| Main deck | 110 | 252 | 420 |
| Upper left | 162 | 196 | 104 |
| Upper right | 374 | 196 | 104 |
| Top center | 272 | 145 | 96 |

Turn on **Hitboxes** to compare your drawings with the platform tops, fighter hurtboxes and active attack reach. The collision values are in docs/js/rules.js. Character-specific attacks and ability timing are in docs/js/fighters.js.
