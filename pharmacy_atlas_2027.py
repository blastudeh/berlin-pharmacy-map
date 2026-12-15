"""Standalone entry point: streamlit run pharmacy_atlas_2027.py."""
from pathlib import Path
import streamlit as st
import streamlit.components.v1 as components
from intelligence_2027_payload import build_payload
from pharmacy_atlas_render import render_pharmacy_atlas
from core.analysis import DATA
from config import pdict as CFG

ROOT = Path(__file__).resolve().parent
st.set_page_config(page_title="Pharmacy Atlas | Berlin", page_icon="✚", layout="wide", initial_sidebar_state="collapsed")

@st.cache_data(show_spinner="Loading the Berlin pharmacy and street snapshot…")
def prepare(versions):
    return render_pharmacy_atlas(build_payload())

files = [CFG['file_plz'], CFG['file_dis'], CFG['file_residents'], CFG['file_info'], CFG['sources']['Pharmacies']['file']]
assets = [p for p in ROOT.iterdir() if p.is_file() and p.name.startswith(
    ('pharmacy_atlas_', 'pharmacy_atlas.', 'quantum_', 'atlas_', 'enterprise_', 'intelligence_'))]
try:
    html = prepare(tuple((DATA/name).stat().st_mtime_ns for name in files) +
                   tuple((p.name, p.stat().st_mtime_ns) for p in sorted(assets)))
except (OSError, ValueError) as err:
    st.error(f"Cannot prepare Pharmacy Atlas: {err}")
else:
    st.markdown('<style>.block-container{padding:.12rem .25rem 0;max-width:2500px}header[data-testid="stHeader"]{background:transparent;height:0}</style>', unsafe_allow_html=True)
    components.html(html, height=920, scrolling=True)
    st.download_button("Download offline Pharmacy Atlas", html, "Berlin_Pharmacy_Atlas_2027.html", "text/html",
                       help="The bundled map works offline; optional routing and measured buildings need internet.")
