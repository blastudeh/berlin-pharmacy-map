import json,re
from atlas_2027_render import render_atlas,geojson
from intelligence_2027_payload import build_payload

def test_snapshot_identity():
    data=build_payload()
    before=json.dumps(data,sort_keys=True)
    geo=geojson(data)
    html=render_atlas(data,geo)
    payload=json.loads(re.search(r'<script id="data" type="application/json">(.*?)</script>',html,re.S).group(1))
    assert json.dumps(payload["snapshot"],sort_keys=True)==before
    assert len(geo["points"]["features"])==673
    assert len(geo["districts"]["features"])==12
    assert len(geo["postal"]["features"])==190
    assert sum(f["properties"]["count"] for f in geo["hexes"]["1000"]["features"])==673

def test_real_coordinates():
    geo=geojson(build_payload())
    assert all(13.0 < f["geometry"]["coordinates"][0] < 13.9 and 52.3 < f["geometry"]["coordinates"][1] < 52.8 for f in geo["points"]["features"])

def test_script_escape():
    html=render_atlas({"tag":"</script><script>alert(1)</script>"},{})
    assert '</script><script>alert(1)' not in html
    assert '\\u003c/script\\u003e' in html
