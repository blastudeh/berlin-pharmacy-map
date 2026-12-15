"""Add Quantum UI to a generated Enterprise copy; never rewrite existing files."""
import json
from pathlib import Path
from enterprise_2027_render import render_enterprise
from enterprise_2027_model import build_enterprise
from quantum_2027_model import build_quantum

ROOT = Path(__file__).resolve().parent

def render_quantum(snapshot, enterprise=None, geography=None, quantum=None):
    if enterprise is None:
        enterprise = build_enterprise(snapshot)
    if quantum is None:
        quantum = build_quantum(snapshot, enterprise)
    html = render_enterprise(snapshot, enterprise, geography)
    payload = json.dumps(quantum, ensure_ascii=True, allow_nan=False).replace('<','\\u003c').replace('>','\\u003e').replace('&','\\u0026')
    html = html.replace('Berlin Atlas Enterprise 2027','Berlin Atlas Quantum 2027',1)
    html = html.replace('ENTERPRISE / HEALTH GIS','QUANTUM / HEALTH GIS',1)
    html = html.replace('Previous Atlas ↗','Previous Enterprise ↗',1).replace('https://berlin-pharmacy-atlas-2027.streamlit.app/','https://berlin-pharmacy-enterprise-2027.streamlit.app/',1)
    html = html.replace('<nav aria-label="Main navigation">','<nav aria-label="Main navigation"><button data-page="quantum"><span>✦</span>Quantum</button>',1)
    html = html.replace('<section id="command"',(ROOT/'quantum_2027.html').read_text()+'<section id="command"',1)
    html = html.replace('</head>','<style>'+(ROOT/'quantum_2027.css').read_text()+'</style></head>',1)
    extra = '<button class="q-present-exit" id="q-exit">Exit Quantum presentation</button><script id="quantum-data" type="application/json">'+payload+'</script><script>'+(ROOT/'quantum_2027.js').read_text()+'</script>'
    return html.replace('</body>',extra+'</body>',1)
