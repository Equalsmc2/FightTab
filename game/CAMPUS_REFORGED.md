# FightTab 1.1.0 — Campus Reforged

Environmental art overhaul of all 17 campus areas. The whole playable environment is now hand-authored
2D pixel art drawn at a fixed internal resolution and scaled with nearest-neighbour, built to sit next to
Canary's existing pixel sprite. Combat, map geometry, multiplayer and audio are untouched.

No generated images and no copied game assets: every tile, sprite and sign is drawn by code
(`docs/js/pixkit.js`, `docs/js/pixcampus.js`) with hand-picked palettes, one rectangle at a time.

## How it renders

| | |
| --- | --- |
| Art pixel | 1.5 world units, identical to the Canary YOMI sprite pixel (`char-yomi.js`, px = 1.5) |
| Internal framebuffer | 540 world units of view height → 360 art lines (640 × 360 at 16:9) |
| Upscale | Nearest-neighbour. Integer scales (2× at 720p, 3× at 1080p) are exact; other window sizes use the usual "sharp bilinear" trick (nearest to the largest integer multiple, then one smooth step) so pixels never shimmer |
| Camera | Snapped to whole art pixels, so tiles never swim |
| Text overlay | Name tags, pings, damage pops and debug boxes are drawn crisp on top, at screen resolution |
| Rooms | Each room is painted once into a cached, world-aligned canvas the size of the room. Window panes are cut transparent so the real parallax sky shows through them |
| Parallax | Sky bands + sun + clouds (0.08), far town with the MAPLE JCT water tower and church steeple (0.2), near houses and trees (0.4), then the campus layer |
| Dynamic gameplay art | Doors (closed / open / swinging / broken), breakable windows/skylights/floors (intact, cracked, broken), ladders, the lift, call switches, spills, banners and every physical prop are drawn each frame as outlined pixel sprites |
| Fallback | `FT.Game.settings.envStyle = "vector"` restores the 1.0.17 vector campus (kept for comparison and low-end checks) |

### Readability rules
- **Everything you can touch has a dark ink outline** (props, doors, ladders, breakables, switches, the lift, banners). Background decoration never does.
- Decoration is drawn into the room bakes only. It has no collision, no sprite outline and no gameplay registration; none of it looks like a door, ladder, breakable or lasso anchor.
- Real platforms (bleachers, stairs, balconies, shelves, counters, benches, tanks, trees, cars, shelters, billboards) are painted as recognisable furniture with a lit top edge exactly on the collision line.
- Lasso anchors are painted as real fixtures (lights, chandeliers, pipes, rails, crane hooks) with a small brass ring at the anchor point.
- One consistent straight-on elevation view for the whole campus; floors show a 12-pixel material band (maple, terrazzo, carpet, vinyl tile, concrete, shop floor).

## Two schools, one map

Identical competitive geometry (verified by hash, see Tests). Different personalities:

| | Northfield Academy (Owls) | Suncrest High (Wildcats) |
| --- | --- | --- |
| Era / build | 1920s brick collegiate | 1970s/2000s stucco and glass |
| Facade | Red brick, limestone base and string courses, dentil cornice, arched windows with keystones, ivy, "NORTHFIELD ACADEMY · FOUNDED 1923" plaque | Warm stucco panels, orange band and fins, burgundy base, curtain-wall glazing with sunshades, "SUNCREST HIGH SCHOOL" sign |
| Interiors | Plaster over oak wainscot, crown moulding, pilasters, exposed wood beams, double-hung arched wood windows | Painted cinder block with supergraphic stripes, steel joists, ducts, LED strips, orange columns, aluminium windows |
| Palette | Navy, oak, brick, gold | Orange, burgundy, sand, teal |
| Crest | Owl | Wildcat sunburst |

## Area by area

