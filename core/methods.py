import html
import json

import folium
import streamlit as st
from branca.colormap import LinearColormap
from folium.plugins import HeatMap, MarkerCluster
from streamlit_folium import st_folium

from config import pdict as CFG
from core import chat
from core.analysis import DATA, load_areas, load_points, assign_area, category_values, residents_by_area, aggregate, quality_report


@st.cache_data
def prepare_source(src, snapshot):
    plz = load_areas(CFG['file_plz'], 'PLZ')
    districts = load_areas(CFG['file_dis'], 'Bezirk')
    spec = CFG['sources'][src]
    pts = assign_area(assign_area(load_points(spec['file']), plz, 'PLZ'), districts, 'Bezirk')
    return pts, plz, districts, quality_report(pts, plz, spec['subcat'])


def make_map(points, agg, mode, key, indicator):
    m = folium.Map(location=[52.51,13.40], zoom_start=10, tiles='OpenStreetMap', prefer_canvas=True)
    west, south, east, north = agg.total_bounds
    m.fit_bounds([[south, west], [north, east]], padding=(12, 12))
    if mode == 'Choropleth':
        values = agg.value.dropna()
        ceiling = max(float(values.max()), 0.01) if len(values) else 1
        scale = LinearColormap(['#a63603','#fdae6b','#ffffd4','#78c6b0','#006d68'], vmin=0, vmax=ceiling, caption=indicator)
        display = agg[[key,'count','Einwohner','value','geometry']].copy()
        display['Display'] = display.value.map(lambda v: f'{v:.2f}' if v == v else 'Unavailable')
        folium.GeoJson(display.to_json(), style_function=lambda f: {
            'fillColor': '#bcbcbc' if f['properties']['value'] is None else scale(f['properties']['value']),
            'color':'#434c55','weight':0.6,'fillOpacity':0.82},
            tooltip=folium.GeoJsonTooltip(fields=[key,'count','Einwohner','Display'], aliases=[key,'Mapped places','Residents',indicator])).add_to(m)

    elif mode == 'Heatmap':
        if len(points):
            HeatMap(points[['lat','lon']].values.tolist(), radius=13).add_to(m)
    else:
        cluster = MarkerCluster().add_to(m)
        for row in points.itertuples():
            folium.Marker([row.lat,row.lon], tooltip=html.escape(str(row.name)) if isinstance(row.name,str) else 'Unnamed place').add_to(cluster)
    return m


def make_streamlit_app():
    st.set_page_config(page_title='Berlin pharmacy access', layout='wide')
    st.title('Mapped pharmacy access in Berlin')
    st.write('Which postal areas have the fewest mapped pharmacies for their population?')
    labels = list(CFG['sources'])
    src = st.sidebar.selectbox('Places to compare', labels, index=labels.index('Pharmacies'))
    spec = CFG['sources'][src]
    path = DATA / spec['file']
    if not path.exists():
        st.error(f'Run python download_osm.py "{src}" from the project folder to load this source.')
        return
    pts, plz, districts, quality = prepare_source(src, path.stat().st_mtime_ns)
    col = spec['subcat']
    categories = category_values(pts,col)
    options = categories.explode().value_counts().head(CFG['top_n_category']).index.tolist()
    cat = st.sidebar.selectbox(f'Filter by {col}', ['All', *options], key='category_'+src)
    area = st.sidebar.selectbox('Compare areas by', list(CFG['areas']))
    key = CFG['areas'][area]
    indicator = st.sidebar.selectbox('Measure', CFG['indicators'], index=2)
    mode = st.sidebar.selectbox('Map style', CFG['maptypes'])
    selected = pts if cat == 'All' else pts.loc[categories.map(lambda x: cat in x)]
    mapped = selected.loc[selected[key].notna()]
    agg = aggregate(mapped, plz if key == 'PLZ' else districts, key, indicator, residents_by_area(plz,districts,key))
    table = agg.drop(columns='geometry').sort_values(['value',key],na_position='last')
    eligible = table.dropna(subset=['value'])
    a,b,c = st.columns(3)
    a.metric('Mapped places in assigned areas', f'{len(mapped):,}')
    b.metric('Areas with zero mapped places', int((table['count']==0).sum()))
    c.metric('Highest value', '—' if eligible.empty else f'{eligible.value.max():.2f}')
    st.subheader(f'{src} by {area.lower()}')
    if indicator == CFG['indicators'][2]:
        st.caption('Population rates require at least 500 residents. Grey areas have no rate.')
        if key == 'Bezirk':
            st.caption('District population is estimated by assigning each postal area to the district nearest its centre.')
    if mode != 'Choropleth':
        st.caption('This map shows locations. The selected measure applies to the table below.')
    st_folium(make_map(mapped,agg,mode,key,indicator), height=480, use_container_width=True, returned_objects=[])
    if mode == 'Choropleth' and not eligible.empty:
        with st.container(horizontal=True, vertical_alignment='center'):
            st.caption('Low · 0')
            st.html('<div style="width:140px;height:10px;background:linear-gradient(90deg,#a63603,#fdae6b,#ffffd4,#78c6b0,#006d68)"></div>')
            st.caption(f'High · {eligible.value.max():.2f}  |  {indicator}')
    info = DATA / CFG['file_info']
    source = json.loads(info.read_text()).get(src,'Unknown snapshot') if info.exists() else 'Unknown snapshot'
    st.caption('© OpenStreetMap contributors · '+source)
    st.subheader('Lowest values first')
    st.caption('Equal values are sorted by area name or postal code. Low counts can reflect incomplete mapping.')
    st.dataframe(table,hide_index=True)
    st.download_button('Download the comparison table',table.to_csv(index=False),'berlin_comparison.csv','text/csv')
    with st.expander('Data quality for the complete source'):
        st.dataframe(quality,hide_index=True)
    if not len(mapped):
        st.warning('No mapped places match this selection in the chosen areas.')
    ctx = chat.build_context(src,cat,area,indicator,mode,key,mapped,agg,quality)
    chat.render_chat(ctx,CFG)
