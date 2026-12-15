"""Independent, browser-based checks of the additive Professional edition."""
from pathlib import Path
import argparse
import html as markup
import tempfile
from playwright.sync_api import sync_playwright

def check(html, out=None, chromium=None):
    if out:
        out.mkdir(parents=True, exist_ok=True)
    with sync_playwright() as pw:
        browser = pw.chromium.launch(executable_path=chromium)
        for label, viewport, dpr in [('desktop', {'width':1450,'height':920},2), ('mobile', {'width':390,'height':844},3)]:
            page = browser.new_page(viewport=viewport, device_scale_factor=dpr, reduced_motion='reduce', accept_downloads=True)
            errors = []
            page.on('pageerror', lambda e: errors.append(str(e)))
            page.route('https://**/*', lambda route: route.abort())
            page.goto(html.resolve().as_uri())
            page.wait_for_function("document.querySelector('#q-map').dataset.basemap==='osm-vector'", timeout=30000)
            assert page.locator('#q-count').inner_text() == '673'
            assert page.evaluate('qHD.count>5000 && qCan[0].width/qCan[0].getBoundingClientRect().width>1.8')
            assert page.locator('#qp-theme').input_value() == 'aurora'
            assert int(page.locator('#q-map').get_attribute('data-clusters')) > 0
            shot = lambda name: page.screenshot(path=str(out/f'{label}-{name}.png'), full_page=label=='mobile') if out else None
            shot('aurora')
            for theme in ['royal','cyber','ocean','arctic','graphite','aurora']:
                page.locator('#qp-theme').select_option(theme)
                assert page.evaluate(f'qp.theme==="{theme}"')
                assert page.evaluate("qCan[0].dataset.basemap==='osm-vector'")
                if label=='desktop' and theme!='aurora':
                    shot(theme)
            page.locator('#q-district').select_option('Mitte')
            for _ in range(7):
                page.locator('#q-plus').click()
            assert page.evaluate('qstate.zoom>8 && qCan[0].dataset.basemap==="osm-vector"')
            assert page.locator('#q-map').get_attribute('data-clusters')=='0'
            shot('street-zoom')
            page.locator('#q-home').click()
            page.locator('#q-layer').select_option('population')
            assert 'Population density' in page.locator('#q-content').inner_text()
            page.locator('#qp-tool-button').click()
            page.locator('[data-qp-layer=points]').check()
            page.locator('[data-qp-layer=health]').check()
            page.locator('[data-qp-layer=transit]').check()
            page.locator('[data-qp-opacity=health]').fill('40')
            assert page.evaluate('qp.overlays.points && qp.overlays.health && qp.opacity.health===.4')
            assert 'Clinic' in page.locator('#q-legend').inner_text()
            shot('multiple-layers')
            page.locator('#qp-clear-layers').click()
            page.locator('[data-qptool=search]').click()
            page.locator('#qp-search').fill('Alexander')
            assert page.locator('[data-qp-result]').count() > 0
            page.locator('[data-qp-result]').first.click()
            assert page.evaluate('qstate.zoom===12')
            shot('search')
            page.locator('#q-home').click()
            page.locator('#q-layer').select_option('walk')
            legend=page.locator('#q-legend').inner_text()
            assert all(x in legend for x in ['≤5 min','5–10 min','10–15 min','>15 min','Unknown'])
            assert 'Network accessibility bands' in page.locator('#q-content').inner_text()
            assert page.evaluate("qpBucket(375,'walk')===0 && qpBucket(750,'walk')===1 && qpBucket(1125,'walk')===2 && qpBucket(1126,'walk')===3 && qpBucket(null,'walk')===4")
            assert page.evaluate("qpGrid(qPoints).reduce((a,b)=>a+b.count,0)===qPoints.length")
            shot('network-access')
            page.locator('[data-qtab=compare]').click()
            assert page.evaluate('Math.abs(qCan[0].qScale-qCan[1].qScale)<.00001')
            shot('comparison')
            page.locator('[data-qtab=explore]').click()
            page.locator('#q-hex').click()
            assert page.locator('#q-map').get_attribute('data-camera')=='density'
            shot('integrated-3d')
            page.locator('#q-hex').click()
            page.locator('#q-3d').click()
            page.wait_for_function("qp.buildStatus.includes('unavailable')", timeout=20000)
            assert page.evaluate('qp.buildings.length===0')
            page.locator('#q-3d').click()
            page.locator('#q-home').click()
            page.locator('#qp-tool-button').click()
            page.locator('[data-qptool=analysis]').click()
            page.locator('#qp-measure').click()
            box=page.locator('#q-map').bounding_box()
            page.locator('#q-map').click(position={'x':int(box['width']*.36),'y':int(box['height']*.36)})
            page.locator('#q-map').click(position={'x':int(box['width']*.62),'y':int(box['height']*.55)})
            assert page.evaluate('qp.measure.length===2')
            shot('measurement')
            page.locator('#qp-tool-button').click()
            page.locator('[data-qptool=analysis]').click()
            page.locator('#qp-clear-measure').click()
            page.locator('#qp-close-tools').click()
            with page.expect_download() as ev:
                page.locator('#qp-download').click()
            assert ev.value.suggested_filename.endswith('.png')
            if out:
                ev.value.save_as(out/f'{label}-export.png')
            page.locator('#qp-tour').click()
            assert page.locator('#qp-theme').input_value()=='royal'
            assert page.locator('#qp-tour-title').inner_text().startswith('1 / 5')
            page.locator('#qp-tour-next').click()
            assert page.locator('#qp-tour-title').inner_text().startswith('2 / 5')
            shot('presentation-tour')
            page.locator('#qp-tour-exit').click()
            assert page.locator('#qp-theme').input_value()=='aurora'
            assert page.evaluate('document.documentElement.scrollWidth <= window.innerWidth+1')
            assert not errors, errors
            print(f'PASS {label}: 6 themes, genuine HD zoom, clustering, layered controls, search, access thresholds, synced comparison, 3D counts/fallback, measurement, export and guided presentation')
            page.close()
        if out:
            page=browser.new_page(viewport={'width':1450,'height':900},device_scale_factor=1)
            for name in ['quantum_pro_render.py','quantum_pro_2027.py','quantum_pro_check.py']:
                source=Path(__file__).with_name(name).read_text()
                lines=source.splitlines()
                for start in range(0,len(lines),38):
                    excerpt='\n'.join(f'{i+1:>3}  {v}' for i,v in enumerate(lines[start:start+38],start))
                    page.set_content('<html><body style="background:#111c2c;color:#e0e9fa;padding:24px;font:16px monospace"><h2>'+markup.escape(name)+' · actual source lines '+str(start+1)+'–'+str(min(start+38,len(lines)))+'</h2><pre style="line-height:1.55;white-space:pre-wrap">'+markup.escape(excerpt)+'</pre></body></html>')
                    page.screenshot(path=str(out/f'Python-{name}-{start+1}.png'),full_page=True)
            page.close()
        browser.close()

if __name__=='__main__':
    p=argparse.ArgumentParser()
    p.add_argument('--html',type=Path);p.add_argument('--screenshots',type=Path);p.add_argument('--chromium')
    a=p.parse_args()
    if a.html:
        check(a.html,a.screenshots,a.chromium)
    else:
        from intelligence_2027_payload import build_payload
        from quantum_pro_render import render_professional
        with tempfile.TemporaryDirectory() as td:
            html=Path(td)/'professional.html'
            html.write_text(render_professional(build_payload()), encoding='utf-8')
            check(html,a.screenshots,a.chromium)
