"""Optional Geofabrik Berlin PBF import. Requires pip install osmium."""
import sys
from pathlib import Path

import geopandas as gpd
import osmium
from shapely import from_wkb

from config import pdict as CFG
from download_osm import save_source, KEEP


def extract(path):
    factory = osmium.geom.WKBFactory()
    sources = {tuple(next(iter(spec['tags'].items()))): name for name,spec in CFG['sources'].items()}
    rows = {name: {} for name in sources.values()}
    boundary = None
    for obj in osmium.FileProcessor(str(path)).with_locations().with_areas():
        if obj.is_area() and not obj.from_way() and obj.orig_id() == 62422:
            boundary = from_wkb(bytes.fromhex(factory.create_multipolygon(obj)))
        labels = [sources[(tag, obj.tags.get(tag))] for tag in ('amenity','shop','leisure') if (tag, obj.tags.get(tag)) in sources]
        if not labels:
            continue
        if obj.is_node():
            kind, ident, geom = 'node', obj.id, factory.create_point(obj)
        elif obj.is_area():
            kind = 'way' if obj.from_way() else 'relation'
            ident, geom = obj.orig_id(), factory.create_multipolygon(obj)
        elif obj.is_way() and len(obj.nodes) >= 2:
            kind, ident, geom = 'way', obj.id, factory.create_linestring(obj)
        else:
            continue
        row = {key: obj.tags.get(key) for key in KEEP}
        row.update(osm_type=kind, osm_id=ident, geometry=from_wkb(bytes.fromhex(geom)))
        for label in labels:
            rows[label][kind,ident] = row
    if boundary is None:
        raise ValueError('Berlin administrative boundary relation 62422 missing')
    reader = osmium.io.Reader(str(path))
    stamp = reader.header().get('osmosis_replication_timestamp')
    reader.close()
    for label, items in rows.items():
        frame = gpd.GeoDataFrame(list(items.values()), crs='EPSG:4326')
        save_source(label, frame.loc[frame.intersects(boundary)], 'Geofabrik Berlin OSM extract • ' + (stamp or 'timestamp unavailable'))


if __name__ == '__main__':
    extract(Path(sys.argv[1]))
