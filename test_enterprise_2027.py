import json,re
import pytest
import numpy as np
from intelligence_2027_payload import build_payload
from enterprise_2027_model import build_enterprise,coverage,nearest
from enterprise_2027_render import render_enterprise

@pytest.fixture(scope='module')
def enterprise():
    p=build_payload()
    return p,build_enterprise(p)

def test_preserves_snapshot(enterprise):
    p,x=enterprise
    before=json.dumps(p,sort_keys=True)
    html=render_enterprise(p,x)
    raw=re.search(r'<script id="data" type="application/json">(.*?)</script>',html,re.S).group(1)
    assert json.dumps(json.loads(raw)['snapshot'],sort_keys=True)==before
    assert len(p['points'])==673

def test_transit_source(enterprise):
    p,x=enterprise
    assert len(x['stops'])==7706
    assert len(x['nearest_stops'])==673
    assert all(0<=idx<len(x['stops']) and d>=0 for idx,d in x['nearest_stops'])
    assert set(x['mode_stops'])=={'bus','tram','rail'}
    assert sum(bool(v) for v in x['object_ids'])>=650

def test_demography(enterprise):
    p,x=enterprise
    a=x['age']['districts']
    assert set(a)=={d['name'] for d in p['districts']}
    assert sum(v[1] for v in a.values())==747667
    assert sum(v[0] for v in a.values())==3913644

def test_area_weights(enterprise):
    p,x=enterprise
    assert len(x['samples'])>3000
    assert abs(sum(s[3] for s in x['samples'] if s[3] is not None)-sum(d['population'] or 0 for d in p['postal']))<.01
    c=coverage(x['samples'])
    assert 0<=c['covered'][0]<=c['covered'][1]<=c['covered'][2]<=c['total']
    assert all(a<=b for a,b in zip(coverage(x['samples'],3)['covered'],coverage(x['samples'],6)['covered']))

def test_proposals_do_not_reduce_coverage(enterprise):
    p,x=enterprise
    s=max(x['samples'],key=lambda s:s[4])
    a=coverage(x['samples'],4.5)
    b=coverage(x['samples'],4.5,[(s[0],s[1])])
    assert b['total']==a['total']
    assert all(c<=d for c,d in zip(a['covered'],b['covered']))

def test_nearest_distance():
    i,d=nearest([(0,0),(7,0)],[(3,4),(8,0)])
    assert i.tolist()==[0,1] and np.allclose(d,[5,1])
