"""Independent Platinum entry point; no legacy application is modified."""
from pathlib import Path
import streamlit as st
import streamlit.components.v1 as components
from intelligence_2027_payload import build_payload
from platinum_2027_render import render_platinum
from core.analysis import DATA
from config import pdict as CFG

st.set_page_config(page_title="Berlin Pharmacy Intelligence • Platinum", page_icon="✚", layout="wide", initial_sidebar_state="collapsed")

@st.cache_data(show_spinner="Preparing Berlin's spatial snapshot…")
def prepare(versions):
    return render_platinum(build_payload())

try:
    files = [CFG['file_plz'], CFG['file_dis'], CFG['file_residents'], CFG['file_info'], CFG['sources']['Pharmacies']['file']]
    assets = [Path(__file__).with_name(f) for f in ('platinum_2027.css','platinum_2027.js','platinum_2027_render.py')]
    html = prepare(tuple((DATA/name).stat().st_mtime_ns for name in files) + tuple(p.stat().st_mtime_ns for p in assets))
except (OSError, ValueError) as err:
    st.error(f"Could not load the original project snapshot: {err}")
else:
    st.markdown('<style>.block-container{padding:.35rem .65rem 0;max-width:2000px}header[data-testid="stHeader"]{background:transparent}</style>', unsafe_allow_html=True)
    st.download_button("Download offline Platinum dashboard", html, "Berlin_Pharmacy_Platinum_2027.html", "text/html")
    components.html(html, height=1120, scrolling=True)
