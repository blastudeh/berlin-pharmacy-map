"""Reproduce the reduced VBB GTFS boarding-stop dataset; no original files touched.
Usage: python enterprise_transit_import.py VBB.zip enterprise_transit.json
"""
import csv, io, json, zipfile, sys, collections
from pathlib import Path
def convert(source, output):
    z=zipfile.ZipFile(source)
    def rows(name): return csv.DictReader(io.TextIOWrapper(z.open(name),encoding='utf-8-sig'))
    stops={r['stop_id']:r for r in rows('stops.txt') if r['stop_id'].startswith('de:11000:') and r['location_type']=='0' and r['stop_lat'] and r['stop_lon']}
    def mode(t):
        t=int(t)
        if t in (0,900) or 900<=t<1000:return 'tram'
        if t in (1,2) or 100<=t<500:return 'rail'
        if t in (3,11) or 700<=t<800:return 'bus'
        if t in (4,) or 1000<=t<1100:return 'ferry'
        return 'other'
    routes={r['route_id']:mode(r['route_type']) for r in rows('routes.txt')}
    trips={r['trip_id']:routes[r['route_id']] for r in rows('trips.txt') if r['route_id'] in routes}
    served=collections.defaultdict(set)
    # First two columns are trip_id and stop_id; CSV parser handles all quoted fields.
    for r in csv.reader(io.TextIOWrapper(z.open('stop_times.txt'),encoding='utf-8-sig')):
        if len(r)>1 and r[1] in stops and r[0] in trips:served[r[1]].add(trips[r[0]])
    out=[]
    for sid,ms in sorted(served.items()):
        r=stops[sid]
        out.append([round(float(r['stop_lon']),6),round(float(r['stop_lat']),6),r['stop_name'].replace(' (Berlin)',''),','.join(sorted(ms))])
    data={'source':'VBB GTFS static, downloaded 2026-12-15; Berlin boarding points with scheduled service in feed','license':'CC BY 4.0','url':'https://unternehmen.vbb.de/digitale-services/datensaetze','rows':out}
    Path(output).write_text(json.dumps(data,ensure_ascii=False,separators=(',',':')),encoding='utf-8')
    print(len(out),collections.Counter(m for r in out for m in r[3].split(',')))
if __name__=='__main__':convert(*sys.argv[1:])
