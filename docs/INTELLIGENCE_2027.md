# Berlin Pharmacy Intelligence 2027 — separate optional app

**No existing project file, dataset, test or deployment is changed.** This extension is based on `feature/map-enhancements`; it calls the existing spatial joins, population estimation and indicators read-only. Run from the repository root in the existing Python environment:

```bash
python -m pip install -r requirements.txt
python -m streamlit run intelligence_2027.py
```

The original app still runs with `python -m streamlit run main.py`; the previous enhanced app with `python -m streamlit run visual_dashboard.py`. Do not replace either deployment. Use the new branch and entry point for a separate Streamlit deployment if desired. The new page offers a standalone HTML download, which works offline and needs no API key or remote tiles. Open the HTML directly for the browser's Print / Save as PDF function.

## Demonstration

1. Executive overview: original population-adjusted rates, mapped counts, density and demand-pressure proxy. Click a district, switch dark/light mode, and zoom; inspect pharmacy tags with the points map.
2. **3D hexagons:** exact metric grid counts (500 m, 1 km, 1.5 km centre-to-vertex radius), projected extruded columns, top-down alternative. Height is relative to the citywide maximum. These are aggregate objects, not physical building heights; focused view selects citywide cells by centre.
3. **Proximity gaps:** straight-line distance from each postal polygon's interior representative point to the nearest mapped pharmacy, not pedestrian travel time or population coverage. A focus selection uses postal interior points inside the district for display only.
4. **Swipe comparison:** compare independently scaled original postal rates per 10,000 residents and per km²; missing rates are grey. Weighted district Gini describes area-rate variation (population-weighted, missing excluded, zero included), not inequality between individuals.
5. **Planning simulator:** select an eligible district, set 0–20 hypothetical additions; see before/after rates and residents per hypothetical mapped pharmacy. Assumes fixed population and no closures; does not identify a real site or recommend a need threshold.
6. **Rule-based intelligence and data quality:** deterministic descriptions of the snapshot; presence of name, hours and wheelchair metadata (not reliability). Weekend-related tag mentions include explicit Sa/Su or 24/7, including closures. They do not prove weekend availability. No live opening status or independently verified wheelchair access.
7. **Reporting:** district and postal CSVs, scenario CSV, print-friendly executive report. CSV exports use browser downloads; print to PDF through the browser dialog.

The offline map renders simplified actual project boundaries using projected metre coordinates. No road basemap, network routing, demand forecast, live map service, or external LLM is required or claimed. The original source includes OSM objects rather than a verified active pharmacy register. District population estimates follow the original postal-centroid approach; original per-resident cutoff is preserved. The 2027 name is a design edition, not a 2027 data snapshot.

## Verification

```bash
python -m pytest tests/ -v
python validate.py --snapshot
python -m pip install playwright
python -m playwright install chromium
python tests/intelligence_browser_check.py
```

The last command checks the new standalone browser UI and generates screenshots in a new temporary directory. The dedicated optional GitHub workflow also runs the original suite and the new tests, validates the snapshot, and runs the separate visual check. The original tests are not modified.
