"""Independent launcher: streamlit run quantum_pro_2027.py."""
from pathlib import Path
import streamlit as st
import streamlit.components.v1 as components
from intelligence_2027_payload import build_payload
from quantum_pro_render import render_professional
from core.analysis import DATA
from config import pdict as CFG

st.set_page_config(page_title="Berlin Quantum Professional 2027", page_icon="✦", layout="wide", initial_sidebar_state="collapsed")
ROOT = Path(__file__).resolve().parent

@st.cache_data(show_spinner="Preparing the HD geographic snapshot…")
def prepare(versions):
    return render_professional(build_payload())

files = [CFG['file_plz'], CFG['file_dis'], CFG['file_residents'], CFG['file_info'], CFG['sources']['Pharmacies']['file']]
assets = [p for p in ROOT.iterdir() if p.is_file() and p.name.startswith(('quantum_', 'atlas_', 'enterprise_', 'intelligence_'))]
try:
    html = prepare(tuple((DATA/name).stat().st_mtime_ns for name in files)+tuple((p.name,p.stat().st_mtime_ns) for p in sorted(assets)))
except (OSError, ValueError) as err:
    st.error(f"Cannot prepare Quantum Professional: {err}")
else:
    st.markdown('<style>.block-container{padding:.12rem .25rem 0;max-width:2500px}header[data-testid="stHeader"]{background:transparent;height:0}</style>', unsafe_allow_html=True)
    components.html(html, height=920, scrolling=True)
    st.download_button("Download offline Quantum Professional", html, "Berlin_Quantum_Professional_2027.html", "text/html", help="Bundled HD map works offline; optional live routes and measured buildings require network.")
