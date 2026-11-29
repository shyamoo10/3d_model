# MIRRA — Virtual Fitting Studio

A browser-only 3D virtual try-on demo. Upload a portrait, get a parametric 3D avatar that
carries your face and colours, then swap six garments on it in real time. Rotate, zoom, and
flip on **Showcase** for the hand-off.

Everything runs on the client: no backend, no paid API, no photo uploads.

## Quick start

```bash
npm install
npm run dev
```

Open <http://localhost:3000>. The demo photo is loaded automatically, so the app is never empty
on stage.

Production build:

```bash
npm run build     # outputs dist/
npm run preview   # serves dist/ on http://localhost:4173
```

Requires a WebGL-capable browser (Chrome, Edge, Safari 16+, Firefox). Desktop recommended.

## The 60-second demo

See [demo/DEMO_SCRIPT.md](demo/DEMO_SCRIPT.md) for the spoken script, three known limitations
and the roadmap to share with stakeholders.

## What the user flow does

1. **Portrait** — drop a photo, pick one of two bundled demo portraits, or let the app load the
   demo model on boot. Supported types: JPG, PNG, WebP up to 25 MB.
2. **Avatar** — the photo is decoded into a canvas, the subject's silhouette and head are
   located, skin tone and hair colour are sampled, and a face crop is projected onto the head.
3. **Garments** — six pieces (tee, cable knit, hoodie, bomber, slip dress, jeans) in three
   colourways each. Clicking swaps instantly; colourways recolour the existing mesh.
4. **Showcase** — orbit controls with damping, zoom, front/¾/side cameras, and an auto-rotate
   showcase mode.

## Stack

| Layer | Choice |
| --- | --- |
| Build | Vite 8 |
| UI | React 19 + hand-written CSS (no UI kit) |
| 3D | three.js 0.187, @react-three/fiber 9, @react-three/drei 10 |
| Assets | none at runtime — no GLB, HDR, font or texture downloads |

All lighting is local: drei's `Environment` is built from `Lightformer` planes rather than a
remote HDR, and the fabric/knit textures are generated on a canvas.

## How it works

### Photo pipeline (`src/lib/photo.js`)

All of it is canvas work:

- **Silhouette** — the background is modelled per row from the left/right margins of the image,
  then each row keeps only its widest contiguous foreground run. This survives studio gradients,
  vignettes and stray shadows, and gives a subject bbox plus head width/centre.
- **Measurements** — shoulder width comes from head width when the silhouette is ambiguous
  (head width × 2.55 is a stable anthropometric ratio), otherwise from the silhouette at
  shoulder height. Hips and build are derived from it. Height is *assumed* (172 cm) and exposed
  as a slider because a single photo has no scale reference.
- **Colour** — skin tone is the median of skin-like pixels inside the face crop; hair colour is
  sampled from the top band and snapped to a five-swatch palette.
- **Face** — a square crop (positioned from head detection, adjustable with the Zoom/Vertical
  sliders) is feathered with an elliptical alpha mask and mapped onto a spherical cap on the
  avatar's head.

### Avatar (`src/lib/rig.js`, `src/three/Avatar.jsx`)

A rig is derived from nine measurements (height, shoulder/hip/chest widths, head scale, limb
radii, joint positions). The body is lofted from superellipse cross-sections with rounded
limbs, a neck column, hair cap and simple footwear. The face cap sits 0.7% larger than the head
sphere to avoid z-fighting.

### Garments (`src/lib/garmentGeometry.js`, `src/three/Garments.jsx`)

Every garment is generated from the *same* torso/leg profile as the body, offset outward by a
fabric allowance. That is why nothing needs manual fitting: sleeves are authored in the arm's
local space, jeans legs in the leg's local space, and collars/trims are ring bands around
measured radii. Changing the height or shoulder width regenerates body and garments together.

Nine-ish anchors per garment: shoulder joints, collar, waist, hips, hem, both wrists and both
ankles. No skinning weights, no cloth simulation.

## What is real vs. simulated

**Real**

- Local image decode, silhouette detection, head detection, skin/hair colour estimation.
- Face crop projection with adjustable framing.
- Procedural body geometry and garment geometry, rebuilt from the measured rig.
- Instant garment swapping and colourway recolouring.
- Orbit/zoom camera, auto-rotate showcase mode, contact shadows, PBR studio lighting.
- Privacy: the photo is never sent anywhere; no network request contains it.

**Simulated / approximated**

