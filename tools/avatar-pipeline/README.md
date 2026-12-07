# Avatar pipeline

Scripts used to build Zerconda's player bodies. They run outside the game.

- `build_male.py` builds the shared male base body from MPFB (MakeHuman, CC0) with Blender's `bpy` module:
  one skinned body, morph targets for build/age/heritage/face sliders, and the game_engine skeleton renamed
  to the names used by the game's idle/walk/run/dance clips.
  Requires: `pip install bpy`, the MPFB2 extension source (github.com/makehumancommunity/mpfb2) installed as
  `bl_ext.user_default.mpfb`. Output: `male_base.glb`.
- `retarget_hands.mjs` retargets "Hands model rigged" (SomeOne34321, CC BY 4.0) onto the starter arm skeleton
  (`world-v5-upgrade/assets/starter-profile-rigged-hands-v770.glb`). Node with `@gltf-transform/*`, `three`, `sharp`.
- `build_avatar.mjs <template.glb> <male_base.glb> <out.glb> <strands.json> <sneaker.jpg>` builds the shared male GLB.
  It keeps the template's joint orientations (the clips were authored against them) and takes joint positions from
  the base rig; plants strand roots on the skin; builds the sneakers around each foot (original geometry); and
  remaps strand root indices after meshopt reorders the body's vertices.
- `make_sneaker_texture.py out.jpg` paints the sneaker texture (original, CC0).
- `dumpmask.mjs built.glb body.json` + `make_beard_mask.py body.json beard-mask.webp` make the beard-shadow/stubble
  mask in the body's UV layout (R beard area, G moustache, B goatee).
