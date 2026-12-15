"""Additive presentation adapter. Reuses the existing escaped payload and HTML."""
from pathlib import Path
from intelligence_2027_payload import render_html

ROOT = Path(__file__).resolve().parent

def render_platinum(data):
    html = render_html(data)
    css = (ROOT / 'platinum_2027.css').read_text(encoding='utf-8')
    js = (ROOT / 'platinum_2027.js').read_text(encoding='utf-8')
    if html.count('</head>') != 1 or html.count('</body>') != 1:
        raise ValueError('Unexpected base dashboard structure')
    return html.replace('</head>', '<style id="platinum-style">'+css+'</style></head>', 1).replace('</body>', '<script id="platinum-extension">'+js+'</script></body>', 1)
