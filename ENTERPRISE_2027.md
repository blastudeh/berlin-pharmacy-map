# Berlin Atlas Enterprise 2027

Run independently: `streamlit run enterprise_2027.py`. The branch adds new files only; original applications, calculations, datasets, and tests are preserved. The Enterprise renderer uses the Atlas renderer in memory, then adds a separate user interface and data layer. The offline street overview keeps the existing map available even if online services fail.

## Six upgrades

1. **Cinematic 3D:** official Berlin 2022 roof-height/footprint extrusions from the existing local building service, with district fly-in, interactive rotation/pitch, orbit button, and aerial view. This is measured-height local simplified 3D, not a citywide photorealistic mesh; limited to 3,500 building parts per 1.7 km area. 
2. **Finder:** click a pharmacy marker or search by name, PLZ, district; filter wheelchair=yes; inspect recorded opening hours, district/postcode, same-snapshot OSM object link, closest VBB boarding point. Street/house number is not present in the original snapshot; on explicit request, fetch current public OSM object address tags when available. Choose an origin on the map and explicitly request a walking/driving route, via FOSSGIS OSRM. No geolocation permission, no background routing, one request per second maximum, no scraping. Route service may be unavailable; ordinary OSM directions link remains. OSM metadata not verified current operation.
3. **Accessibility lab:** sample postal polygons on a 500 m grid; estimate 5/10/15 minute **straight-line** coverage at a user-selected 3/4.5/6 km/h. Modelled residents distribute original postal population uniformly across each polygon's sampled cells. Missing population stays unknown. This is not a real pedestrian network isochrone. Actual walking/driving network route for selected origin/destination uses OSRM. The public Berlin road extraction download timed out; no fabricated graph or citywide network times. Public transport layer uses scheduled-service Berlin boarding points in official VBB GTFS static feed downloaded 15 Dec 2026: 7,706 real points, classified by scheduled route type (bus, tram, rail, ferry). Distances are geometric. Age pressure uses official district residents aged 65+ (31 Dec 2025) per mapped pharmacy object (Nov 2026); separate register population denominator, not original estimates or individual-level coverage. Inequality uses original per-10k rates and measured weighted Gini. Emergency = official Aponet lookup link, NOT live emergency status from OSM. Location screening = geometric proxy.
4. **Assistant:** deterministic English/German supported-topic question answering, district highlight, original snapshot & new source data. Not an LLM; unsupported questions explicitly rejected.
5. **Map-based site simulator:** click within Berlin to add hypothetical locations, undo/clear, suggest high-weight uncovered grid point, compare estimated 10-minute accessibility, export CSV. Not a forecast, address-level coverage, business recommendation, or feasibility decision.
6. **Visual system:** dark premium map-first style, collapsible rail, minimap compass and viewport, opacity and label controls, four existing themes, immersive view, cinema tour with auto/pause and manual slides, reduced-motion support, responsive layout.

## Sources
* Original pharmacy snapshot (Geofabrik/OSM, 23 Nov 2026); BKG street overview © GeoBasis-DE / BKG (2026) CC BY 4.0; Berlin DOP 2025 & Gebäudehöhen 2022 (Geoportal Berlin, DL-DE Zero 2.0) per ATLAS_2027.md.
* VBB static GTFS: https://unternehmen.vbb.de/digitale-services/datensaetze (CC BY 4.0). Reduced source data in enterprise_transit.json: boarding points stop_id prefix de:11000, location_type 0, referenced by stop_times; mode from route_type. Reproduce with enterprise_transit_import.py. No timetable departures or actual service claims.
* Amt für Statistik Berlin-Brandenburg: Einwohnerregisterstatistik Berlin 31.12.2025, SB A I 5 hj 2/25, table 6 (total, 65 and older), https://download.statistik-berlin-brandenburg.de/b50a3a074782ec0e/e0095590e436/SB_A01-05-00_2025h02_BE.pdf. The 12 district counts sum to 3,913,644 registered residents and 747,667 aged 65+.
* FOSSGIS OSRM public routing: https://routing.openstreetmap.de/about.html ; OpenStreetMap contributors, ODbL. Optional user-triggered routes, coordinates sent to service, no live traffic claims.
* Official emergency pharmacy search: https://www.aponet.de/notdienstsuche (user checks live service, not copied schedules).

## Test
`python -m pytest tests/ test_platinum_2027.py test_atlas_2027.py test_enterprise_2027.py -v`
`python validate.py --snapshot`
`python tests/intelligence_browser_check.py; python platinum_browser_check.py; python atlas_browser_check.py; python enterprise_browser_check.py`
