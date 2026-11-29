# Berlin pharmacy access

Which postal areas have the fewest mapped pharmacies per 10,000 residents? The dashboard combines an OpenStreetMap snapshot with the postal, district and population tables supplied for the Berlin course project. It opens on pharmacies. Use the sidebar to explore seven other sources, including clinics.

## Run on Ubuntu

1. Download the ZIP into **Downloads**. Open Terminal with **Ctrl+Alt+T**.
2. Extract the project and change into it.

   ```bash
   mkdir -p ~/bht-projects
   unzip ~/Downloads/Berlin_OSM_Validation.zip -d ~/bht-projects
   cd ~/bht-projects/berlin-pharmacy-map
   ```

3. Create an isolated Python environment. The project was tested with Python 3.12. On Ubuntu 24.04, if the venv command reports that ensurepip is unavailable, install it with `sudo apt install python3.12-venv` and repeat the command.

   ```bash
   python3.12 -m venv .venv
   source .venv/bin/activate
   python -m pip install -r requirements.txt
   ```

4. Validate the supplied snapshot, then start the dashboard.

   ```bash
   python validate.py --snapshot
   python -m streamlit run main.py
   ```

   Open the Local URL shown in Terminal (normally http://localhost:8501). Keep Terminal open. Use Ctrl+C to stop. Next time, change into the project folder, activate the environment and run the last command again.

5. In the default view, check **673** mapped places and **7** areas with zero. Scroll to **Lowest values first**. Six postal areas have a rate of zero. PLZ **14053** has zero objects and 139 residents, below the 500-resident threshold. Its rate is blank. Switch to District or choose the heatmap or clustered markers, then return to the default view before comparing chatbot answers.

6. For a hosted chatbot, open **Chat assistant (LLM settings)**, select your provider, enter a valid model and your own API key in the password field. The map and table work without a key. Alternatively, set a single genuine provider key in the private file `.streamlit/secrets.toml`. Keep the key out of Git. For a locally running Ollama model, select **Custom**, use its local /v1 endpoint and enter a placeholder key if the local server does not require one. A cloud deployment cannot reach a model running on your laptop through localhost.

## Follow the build from the original starter

1. **Locate the input files.** In Ubuntu run `ls datasets`. The three starter files contain postal polygons, district polygons and residents. Type `head -n 2 datasets/plz_einwohner.csv` to see how a postal code links to a population.
2. **Turn places into rows.** Open `download_osm.py`. Start with the pharmacy filter in `config.py`: `amenity=pharmacy`. A point, a building outline or a mapped area each counts as one OSM object. Read `save_source` to see where the centroid becomes latitude and longitude. Run `head -n 3 datasets/osm_pharmacies.csv` to see the actual output.
3. **Put each place in an area.** Open `assign_area` in `core/analysis.py`. Picture placing a pin on a postal map: the containing polygon supplies its postcode, even if nobody tagged the pharmacy with an address. Shared-boundary matches go to the first sorted area key so each object contributes once.
4. **Calculate the comparison.** In `aggregate`, start with all 190 postal polygons and attach the counts. A postal area with no matched points gets zero. Calculate `count × 10,000 / residents` only for at least 500 residents. Example: PLZ 13589 has 1 pharmacy and 21,103 residents, giving about 0.47 per 10,000. Areas use projected square metres divided by one million to get square kilometres.
5. **Inspect the quality checks.** Run `cat evidence/pharmacy_quality.csv`. Read the numerator and denominator: 468 of 557 tagged pharmacies agree with their spatial postcode. Blank postcode tags are excluded from this particular comparison.
6. **Demonstrate your app.** Start with the default pharmacy view. Point out the six zero-rate postcodes in the table, then switch the measure to **Number** to see the seventh zero. Change the map style to see the same locations as individual markers or a heatmap. Switch back to **Choropleth** to compare population-adjusted rates.
7. **Verify what the bot says.** Use the three questions in `evidence/chatbot_checks.json`. In the default table, sum the count column for the first answer, count rows where count equals zero for the second, and filter value equal to zero for the third. A blank rate is excluded from the third answer. The two-page report records what happened in the actual local-model test.

## How the code fits together

| Task | File | What to demonstrate |
|---|---|---|
| Download | download_osm.py | OSMnx fetch, metric centroids, IDs, one CSV per source |
| Spatial analysis | core/analysis.py | Spatial joins, empty areas, projected area and population rates |
| Quality | core/analysis.py | Name coverage, near-duplicate pairs, geographic and postcode checks |
| Dashboard | main.py, core/methods.py | Filters, three maps, ranking and CSV export |
| Chat | core/chat.py | Only the current aggregated table, selected settings, quality summary and conversation are sent |
| Evidence | evidence/, Berlin_OSM_Report.pdf | Original snapshot, comparison table, checks and interpretation |

## Data and reproducibility

The eight CSVs are bundled and no download is required to run the project. The included snapshot uses the Geofabrik Berlin extract with replication timestamp 2026-11-23 21:21:17 UTC. The importer selects tagged nodes, ways and multipolygon areas intersecting Berlin administrative relation 62422. Each object becomes one point using a centroid in EPSG:25833 transformed to EPSG:4326. OSM IDs are unique within element type. A tagged node and a separately mapped building may still describe the same place. © OpenStreetMap contributors, ODbL. Source and licensing: https://download.geofabrik.de/europe/germany/berlin.html and https://www.openstreetmap.org/copyright. Boundaries and residents are the course starter files; the exercise attributes population to suche-postleitzahl.org. Their reference dates were not specified.

For a later live refresh, run `python download_osm.py Pharmacies` for one source or `python download_osm.py` for every configured source. This uses OSMnx's features_from_place. Requests run once per source outside the app. Back up the original CSVs before refreshing. Alternatively, install `osmium==4.3.2` and run `python import_extract.py /path/to/berlin-latest.osm.pbf` to rebuild from a regional extract. Future snapshots can differ. Use `python validate.py` after a refresh. The `--snapshot` option deliberately checks the original report's numbers.

## Publish and hand in

1. Sign in to GitHub and create an empty repository named **berlin-pharmacy-map**. Choose a visibility your lecturer can access. For the commands below, replace YOUR-USER with your GitHub username.
2. In the project directory, stop Streamlit with Ctrl+C, then run:

   ```bash
   git init -b main
   git add .
   git status --short
   git commit -m "Build Berlin pharmacy access dashboard and validate postal-area results"
   git remote add origin https://github.com/YOUR-USER/berlin-pharmacy-map.git
   git push -u origin main
   ```

   This sequence is for a new empty repository. Confirm that the staged list contains the eight OSM CSVs and excludes your secrets and .venv. For teacher validation, use `git remote -v` and `git log -1 --oneline --decorate`.

3. Sign in to https://share.streamlit.io with your GitHub account. Create an app from this repository, branch **main**, entry point **main.py**. In advanced settings select Python **3.12**. For shared chatbot access, store a dedicated, spending-limited provider key in the app's Secrets settings. Alternatively users can enter their own key in the sidebar.
4. Open the deployed URL, check the default metrics, try the three questions in the report and verify at least two against the downloaded table. Record any discrepancies if your provider or data differs.
5. Submit the **GitHub repository URL**, **Streamlit app URL**, and **Berlin_OSM_Report.pdf** in Moodle. A local localhost URL is only accessible on your own machine. The ZIP is a complete project copy for running and validation.
