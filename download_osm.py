"""One-time data preparation. Run from the project root. The app reads CSVs."""
import argparse
import json
from datetime import datetime, timezone
from pathlib import Path

import geopandas as gpd
import osmnx as ox

from config import pdict as CFG

DATA = Path(__file__).resolve().parent / 'datasets'
KEEP = ['name','cuisine','brand','operator','access','opening_hours','wheelchair','addr:postcode']


def save_source(label, features, provenance):
    spec = CFG['sources'][label]
    points = features.to_crs(CFG['crs_metric']).geometry.centroid.to_crs(CFG['crs_geo'])
    table = features.reindex(columns=['osm_type','osm_id', *KEEP]).copy()
    table['lat'], table['lon'] = points.y, points.x
    table = table.drop_duplicates(['osm_type','osm_id']).sort_values(['osm_type','osm_id'])
    target = DATA / spec['file']
    tmp = target.with_suffix('.tmp')
    table.to_csv(tmp, sep=';', index=False)
    tmp.replace(target)
    manifest = DATA / CFG['file_info']
    info = json.loads(manifest.read_text()) if manifest.exists() else {}
    info[label] = provenance
    tmp = manifest.with_suffix('.tmp')
    tmp.write_text(json.dumps(info, indent=2))
    tmp.replace(manifest)
    print(label, len(table))


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('sources', nargs='*', help='Optional source labels from config.py')
    args = parser.parse_args()
    for label in args.sources:
        if label not in CFG['sources']:
            parser.error('Unknown source: ' + label)
    ox.settings.use_cache = True
    for label in args.sources or CFG['sources']:
        raw = ox.features_from_place('Berlin, Germany', tags=CFG['sources'][label]['tags'])
        raw.index.names = ['osm_type','osm_id']
        save_source(label, raw.reset_index(), 'OSMnx / Overpass • retrieved ' + datetime.now(timezone.utc).date().isoformat())
