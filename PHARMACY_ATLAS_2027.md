# Pharmacy Atlas | Berlin
A separate presentation layer based on the approved Miro concept. Parent: `feature/quantum-professional-2027` at `f7c6a1e6c6127e46dadf51287e40db2d0135c14c`. New files only; **no inherited code, formulas, tests, source data, Python screenshots or deployments are replaced**.

## Start
```bash
git switch feature/pharmacy-atlas-2027
python -m pip install -r requirements.txt
streamlit run pharmacy_atlas_2027.py
```
The launcher reuses the Professional renderer and original snapshot, then attaches two independent presentation assets. The offline download includes the complete geographic snapshot. No API credentials are required.

## New interface
- Day map: cream land, white road casings, natural blue water, green park areas, teal pharmacy crosses and count clusters. Evening map: muted deep slate. Actual OSM geometries remain projected by the existing camera. No Google map assets.
- Desktop map-first panel and responsive mobile search. Search runs against the saved street, pharmacy, postcode and district names, not an external geocoder.
- Pharmacy selection includes the original recorded opening hours and wheelchair tag. Neither indicates live service or verified accessibility.
- District insights uses original district count, historical-population rate and density, with sortable rankings, source-labelled completeness and clickable district map cross-filtering.
- Advanced tools retains the separate Professional map controls, layers, scenario, timeline, route selection, high-resolution export, comparison, 3D and presenter tour. More views opens the inherited command centre, analytics, planning, quality and reports, including the original supplementary dimensions.
- Map and pharmacy data are historical snapshots. 3D measured buildings and optional network routing are subject to external service availability.

## Tests
Run `python pharmacy_atlas_check.py --screenshots pa-evidence` in an environment with Playwright/Chromium installed. Run all old tests using the original commands, not modified tests. The new CI workflow compares the complete tree against the parent and rejects changes, removals or renames of any inherited file. Python screen captures are created from the actual source and are distinct from the existing presentation evidence.
