"""Repeat the numerical and map checks using the CSV files shipped with the app."""
import argparse
import json
from pathlib import Path

import numpy as np

from config import pdict as CFG
from core.analysis import DATA, load_areas, load_points, assign_area, aggregate, residents_by_area, quality_report
from core.methods import make_map


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument('--snapshot', action='store_true', help='Also check the exact pharmacy results from the report.')
    args = parser.parse_args()
    plz = load_areas(CFG['file_plz'],'PLZ')
    districts = load_areas(CFG['file_dis'],'Bezirk')
    assert (len(plz),len(districts)) == (190,12)
    population = {key:residents_by_area(plz,districts,key) for key in ('PLZ','Bezirk')}
    evidence = Path(__file__).resolve().parent/'evidence'
    evidence.mkdir(exist_ok=True)
    for label,spec in CFG['sources'].items():
        raw = load_points(spec['file'])
        assert not raw.duplicated(['osm_type','osm_id']).any()
        pts = assign_area(assign_area(raw,plz,'PLZ'),districts,'Bezirk')
        assert len(raw) == len(pts)
        quality = quality_report(pts,plz,spec['subcat'])
        for key,areas in [('PLZ',plz),('Bezirk',districts)]:
            for indicator in CFG['indicators']:
                agg = aggregate(pts,areas,key,indicator,population[key])
                assert len(agg) == len(areas)
                assert agg['count'].sum() == pts[key].notna().sum()
                assert agg.area_km2.gt(0).all()
                if indicator == CFG['indicators'][1]:
                    assert np.allclose(agg.value * agg.area_km2, agg['count'])
                if indicator == CFG['indicators'][2]:
                    ok = agg.Einwohner.ge(CFG['min_residents'])
                    assert agg.loc[~ok,'value'].isna().all()
                    assert np.allclose(agg.loc[ok,'value'] * agg.loc[ok,'Einwohner'], 10000 * agg.loc[ok,'count'])
        if label == 'Pharmacies':
            table = aggregate(pts,plz,'PLZ',CFG['indicators'][2],population['PLZ'])
            for mode in CFG['maptypes']:
                assert len(make_map(pts,table,mode,'PLZ',CFG['indicators'][2]).get_root().render()) > 2000
            table = table.drop(columns='geometry').sort_values(['value','PLZ'])
            table.to_csv(evidence/'pharmacy_comparison.csv',index=False)
            quality.to_csv(evidence/'pharmacy_quality.csv',index=False)
            if args.snapshot:
                assert len(pts)==673 and table.value.notna().sum()==189
                assert table.loc[table.value.eq(0),'PLZ'].tolist()==['10553','12059','12249','13159','13435','14167']
                assert table.loc[table.value.isna(),'PLZ'].tolist()==['14053']
                assert table['count'].eq(0).sum()==7
        print(f'PASS  {label:20} {len(raw):5} objects | both joins and all three indicators')
    print('PASS  Three map styles and pharmacy evidence tables')
    print('Snapshot:',json.loads((DATA/CFG['file_info']).read_text())['Pharmacies'])


if __name__ == '__main__':
    main()
