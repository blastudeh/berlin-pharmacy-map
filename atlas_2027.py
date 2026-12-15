"""Independent spatial command centre. Never invokes or edits former apps."""
from pathlib import Path
import streamlit as st
import streamlit.components.v1 as components
from intelligence_2027_payload import build_payload
from atlas_2027_render import render_atlas
from core.analysis import DATA
from config import pdict as CFG
st.set_page_config(page_title="Berlin Pharmacy Atlas 2027", page_icon="🌐", layout="wide", initial_sidebar_state="collapsed")
@st.cache_data(show_spinner="Preparing spatial command centre…")
def prepare(versions):
    return render_atlas(build_payload())
files=[CFG['file_plz'],CFG['file_dis'],CFG['file_residents'],CFG['file_info'],CFG['sources']['Pharmacies']['file']]
assets=[Path(__file__).with_name(p) for p in ('atlas_2027_render.py','atlas_2027.html','atlas_2027.css','atlas_2027.js','atlas_street_overview.jpg')]
try:
    html=prepare(tuple((DATA/name).stat().st_mtime_ns for name in files)+tuple(p.stat().st_mtime_ns for p in assets))
except (OSError,ValueError) as err:
    st.error(f"Cannot prepare the original snapshot: {err}")
else:
    st.markdown('<style>.block-container{padding:.15rem .35rem 0;max-width:2400px}header[data-testid="stHeader"]{background:transparent}</style>',unsafe_allow_html=True)
    st.download_button("Download Atlas (offline street overview; live detail, aerial and buildings need internet)",html,"Berlin_Pharmacy_Atlas_2027.html","text/html")
    components.html(html,height=1050,scrolling=True)
