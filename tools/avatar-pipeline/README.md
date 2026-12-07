# Avatar pipeline

Scripts used to build Zerconda's player bodies. They run outside the game.

- `build_male.py` builds the shared male base body from MPFB (MakeHuman, CC0) with Blender's `bpy` module:
  one skinned body, morph targets for build/age/heritage/face sliders, and the game_engine skeleton renamed
  to the names used by the game's idle/walk/run/dance clips.
  Requires: `pip install bpy`, the MPFB2 extension source (github.com/makehumancommunity/mpfb2) installed as
  `bl_ext.user_default.mpfb`. Output: `male_base.glb`.
- `retarget_hands.mjs` retargets "Hands model rigged" (SomeOne34321, CC BY 4.0) onto the starter arm skeleton
  (`world-v5-upgrade/assets/starter-profile-rigged-hands-v770.glb`). Node with `@gltf-transform/*`, `three`, `sharp`.
