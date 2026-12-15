"""Independent map-rendering layer for the pharmacy dashboard."""

import html

import folium
import pandas as pd
import pydeck as pdk
from branca.colormap import LinearColormap
from folium.plugins import HeatMap, MarkerCluster

from osm_berlin.visualization.dashboard_metrics import column_heights


BASEMAPS = {'Dark': 'CartoDB dark_matter', 'Light': 'CartoDB positron'}
COLORS = ['#d4f4ef', '#83d7ca', '#279995', '#12605c', '#093c48']


def _text(value, fallback):
    return html.escape(str(value)) if pd.notna(value) and str(value).strip() else fallback


def make_map(points, areas, key, indicator, mode='Coverage', appearance='Dark', distance=500):
    """Use existing aggregate results without recomputing the domain indicators."""
    m = folium.Map(location=[52.51, 13.40], zoom_start=10, tiles=BASEMAPS[appearance],
                   prefer_canvas=True, control_scale=True)
    if not areas.empty:
        west, south, east, north = areas.total_bounds
        m.fit_bounds([[south, west], [north, east]], padding=(18, 18))
    outline = '#8396a0' if appearance == 'Dark' else '#66747b'
    if mode == 'Coverage':
        values = areas['value'].dropna()
        ceiling = max(float(values.max()), 0.01) if len(values) else 1
        scale = LinearColormap(COLORS, vmin=0, vmax=ceiling, caption=indicator)
        display = areas[[key, 'count', 'value', 'geometry']].copy()
        display['Rate'] = display.value.map(lambda n: 'Unavailable' if pd.isna(n) else f'{n:.2f}')
        folium.GeoJson(
            display.to_json(),
            style_function=lambda feature: {
                'fillColor': '#9ca3af' if feature['properties']['value'] is None
                else scale(feature['properties']['value']),
                'color': outline, 'weight': 0.7, 'fillOpacity': 0.83,
            },
            highlight_function=lambda _: {'weight': 2.5, 'fillOpacity': 0.93},
            tooltip=folium.GeoJsonTooltip(fields=[key, 'count', 'Rate'],
                                          aliases=[key, 'Mapped pharmacies', indicator]),
        ).add_to(m)
        if len(values):
            scale.add_to(m)
        return m

    folium.GeoJson(areas[[key, 'geometry']].to_json(), style_function=lambda _: {
        'color': outline, 'weight': 0.9, 'fillOpacity': 0, 'dashArray': '3 5',
    }).add_to(m)
    valid = points.loc[points.lat.between(-90, 90) & points.lon.between(-180, 180)]
    if mode == 'Heatmap':
        if len(valid):
            HeatMap(valid[['lat', 'lon']].values.tolist(), radius=18, blur=22,
                    min_opacity=0.25, gradient={0.2: '#2563eb', 0.45: '#2dd4bf',
                                                0.7: '#facc15', 1.0: '#f97316'}).add_to(m)
    elif mode == 'Proximity':
        for row in valid.to_dict('records'):
            folium.Circle(location=[row['lat'], row['lon']], radius=distance,
                          color='#2dd4bf', weight=0.6, fill=True, fill_color='#2dd4bf',
                          fill_opacity=0.10, tooltip=f'{distance:,} m straight-line radius').add_to(m)
    elif mode == 'Clusters':
        cluster = MarkerCluster(name='Pharmacies', show_coverage_on_hover=False).add_to(m)
        for row in valid.to_dict('records'):
            name = _text(row.get('name'), 'Unnamed pharmacy')
            address = _text(row.get('addr:postcode'), 'Not recorded')
            hours = _text(row.get('opening_hours'), 'Not recorded')
            wheelchair = _text(row.get('wheelchair'), 'Not recorded')
            popup = (f'<b>{name}</b><br>Tagged postcode: {address}<br>'
                     f'OSM hours: {hours}<br>Wheelchair tag: {wheelchair}')
            folium.Marker([row['lat'], row['lon']], tooltip=name,
                          popup=folium.Popup(popup, max_width=310),
                          icon=folium.Icon(color='darkgreen', icon='plus')).add_to(cluster)
    return m


def make_3d_map(areas, key, appearance):
    """One column per area, centred on an interior point, with linear heights."""
    display = areas.copy()
    centres = display.to_crs('EPSG:25833').representative_point().to_crs('EPSG:4326')
    display['lon'], display['lat'] = centres.x, centres.y
    display['height'] = column_heights(display['value'])
    display['label'] = display['value'].map(lambda x: 'Unavailable' if pd.isna(x) else f'{x:.2f}')
    data = display[[key, 'lon', 'lat', 'count', 'height', 'label']].rename(columns={key: 'area'})
    positive = data.loc[data.height.gt(0)].to_dict('records')
    absent = data.loc[~data.height.gt(0)].drop(columns='height').to_dict('records')
    radius = 520 if key == 'Bezirk' else 135
    layers = [
        pdk.Layer('ColumnLayer', positive, get_position='[lon, lat]', get_elevation='height',
                  radius=radius, elevation_scale=1, get_fill_color=[38, 190, 160, 235],
                  pickable=True, auto_highlight=True, extruded=True, disk_resolution=12),
        pdk.Layer('ScatterplotLayer', absent, get_position='[lon, lat]',
                  get_radius=radius / 2, get_fill_color=[156, 163, 175, 210], pickable=True),
    ]
    west, south, east, north = areas.total_bounds
    zoom = 9.5 if len(areas) > 1 else (11 if key == 'Bezirk' else 13)
    view = pdk.ViewState(latitude=(south + north)/2, longitude=(west + east)/2,
                         zoom=zoom, pitch=51, bearing=-20)
    style = 'dark-matter' if appearance == 'Dark' else 'positron'
    return pdk.Deck(layers=layers, initial_view_state=view, map_provider='carto',
                    map_style=f'https://basemaps.cartocdn.com/gl/{style}-gl-style/style.json',
                    tooltip={'text': '{area}\nMapped pharmacies: {count}\nSelected value: {label}'})
