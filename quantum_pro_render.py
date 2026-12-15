"""Add Quantum Professional to an in-memory copy; leave all inherited files untouched."""
from pathlib import Path

ROOT = Path(__file__).resolve().parent

def enhance_quantum(html):
    """Keep the original payload, basemap, controls and calculations in the document."""
    if '</body>' not in html or 'id="quantum-data"' not in html or 'id="q-map"' not in html:
        raise ValueError("Expected complete Quantum HD document")
    css = (ROOT / 'quantum_pro.css').read_text(encoding='utf-8')
    js = (ROOT / 'quantum_pro.js').read_text(encoding='utf-8')
    html = html.replace('<title>Berlin Atlas Quantum 2027</title>', '<title>Berlin Quantum Professional 2027</title>', 1)
    return html.replace('</head>', '<style>'+css+'</style></head>', 1).replace('</body>', '<script>'+js+'</script></body>', 1)

def render_professional(snapshot):
    from quantum_2027_render import render_quantum
    return enhance_quantum(render_quantum(snapshot))
