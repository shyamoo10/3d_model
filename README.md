# MIRRA — Virtual Fitting Room

A photo-based virtual try-on experience. Upload one photo, then fit any piece from the
collection onto it — the result is a new photorealistic image of you wearing that garment, not a
3D mannequin and not a pre-rendered lookbook.

- **Front end:** React 19 + TypeScript + Vite (no UI kit, no 3D engine).
- **Back end:** a small Express + TypeScript API that owns the AI provider credentials.
- **Try-on engine:** pluggable — the free keyless Kolors engine by default, or FASHN Try-On v1.6 /
  Google Gemini image editing if you add a paid key.

---

## Quick start

```bash
npm install
cp .env.example .env          # optional: the free engine needs no key
npm run dev                   # API on :8787, client on :3000
```

Open <http://localhost:3000>.

Production:

```bash
npm run build                 # typecheck + client build into dist/
npm start                     # Express serves the API and dist/ on :8787
```

Other scripts:

| Script              | What it does                                          |
| ------------------- | ----------------------------------------------------- |
| `npm run dev`       | API (tsx watch) + Vite dev server together            |
| `npm run typecheck` | `tsc --noEmit` over client and server                 |
| `npm run build`     | typecheck, then `vite build`                          |
| `npm start`         | serve API + built client from one process             |
| `npm run package`   | build the clean shareable ZIP (`scripts/package.sh`)  |

Requires Node 20.19+.

---

## Try-on provider setup

The key never reaches the browser: the client posts to `/api/tryon`, and only the server talks to
the provider. With no configuration at all the app uses the free engine below, so it works out of
the box.

### Kolors — free, default, no account

```env
TRYON_PROVIDER=kolors
```