| # | Area | Highlights |
| --- | --- | --- |
| 0 | Northfield Gym | Brick upper wall, painted block wainscot, wall pads, NORTHFIELD OWLS wall graphic + crest, championship banners, open stepped bleachers with see-through understructure, maple court lines, mat rack and backboard on the hoop ledge |
| 1 | Main Hall | Wood windows, navy lockers, corkboard with flyers, drinking fountain, honour roll, GO OWLS banner, vending machine, exit signs |
| 2 | Library | Tall arched window, full bookcases, reading table with banker's lamps, card catalogue, loft shelf |
| 3 | Northfield Stairs | Steps with stringers and handrails, sprinkler main, conduit, extinguisher cabinets, level numerals, WALK · KEEP RIGHT notice |
| 4 | Classroom | Whiteboard with notes, sticky notes, pull-down map (1877), flag, student desks, windows |
| 5 | Robotics Lab | Gantry rail with real crane hooks, pegboard tools, parts bins, trophies, OWLBOTICS banner, SWERVE V3 whiteboard, cable tray, eyewash station, robot on the bench |
| 6 | Northfield Roof | Brick back parapet, tar deck, HVAC units, vents, drains, water tank, rooftop sign frame, antennas, town skyline |
| 7 | Courtyard | Lawn, brick path, crest monument "EST. 1923", lacrosse goal, hedges, tree canopy platform, bench |
| 8 | Maple Street | Houses with siding, porches, fences and lawns across the road, crosswalk, sidewalk, utility poles and wires, hydrant, mailbox, school direction signs, parked car, bus shelter, FALL FESTIVAL billboard, signal |
| 9 | Suncrest Court | Plaza paving, shade sail, Wildcat sign, planters, trees |
| 10 | Suncrest Roof | Stucco parapet with orange coping, solar panels, satellite dish, tennis balls, SUNCREST sign frame, tank |
| 11 | Band Room | Acoustic panels, risers, instrument lockers, chairs, WINTER CONCERT poster, music staff board |
| 12 | Cafeteria | Serving line, menu board (TACO TUESDAY), windows, banner, lift shaft frame |
| 13 | Suncrest Stairs | Steel stairs, big orange level numerals, signage, fire equipment |
| 14 | Arts | Framed student work, display case, flat files, kiln, loft shelf |
| 15 | Commons | Full-height glass wall onto the parallax town, mural, orange lockers, planters, trophy case |
| 16 | Suncrest Gym | Block wall, WILDCATS wall graphic + sunburst crest, banners, scoreboard, bleachers, court lines |

## Files changed

Art (new): `docs/js/pixkit.js` (pixel toolkit: palettes, 3×5 font, pen, material painters),
`docs/js/pixcampus.js` (all campus painters and sprites).

Outside the new art modules:
- `docs/js/render.js` — new `framePixel` pipeline (low-res buffer, snapped camera, parallax, bakes, upscale, crisp overlay); pixel versions of shadows, carried props, dust and debris chips. The 1.0.17 vector path is kept as `frameVector`. Combat effects, fighter drawing and HUD calls are the same code.
- `docs/index.html` — loads the two new scripts; every cache key bumped to `v=1.1.0`.
- `docs/js/util.js` — `FT.edition = "fighttab-1.1.0-campus"`, `FT.version = "1.1.0"` (online rooms only match the same build).
- `tools/upload.ps1`, new `UPLOAD_FIGHTTAB_1.1.0.bat` — 1.1.0 commit message; supplied sound samples are left out of a public upload unless the owner types `INCLUDE-AUDIO`.
- Tests and capture scripts (below), docs.

Not modified: `fighter.js`, `moves.js`, `sim.js`, `char-yomi.js`, `audio.js`, `sample-bank.js`, `net.js`, `relay.js`, `input.js`, `config.js`, `campus.js`, `bot.js`, `main.js`, `hud.js`, `ui.js`. No Firebase rules or configuration change.

## Known limitations
- Hit sparks, smears, LED trails and time-stop effects are still drawn with the 1.0.17 vector code, now inside the low-res buffer (so they are pixel-snapped but not hand-clustered). Dust and debris chips are proper art pixels.
- No foreground framing layer (pillars/foliage in front of fighters) — skipped deliberately so nothing can hide a fighter.
- Some upper walls (Northfield stairwell, Band room) are calmer than the rest.
- Trombone and LED props still use their vector sprites (Canary's kit, left as is).
- No in-menu switch for the vector fallback; set `envStyle` from the console.
- PowerShell is not available in the build environment, so the uploader change was reviewed but not executed (as instructed, it was never run).
- Supplied commercial sound samples: included in the private ZIP only; not in git; redistribution rights unverified.
- Performance: render cost per frame rose from ~1 ms to ~3 ms (see `TEST_RESULTS.md`); 60 fps held in all measured configurations in headless Chromium. Real-GPU and Windows numbers not measured.
