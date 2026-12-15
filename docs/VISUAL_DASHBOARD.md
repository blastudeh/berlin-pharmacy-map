# Berlin Pharmacy Intelligence (optional dashboard)

This is an additive presentation layer, not a replacement for the course project.
The original `main.py`, `core/analysis.py`, `core/methods.py`, domain indicators,
configuration, datasets, and existing tests are unchanged. The new page calls the
same area assignment, population estimation and aggregation functions. Its own
helpers handle presentation only.

## Run locally

From the repository root with its Python environment activated:

```bash
python -m pip install -r requirements.txt
python -m streamlit run visual_dashboard.py
```

Streamlit installs PyDeck, which provides the interactive 3D column map. Both the
Folium map tiles and the 3D basemap require an internet connection in the browser.
To use the original dashboard instead:

```bash
python -m streamlit run main.py
```

## Explore

- Four real-data KPI cards: mapped pharmacy count, zero-count areas, recorded hours,
  and explicitly affirmative wheelchair tags.
- Switch between district and postal-area views, select an area, and choose a dark
  or light map.
- Coverage (choropleth), heatmap, clustered markers with OSM metadata, 3D columns,
  and optional 500/1,000 m straight-line proximity circles.
- Compare separately scaled population-adjusted and area-adjusted maps side by side.
- Inspect ranked areas and export the selected table as CSV.

## Interpret carefully

Counts describe the bundled OSM snapshot, not verified active pharmacies. Raw hours
and wheelchair tags are not guarantees of current service or accessibility. Grey
choropleth areas have unavailable values and the original 500-resident cutoff is
preserved. District populations remain the original postal-centroid estimates.
Heatmaps show point concentration rather than accessibility; proximity circles are
not walking routes or covered-population estimates. 3D heights are a relative visual
scale, not real-world heights; zero or unavailable values appear as grey dots.

## Tests

```bash
python -m pytest tests/ -v
python validate.py --snapshot
```

The optional presentation adds five tests for tag coverage, KPI counts, ranking,
and column height scaling. The original 17 test cases are not modified.
