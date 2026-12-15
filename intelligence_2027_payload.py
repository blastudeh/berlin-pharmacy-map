"""Adapter: reuse existing domain joins, populations and rates, read-only."""
import json
from pathlib import Path
from intelligence_2027_metrics import metadata, weighted_gini, hex_cells, nearest_distance

ROOT = Path(__file__).resolve().parents[1]
ORIGIN = (390000, 5820000)  # ETRS89 / UTM 33N; local metre coordinates


def build_payload():
    import pandas as pd
    from config import pdict as cfg
    from core.analysis import DATA, load_areas, load_points, assign_area, residents_by_area, aggregate
    plz = load_areas(cfg['file_plz'], 'PLZ')
    districts = load_areas(cfg['file_dis'], 'Bezirk')
    pts = assign_area(assign_area(load_points(cfg['sources']['Pharmacies']['file']), plz, 'PLZ'), districts, 'Bezirk')
    def number(v): return float(v) if pd.notna(v) else None
    def tag(v): return str(v) if pd.notna(v) else ''
    def local(x,y): return [round(x-ORIGIN[0],1),round(y-ORIGIN[1],1)]
    points = []
    for _, row in pts.to_crs(cfg['crs_metric']).iterrows():
        if row.geometry is None or row.geometry.is_empty: continue
        x,y = local(row.geometry.x,row.geometry.y)
        points.append(dict(x=x,y=y,name=tag(row['name']),hours=tag(row['opening_hours']),
                           wheelchair=tag(row['wheelchair']),district=tag(row['Bezirk']),postal=tag(row['PLZ'])))
    def rows(areas,key):
        population = residents_by_area(plz,districts,key)
        rate = aggregate(pts,areas,key,cfg['indicators'][2],population).to_crs(cfg['crs_metric'])
        density = aggregate(pts,areas,key,cfg['indicators'][1],population).set_index(key)
        result=[]
        for _, row in rate.iterrows():
            geom=row.geometry
            label=geom.representative_point()
            simple=geom.simplify(65,preserve_topology=True)
            polygons=[simple] if simple.geom_type=='Polygon' else [g for g in simple.geoms if g.geom_type=='Polygon']
            rings=[[[local(x,y) for x,y,*_ in ring.coords] for ring in [poly.exterior,*poly.interiors]] for poly in polygons]
            x,y=local(label.x,label.y)
            result.append(dict(name=str(row[key]),population=number(row.Einwohner),count=int(row['count']),
                         rate=number(row.value),density=number(density.loc[row[key],'value']),area=number(row.area_km2),
                         x=x,y=y,polygons=rings,nearest=nearest_distance(x,y,points)))
        return result
    snapshot=json.loads((DATA/cfg['file_info']).read_text()).get('Pharmacies','Unknown snapshot')
    return assemble(points, rows(districts,'Bezirk'),rows(plz,'PLZ'),snapshot, len(pts), cfg['min_residents'])


def assemble(points,districts,postal,snapshot,source_count,minimum=500):
    return dict(points=points,districts=districts,postal=postal,snapshot=snapshot,
                source_count=source_count,minimum=minimum,metadata=metadata(points),
                gini=weighted_gini(districts),hexes={str(r):hex_cells(points,r) for r in (500,1000,1500)},
                district_metadata={r['name']:metadata([p for p in points if p['district']==r['name']]) for r in districts})


def render_html(data):
    # Escape script delimiters even if user-supplied OSM tags contain markup.
    raw=json.dumps(data,ensure_ascii=True,allow_nan=False).replace('<','\\u003c').replace('>','\\u003e').replace('&','\\u0026')
    template=(Path(__file__).parent/'intelligence_2027_dashboard.html').read_text(encoding='utf-8')
    return template.replace('__BERLIN_DATA__',raw,1)
