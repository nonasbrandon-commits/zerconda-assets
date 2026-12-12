# Asset attribution

`zerconda-male-v2.glb` (and the older `zerconda-male-v1.glb`) is built from the MakeHuman base body and MPFB rig (MakeHuman community, CC0), with the Arms 01 targets by Mindfront (CC0) and strand beards, moustaches and eyebrows from the MPFB hair editor (CC0). `avatar-skins/` holds MakeHuman community skins (Skins 02 pack, all CC0) by Mindfront, MargaretToigo, OnlyTheGhosts and jartur69. https://static.makehumancommunity.org/assets/assetpacks.html

`starter-profile-rigged-hands-v770.glb` adapts **Hands model rigged** by SomeOne34321. The arms were split, retargeted onto the Zerconda starter arm and finger joints and rescaled for the profile characters. [Original model](https://sketchfab.com/3d-models/hands-model-rigged-cbefd9fe847541dd8192e3281adf1bce) · [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/)

`starter-profile-anatomy-arms.glb` adapts **Anatomy – Male Arm** by 3dmaven. The arm was fitted and rigged for Zerconda. [Original model](https://sketchfab.com/3d-models/anatomy-male-arm-af9a4101fa2c483cab363cf0a629762f) · [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/)

`zerconda-male-v2.glb` includes a crew-neck T-shirt adapted from **T-SHIRT 3D Model Free** by Mohammad Rajabloo. It was simplified, fitted to the shared body and rigged for Zerconda. [Original model](https://sketchfab.com/3d-models/t-shirt-3d-model-free-408000a9975a4c34866b42dfaca4fa75) · [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). Its sneakers and their texture are original to Zerconda (CC0).

The shared avatars' eyebrows are Mindfront's **Eyebrows 01** pack (MakeHuman community asset packs, CC0), fitted to the base body with MPFB. [Asset packs](https://static.makehumancommunity.org/assets/assetpacks/index.html) · CC0.

The shared avatars' haircuts (short01, short04, afro01 and the fade cuts made from them) are MakeHuman system hair (CC0), fitted to the base body with MPFB.

`needle-orange-visitor-rigged-v1.glb` adapts **Orange Crop Top And White Denim Skirt** by restore50. The scan was given a skeleton, its raised arm was replaced with a mirror of the lowered one, and it was animated with the walk cycle already used by the Needle plaid walker (tools/orange-visitor/rig_orange.py). [Original model](https://sketchfab.com/3d-models/orange-crop-top-and-white-denim-skirt-3d63cba7edc942f2aa27836f6c0d6047) · [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/)

`zerconda-female-v1.glb` is built from the MakeHuman base body (female settings) and MPFB rig (MakeHuman community, CC0), with the same T-shirt, jeans, shorts and sneakers as the men's file. `avatar-skins/female-*.webp` are MakeHuman community skins (CC0). Its MakeHuman community hair, skirts and shoes were fitted with MPFB and rigged for Zerconda:

- CC0: toigo blunt bob with bangs and curled-under bob (MargaretToigo), hair bun (rehmanpolanski), elvs French braid variation, toigo long full skirt and ballet flats.
- CC BY 4.0 by elvs: inverted curly bob, Katherine hair, Daisy hair, Adrienne hair, braided rows, Micky afro. https://creativecommons.org/licenses/by/4.0/
- The denim mini skirt and the pencil skirt are original (generated around the body by tools/add_mini_skirt.mjs with procedural fabric textures). The slim jeans are cut from the body (tools/add_jeans.mjs) and reuse the MakeHuman jeans texture (CC0).
- Tank top ("Tank Top for Female 2") by DaaGHrii (https://sketchfab.com/DaaGHrii), CC BY 4.0, https://sketchfab.com/3d-models/tank-top-for-female-2-a6683c6ec6b545a693085c5802b93e85. Simplified, refitted to the body and recoloured to a tintable grey (tools/add_tank_top.mjs).

Asset packs: https://static.makehumancommunity.org/assets/assetpacks.html. The long skirt's printed texture is replaced with a plain colour in game.

The women's "Long Natural" hair adapts **Long reddish hair for game** by CarlosTorresVFX: fitted to the women's head, rigged and greyed so the game can tint it (tools/avatar-pipeline/add_hair_carlos.mjs). [Original model](https://sketchfab.com/3d-models/long-reddish-hair-for-game-0664c544ecd149d48067e3c54a90a638) · [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). The "Wavy Bob" is elvs' wavy bob (MakeHuman community, CC BY 4.0).

The women's leggings are cut from the shared body itself (original, CC0), modelled on **Upward Gaze in Gray Activewear** by restore50 ([source](https://sketchfab.com/3d-models/upward-gaze-in-gray-activewear-343a01169fe64e78a12045118310f938), CC BY 4.0), and the slim jeans fit follows **Gray Knit Sweater With Blue Jeans** by restore50 ([source](https://sketchfab.com/3d-models/gray-knit-sweater-with-blue-jeans-3ec86460b1d24b3690e819c4fce8d700), CC BY 4.0). Both were used as visual references only.

- Men's hair surfaces (`curl-*-v1.webp`, `hair-combed|messy|stubble-*-v1.webp`): original, procedurally baked for Zerconda (tools/avatar-pipeline/curl_maps.py, hair_strand_maps.py), CC0.

## Barber pole (barber-pole-v1.glb)
"Barbers Pole" by Vinny Passmore (https://sketchfab.com/HPrendering), https://sketchfab.com/3d-models/barbers-pole-e5eb506d8d5c4cd5a775028a4a3e1d58 — licensed CC-BY-4.0 (http://creativecommons.org/licenses/by/4.0/). Textures converted to WebP and mesh compressed with meshopt.

## Orientation film (zerconda-orientation-v5.mp4) and Jackie's voice line
Presented by the same woman as the museum history film: her voice was cloned from that film's soundtrack with F5-TTS (fal.ai) and her talking was animated from a still of that film with InfiniTalk (fal.ai). The background pictures are Zerconda's own in-game views, enhanced with FLUX image-to-image (fal.ai). Jackie's greeting uses the Kokoro text-to-speech model (fal.ai); her "sit back, relax" and "time to explore Zerconda" lines are F5-TTS (fal.ai) cloned from that greeting.

## Museum table and chairs (table-and-chairs-v1.glb)
"Table and Chairs" by KodaWowo (https://sketchfab.com/3d-models/table-and-chairs-7a7b79c097bb4d5fbbe338d02ff352c7), licensed under CC BY 4.0 (https://creativecommons.org/licenses/by/4.0/). Supplied by the owner; textures resized and compressed.

## The Virus exhibit (virus-bear-3d-v2.glb, virus-plaque-v1.webp)
3D bear made with Hunyuan3D (fal.ai) from the owner's reference sheet, with its fur texture painted from the sheet's own views; the plaque artwork is taken from the same sheet. The glass case, brass base and crown are built in the game.

## Services reception clerk (receptionist-yes-*-v1.mp3, desk-phone-ring-v1.mp3)
The clerk is the owner's curly-updo business woman (curly-updo-business-walk-v314.glb), posed in the game to hold a desk-phone handset. Her lines are ElevenLabs voices (via fal.ai); the desk-phone ring is synthesized for Zerconda.

## Z View history display (zview-history-panel-v1.webp)
Layout follows the owner's reference; the large tower photo is an in-game Zerconda picture, and the three small photos were made with FLUX (fal.ai).

- infected-pet-3d-v1.glb / infected-pet-plaque-v1.webp — "The Infected Pet" museum exhibit, generated from the owner's supplied reference sheet with Hunyuan3D v2 (fal.ai) and texture-baked from the sheet's views; plaque lettered from the owner's sheet.
- museum-greeter-v516.glb — the owner-supplied museum greeter scan, texture atlas re-packed with padding (xatlas) and bright seam specks removed to stop sparkle.

## Umbrella bushes (umbrella-bushes-v1.glb)
The owner's supplied "realistic bush/tree collection (dwarf umbrella)" model, slimmed for the game (textures 1024 px WebP, meshes simplified, meshopt). Used for the four bushes along the mulch strip at My home 3.

## Z Bike Shop (zbike-*.webp)
The sign, both storefront murals, the neon bike, the three side paintings and the gear wall are cropped from the owner's Z Bike Shop reference sheet and mockup, then upscaled with Real-ESRGAN (fal.ai). The building, bikes, counter, shelving and landscaping are built in the game; stone and walnut are Poly Haven (CC0); shrubs and planters reuse the game's existing models.

## Hedge (owner-hedge-v1.glb)
The owner's supplied hedge model (textures converted to WebP, meshopt). Used for the hedge row at My home 3.
