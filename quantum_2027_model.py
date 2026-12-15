"""Read-only Quantum analysis: schedule, projections and scenario screening."""
from pathlib import Path
import json
import csv
import re
import numpy as np
ROOT = Path(__file__).resolve().parent
DAYS = ('Mo','Tu','We','Th','Fr','Sa','Su')
DAY = r'(?:Mo|Tu|We|Th|Fr|Sa|Su)'
RULE = re.compile(rf'({DAY}(?:-{DAY})?(?:,{DAY}(?:-{DAY})?)*)\s+((?:\d{{2}}:\d{{2}}-\d{{2}}:\d{{2}})(?:,\s*\d{{2}}:\d{{2}}-\d{{2}}:\d{{2}})*|off|closed)')

def parse_hours(tag):
    """Strict subset of OSM opening_hours; unsupported/holiday rules are unknown.

    Return seven lists of half-open intervals in minutes; never infer closure
    from missing or unsupported tags. This is a regular non-holiday week.
    """
    if not tag or not str(tag).strip(): return None
    tag=str(tag).strip()
    if tag=='24/7': return [[(0,1440)] for _ in DAYS]
    result=[[] for _ in DAYS]
    for rule in tag.split(';'):
        m=RULE.fullmatch(rule.strip())
        if m is None: return None
        day_spec,times=m.groups(); selected=set()
        for part in day_spec.split(','):
            if '-' in part:
                a,b=(DAYS.index(v) for v in part.split('-'))
                selected.update(range(a,b+1) if b>=a else [*range(a,7),*range(b+1)])
            else: selected.add(DAYS.index(part))
        ranges=[]
        if times not in ('off','closed'):
            for interval in times.split(','):
                def minute(s):
                    h,m=map(int,s.strip().split(':'))
                    if h>24 or m>59 or (h==24 and m): raise ValueError('invalid time')
                    return h*60+m
                try: start,end=map(minute,interval.split('-'))
                except ValueError: return None
                if start>=end: return None  # overnight/ambiguous stays unknown
                ranges.append((start,end))
        for i in selected: result[i]=ranges.copy()
    return result

def schedule_status(schedule,day,minute):
    if not 0<=day<7 or not 0<=minute<1440: raise ValueError('invalid clock')
    if schedule is None: return 'unknown'
    return 'scheduled' if any(a<=minute<b for a,b in schedule[day]) else 'out_of_hours'

def projection(forecast,district,year):
    """Linear interpolation between published rounded benchmark years; no prediction fit."""
    years=forecast['years']; values=forecast['districts'][district] if district else forecast['berlin']
    if not years[0]<=year<=years[-1]: raise ValueError('year outside published period')
    return float(np.interp(year,years,values))

def closure_screen(samples,points,closed=(),additions=(),speed=4.5,minutes=10,district=''):
    """Compare a geographic proxy using the same sample weights before/after.
    Closure IDs are point indexes; original points are never modified.
    """
    if speed<=0 or minutes<=0: raise ValueError('invalid threshold')
    old=np.asarray(points,dtype=float); valid=set(range(len(old))); closed=set(closed)
    if not closed<=valid: raise ValueError('invalid closure index')
    new=np.asarray([p for i,p in enumerate(old) if i not in closed]+list(additions),dtype=float).reshape(-1,2)
    scope=[s for s in samples if s[3] is not None and (not district or s[5]==district)]
    coords=np.asarray([s[:2] for s in scope],dtype=float).reshape(-1,2); w=np.asarray([s[3] for s in scope]); threshold=speed*1000*minutes/60
    def distances(p):
        if not len(p): return np.full(len(coords),np.inf)
        return np.concatenate([np.sqrt(((c[:,None,:]-p[None,:,:])**2).sum(axis=2).min(axis=1)) for c in np.array_split(coords,max(1,(len(coords)+199)//200))])
    return {'known_population':float(w.sum()),'before':float(w[distances(old)<=threshold].sum()),'after':float(w[distances(new)<=threshold].sum())}

def align_network(candidate,snapshot,enterprise):
    """Match network distances by exact projected sample coordinate and postal ID.

    Pharmacy coordinates must be identical. New/missing sample keys are unknown,
    never assigned another sample's distance. Reject duplicate or malformed keys.
    """
    if candidate.get('point_keys') != [[p['x'],p['y']] for p in snapshot['points']]:
        return None
    original=[tuple(s) for s in candidate.get('sample_keys',[])]
    current=[tuple(s[:3]) for s in enterprise['samples']]
    if len(set(original))!=len(original) or not original:
        return None
    positions={key:i for i,key in enumerate(original)}
    matches=[positions.get(key) for key in current]
    if not any(i is not None for i in matches):
        return None
    profiles={}
    for mode in ('foot','bicycle'):
        profile=candidate.get('profiles',{}).get(mode,{})
        distances=profile.get('distances_m',[])
        if len(distances)!=len(original):
            return None
        values=[distances[i] if i is not None else None for i in matches]
        profiles[mode]={**profile,'distances_m':values,
                        'known_samples':sum(v is not None for v in values)}
    return {**candidate,'profiles':profiles,'sample_keys':[list(k) for k in current],
            'matched_samples':sum(i is not None for i in matches)}


def build_quantum(snapshot,enterprise,clinic_path=None,forward=None):
    forecast=json.loads((ROOT/'quantum_forecast.json').read_text(encoding='utf-8'))
    schedules=[parse_hours(p.get('hours','')) for p in snapshot['points']]
    path=ROOT/'quantum_network.json'; network=None
    if path.exists():
        candidate=json.loads(path.read_text(encoding='utf-8'))
        network=align_network(candidate,snapshot,enterprise)
    clinic_rows=[]
    if clinic_path is None:
        clinic_path=ROOT/'datasets'/'osm_clinics.csv'
    if Path(clinic_path).exists():
        with open(clinic_path,encoding='utf-8-sig',newline='') as source:
            rows=[r for r in csv.DictReader(source,delimiter=';') if r.get('lat') and r.get('lon')]
        if rows:
            if forward is None:
                from pyproj import Transformer
                t=Transformer.from_crs(4326,25833,always_xy=True)
                forward=lambda a: np.array(t.transform(*np.asarray(a).T)).T
            xy=np.asarray(forward([[float(r['lon']),float(r['lat'])] for r in rows]))-[390000,5820000]
            clinic_rows=[[round(float(x),1),round(float(y),1),r.get('name') or 'Unnamed clinic','clinic'] for (x,y),r in zip(xy,rows)]
    return {'healthcare':network['healthcare'] if network else clinic_rows,'forecast':forecast,'schedules':schedules,'network':network,'supported_schedules':sum(s is not None for s in schedules)}