- **3D reconstruction.** There is no image-to-3D model. The "avatar" is a manufactured mannequin
  with your face projected on it and your measured proportions; it is not a scan of your body.
- **Height** is assumed, not measured. Shoulder/hip widths are heuristics (±3–4 cm), hips are
  derived from shoulders, and clothing hides most of the torso silhouette anyway.
- **Fit** is a parametric offset, not a simulation: no drape, folds, thickness, tension or
  collision resolution. Garments are shells, sleeves are open tubes with trim bands.
- **Face projection** is a texture on a spherical cap. Extreme angles, glasses, hats or a
  profile shot will look wrong. Hair is a pair of simple caps in an estimated colour, not a
  reconstructed hairstyle.
- **Garments are stylised**, not retail products: no real SKUs, sizes, fabric scans or brand
  assets.
- Avatar processing includes short deliberate pauses (~0.8 s total) so the stages are legible
  during a presentation. The analysis itself takes tens of milliseconds.

## Photos stay local

- Files are read with `createImageBitmap`/`Image` from a blob URL; no `fetch`/`POST` ever carries
  the photo.
- The only network request for imagery is the bundled demo portrait from the app's own origin.
- Nothing is written to `localStorage`, IndexedDB or cookies. A reload clears everything.
- To prove it: load the demo, turn off the network, then upload a photo — the pipeline still
  runs.

## Project structure

```
src/
  App.jsx                    app state, photo pipeline orchestration, demo boot
  styles.css                 design system + responsive layout
  lib/
    photo.js                 canvas photo analysis, face texture, demo loading
    rig.js                   measurements -> skeleton, torso/leg profiles
    geometry.js              superellipse loft + limb sections
    garmentGeometry.js       garment shells, sleeves, cuffs, collars
    catalog.js               six garments, colourways, hair palette
    textures.js              procedural fabric/knit bump maps, colour helpers
  three/
    StudioScene.jsx          canvas, lighting, pedestal, camera presets, orbit
    Avatar.jsx               body, head, face cap, hair, shoes
    Garments.jsx             six parametric garment components
  components/                sidebar, catalog, stage overlays, icons, error boundary
public/samples/              two AI-generated demo portraits
```

## Assets and credits

- [three.js](https://threejs.org) — MIT
- [@react-three/fiber](https://github.com/pmndrs/react-three-fiber) — MIT
- [@react-three/drei](https://github.com/pmndrs/drei) — MIT
- [React](https://react.dev) — MIT, [Vite](https://vite.dev) — MIT
- **No external 3D assets are used.** All garments and the body are generated in code, so there
  are no GLB licences to honour and no download failures on stage.
- Demo portraits were generated specifically for this demo and live in `public/samples/`.
- Typefaces are the system UI and system serif stacks; nothing is fetched.

## Known limitations

1. **Fit is parametric, not physical.** Garments are generated around the rig; there is no cloth
   simulation, so nothing drapes, wrinkles or reacts to movement, and sleeves/hem areas can
   interpenetrate at extreme proportions.
2. **The avatar is an approximation.** A face projection plus heuristic proportions is not a 3D
   reconstruction; profile photos, heavy occlusion, busy backgrounds and unusual poses degrade
   the estimate, and height is assumed.
3. **Catalogue is a demo set.** Six stylised garments with three colourways, no real sizing,
   fabric textures or brand data.

## Roadmap

- **Real fit** — in-browser pose/landmark estimation (e.g. MediaPipe Pose, free and on-device)
  for joint positions, then a learned body-shape model for a true 3D body; per-brand size charts.
- **Cloth** — XPBD cloth on capsules for drape and wrinkles, or baked garment animation; fabric
  normal/roughness scans; garment thickness and layered outfits.
- **Catalogue** — skinned GLB garments authored by designers, real SKUs, size recommendation
  from measurements, saved looks and shareable look cards.
- **Optional image-to-3D** — behind the same `Appearance` interface: feed a multiview or
  diffusion-based reconstruction to replace the mannequin while keeping the garment system.

## Troubleshooting

- **Black stage** — hardware acceleration/WebGL is off, or the GPU is blocklisted. The app shows
  a fallback panel instead of crashing.
- **Face looks offset** — nudge the *Face framing* zoom/vertical sliders; they re-project live.
- **Proportions look off** — set *Photo type* explicitly and adjust *Height*. The app estimates
  from the silhouette, and unusual background/foreground contrast can fool it.
- **Empty stage on first load** — the bundled demo portrait is missing from `public/samples/`.
  Drop one in, or just upload a photo; both demo buttons then work with that file present.
