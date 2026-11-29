# MIRRA — 1-minute demo script

**Before you start:** run `npm install && npm run dev`, open <http://localhost:3000>, and wait
for the demo model to finish loading (~1 s). Leave the tab at a desktop width. Have a selfie
handy if you want the upload moment; the bundled demo photos are in `public/samples/`.

---

## The script (60 seconds)

| Time | Say | Do |
| --- | --- | --- |
| 0:00 | "This is MIRRA — a virtual fitting room that runs entirely in the browser." | Land on the loaded demo model. |
| 0:05 | "No app, no server, no sign-up. The photo I choose is processed on this laptop and never uploaded." | Point at the "On-device" pill and the privacy note under the portrait panel. |
| 0:12 | "From this one photo we estimate skin tone, hair colour, shoulder width and build, then build this mannequin around those measurements and project the face." | Hover the *Fitted from photo* card: skin chip, 42 cm shoulders, face crop. |
| 0:22 | "The face crop is adjustable, so a forehead-heavy or tight crop is a two-second fix." | Drag *Face framing → Zoom* slightly, then Reset. |
| 0:30 | "Here's the collection — six pieces." | Click **Studio Hoodie**. |
| 0:34 | "Instant swap. Everything is generated around the same body rig, so it fits without a fitting step." | Click **Bias Slip Dress**, then **Bomber Jacket**. |
| 0:40 | "Colourways are live too." | Pick a different colour on the jacket. |
| 0:44 | "And it's a real 3D model — rotate, zoom, or let it present itself." | Drag to ¾ view, scroll in, click **Showcase**. |
| 0:52 | "If I upload a different photo, it rebuilds in about a second, and it detects whether it's a selfie or a full body." | Press **Selfie demo** (or upload a photo). |
| 0:58 | "Real: local photo analysis, procedural fit, instant swapping. Simulated: the body shape and cloth behaviour. That's the next phase." | Leave it on Showcase, ¾ view. |

**Closing line:** "It's a working prototype of the try-on experience, with the styling and
privacy story already in place."

---

## Three known limitations (say these plainly)

1. **Fit is parametric, not physical.** Garments are generated around the avatar's rig. There is
   no cloth simulation, so no drape, wrinkles or fabric tension — and unusual proportions can
   cause small intersections.
2. **The avatar is an approximation.** We project the face onto a mannequin and infer
   proportions from the silhouette; it is not a 3D reconstruction of the person. Height is
   assumed (172 cm by default), profile photos and busy backgrounds reduce accuracy.
3. **The catalogue is a demo set.** Six stylised pieces with three colourways each, no real
   sizes, fabric scans or brand SKUs.

## Next steps (roadmap)

- **Real fit:** on-device pose estimation for true joint positions + a learned body-shape model,
  then per-brand size charts and a size recommendation from the measured body.
- **Cloth physics:** XPBD cloth on collision capsules for drape and wrinkles, or baked garment
  animation; fabric normal maps and garment thickness for layering.
- **Catalogue:** designer-authored skinned GLB garments, PBR fabric scans, saved looks and
  shareable look cards, then an optional image-to-3D path behind the same avatar interface.

## Stage-safety checklist

- [ ] Dev server running, demo model finished loading.
- [ ] Browser zoom at 100%, window wider than 1180 px for the three-panel layout.
- [ ] Do not resize the window mid-demo; the layout is responsive but reflows.
- [ ] If anything looks wrong: **Demo model** reloads the bundled look; **Reload** recovers a
      WebGL context loss.
- [ ] No network needed after load; safe to run on airplane mode to prove the privacy point.
