"""Separate Streamlit entry point. Original main.py is never executed or edited."""
import streamlit as st
import streamlit.components.v1 as components
from intelligence_2027_payload import build_payload, render_html
from core.analysis import DATA
from config import pdict as CFG

st.set_page_config(page_title='Berlin Pharmacy Intelligence 2027', page_icon='✚', layout='wide', initial_sidebar_state='collapsed')

@st.cache_data(show_spinner='Preparing the original Berlin snapshot…')
def prepare(versions):
    return render_html(build_payload())

try:
    files=[CFG['file_plz'],CFG['file_dis'],CFG['file_residents'],CFG['file_info'],CFG['sources']['Pharmacies']['file']]
    html=prepare(tuple((DATA/name).stat().st_mtime_ns for name in files))
except (OSError,ValueError) as err:
    st.error(f'Could not load the original project snapshot: {err}')
else:
    st.markdown('<style>.block-container{padding:1rem 1rem 0;max-width:1800px}header[data-testid="stHeader"]{background:transparent}</style>',unsafe_allow_html=True)
    st.download_button('Download standalone interactive dashboard',html,file_name='Berlin_Pharmacy_Intelligence_2027.html',mime='text/html',help='Open this file in a browser to use the offline dashboard and Print / Save as PDF.')
    components.html(html,height=1030,scrolling=True)
