"""Spatial joins, indicators and data-quality checks used by the dashboard and validation."""
from pathlib import Path

import geopandas as gpd
import numpy as np
import pandas as pd

from config import pdict as CFG
from osm_berlin.geo_analysis.domain.indicators import per_10k_residents, per_km2

DATA = Path(__file__).resolve().parents[1] / 'datasets'


def load_areas(file, key):
    frame = pd.read_csv(DATA / file, sep=';', dtype={key: str})
    geom = gpd.GeoSeries.from_wkt(frame.pop('geometry'), crs=CFG['crs_geo']).make_valid()
    return gpd.GeoDataFrame(frame[[key]], geometry=geom).dissolve(by=key).reset_index()


def load_points(file):
    frame = pd.read_csv(DATA / file, sep=';', dtype={'addr:postcode':'string'})
    for col in ['lat','lon']:
        frame[col] = pd.to_numeric(frame[col], errors='coerce')
    good = frame.lat.between(-90,90) & frame.lon.between(-180,180)
    geom = gpd.points_from_xy(frame.lon.where(good), frame.lat.where(good), crs=CFG['crs_geo'])
    points = gpd.GeoDataFrame(frame, geometry=geom)
    points.loc[~good, 'geometry'] = None
    return points


def assign_area(points, areas, key):
    joined = points.sjoin(areas[[key,'geometry']], how='left', predicate='intersects')
    # Shared boundaries and overlapping polygons receive a single reproducible assignment.
    return joined.sort_values(key).loc[lambda x: ~x.index.duplicated()].sort_index().drop(columns='index_right')


def category_values(points, col):
    return points[col].fillna('').str.split(';').map(lambda items: [s.strip() for s in items if s.strip()])


def residents_by_area(plz, districts, key):
    pop = pd.read_csv(DATA / CFG['file_residents'], dtype={'plz':str}).rename(columns={'plz':'PLZ','einwohner':'Einwohner'})
    base = plz.merge(pop[['PLZ','Einwohner']], on='PLZ', how='left', validate='one_to_one')
    if key == 'PLZ':
        return base[['PLZ','Einwohner']]
    centres = base.to_crs(CFG['crs_metric'])
    centres.geometry = centres.centroid
    joined = centres.sjoin_nearest(districts.to_crs(centres.crs)).sort_values(['PLZ','Bezirk']).drop_duplicates('PLZ')
    # Missing constituent populations must not be treated as zero.
    return joined.groupby('Bezirk').Einwohner.agg(lambda s: s.sum(skipna=False)).reset_index()


def aggregate(points, areas, key, indicator, residents):
    result = areas.merge(residents, on=key, how='left', validate='one_to_one')
    result['count'] = result[key].map(points[key].value_counts()).fillna(0).astype(int)
    result['area_km2'] = result.to_crs(CFG['crs_metric']).area / 1e6
    if indicator == CFG['indicators'][2]:
        result['value'] = per_10k_residents(result['count'], result.Einwohner, CFG['min_residents'])
    elif indicator == CFG['indicators'][1]:
        result['value'] = per_km2(result['count'], result.area_km2)
    else:
        result['value'] = result['count']
    return result


def quality_report(points, plz, col):
    def share(num, den):
        return f'{num}/{den} ({num/den:.1%})' if den else '0/0 (undefined)'
    names = points.name.fillna('').str.strip().str.casefold()
    metric = points.loc[names.ne('') & points.geometry.notna()].to_crs(CFG['crs_metric'])
    left, right = metric.sindex.query(metric.geometry, predicate='dwithin', distance=CFG['dup_distance_m'])
    normalized = names.loc[metric.index].to_numpy()
    pairs = int(np.sum((left < right) & (normalized[left] == normalized[right])))
    tags = points['addr:postcode'].astype('string').str.strip().replace('', pd.NA)
    comparable = tags.notna() & points.PLZ.notna()
    plausible = points.lat.between(*CFG['berlin_lat']) & points.lon.between(*CFG['berlin_lon'])
    return pd.DataFrame([
        ('Objects in source',str(len(points))),
        ('Missing name',share(names.eq('').sum(),len(points))),
        (f'Missing {col}',share(points[col].fillna('').str.strip().eq('').sum(),len(points))),
        ('Same-name pairs within 10 metres',str(pairs)),
        ('Outside Berlin district polygons (valid coordinates)',str((points.geometry.notna() & points.Bezirk.isna()).sum())),
        ('Without a postal polygon match',str(points.PLZ.isna().sum())),
        ('Missing or outside coordinate plausibility box',str((~plausible).sum())),
        ('Postcode tag present',share(tags.notna().sum(),len(points))),
        ('Tagged postcode agrees with join (comparable rows)',share(tags[comparable].eq(points.loc[comparable,'PLZ']).sum(),comparable.sum())),
        ('Postal areas with zero mapped objects',str((~plz.PLZ.isin(points.PLZ)).sum())),
    ], columns=['Check','Result'])
