# Zerconda v531

Reduce mobile startup texture memory before the town is built. Canvas textures are capped to a 512-pixel longest edge when marked for upload, retaining aspect ratio and transparency. The original authoring canvas is held weakly, allowing static originals to be collected. Live canvas redraws refresh the smaller texture, preserving updates. Desktop canvases are unchanged.

Mobile startup diagnostics include resized texture counts. The focused regression checks dimensions, aspect ratio, pixel colors, dynamic redraws, texture versions, and desktop behavior. A full packed mobile startup and walking check is included. Desktop-emulated mobile checks do not establish compatibility on every physical iPhone; the reported Safari device needs a retest.
