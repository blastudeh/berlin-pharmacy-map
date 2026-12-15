# Berlin Pharmacy Atlas — spatial command centre (2027 design edition)

Independent app: `streamlit run atlas_2027.py`. The branch is additive, from Platinum. Old apps, source data, requirements, calculated formulas and tests remain unchanged.

- Map-first dark command interface, floating side profile, bottom metrics, selectable themes and projector mode.
- MapLibre GL JS and public OpenFreeMap/OpenMapTiles/OpenStreetMap styles. The 3D city view uses official Geoportal Berlin Gebäudehöhen 2022 WFS footprint and measured roof height data, limited to a representative 1.7 km square per district (up to 3500 source features per request). Buildings are simplified extrusions, with 1.25× vertical emphasis, not detailed roof meshes. No invented heights. Extruded hexagons are a distinct dataset, 125 visual metres per pharmacy object, not buildings.
- Berlin aerial imagery 2025, Geoportal Berlin, DOP20RGBI, data licence DE Zero 2.0; district cards show representative-area ortho images, not street photos. External network is optional; the application falls back to actual snapshot polygons and points if blocked. Current street and photo imagery may have temporal differences from pharmacy snapshot. If both street and city building services fail, the fallback does not claim to show buildings or street routes.
- Scatterplot, actual count treemap, rank switching, opening-hours metadata donut and district radar. Planner is hypothetical, proximity is straight-line, not route travel time. No artificial trends or predictions.
- Presentation sequence, district search, CSV export. An external aerial layer can prevent canvas export; use print if that happens.
- Sources: https://openfreemap.org/quick_start/ ; https://maplibre.org/maplibre-gl-js/docs/examples/display-buildings-in-3d/ ; https://daten.berlin.de/datensaetze/digitale-farbige-orthophotos-2025-dop20rgbi-wms-6529de5a ; https://daten.berlin.de/datensaetze/gebaudehohen-umweltatlas-wfs-d918088d
- Verification: python -m pytest tests/ test_platinum_2027.py test_atlas_2027.py -v; python validate.py --snapshot; python tests/intelligence_browser_check.py; python platinum_browser_check.py; python atlas_browser_check.py.
