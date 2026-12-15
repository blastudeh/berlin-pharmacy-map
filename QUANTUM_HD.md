# Quantum HD map enhancement

Independent map-rendering fix on `feature/atlas-quantum-2027`.
The original data, analytical Python modules, prior Python tests and evidence remain unchanged.

- The earlier bundled BKG street image is a fallback only; automatic HD mode draws actual OSM vector linework and selected water/park polygons.
- Data source: Geofabrik Berlin extract, 2026-12-14T21:21:21Z, OpenStreetMap contributors ([ODbL](https://www.openstreetmap.org/copyright)).
- 129,779 features; 2 m projected coordinate quantization, 5–8 m geometry simplification, selected feature classes. Basemap is for overview and local exploration, not address-level navigation.
- Roads, rail, waterways, park outlines and collision-managed street names gain detail with zoom. Crisp pharmacy markers use the same coordinates and data as before.
- High-DPI rendering uses native pixel density up to 3.5×, with a 10 megapixel performance guard. Both Quantum panes remain synchronized; mobile supports two-finger pinch zoom.
- Vector asset is Gzip/base64-embedded in the Quantum JavaScript; no online tile request is needed. The importer produces the data in ordered chunks. Update the Q_HD_PACKED string with joined chunks to refresh it.
- Earlier BKG backup remains available when decompression is unavailable. Older Command centre/3D views remain on their prior renderer and data services.
- Separate desktop/mobile test `quantum_hd_check.py` checks genuine vector data, 2× and 3× backing canvases, zoom, comparison, day/night, walking layer, presentation and layout.
