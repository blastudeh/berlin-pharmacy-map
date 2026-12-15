# Berlin Quantum Professional 2027

**Independent, additive edition.** Entry point: `streamlit run quantum_pro_2027.py`.
Parent: Quantum HD, branch `feature/atlas-quantum-2027`, commit `f237e107e2e71b69abb6c9236e7ff49cb0e6b204`.
No inherited code, data, tests, evidence, working branches or deployments need to be updated.

- Six themes: Quantum Aurora (default), Royal Platinum (guided tour), Cyberpunk, Ocean Intelligence, Arctic Professional, Graphite Executive. Distinct analytical semantic hues remain consistent between themes; the primary map uses actual OSM vector geometries and HD backing pixels.
- Zoom-sensitive screen-space clusters count visible mapped pharmacy objects and expand on click. Street-level names and crosses render only where space permits. Original district KPIs and records are retained.
- Primary district thematic layer (including original population per km²) can be combined with independent pharmacy, walking, cycling, transit, clinic and water/rail overlays. Control individual overlay visibility/opacity; legends identify both sides of the comparison. Comparison and scenarios preserve identical flat geography.
- Accessibility colours classify existing network sample distances at ≤5, 5–10, 10–15, >15 minutes (fixed 4.5 km/h walking and 15 km/h cycling), plus unknown. Weighted known sample denominators are from existing calculations. Cells are not exact isochrone boundaries or live route times. Scenarios retain the original straight-line screening method, explicitly identified.
- Independent integrated 3D camera (yaw and pitch) uses real HD vector geography. 1 km grid column heights encode actual mapped object counts (450 visual metres per object, not real structures). Optional measured buildings are loaded via the original official Berlin 2022 WFS request in a local 1.7 km square, with transparent failure rather than fabricated heights; service can be unavailable. 2D mobile supports original pinch zoom; 3D uses camera sliders and drag.
- In-map search of bundled road/district/pharmacy names and postcodes, not an external address geocoder. Floating pharmacy card, minimap, projected straight-line measurement, rectangle selection of mapped objects, CSV export and session bookmark. 2D/3D PNG export includes scale, layer legend, attribution and timestamp. 
- Guided projection tour: city, district, street, network access, what-if lab. Defaults to Royal Platinum during tour, restores prior theme on exit. No scenario edits are made automatically.
- Expanded methodology panel identifies mapped objects, completeness, forecast provenance, network coverage denominator and static transport limitations.

## Run
```bash
python -m pip install -r requirements.txt
streamlit run quantum_pro_2027.py
```

All prior launchers are unchanged. Keep this edition in a separate branch and separate Streamlit deployment. Internet is optional for building heights and route requests; the protected bundled HD basemap works offline.

## Verification
`python quantum_pro_check.py --screenshots pro-evidence` uses real Chromium and both desktop and mobile layouts. GitHub Actions runs the inherited regression and validation suite followed by independent professional checks. No locally generated source/test evidence should be described as a CI result until the workflow has actually completed.
