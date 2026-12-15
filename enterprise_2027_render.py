"""Enterprise view layers on the protected Atlas renderer without editing it."""
import json
from pathlib import Path
from atlas_2027_render import render_atlas
from enterprise_2027_model import build_enterprise
ROOT=Path(__file__).resolve().parent
def render_enterprise(data, extra=None, geography=None):
    if extra is None:extra=build_enterprise(data)
    html=render_atlas(data,geography)
    # HTML is an in-memory copy; all prior files and tests remain intact.
    extra_json=json.dumps(extra,ensure_ascii=True,allow_nan=False).replace('<','\\u003c').replace('>','\\u003e').replace('&','\\u0026')
    html=html.replace('<title>Berlin Pharmacy Atlas 2027</title>','<title>Berlin Atlas Enterprise 2027</title>')
    html=html.replace('PHARMACY INTELLIGENCE','ENTERPRISE / HEALTH GIS',1)
    html=html.replace('Previous Platinum ↗','Previous Atlas ↗',1).replace('https://berlin-pharmacy-platinum-2027.streamlit.app/','https://berlin-pharmacy-atlas-2027.streamlit.app/',1)
    html=html.replace('BERLIN / SPATIAL HEALTHCARE','HEALTHCARE INTELLIGENCE · BERLIN',1)
    html=html.replace('<div class="top-actions">','<div class="top-actions"><button id="en-collapse" aria-label="Toggle navigation" title="Collapse navigation">☰</button><button id="en-immersive">⛶ Immersive</button><button id="en-tour">▶ Tour</button>',1)
    html=html.replace('<span class="eyebrow">DISTRICT INTELLIGENCE</span>','<span class="eyebrow" id="en-panel-title">DISTRICT INTELLIGENCE</span>',1)
    html=html.replace('<select id="district" aria-label="District">','<div class="en-tabs" role="group" aria-label="Map tools"><button data-en="district" class="selected" title="District intelligence">District</button><button data-en="finder" title="Individual pharmacies">Finder</button><button data-en="access" title="Accessibility lab">Access</button><button data-en="plan" title="Proposed pharmacy sites">Plan</button><button data-en="assistant" title="Data assistant">Ask</button></div><select id="district" aria-label="District">',1)
    html=html.replace('<div id="profile"></div>','<div id="profile"></div><div id="en-pane" hidden></div>',1)
    html=html.replace('<div id="map-tip"','<div class="en-mini floating" id="en-minimap"><canvas id="en-mini-canvas" width="172" height="120" aria-label="Map overview"></canvas><div><button id="en-home" title="Return to full Berlin">⌖ Berlin</button><span id="en-compass">↑ N</span></div></div><div id="en-toast" class="floating" role="status" hidden></div><div id="map-tip"',1)
    html=html.replace('<div class="under-map">','<div class="en-controls"><label>Overlay opacity <input id="en-opacity" aria-label="Overlay opacity" type="range" min="15" max="100" value="85"></label><label><input id="en-labels" type="checkbox" checked> District labels</label><button id="en-fly">Fly to district</button><button id="en-city-orbit">Orbit 3D</button><label><input id="en-pitch" type="checkbox"> Perspective</label></div><div class="under-map">',1)
    html=html.replace('<button id="exit">Exit presentation</button>','<button id="en-auto-tour">▶ Auto</button><button id="exit">Exit presentation</button>',1)
    html=html.replace('<footer>','<footer><b>Enterprise sources:</b> <a href="https://unternehmen.vbb.de/digitale-services/datensaetze" target="_blank" rel="noopener">VBB GTFS static, retrieved 15 Dec 2026, CC BY 4.0</a> · <a href="https://download.statistik-berlin-brandenburg.de/b50a3a074782ec0e/e0095590e436/SB_A01-05-00_2025h02_BE.pdf" target="_blank" rel="noopener">Amt für Statistik Berlin-Brandenburg, 31 Dec 2025, table 6</a> · <a href="https://routing.openstreetmap.de/about.html" target="_blank" rel="noopener">Optional FOSSGIS / OSRM routes, OpenStreetMap</a>. <br>',1)
    # New hooks only in the generated HTML, not in the protected source.
    html=html.replace("ctx.globalAlpha=metric?.58:.19;","ctx.globalAlpha=(metric?.58:.19)*(window.enterpriseOpacity??1);")
    html=html.replace("if(S.layer!=='hex'){ctx.font='600 10px system-ui'","if(S.layer!=='hex'&&window.enterpriseLabels!==false){ctx.font='600 10px system-ui'")
    html=html.replace("ctx.fillStyle='#39dcd6';ctx.shadowColor='#36f0db';ctx.shadowBlur=10;","ctx.globalAlpha=window.enterpriseOpacity??1;ctx.fillStyle='#39dcd6';ctx.shadowColor='#36f0db';ctx.shadowBlur=8;")
    html=html.replace("ctx.fill()}}\n if(S.layer==='hex')","ctx.fill();ctx.globalAlpha=1}}\n if(S.layer==='hex')",1)
    # Use a precise optic zoom for the local city; keep original authoritative measured heights.
    html=html.replace("ctx.fillStyle=i%2?'#29445d':'#3e5c76'","ctx.fillStyle=i%2?'#273a56':'#3d5979'").replace("ctx.fillStyle=b.h>35?'#a1ccef':b.h>15?'#7f9cb6':'#566e87'","ctx.fillStyle=b.h>35?'#c2d9fb':b.h>15?'#94abc9':'#5c7592'")
    # Expand original data script with a separate non-executable JSON payload.
    addon='<script id="enterprise-data" type="application/json">'+extra_json+'</script><script>'+ (ROOT/'enterprise_2027.js').read_text()+'</script>'
    html=html.replace('</head>','<style>'+(ROOT/'enterprise_2027.css').read_text()+'</style></head>',1)
    return html.replace('</body>',addon+'</body>',1)
