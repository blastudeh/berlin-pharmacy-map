"""Read-only Enterprise analytics with explicit spatial proxy assumptions."""
from pathlib import Path
import json
import csv
import numpy as np
ROOT=Path(__file__).resolve().parent
SPEEDS=(3,4.5,6)
RADII=(5,10,15)

def ring_mask(x,y,ring):
    hit=np.zeros(x.shape,dtype=bool)
    for (a,b),(c,d) in zip(ring,ring[1:]+ring[:1]):
        if b!=d:
            hit^=((b>y)!=(d>y)) & (x < (c-a)*(y-b)/(d-b)+a)
    return hit

def polygons_mask(x,y,polys):
    hit=np.zeros(x.shape,dtype=bool)
    for rings in polys:
        mask=ring_mask(x,y,rings[0])
        for hole in rings[1:]: mask &= ~ring_mask(x,y,hole)
        hit |= mask
    return hit

def nearest(samples,points):
    """Return nearest index and metric straight-line distance; no road-route claim."""
    samples=np.asarray(samples,dtype=float); points=np.asarray(points,dtype=float)
    if not len(points): return np.full(len(samples),-1),np.full(len(samples),np.inf)
    idx=[];dist=[]
    for part in np.array_split(samples,max(1,(len(samples)+199)//200)):
        d=((part[:,None,:]-points[None,:,:])**2).sum(axis=2)
        i=d.argmin(axis=1);idx.extend(i.tolist());dist.extend(np.sqrt(d[np.arange(len(i)),i]).tolist())
    return np.array(idx),np.array(dist)

def build_enterprise(snapshot,forward=None,source_path=None):
    """New dimensions do not rewrite snapshot or its calculated rates."""
    age=json.loads((ROOT/'enterprise_demography.json').read_text())
    transit=json.loads((ROOT/'enterprise_transit.json').read_text())
    if forward is None:
        from pyproj import Transformer
        t=Transformer.from_crs(4326,25833,always_xy=True)
        forward=lambda a: np.array(t.transform(*np.asarray(a).T)).T
    stopxy=np.asarray(forward([r[:2] for r in transit['rows']]))-[390000,5820000]
    # Include real positions and mode tags; independent of original pharmacy counts.
    stops=[[round(float(x),1),round(float(y),1),r[2],r[3]] for (x,y),r in zip(stopxy,transit['rows'])]
    pts=np.asarray([[p['x'],p['y']] for p in snapshot['points']])
    if source_path is None:
        from core.analysis import DATA
        from config import pdict as CFG
        source_path=DATA/CFG['sources']['Pharmacies']['file']
    with open(source_path,encoding='utf-8-sig',newline='') as f:
        raw=[r for r in csv.DictReader(f,delimiter=';') if r.get('lat') and r.get('lon')]
    rawxy=np.asarray(forward([[float(r['lon']),float(r['lat'])] for r in raw]))-[390000,5820000]
    # Match back to the read-only original source by coordinates and name; exact ties remain unknown.
    object_ids=[]
    for p,xy in zip(snapshot['points'],pts):
        d=np.hypot(*(rawxy-xy).T)
        matches=[i for i in np.flatnonzero(d<1.0) if raw[i].get('name','')==p['name']]
        if len(matches)==1:
            r=raw[matches[0]]
            object_ids.append([r['osm_type'],r['osm_id']] if r['osm_type'] in ('node','way','relation') and r['osm_id'].isdigit() else None)
        else:object_ids.append(None)
    ni,nd=nearest(pts,stopxy)
    near=[[int(i),round(float(d),1)] for i,d in zip(ni,nd)]
    mode_near={}
    for mode in ('bus','tram','rail'):
        ii=[i for i,r in enumerate(transit['rows']) if mode in r[3].split(',')]
        idx,dist=nearest(pts,stopxy[ii])
        mode_near[mode]=[[ii[int(i)],round(float(d),1)] for i,d in zip(idx,dist)]
    # 500m area sampling, smaller polygons get their point-on-surface.
    # Uniform population within each postal polygon is explicitly an assumption.
    samples=[]
    for row in snapshot['postal']:
        allxy=np.array([p for poly in row['polygons'] for ring in poly for p in ring])
        lo=allxy.min(axis=0);hi=allxy.max(axis=0)
        xs=np.arange(np.floor(lo[0]/500)*500+250,hi[0],500)
        ys=np.arange(np.floor(lo[1]/500)*500+250,hi[1],500)
        gx,gy=np.meshgrid(xs,ys)
        x=gx.ravel();y=gy.ravel();m=polygons_mask(x,y,row['polygons'])
        coords=np.column_stack([x[m],y[m]])
        if not len(coords):coords=np.array([[row['x'],row['y']]])
        pop=row['population']
        # Missing population remains unknown, never silently zero in totals.
        weight=None if pop is None else pop/len(coords)
        for cx,cy in coords:samples.append([round(float(cx),1),round(float(cy),1),row['name'],weight])
    _,ds=nearest([r[:2] for r in samples],pts)
    for s,d in zip(samples,ds):s.append(round(float(d),1))
    # Locate samples by simplified district boundaries to support district selection.
    ca=np.array([s[:2] for s in samples])
    assignment=np.full(len(samples),'',dtype=object)
    for row in snapshot['districts']:
        m=polygons_mask(ca[:,0],ca[:,1],row['polygons'])
        assignment[(assignment=='')&m]=row['name']
    for s,d in zip(samples,assignment):s.append(str(d))
    return {'object_ids':object_ids,'stops':stops,'nearest_stops':near,'mode_stops':mode_near,'transit_source':{k:v for k,v in transit.items() if k!='rows'},'age':age,'samples':samples,'grid_m':500}

def coverage(samples,speed=4.5,proposals=()):
    if speed<=0:raise ValueError('speed must be positive')
    known=[s for s in samples if s[3] is not None]
    total=sum(s[3] for s in known)
    dist=[min([s[4]]+[float(np.hypot(s[0]-x,s[1]-y)) for x,y in proposals]) for s in known]
    return {'total':total,'covered':[sum(s[3] for s,d in zip(known,dist) if d<=speed*1000*t/60) for t in RADII]}
