# Berlin Atlas Quantum 2027
Independent presentation and exploration layer, based on the read-only Enterprise snapshot. Launch separately with `streamlit run quantum_2027.py`. No original Python modules, data, tests or deployed apps are replaced.

## Layers and methods
- The default map embeds the licensed real BKG street overview and projected Berlin district boundaries. Pharmacy counts, original rates and OSM metadata are preserved.
- Compare synchronizes both maps to one metric centre and scale; the scenarios tab compares the same postal population samples before and after hypothetical supply changes.
- Opening-hours timeline handles ordinary weekday/weekend OSM intervals, with unsupported rules explicitly unknown. It never claims actual operating status, holiday exemptions or emergency opening. 
- Population horizon uses Berlin Senate's 2024–2040 medium forecast, table 3, published rounded thousands. Linear interpolation is explicitly separate from the course's older population denominator. It is not a forecast of pharmacy counts.
- Public transport uses static VBB GTFS boarding points inherited from Enterprise; live travel times are not provided. An official journey planner is linked.
- Healthcare uses the existing OSM clinic dataset if the extract is missing; the bundled network extract includes hospitals and clinics, plus separate rail/water context. 
- Walking/cycling network data is optional and accepted only if pharmacy point keys match the immutable snapshot; sample distances are aligned by exact coordinate and postal key, unmatched samples stay unknown. The reproducible workflow uses actual OSM extract data, but if unavailable the app expressly labels straight-line proxies. Explicitly requested individual pedestrian/cycle routes use FOSSGIS / OSRM; no fabricated durations.
- Planning is not a recommendation: uniform postal-area distribution, 500m samples, fixed 4.5 km/h for straight-line screening. Each closure or addition is hypothetical and session-local (not saved to original data).
- Real 3D city buildings and 3D count columns remain accessible in the protected renderer, with luminous Quantum location symbols. The building data is external and may be unavailable.
- Find mapped pharmacies by name/postcode/district, sort by name, transit proximity or supported hours. Full street address is not present in the protected snapshot; OSM object links are supplied only when uniquely matched.
- Executive analytics connect original district rates, completeness and map drill-downs. Existing Analytics, Planning, Data Quality and Reports remain accessible.
- Presentation mode hides navigation; Escape exits, arrow keys advance modes if focus is not on a map or input. Map focus supports keyboard pans and zoom. Day/night and high-contrast controls are available.
- Offline downloadable view uses embedded source data and map. Live services require network. 
## Sources
Original course snapshot; OSM contributors (ODbL), BKG/basemap.de, VBB GTFS, official Berlin-Brandenburg demographic register, Berlin Senate population forecast: https://www.berlin.de/sen/stadt/stadtdaten/stadtwissen/bevoelkerungsprognose-2024-2040/ ; network extract: https://download.geofabrik.de/europe/germany/berlin/ ; FOSSGIS routing: https://routing.openstreetmap.de/about.html.
## Verification
`python test_quantum_2027.py` and `python quantum_browser_check.py` run independent tests; the new GitHub workflow also runs all previous checks without modifying them.
