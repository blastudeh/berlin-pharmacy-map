"""Independent Enterprise app: old applications and tests are never edited."""
from pathlib import Path
import streamlit as st
import streamlit.components.v1 as components
from intelligence_2027_payload import build_payload
from enterprise_2027_render import render_enterprise
from core.analysis import DATA
from config import pdict as CFG
st.set_page_config(page_title="Berlin Atlas Enterprise 2027",page_icon="🌐",layout="wide",initial_sidebar_state="collapsed")
@st.cache_data(show_spinner="Preparing Enterprise spatial intelligence…")
def prepare(versions):
    return render_enterprise(build_payload())
files=[CFG['file_plz'],CFG['file_dis'],CFG['file_residents'],CFG['file_info'],CFG['sources']['Pharmacies']['file']]
assets=[Path(__file__).with_name(p) for p in ('atlas_2027_render.py','atlas_2027.html','atlas_2027.css','atlas_2027.js','atlas_street_overview.jpg','enterprise_2027_model.py','enterprise_2027_render.py','enterprise_2027.css','enterprise_2027.js','enterprise_transit.json','enterprise_demography.json')]
try: html=prepare(tuple((DATA/name).stat().st_mtime_ns for name in files)+tuple(p.stat().st_mtime_ns for p in assets))
except (OSError,ValueError) as err: st.error(f"Cannot prepare the Enterprise snapshot: {err}")
else:
    st.markdown('<style>.block-container{padding:.12rem .25rem 0;max-width:2500px}header[data-testid="stHeader"]{background:transparent}</style>',unsafe_allow_html=True)
    st.download_button("Download offline Enterprise dashboard (live imagery and routing require internet)",html,"Berlin_Atlas_Enterprise_2027.html","text/html")
    components.html(html,height=1150,scrolling=True)
