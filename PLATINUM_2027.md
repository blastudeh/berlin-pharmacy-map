# Berlin Pharmacy Intelligence 2027 — Platinum

Independent visual upgrade. Run `streamlit run platinum_2027.py` from the repository root using the existing requirements. No API key, new dataset or legacy file changes. The renderer calls the existing 2027 adapter and appends only the new CSS and JavaScript. No pre-existing test or application is replaced.

- Four accessible themes: Midnight, Arctic, Emerald, Graphite. Motion respects reduced-motion preference.
- Search by district, page or map layer (Ctrl/Cmd+K), district details and radar scaled to observed district maxima, linked what-if planning.
- Rotation/tilt for the projected 3D hexagonal columns. These are aggregate OSM objects, not physical buildings or photorealistic city geometry. No remote map tiles.
- Scatterplot with keyboard-operable district points; count-sized markers. Metadata donut distinguishes recorded and missing hours, not the operating status.
- Presentation mode and next/previous navigation, collapsible sidebar, English/German navigation labels; source data, analytical descriptions, exports and caveats remain English.
- Source-labelled SVG map export, original CSV and browser Print/PDF, offline downloadable HTML.
- Snapshot date stays 23 November 2026; 2027 is a design edition. Population estimates, straight-line proximity caveats and data limits are unchanged.

Verification: run `python -m pytest tests/ test_platinum_2027.py -v`, `python validate.py --snapshot`, `python tests/intelligence_browser_check.py`, and `python platinum_browser_check.py` (Playwright Chromium installed).

Deploy independently from feature/intelligence-2027-platinum with entry point platinum_2027.py, Python 3.12. Do not merge or replace the previous applications.
