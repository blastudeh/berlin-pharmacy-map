"""Contract tests for the additive renderer, without changing old tests."""
import json
import re
from intelligence_2027_payload import render_html
from platinum_2027_render import render_platinum

def test_source_payload_exactly_retained():
    data = {"points":[{"name":"<unsafe>"}], "source_count":1}
    base = render_html(data)
    html = render_platinum(data)
    payload = lambda s: re.search(r'<script id="dataset" type="application/json">(.*?)</script>', s, re.S).group(1)
    assert payload(base) == payload(html)
    assert json.loads(payload(html)) == data

def test_no_original_content_removed():
    base = render_html({"source_count":1})
    platinum = render_platinum({"source_count":1})
    stripped = re.sub(r'<style id="platinum-style">.*?</style>', '', platinum, flags=re.S)
    stripped = re.sub(r'<script id="platinum-extension">.*?</script>', '', stripped, flags=re.S)
    assert stripped == base

def test_escaped_payload():
    html = render_platinum({"tag":"</script><script>alert(1)</script>"})
    assert '</script><script>alert(1)' not in html
    assert '\\u003c/script\\u003e' in html

def test_assets_and_accessibility_controls():
    html = render_platinum({})
    for feature in ["platinum-theme","platinum-present","platinum-command","platinum-camera","platinum-district","platinum-charts","prefers-reduced-motion","platinum-map-export"]:
        assert feature in html
