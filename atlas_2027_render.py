"""Translate the existing analysis coordinates to WGS84 for a separate renderer."""
import base64
import json
import math
from pathlib import Path
from intelligence_2027_payload import ORIGIN
ROOT=Path(__file__).resolve().parent

def geojson(data):
    from pyproj import Transformer
    transformer=Transformer.from_crs(25833,4326,always_xy=True)
    def ll(x,y):
        return list(transformer.transform(x+ORIGIN[0],y+ORIGIN[1]))
    def fc(features): return {"type":"FeatureCollection","features":features}
    def geom(kind,coords,props): return {"type":"Feature","geometry":{"type":kind,"coordinates":coords},"properties":props}
    def areas(rows):
        return fc([geom("MultiPolygon",[[[ll(x,y) for x,y in ring] for ring in poly] for poly in r["polygons"]],{k:r[k] for k in ("name","count","rate","density","population","nearest")}) for r in rows])
    districts=areas(data["districts"]);postal=areas(data["postal"])
    points=fc([geom("Point",ll(p["x"],p["y"]),{"name":p["name"],"hours":p["hours"],"wheelchair":p["wheelchair"],"district":p["district"]}) for p in data["points"]])
    hexes={}
    for radius,cells in data["hexes"].items():
        rad=int(radius)
        def feature(c):
            vertices=[ll(c["x"]+rad*.95*math.cos(math.radians(i*60+30)),c["y"]+rad*.95*math.sin(math.radians(i*60+30))) for i in range(6)]
            vertices.append(vertices[0])
            return geom("Polygon",[vertices],{"count":c["count"],"height":c["count"]*125})
        hexes[radius]=fc([feature(c) for c in cells])
    centres={r["name"]:ll(r["x"],r["y"]) for r in data["districts"]}
    return dict(districts=districts,postal=postal,points=points,hexes=hexes,centres=centres)

def render_atlas(data,geography=None):
    if geography is None: geography=geojson(data)
    street = "data:image/jpeg;base64," + base64.b64encode((ROOT/"atlas_street_overview.jpg").read_bytes()).decode("ascii")
    encoded=json.dumps({"snapshot":data,"geo":geography,"street_overview":street},ensure_ascii=True,allow_nan=False).replace("<","\\u003c").replace(">","\\u003e").replace("&","\\u0026")
    tpl=(ROOT/"atlas_2027.html").read_text()
    return tpl.replace("/* ATLAS_STYLES */",(ROOT/"atlas_2027.css").read_text(),1).replace("/* ATLAS_SCRIPT */",(ROOT/"atlas_2027.js").read_text(),1).replace("__ATLAS_DATA__",encoded,1)
