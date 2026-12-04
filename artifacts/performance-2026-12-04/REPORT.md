# BESSINSKI performance audit — 2026-12-04

Status: local production build validated. No production deployment.

## Method and limitations

Baseline: commit 48f3603 plus the pre-existing Umami and mobile-video return changes. Candidate uses the same production-build harness, Chrome, gzip responses and static cache headers. Each of five public pages was opened in a fresh browser context, at 1440×900 and 390×844, with a three-second observation window after navigation (home also waits for WebGL). Warm reloads are included in the raw JSON. Mobile network measurements use a narrow viewport; separate interaction checks emulate iPhone 13 in Chrome, not real Safari. These are local payload measurements, not Netlify billing telemetry. Video streaming and third-party timing make total bytes variable. Off-screen gallery downloads after scrolling are not included in the initial-window totals.

## Cold initial-window measurements

MB below means 1,000,000 bytes. Netlify column is the local-origin payload that would be hosted on Netlify; R2 and third-party transfer are excluded from it.

| Width | Route | All transfer MB before → after | Netlify MB before → after | Netlify network requests before → after |
|---|---|---|---|---|
| 1440 | / | 11.612 → 11.593 | 1.935 → 0.940 | 41 → 39 |
| 1440 | /son | 0.715 → 0.383 | 0.709 → 0.377 | 29 → 26 |
| 1440 | /son/rever-tue | 0.407 → 0.406 | 0.401 → 0.400 | 27 → 26 |
| 1440 | /son/sormoi2moi | 0.590 → 0.589 | 0.584 → 0.326 | 27 → 25 |
| 1440 | /son/le-ciel-pleure-de-lor | 1.074 → 1.074 | 1.068 → 0.327 | 27 → 25 |
| 390 | / | 11.594 → 11.568 | 1.834 → 0.839 | 41 → 39 |
| 390 | /son | 0.715 → 0.383 | 0.709 → 0.377 | 29 → 26 |
| 390 | /son/rever-tue | 0.407 → 0.406 | 0.401 → 0.400 | 27 → 26 |
| 390 | /son/sormoi2moi | 0.590 → 0.589 | 0.584 → 0.326 | 27 → 25 |
| 390 | /son/le-ciel-pleure-de-lor | 1.074 → 1.074 | 1.068 → 0.327 | 27 → 25 |

Across the ten independent cold samples: total transfer 28.780 → 28.065 MB; Netlify transfer 9.295 → 4.638 MB (50.1% lower); Netlify network requests 302 → 282. This sample mix is not a forecast of the real audience.

## Duplicate loading and changes

- Home previously created eight request records for four cover images: HTML used no-CORS requests and Three.js TextureLoader used anonymous CORS. The second record for each was cached and transferred zero bytes. This was not doubled network bandwidth. The candidate produces four records. Shared decoded-image promises and consistent request modes avoid duplicate loading; GPU textures remain renderer-owned and are disposed as before.
- Eighteen uploaded R2 objects were GET-tested and compared byte-for-byte with local files. A central allowlist routes only those verified images to R2. The two smaller, unuploaded covers stay local. HTML images and WebGL images use matching anonymous CORS for remote assets. Local image copies are retained. The CSV inventories all 66 raster assets, including unused/legacy assets; listing or uploading does not mean every image is used by current pages.
- Byte-identical gallery/cover exports now share URLs. Sizes/layout attributes remain unchanged.
- Lyrics animation modules load near the viewport (800px margin), only on hover-capable devices without reduced-motion preference. Existing text remains available throughout. Other off-screen images and YouTube embeds already use lazy loading.
- The sharing PNG was losslessly reduced from 800,219 to 737,026 bytes (decoded RGBA unchanged). No lossy recompression or resizing was applied.
- The frame video remains directly on https://bessinski.achen.work/bess_finale-cut-0412.mp4 with preload=auto, muted, playsInline and its existing scroll-driven playback/priming. No Netlify proxy or new video delay was introduced.
- Existing song prefetching is retained to preserve click transitions. No repeated application API polling was found on the main pages. The Nitro SSR function is needed; it was not removed. One-hour durable CDN caching is enabled only for the five public routes, preserving the generated RSC Vary headers. This can reduce function execution but does not eliminate Netlify edge request or bandwidth charges.

## Validation

- Production build and all 12 regression tests passed.
- Scoped ESLint for modified optimisation files passed. Repository-wide lint still reports ten errors in unchanged scripts and hero-motion.test.mjs.
- Desktop and iPhone-emulated Chrome: all four carousel covers decoded; canvas pixel readback succeeded (no CORS taint); home-to-song transition succeeded; four song routes had no broken completed images or horizontal overflow. No page errors were recorded during carousel/transition checks.
- Ten before/after hero screenshot comparisons retained identical dimensions. Seven were pixel-identical under a >10 channel-difference threshold; maximum differing-pixel fraction was 0.1582% on the animated home hero. This is a sampled visual check, not proof for every animation frame. Original image bytes and layout/CSS were retained.
- Local production response includes Netlify-CDN-Cache-Control: public, max-age=3600, stale-while-revalidate=31536000, durable and RSC Vary headers. Actual Netlify cache-hit/function savings require deployment and traffic observation.

## Remaining Cloudflare cache configuration

CORS is now verified: Origin https://bessinski.com receives Access-Control-Allow-Origin: *. Current R2 responses still show CF-Cache-Status: DYNAMIC and no explicit Cache-Control. No Cloudflare account configuration was changed by this audit.

In Cloudflare, configure a Cache Rule scoped to bessinski.achen.work and the media paths, making successful static media eligible for cache. Set a browser Cache-Control policy (for current replaceable filenames, a conservative public,max-age=86400 is appropriate). For future content-versioned filenames, public,max-age=31536000,immutable can be used. Do not mark frequently overwritten filenames immutable. Preserve Range handling for MP4. After changing CORS, purge existing cached objects if necessary. Verify repeated responses and browser reload behaviour after configuration. CORS permits browser texture access; it does not itself configure CDN caching.

## Estimated credits

Using the published credit-based rates of 20 credits/GB and 2 credits/10,000 web requests, ten thousand cold desktop home visits with this measured asset mix would save approximately 199.1 bandwidth credits plus 4 request credits (~203.1 total). This excludes compute savings, R2 charges, warm-cache visits, third-party data, and deployment costs. It is not an invoice prediction; the actual account plan and traffic distribution were not inspected. Overall download size falls much less than Netlify-hosted bytes because unchanged images are now transferred by R2.

Sources:
- https://docs.netlify.com/manage/accounts-and-billing/billing/billing-for-credit-based-plans/how-credits-work/
- https://developers.cloudflare.com/r2/buckets/cors/
- https://developers.cloudflare.com/cache/interaction-cloudflare-products/r2/

Raw per-request measurements: before.json and after.json. Uploaded byte verification: r2-verified.json. Full inventory: migration-manifest.csv.
