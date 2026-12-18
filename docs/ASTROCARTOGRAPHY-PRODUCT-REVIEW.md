# Astrocartography product review and roadmap

Reviewed December 18, 2026. These references document workflows, not evidence for astrological efficacy. The new globe renders the same held UTC instant and same geometric lines as the flat map. It does not change the angular engine.

| Reference | Where it excels | Decision for the Workbench |
| --- | --- | --- |
| [Astro Gold for macOS](https://www.astrogold.io/get-astro-gold/for-macos/) · [locality maps](https://www.astrogold.io/AG-MacOS-Help/astro_locality_maps.html) · [user guide](https://www.astrogold.io/AG-Help-PDFs/AstroGold_MacOS_UserGuide.pdf) | Paid desktop controls for relocation, time stepping, line inspection, selectable calculation conventions and calendar workflows. | Keep time and angle controls beside the map; carry an explicitly applied UTC instant into Calendar Atlas. Do not copy unsupported geographic calculations or imply parity across platforms. |
| [Solar Fire X maps](https://sfx.alabe.com/features/maps/) · [pricing](https://sfx.alabe.com/pricing/) | Paid desktop maps with location-to-relocated-chart workflow. | Next build a local coordinate pin and compare selected locations with explicit method and distance definitions. No relocated house chart here. |
| [TimePassages desktop editions](https://astrograph.com/timepassages/editions) | Desktop Pro combines Astro Maps with chart and transit workflows. | Separate map, calendar and calculated time; use one held instant rather than silently switching to the present. |
| [AstroClick Travel](https://www.astro.com/cgi/aclch.cgi?btyp=acm&lang=e) | Free reference: interacting with a line or place surfaces context without leaving the map. | Keep the angle legend close to the visualization, with inspectable sampled coordinates and CSV. Direct click-to-inspect is a possible next step. |

## In this revision

1. **Choose the moment.** Enter whole-minute UTC and a body, then apply. Draft or invalid time leaves the last map labeled and disables calendar handoff and export.
2. **Choose a view.** Flat map loads first. The local Three.js globe loads only on request. Both views share body, instant, angles, grid, land and hypothetical arc. A device without suitable WebGL falls back to 2D. No continuous animation runs.
3. **Follow the date.** Open Calendar Atlas at the applied UTC instant. The link makes that timestamp visible in the destination URL. The Workbench does not save the entered value or transmit it to an external service, but a browser may retain its own navigation history.
4. **Compare an alignment.** Enter two coordinate pairs to show their shortest spherical arc. It is separate from angular lines and CSV, not a verified historical path or energy claim. Coincident and antipodal endpoints are rejected. The flat map clips at ±85°; the globe can show a hypothetical arc above that latitude. Land outlines use simplified, public-domain Natural Earth data and are unsuitable for navigation.
5. **Export.** Download the sampled coordinates of enabled planetary angular lines only. The filename and timestamp refer to the same UTC minute.

## Next, in order

- Location inspection: searchable opt-in catalogue of licensed places or manual pins; report exact angular separation only after geometric tests. No IP geolocation or automatic external geocoding.
- Calendar-to-map return: explicit exact-instant handoff with timezone and event provenance, including honest behavior when the current map cannot represent seconds. Add local calendar export only with clear event identity and timezone testing.
- Relocation and crossings: separate geocentric/ecliptic and geometric/observed conventions; verify each against a documented reference and distinguish crossings on a map from calculated parans. Do not label any of them as predictive.

## Drawing dependency

Vendored [Three.js r160](https://www.npmjs.com/package/three/v/0.160.1), unmodified npm package version 0.160.1, with its MIT notice in `assets/js/lib/three.LICENSE.txt`. Bundle SHA-256: `3e690ac7d180b0aadf0891bea39eec643e29e2d3e75c99b18689518665f69ba6`. The 2D tool works without fetching the engine. The optional verified offline pack includes the globe modules and engine; they are not loaded from a CDN.

Land geometry: [Natural Earth public-domain data](https://www.naturalearthdata.com/about/terms-of-use/) via [world-atlas 2.0.2](https://github.com/topojson/world-atlas#land-110mjson). From `land-110m.json` (SHA-256 `ead5f68119c49a9250902e7da303bcb209341bbb8fefe7369a439b48b704658a`), decode delta arcs using the published transform, reverse complemented indices, concatenate each exterior ring without duplicated joins, and round lon/lat to 0.001°. The display unwraps and clips antimeridian crossings. No country borders or disputed-boundary assertions. World Atlas notices are retained.
