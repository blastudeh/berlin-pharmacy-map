"""Presentation-only adapter. No inherited file, formula or dataset is written."""
from pathlib import Path

ROOT = Path(__file__).resolve().parent

def enhance_professional(html: str) -> str:
    """Append the independent Atlas interface to a complete Professional document."""
    required = ('id="quantum-data"', 'id="q-map"', 'id="q-count"', 'function qpBasemap', '</head>', '</body>')
    if not all(marker in html for marker in required):
        raise ValueError("A complete Quantum Professional document is required")
    if 'id="pa-style"' in html:
        raise ValueError("Pharmacy Atlas is already attached")
    css = (ROOT / 'pharmacy_atlas.css').read_text(encoding="utf-8")
    js = (ROOT / 'pharmacy_atlas.js').read_text(encoding="utf-8")
    html = html.replace('<title>Berlin Quantum Professional 2027</title>', '<title>Pharmacy Atlas | Berlin</title>', 1)
    return html.replace('</head>', '<style id="pa-style">'+css+'</style></head>', 1).replace(
        '</body>', '<script id="pa-script">'+js+'</script></body>', 1)

def render_pharmacy_atlas(snapshot):
    from quantum_pro_render import render_professional
    return enhance_professional(render_professional(snapshot))