Your server uploads the two photos to the public
[Kwai-Kolors Virtual Try-On Space](https://huggingface.co/spaces/Kwai-Kolors/Kolors-Virtual-Try-On)
on Hugging Face, which runs the model on its own GPU and returns the rendered image. No key, no
account, no card. It is a shared community endpoint: requests queue behind other people and it
can answer “busy”, so a render takes 30–120 s and occasionally needs a retry. Override the endpoint
with `KOLORS_SPACE_URL` if you run your own copy of the Space.

### FASHN (paid, fastest and most faithful)

1. Create an account at <https://fashn.ai> and open the **Developer API** dashboard.
2. Copy the API key into `.env`:

   ```env
   FASHN_API_KEY=your_key_here
   FASHN_MODEL=tryon-v1.6      # or tryon-max for higher fidelity
   FASHN_MODE=balanced         # performance | balanced | quality
   ```

`tryon-v1.6` is the stable, low-latency model and covers tops, bottoms and one-pieces — which is
exactly the catalogue here. `tryon-max` is the newer preview model with higher resolution; the
adapter already handles its different input field (`product_image`).

### Gemini (paid alternative)

```env
GEMINI_API_KEY=your_key_here
GEMINI_MODEL=gemini-2.5-flash-image
```

Gemini is a general image model rather than a dedicated try-on model, so the fit is instructed in
the prompt. Google does not offer image generation on its free tier — this path needs billing
enabled on the key.

### If the engine is unreachable

The app still runs, and says so: the collection, upload, comparison and layout all work while the
stage shows a notice with the reason and a retry. Nothing is faked or silently mocked.

| Variable            | Default                  | Purpose                                                   |
| ------------------- | ------------------------ | --------------------------------------------------------- |
| `TRYON_PROVIDER`    | auto                     | `kolors`, `fashn` or `gemini`; keys win, else the free one |
| `KOLORS_SPACE_URL`  | Kwai-Kolors Space        | free engine endpoint                                      |
| `FASHN_API_KEY`     | —                        | FASHN key (server only)                                   |
| `FASHN_MODEL`       | `tryon-v1.6`             | `tryon-v1.6` or `tryon-max`                               |
| `FASHN_MODE`        | `balanced`               | speed/quality trade-off                                   |
| `GEMINI_API_KEY`    | —                        | Gemini key (server only)                                  |
| `GEMINI_MODEL`      | `gemini-2.5-flash-image` | Gemini image model                                        |
| `PORT`              | `8787`                   | API port                                                  |
| `TRYON_TIMEOUT_MS`  | `240000` free / `120000` | provider timeout                                          |
| `MAX_PHOTO_MB`      | `12`                     | largest accepted photo after downscaling                  |

---

## How a fitting works

1. **Pick or upload a photo.** Files are validated (JPEG/PNG/WebP, ≤20 MB), decoded in the
   browser, capped at 1400 px on the long edge and flattened to JPEG. That prepared image is what
   gets sent — nothing else.
2. **Choose a garment.** The card grid is the catalogue; the id is all that goes to the server.
3. **Server-side fitting.** The API resolves the id against its own catalogue (a request can never
   point the model at an arbitrary file or URL), reads the product image, and calls the provider.
4. **Result.** The provider's image is held in server memory for 30 minutes and served from
   `/api/results/:id`, so the browser can compare, cache and download it without megabytes of
   base64 in JSON.
5. **Switch pieces.** Renders are cached per garment for the current photo: clicking a piece you
   already fitted is instant and costs nothing. **Remove piece** returns to the original photo;
   changing the photo clears the cache.

---

## Project structure

```
src/
  App.tsx                       shell: top bar, stage, rail, footer
  features/tryon/
    api/client.ts               typed fetch wrapper for /api
    catalog.ts                  the six pieces + sample portraits
    types.ts                    domain types
    hooks/useTryOnStudio.ts     state machine: photo, selection, renders, errors
    components/
      TryOnStage.tsx            empty / photo / fitting / result states
      CompareSlider.tsx         draggable before-after comparison
      PhotoPanel.tsx            upload, drag & drop, samples, change/remove
      GarmentRail.tsx           collection grid and clearing
  lib/image.ts                  validation, downscaling, download
  styles/app.css                design tokens + responsive layout
server/
  index.ts                      Express app, validation, static serving
  config.ts                     env parsing + provider auto-detection
  tryon/
    types.ts                    provider contract
    gradio.ts                   upload / queued call / SSE result client
    kolors.ts                   free keyless Kolors adapter (default)
    fashn.ts                    FASHN /v1/run + polling adapter
    gemini.ts                   Gemini generateContent adapter
    catalog.ts                  server-side garment catalogue + file read
    results.ts                  bounded in-memory render store
    index.ts                    provider factory
public/
  garments/                     six product shots (ghost mannequin)
  samples/                      two demo portraits
```

Adding a piece = add the image to `public/garments/`, add an entry to `src/features/tryon/catalog.ts`
and the matching id/category to `server/tryon/catalog.ts`. Adding a provider = implement
`TryOnProvider` (`server/tryon/types.ts`) and wire it into the factory.

---

## API

| Method | Route               | Body                              | Returns                                              |
| ------ | ------------------- | --------------------------------- | ---------------------------------------------------- |
| `GET`  | `/api/health`       | —                                 | `{ ok, provider: { name, model, configured }, maxPhotoMb }` |
| `GET`  | `/api/catalog`      | —                                 | `{ items: [{ id, name, category }] }`                |
| `POST` | `/api/tryon`        | `{ person: dataUrl, garmentId }`  | `{ resultUrl, provider, model, garmentId, durationMs }` |
| `GET`  | `/api/results/:id`  | —                                 | the rendered image (`image/png`, `image/jpeg`, `image/webp`) |

Errors use one shape: `{ error: { code, message } }` with codes `BAD_REQUEST`, `INVALID_IMAGE`,
`NOT_CONFIGURED`, `PROVIDER_ERROR`, `TIMEOUT`, `NOT_FOUND`.

---

## What is real, and what is not

**Real**

- Upload validation, client-side downscaling, the full selection/compare/clear workflow.
- Provider calls, polling, error surfacing, per-garment render caching.
- Real garment photography (`public/garments`) and real demo portraits (`public/samples`).

**Limits you should know before demoing**

- Fit quality is the model's, not the app's. The free engine handles tops, bottoms and one-pieces,
  but a garment shot from an unusual angle, or heavy occlusion in the photo, still degrades.
- The free engine is a shared public Space: no cost, but it queues. Expect 30–120 s per render and
  the occasional retry when it reports that it is busy.
- The result is a generated image, not a measurement-accurate size simulation. There is no size
  recommendation and no cloth physics.
- Renders live in memory only: a server restart drops them (the UI simply asks again).
- One photo at a time, no saved history, no accounts — by design for this scope.

**Assets:** product shots and demo portraits were generated for this project; no third-party
product photography or brand assets are bundled. Dependencies are MIT (React, Vite, Express).

---

## Troubleshooting

| Symptom | Fix |
| --- | --- |
| “Try-on service not connected” | Set `TRYON_PROVIDER=kolors` for the free engine, or add `FASHN_API_KEY` / `GEMINI_API_KEY`, then restart `npm run dev`. |
| `PROVIDER_ERROR` with 401/403 | The key is wrong or has no credits on the provider account. |
| “is busy with other people's requests” | The free Space queue is full; retry in a minute or set a paid key. |
| `TIMEOUT` | Provider is slow or queued; retry, raise `TRYON_TIMEOUT_MS`, or switch `FASHN_MODE=performance`. |
| Photos rejected | JPEG/PNG/WebP only, ≤20 MB before processing. |
| Port 3000 busy | Vite runs with `strictPort`; free the port or change it in `vite.config.ts`. |
