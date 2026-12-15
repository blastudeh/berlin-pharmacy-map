"""Generate offline multiscale Berlin vector cartography from the OSM PBF.

Usage: python quantum_hd_import.py berlin.osm.pbf
Coordinates: EPSG:25833 minus (390000, 5820000), quantized to 2 m.
No drugstore records, analysis or original tests are touched.
"""
import base64
import gzip
import json
from pathlib import Path
import sys
from collections import Counter
import osmium
from pyproj import Transformer
from shapely.geometry import LineString, Polygon

TRANSFORM = Transformer.from_crs(4326, 25833, always_xy=True)
GROUPS = {
    'motorway': 0, 'motorway_link': 0, 'trunk': 0, 'trunk_link': 0,
    'primary': 1, 'primary_link': 1, 'secondary': 1, 'secondary_link': 1,
    'tertiary': 2, 'tertiary_link': 2, 'unclassified': 3, 'residential': 3,
    'living_street': 3, 'pedestrian': 3, 'service': 4, 'cycleway': 4,
    'footway': 4, 'path': 4, 'track': 4, 'steps': 4,
}
# 0-4 road detail, 5 rail, 6 water line, 7 water polygon, 8 green polygon
features = []

def encode(coords):
    x = y = 0
    out = []
    for a, b in coords:
        i, j = round(a / 2), round(b / 2)
        if not out or (i, j) != (x, y):
            out.extend((i-x, j-y))
        x, y = i, j
    return out

class Streets(osmium.SimpleHandler):
    def way(self, w):
        tags = w.tags
        kind = GROUPS.get(tags.get('highway'))
        closed = len(w.nodes)>3 and w.nodes[0].ref == w.nodes[-1].ref
        # Omit private driveways and unnamed footways at this scale.
        if kind == 4 and tags.get('highway') in ('service','footway','path','steps') and not tags.get('name'):
            return
        if tags.get('tunnel') == 'yes' and kind is None:
            return
        if kind is None:
            if tags.get('railway') in ('rail','light_rail','tram'): kind=5
            elif tags.get('waterway') in ('river','canal','stream'): kind=6
            elif closed and (tags.get('natural') == 'water' or tags.get('waterway') == 'riverbank'): kind=7
            elif closed and (tags.get('leisure') in ('park','nature_reserve') or tags.get('landuse') in ('forest','grass','recreation_ground') or tags.get('natural')=='wood'): kind=8
            else: return
        ns=[n for n in w.nodes if n.location.valid()]
        if len(ns)<2:return
        x,y=TRANSFORM.transform([n.location.lon for n in ns],[n.location.lat for n in ns])
        coords=list(zip((a-390000 for a in x),(b-5820000 for b in y)))
        if kind>=7:
            if len(coords)<4:return
            g=Polygon(coords)
            if not g.is_valid or g.area<4000:return
            g=g.simplify(8,preserve_topology=True)
            if g.is_empty or g.geom_type!='Polygon': return
            pts=list(g.exterior.coords)
        else:
            g=LineString(coords)
            if g.length<7:return
            g=g.simplify(5 if kind<=3 else 8,preserve_topology=False)
            if g.is_empty:return
            pts=list(g.coords)
        e=encode(pts)
        if len(e)<(8 if kind>=7 else 4):return
        features.append([kind,tags.get('name','') if kind<=3 or kind==6 else '',e])

def main():
    pbf=Path(sys.argv[1])
    reader=osmium.io.Reader(str(pbf),osmium.osm.osm_entity_bits.ALL)
    stamp=reader.header().get('osmosis_replication_timestamp') or 'not supplied'
    reader.close()
    Streets().apply_file(str(pbf),locations=True,idx='flex_mem')
    counts=dict(sorted(Counter(f[0] for f in features).items()))
    features.sort(key=lambda f:f[0])
    data={'version':1,'step':2,'timestamp':stamp,'source':'OpenStreetMap contributors / Geofabrik Berlin extract (ODbL)','counts':counts,'features':features}
    packed=base64.b64encode(gzip.compress(json.dumps(data,ensure_ascii=False,separators=(',',':')).encode(),compresslevel=9,mtime=0)).decode()
    out=Path('quantum_hd_data');out.mkdir(exist_ok=True)
    for i in range(0,len(packed),240000):
        (out/f'roads-{i//240000:02}.b64').write_text(packed[i:i+240000])
    print('Snapshot:',stamp,'Feature counts:',counts,'base64 bytes:',len(packed),'chunks:',len(list(out.glob('*.b64'))))

if __name__=='__main__':main()
