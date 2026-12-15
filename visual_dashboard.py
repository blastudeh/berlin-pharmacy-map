"""Optional Streamlit presentation. Run separately from the original main.py."""

import json

import streamlit as st
from streamlit_folium import st_folium

from config import pdict as CFG
from core.analysis import (DATA, aggregate, assign_area, load_areas, load_points,
                           residents_by_area)
from osm_berlin.visualization.dashboard_maps import make_3d_map, make_map
from osm_berlin.visualization.dashboard_metrics import ranking, summarize


@st.cache_data(show_spinner='Loading the Berlin pharmacy snapshot…')
def prepare(snapshot_versions):
    plz = load_areas(CFG['file_plz'], 'PLZ')
    districts = load_areas(CFG['file_dis'], 'Bezirk')
    points = load_points(CFG['sources']['Pharmacies']['file'])
    points = assign_area(assign_area(points, plz, 'PLZ'), districts, 'Bezirk')
    return points, plz, districts


@st.cache_data(show_spinner=False)
def prepare_metrics(points, plz, districts, key):
    areas = districts if key == 'Bezirk' else plz
    assigned = points.loc[points[key].notna()]
    population = residents_by_area(plz, districts, key)
    return {measure: aggregate(assigned, areas, key, measure, population)
            for measure in CFG['indicators']}


def main():
    st.set_page_config(page_title='Berlin Pharmacy Intelligence', page_icon='✚', layout='wide')
    st.markdown('''<style>
      div[data-testid="stMetric"] {border:1px solid rgba(100,116,139,.25);
        border-radius:14px;padding:15px 17px;background:var(--secondary-background-color);}
      div[data-testid="stMetricValue"] {font-weight:650;letter-spacing:-.03em;}
      div[data-testid="stSidebar"] {border-right:1px solid rgba(100,116,139,.2);}
    </style>''', unsafe_allow_html=True)
    st.title('Berlin Pharmacy Intelligence')
    st.caption('Spatial healthcare analytics · OpenStreetMap snapshot')

    files = [CFG['file_plz'], CFG['file_dis'], CFG['file_residents'],
             CFG['sources']['Pharmacies']['file']]
    try:
        versions = tuple((DATA / name).stat().st_mtime_ns for name in files)
    except FileNotFoundError:
        st.error('A required project dataset is missing. Restore the original datasets folder.')
        return
    points, plz, districts = prepare(versions)

    with st.sidebar:
        st.header('Map controls')
        level = st.radio('Geographical level', ['Districts', 'Postal areas'])
        key = 'Bezirk' if level == 'Districts' else 'PLZ'
        boundaries = districts if key == 'Bezirk' else plz
        focus = st.selectbox('Focus area', ['All Berlin', *sorted(boundaries[key].unique())])
        appearance = st.radio('Map appearance', ['Dark', 'Light'], horizontal=True)
        mode = st.selectbox('Map visualization', ['Coverage', 'Heatmap', 'Clusters',
                                                 '3D columns', 'Proximity'])
        indicator = st.selectbox('Indicator', CFG['indicators'], index=2)
        distance = st.radio('Straight-line radius (metres)', [500, 1000], horizontal=True) \
            if mode == 'Proximity' else 500

    tables = prepare_metrics(points, plz, districts, key)
    if focus != 'All Berlin':
        tables = {name: table.loc[table[key].eq(focus)].copy() for name, table in tables.items()}
    areas = tables[indicator]
    mapped = points.loc[points[key].isin(areas[key])].copy()
    if areas.empty:
        st.warning('No area matches this selection.')
        return
    stats = summarize(mapped, areas)
    number, zeros, hours, wheelchair = st.columns(4)
    number.metric('Mapped pharmacies', f"{stats['mapped']:,}")
    zeros.metric('Areas with no mapped pharmacies', f"{stats['zero_areas']} / {stats['areas']}")
    hours.metric('Hours recorded', f"{stats['hours_recorded']:,}")
    wheelchair.metric('Wheelchair tag = yes', f"{stats['wheelchair_yes']:,}")
    st.caption('OSM objects, not a verified live register. A missing tag is unknown; hours are not live open/closed status.')

    explorer, compare, data = st.tabs(['Map explorer', 'Compare indicators', 'Ranking & data'])
    with explorer:
        st.subheader(f'{focus} · {mode}')
        if mode in ('Coverage', '3D columns'):
            st.caption(indicator + ' · Grey represents unavailable rates on the 2D map; '
                       'grey dots in 3D represent zero or unavailable values.')
        elif mode == 'Heatmap':
            st.caption('Relative concentration of mapped pharmacy points, not a population-adjusted rate.')
        elif mode == 'Proximity':
            st.caption(f'{distance:,} m circles around mapped pharmacies. These are straight-line distances, '
                       'not walking routes, travel times or estimates of the covered population.')
        else:
            st.caption('Zoom in and click a pharmacy to inspect its recorded OpenStreetMap tags.')
        if mode == '3D columns':
            st.pydeck_chart(make_3d_map(areas, key, appearance), use_container_width=True)
            st.caption('Column heights are linearly scaled to the highest selected value; height is illustrative, not physical.')
        else:
            st_folium(make_map(mapped, areas, key, indicator, mode, appearance, distance),
                      height=590, use_container_width=True, returned_objects=[], key='explorer')
        if not len(mapped):
            st.info('No pharmacies are mapped in the current selection.')
        if indicator == CFG['indicators'][2]:
            st.caption('Population-adjusted rates are unavailable where population is missing or below 500.')
        if key == 'Bezirk':
            st.caption('District populations are estimates from postal areas assigned to the nearest district by centroid.')

    with compare:
        left, right = st.columns(2)
        for column, measure, suffix in [(left, CFG['indicators'][2], 'population'),
                                        (right, CFG['indicators'][1], 'area')]:
            with column:
                st.subheader(measure)
                st_folium(make_map(mapped, tables[measure], key, measure, appearance=appearance),
                          height=440, use_container_width=True, returned_objects=[], key='compare_' + suffix)
        st.caption('Maps use separate colour scales because the units differ. Use each legend, not the colours alone, to compare values.')

    with data:
        st.subheader('Area ranking')
        ranked = ranking(areas, key).drop(columns='geometry')
        eligible = ranked.dropna(subset=['value'])
        st.caption(f'{indicator} · Highest 12 available values')
        if not eligible.empty:
            chart = eligible.head(12).set_index(key)[['value']].rename(columns={'value': indicator})
            st.bar_chart(chart, color='#249c87')
        else:
            st.info('No numeric rates are available for this selection.')
        table = ranked.rename(columns={'count': 'Mapped pharmacies', 'Einwohner': 'Residents',
                                        'area_km2': 'Area (km²)', 'value': indicator})
        st.dataframe(table, hide_index=True, use_container_width=True)
        st.download_button('Download current ranking (CSV)', table.to_csv(index=False),
                           file_name='berlin_pharmacy_ranking.csv', mime='text/csv')
        st.caption('Missing rates remain blank. A zero mapped count does not prove that no pharmacy exists in the real world.')

    info = DATA / CFG['file_info']
    snapshot = json.loads(info.read_text()).get('Pharmacies', 'Unknown snapshot') if info.exists() else 'Unknown snapshot'
    st.divider()
    st.caption('© OpenStreetMap contributors · ' + snapshot + ' · Basemaps © CARTO')
    st.caption('Original dashboard: run python -m streamlit run main.py. This optional view does not change it.')


if __name__ == '__main__':
    main()
