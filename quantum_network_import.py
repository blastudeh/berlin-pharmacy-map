"""Build reproducible network-distance sample layers from the Geofabrik OSM PBF.

Usage: python quantum_network_import.py berlin-latest.osm.pbf
Dependencies: existing requirements + osmium scipy. No API batch requests.
Output is a compact derivative, not the underlying road graph.
"""
from pathlib import Path
import argparse
import json
from datetime import datetime, timezone
import numpy as np

MOTOR={'motorway','motorway_link','trunk','trunk_link','construction','proposed','raceway','busway'}
FOOT={'primary','primary_link','secondary','secondary_link','tertiary','tertiary_link','unclassified','residential','living_street','service','pedestrian','track','footway','path','steps','bridleway','cycleway','road'}
BIKE=FOOT-{'steps','footway','pedestrian','bridleway'}
DENIED={'no','private','customers','permit'}
ALLOWED={'yes','designated','permissive','destination'}

def allowed(tags,profile):
    highway=tags.get('highway',''); access=tags.get('access',''); mode=tags.get(profile,'')
    if highway in MOTOR or mode in DENIED: return False
    if access in DENIED and mode not in ALLOWED: return False
    if mode in ALLOWED: return highway in FOOT
    return highway in (FOOT if profile=='foot' else BIKE)

def build_network(pbf, snapshot, enterprise):
    import osmium
    from scipy.sparse import coo_matrix
    from scipy.sparse.csgraph import dijkstra
    from scipy.spatial import cKDTree
    from pyproj import Transformer
    transformer=Transformer.from_crs(4326,25833,always_xy=True)
    coords={}; edges={'foot':{},'bicycle':{}}; hospitals=[]; barriers=[]
    def location(n): return (n.location.lon,n.location.lat) if n.location.valid() else None
    class Extract(osmium.SimpleHandler):
        def node(self,n):
            if n.location.valid() and (n.tags.get('amenity') in ('hospital','clinic') or n.tags.get('healthcare') in ('hospital','clinic')) and n.tags.get('name'):
                hospitals.append([n.location.lon,n.location.lat,n.tags.get('name'),n.tags.get('amenity') or n.tags.get('healthcare')])
        def way(self,w):
            tags=dict(w.tags); modes=[m for m in edges if allowed(tags,m)]; ns=[n for n in w.nodes if n.location.valid()]
            if len(ns)<2:return
            if tags.get('amenity') in ('hospital','clinic') or tags.get('healthcare') in ('hospital','clinic'):
                if tags.get('name'):
                    hospitals.append([float(np.mean([n.location.lon for n in ns])),float(np.mean([n.location.lat for n in ns])),tags['name'],tags.get('amenity') or tags.get('healthcare')])
            if len(barriers)<4500 and (tags.get('waterway') in ('river','canal') or tags.get('railway') in ('rail','light_rail') and not tags.get('tunnel')=='yes'):
                barriers.append(['water' if tags.get('waterway') else 'rail',[[n.location.lon,n.location.lat] for n in ns[::max(1,len(ns)//70)]]+[[ns[-1].location.lon,ns[-1].location.lat]]])
            if not modes:return
            for n in ns:coords[n.ref]=(n.location.lon,n.location.lat)
            for a,b in zip(ns,ns[1:]):
                if a.ref==b.ref:continue
                for m in modes:
                    direction=tags.get('oneway:bicycle',tags.get('oneway','yes' if tags.get('junction')=='roundabout' else 'no')) if m=='bicycle' else tags.get('oneway:foot','no')
                    if direction!='-1':edges[m][(a.ref,b.ref)]=1
                    if direction not in ('yes','1','true'):edges[m][(b.ref,a.ref)]=1
    osm=osmium.io.Reader(str(pbf),osmium.osm.osm_entity_bits.ALL);stamp=osm.header().get('osmosis_replication_timestamp') or 'not supplied';osm.close()
    Extract().apply_file(str(pbf),locations=True,idx='flex_mem')
    samples=np.asarray([s[:2] for s in enterprise['samples']],float)
    pharmacies=np.asarray([[p['x'],p['y']] for p in snapshot['points']],float)
    def proj(values):
        a=np.asarray(values,float);x,y=transformer.transform(a[:,0],a[:,1]);return np.column_stack([x-390000,y-5820000])
    result={'source':'Geofabrik Berlin OSM extract / OpenStreetMap contributors (ODbL)','source_url':'https://download.geofabrik.de/europe/germany/berlin/','timestamp':stamp,'processed_utc':datetime.now(timezone.utc).isoformat(),'sample_keys':[s[:3] for s in enterprise['samples']],'point_keys':pharmacies.tolist(),'profiles':{}}
    for mode, ed in edges.items():
        ids=sorted({n for pair in ed for n in pair}); indexes={n:i for i,n in enumerate(ids)}
        xy=proj([coords[n] for n in ids]); tree=cKDTree(xy); pi,pnode=tree.query(pharmacies); si,snode=tree.query(samples)
        a=np.fromiter((indexes[i] for i,j in ed),dtype=np.int32); b=np.fromiter((indexes[j] for i,j in ed),dtype=np.int32)
        lengths=np.maximum(.01,np.linalg.norm(xy[a]-xy[b],axis=1)); virtual=len(ids)
        # Reverse directed paths: start from one virtual pharmacy sink. Snap costs retained.
        connections={}
        for v,d in zip(pnode,pi):
            if d<=250:connections[int(v)]=min(connections.get(int(v),float('inf')),float(d))
        A=np.concatenate([b,np.full(len(connections),virtual)]); B=np.concatenate([a,np.array(list(connections))]); W=np.concatenate([lengths,np.maximum(.01,list(connections.values()))]); graph=coo_matrix((W,(A,B)),shape=(virtual+1,virtual+1)).tocsr()
        dist=dijkstra(graph,directed=True,indices=virtual)[snode]+si
        out=[round(float(v),1) if np.isfinite(v) and snap<=350 else None for v,snap in zip(dist,si)]
        result['profiles'][mode]={'node_count':virtual,'directed_edges':len(ed),'snapped_pharmacies':int((pi<=250).sum()),'known_samples':sum(v is not None for v in out),'distances_m':out}
    # De-duplicate named tagged hospital/clinic objects using projected proximity.
    hs=[]
    if hospitals:
        for obj,(x,y) in zip(hospitals,proj([h[:2] for h in hospitals])):
            if not any(r[2]==obj[2] and np.hypot(x-r[0],y-r[1])<120 for r in hs):hs.append([round(float(x),1),round(float(y),1),obj[2],obj[3]])
    result['healthcare']=hs
    result['barriers']=[[kind,[[round(float(x),1),round(float(y),1)] for x,y in proj(line)]] for kind,line in barriers if len(line)>1]
    return result

def main():
    from intelligence_2027_payload import build_payload
    from enterprise_2027_model import build_enterprise
    p=argparse.ArgumentParser();p.add_argument('pbf');p.add_argument('--output',default='quantum_network.json');args=p.parse_args()
    data=build_payload();extra=build_enterprise(data);result=build_network(Path(args.pbf),data,extra)
    Path(args.output).write_text(json.dumps(result,ensure_ascii=False,separators=(',',':'),allow_nan=False),encoding='utf-8')
    print('Network provenance:',result['timestamp']);print('Healthcare objects:',len(result['healthcare']))
    for name,p in result['profiles'].items():print(name,{k:v for k,v in p.items() if k!='distances_m'})
if __name__=='__main__': main()
