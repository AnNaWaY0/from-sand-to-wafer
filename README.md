# Furnace → Wafer section

React + TypeScript + Tailwind + framer-motion. Dark industrial style (`#09090B`, accent `#38BDF8`).

## Live site

Every push to `main` is built and published to GitHub Pages by `.github/workflows/deploy.yml`.

## Run the demo

```bash
npm install
npm run dev
```

## Use in your site

Copy into your project:

- `src/components/fab/` — the section and its parts
- `src/data/processSteps.ts` — all texts, clips, countries and sites
- `src/data/worldPaths.ts` — world map shapes (Natural Earth 110m, public domain; regenerate with `npm run gen:map`)
- `src/lib/pcbPath.ts` — PCB routing (straight runs + 45° diagonals)
- `public/videos/*.mp4`, `public/posters/*.jpg` — the clips
- the `colors` / `fontFamily` entries from `tailwind.config.js`, and `.vignette` / `.tech-grid` from `src/index.css`

Chapter numbers live only in `src/data/chapters.ts` (00 Prologue, 01 Spruce Pine, 02 Smelting, 03 Wafer line, 04 Lithography). The first scroll at the top plays the film on its own up to the opening question.

Then place `<IntroScrollFilm />` at the top of the page and `<BakingToFabSection />` right after it.

### Prologue (`src/components/intro/IntroScrollFilm.tsx`)

Scroll-to-play film from the Blender render (`full_preview_v1.mp4`, 514 frames, 960×540) as 514 single WebP frames in `public/intro/frames/` (only frames near the playhead are decoded, see `src/lib/frameStore.ts`). Scroll drives the frame on a canvas: card zooms out → pause with the question → sand dissolve → Spruce Pine → pause with marker and caption → blur into the furnace film. To swap in a higher-resolution render, rebuild the frames:

```bash
ffmpeg -i render.mp4 -c:v libwebp -quality 72 -start_number 0 public/intro/frames/f%03d.webp
```

and update `FW`, `FH`, `FRAMES`, `CARD`, `END` at the top of the component.

| Component | Role |
| --- | --- |
| `BakingToFabSection` | Section wrapper: smelting text above the film, chapter heading, atmosphere |
| `MeltingVideo` | Stage 1 — full-screen furnace film, edges fade into the page, text over the darkened bottom |
| `FireToCircuitLine` | Scroll-drawn PCB connector that cools from molten orange to circuit blue |
| `CircuitProcessMap` | Stage 2 — vertical PCB trace (45° jogs) in a sticky "camera"; `useScroll` draws the current, it pauses at each of the 5 via pads; the trace runs on to the bottom edge of the section |
| `ui/Caption` | The one caption style for every chapter (kicker, masked headline, body, spec row) |
| `ui/ScrambleText` | Digital decode effect for kickers and spec values |
| `lib/useGuidedScroll` | Inside the films (`data-guide` zones) one downward gesture plays to the next stop; scrolling up stays manual |
| `lib/useMagneticScroll` | Elsewhere, the page settles onto nearby story points (`data-snap`) in the direction you were scrolling |
| `ui/ChapterRail` | Fixed chapter index on the right; numbers come from `src/data/chapters.ts` |
| `RevealText` | Headline words rise out of a mask on enter |
| `StagePreviewCard` | Large glass card beside the resting pad: autoplay clip, text, facts; hover glow + scale + "Details" badge; click opens the lightbox |
| `StageLightbox` | Large player, full text, facts, prev/next, keyboard (Esc, ←, →) |
| `MiniWorldMap` | Map zoomed to the stage's sites, countries highlighted |

## Videos: stock (default) and YouTube (?yt)

By default the smelting chapter and the five stages play free stock footage from Pexels (Pexels licence: free to use and edit, attribution not required), cut and hosted with the site in `public/stock/`. The source clips are listed in `src/data/processSteps.ts` (`stock.sources`). Add `?yt` to the URL to get the earlier version that embeds the original films from YouTube (below).

## Third-party videos (YouTube version)

No third-party footage is copied into this project. The smelting chapter and the five wafer stages embed the original videos through YouTube's official player (privacy-enhanced `youtube-nocookie.com`), starting at the relevant moment, with a "Watch the original on YouTube" link under each player (`src/components/ui/YouTubeEmbed.tsx`). Following YouTube's embed rules, nothing is drawn over a player, controls stay visible, only one player autoplays (muted, once half of it is on screen), and players are at least 200×200 px.

| Where | Original video | Channel | Start–end |
| --- | --- | --- | --- |
| 02 Smelting | [How Silicon Is Made, Extreme Jobs](https://www.youtube.com/watch?v=5eVsQSn_EWc) | ABC Science | 0:36–1:15 |
| Stage 01 Polysilicon | [300mm Silicon Wafer Manufacturing Process](https://www.youtube.com/watch?v=jnnXZa_hWq4) | Semiconductor | 0:04–0:14 |
| Stage 02 Crystal growth | same | | 0:15–0:24 |
| Stage 03 Grinding & slicing | same | | 0:42–1:06 |
| Stage 04 Lapping & polishing | same | | 1:14–1:35 |
| Stage 05 Inspection & packing | same | | 3:24–3:58 |

The prologue film (GPU card, sand, Spruce Pine) is the author's own Blender render.
