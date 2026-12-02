# Visual Reforging candidate

Source is the supplied v1.9.21 Personal Setup project. The original attachment is the rollback build. Version 1.10.0 is a playable candidate pending the remaining art and acceptance gates in the handoff.

## Art and coordinate guide

The pixel framebuffer and new rasterizations use one texel per 0.75 world units. Bones, pose recipes, contact coordinates, background layout, flag cloth simulation and game physics retain their existing units. Convert coordinates at raster boundaries. The camera still frames the same nominal world area and HUD text is painted at device resolution. Keep edge runs aligned to native texels, especially windows that cut through cached room layers and doors that straddle room edges.

Canary uses hand-authored row cels in `docs/js/canary-art.js`, with a common neck pivot. Edit short contiguous clusters for bangs, skin, lashes and blue eyes. Keep the face at the same density as the skirt, ribbons and body. Pose-specific expressions come from the active pose. The near arm, cape collar, hair, clothes, carried items and one-tick smears keep their existing layers and animation sources. Preserve the current uniform ramps and their contrast.

Northfield uses cool gray plaster, oak and navy. Suncrest uses warmer masonry, orange and burgundy. Use thin sun-facing accents and lower contrast behind the gameplay layer. Glass carries narrow broken reflections, brass reads through the lit slide rails, and the selectable team banner colors remain visible through cloth folds. Place details on the existing architecture without implying an extra platform or new collision.

The Motion Workshop Artwork selector compares the old and new Canary at the same stage scale. Use the existing angle previews and hitbox/joint overlays when you change cels. The Motion API raw render supports a density of 1 or 2. The VFX Workshop and its isolated practice preview retain their existing workflows.
