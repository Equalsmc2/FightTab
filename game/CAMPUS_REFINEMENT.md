# FightTab 1.5.2 — Campus Refinement

These are environment art changes on top of 1.5.1. Gameplay, characters, animation, multiplayer and the map are unchanged.
All collision lines, rooms, routes and the navigation graph are identical to 1.5.1, so the geometry-signature and
simulation-fingerprint tests still pass.

## Staircases (all six flights rebuilt)
- **One reusable stair renderer** (`stairFlight` and `STAIR_STYLES` in `docs/js/pixcampus.js`). Every tread is centred on the
  real walking line, so feet always land on a tread (riser height is 5–6 art px). Each flight has risers, a solid stringer,
  a guard rail with newel posts at both ends, and a structure that holds it up.
- **Northfield stairwell:** oak treads with navy nosing and cream risers. A closed under-stair wall with oak wainscot panels,
  an oak handrail and white balusters.
- **Suncrest stairwell:** concrete treads with yellow safety nosing. A painted-block under-stair wall, an orange steel rail
  and a wire-mesh guard.
- **Owl Courtyard fire stair:** a brick-and-limestone stair base pierced by an arcade, with an iron railing. It now reads as part of
  the brick building instead of a ladder hanging in the sky.
- **Sun Court fire stair:** a steel stair with heavy orange stringers on footed steel columns, horizontal ties and a mesh guard.
- **Fire-escape decks and stairwell walkways:** real deck fascias, guard rails, and columns down to concrete footings.
  The fire decks also have knee braces.
- **Gym bleachers (both gyms):** sixteen seat rows (plank seats with footboards and school-colour accents) on a steel post frame
  with horizontal girts and no long diagonals. An aisle stair of half-height steps sits on the walking line with an aisle handrail.

## Flooring and ground
- **Each room has its own floor band:**
  - gyms: maple
  - Northfield hall: terrazzo with navy inlay
  - Commons: two-row VCT with orange and burgundy accent tiles
  - stair landings: terrazzo with brass strips (Northfield) or concrete with a yellow safety edge (Suncrest)
  - Northfield classroom: vinyl in two tile rows
  - cafeteria: orange and cream tile in two rows
  - library: carpet
  - Arts: sealed concrete with paint drips
  - Band Room: oak stage boards
  - Robotics: shop floor
- **Baseboards:** oak (Northfield) or a vinyl cove base (Suncrest) seat the walls on the floor.
- **The generic dark ground strip is gone.** Each ground-floor room now has its own section: interior floor slab and
  foundation, courtyard lawn edge over soil, Maple Street curb and sidewalk base, Sun Court plaza pavers.

## Requested but not shipped
- **Zig-zag (switchback) outdoor stairs.** I built them and tested them in the simulation. From a flat landing,
  the existing engine never moves a fighter onto a rising flight, so the upper flight couldn't be climbed. Fixing that means
  changing how the core movement code (`sim.js`) picks a walking surface, which this release was not allowed to change. I reverted
  to the single flights with the new structural art. It is the first item for a follow-up.

## Tests (actually run)
- `node --test tests/*.test.*` passes 197/197: the 193 from 1.5.1 plus 4 new tests in `tests/stairs.test.cjs`:
  - all six flights climbable without falling through
  - interior stairs: stop, reverse, jump and land, keeping momentum
  - carrying a trash can up a flight without snagging
  - riser height and tread centring

  The geometry-signature and simulation-fingerprint tests confirm the map and gameplay are unchanged.
- Chromium tour of all 17 rooms in the real game (`screenshots/campus152/before`, `after` and the contact sheets) found no page errors.
  I inspected the stairs, floors and ground sections visually and fixed the defects found (the piano-key under-stair panels, the plain
  Suncrest under-stair wall, the solid brick wedge, the long diagonal braces, the grey ground band and the noisy tile dither).

## Known limitations / not verified
- Not verified on stairs: flag carrying (only a carried object was tested), fighting, bot navigation over the new art, and
  descending gym bleachers. Collision is unchanged from 1.5.1, so their behaviour should be too.
- The fire stairs keep their original footprint (see zig-zag above).
- Not run this release: performance measurement, a LAN test, and a human visual review at several camera positions. No Windows
  run, the uploader was never executed, and nothing was deployed.


## v1.5.4 — Architectural Reforging
- Four indoor/exterior return staircases use shorter opposing flights, supported landings and continuous pixel-art stair silhouettes. Both gyms have seating-bank and aisle artwork. Stair geometry, stair anchors, navigation waypoints and localized support selection changed; room bounds, door connections and non-stair geometry remain intact. Hold W while moving onto an ascending flight, S while moving onto a descending flight, and reverse horizontal direction at the landing.
- Owl Courtyard, Maple Street and Sun Court regain individual camera framing, with a blended transition near each join. Ground artwork still matches at both street seams.
- Elevator wall buttons now request the floor they are on, F works for calling/riding when no item is selected, G is the dedicated lift input. Boarding at the bottom attaches bodies to the moving lift rather than static ground. Rider requests the opposite floor; active travel is not reversed by repeated input. F keeps item pickup priority.
- 205/205 automated tests passed, including four switchbacks in both directions, both gym aisles, carrying a prop and a flag, bot traversal, camera blend at three viewport widths and elevator calls/rides. Chromium rendered 45 environment views (all 17 rooms, doorways, joins and six stair structures) without page errors. Both sidewalk/subsoil samples matched across joins. Chromium keyboard F/G call and round-trip tests passed on both lifts using in-memory local game HTML.
- No image generation. Existing weighted movement values, combat, character art/animations, audio and Firebase configuration retained. Geometry changes require all clients to update. Live online multiplayer, Windows uploader execution, extended human playtesting and every possible traversal interaction were not tested. No deployment.
