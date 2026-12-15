"""Independent HD visual regression checks. Original suite is not altered."""
from pathlib import Path
import argparse
import tempfile
from playwright.sync_api import sync_playwright

def check(html, out=None, chromium=None):
    if out: out.mkdir(parents=True,exist_ok=True)
    with sync_playwright() as pw:
        browser=pw.chromium.launch(executable_path=chromium)
        for label,viewport,dpr in [('desktop',{'width':1450,'height':860},2),('mobile',{'width':390,'height':844},3)]:
            page=browser.new_page(viewport=viewport,device_scale_factor=dpr,reduced_motion='reduce')
            errors=[]
            page.on('pageerror',lambda e: errors.append(str(e)))
            page.route('https://**/*',lambda route:route.abort())
            page.goto(html.resolve().as_uri())
            page.wait_for_function("document.querySelector('#q-map').dataset.basemap==='osm-vector'",timeout=20000)
            assert page.locator('#q-count').inner_text()=='673'
            assert page.evaluate('qHD.count>5000')
            assert page.evaluate('qHD.groups[0].length>0 && qHD.groups[3].length>0 && qHD.groups[7].length>0')
            assert page.evaluate('Math.abs(qCan[0].width/qCan[0].getBoundingClientRect().width - devicePixelRatio)<.02')
            if out:page.screenshot(path=str(out/f'{label}-HD-overview.png'))
            page.locator('#q-district').select_option('Mitte')
            for _ in range(5):page.locator('#q-plus').click()
            assert page.evaluate("qCan[0].dataset.basemap==='osm-vector' && qstate.zoom>5")
            if out:page.screenshot(path=str(out/f'{label}-HD-street-zoom.png'))
            page.locator('[data-qtab=compare]').click()
            assert page.evaluate("qCan[0].dataset.basemap==='osm-vector' && qCan[1].dataset.basemap==='osm-vector' && Math.abs(qCan[0].qScale-qCan[1].qScale)<.00001")
            page.locator('#q-daynight').click()
            if out:page.screenshot(path=str(out/f'{label}-HD-compare-day.png'))
            page.locator('#q-daynight').click()
            page.locator('#q-home').click()
            page.locator('[data-qtab=explore]').click()
            page.locator('#q-layer').select_option('walk')
            assert 'known samples' in page.locator('#q-access-label').inner_text()
            if out:page.screenshot(path=str(out/f'{label}-HD-walking.png'))
            if label=='desktop':
                page.locator('#q-present').click()
                assert page.evaluate("qCan[0].dataset.basemap==='osm-vector'")
                if out:page.screenshot(path=str(out/'desktop-HD-presentation.png'))
            assert not errors,errors
            assert page.evaluate('document.documentElement.scrollWidth <= window.innerWidth+1')
            print(f'PASS {label}: {dpr}x backing canvas, vector map, zoom, synchronized maps, day/night, network layer, responsive layout')
            page.close()
        browser.close()
if __name__=='__main__':
    p=argparse.ArgumentParser();p.add_argument('--html',type=Path);p.add_argument('--screenshots',type=Path);p.add_argument('--chromium')
    a=p.parse_args()
    if a.html:check(a.html,a.screenshots,a.chromium)
    else:
        from intelligence_2027_payload import build_payload
        from quantum_2027_render import render_quantum
        with tempfile.TemporaryDirectory() as td:
            html=Path(td)/'quantum.html'
            html.write_text(render_quantum(build_payload()),encoding='utf-8')
            check(html,a.screenshots,a.chromium)
