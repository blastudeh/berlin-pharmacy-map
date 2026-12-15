"""Fresh Atlas browser tests; run separately from inherited Professional tests."""
from pathlib import Path
import argparse
import html as markup
import tempfile
from playwright.sync_api import sync_playwright

def check(path, screenshots=None):
    if screenshots:
        screenshots.mkdir(parents=True, exist_ok=True)
    with sync_playwright() as pw:
        browser = pw.chromium.launch()
        for device, viewport, dpr in [('desktop', {'width':1440,'height':920},2),('mobile',{'width':390,'height':844},3)]:
            p = browser.new_page(viewport=viewport,device_scale_factor=dpr,reduced_motion='reduce',has_touch=device=='mobile',is_mobile=device=='mobile')
            errors=[]
            p.on('pageerror', lambda e: errors.append(str(e)))
            p.route('https://**/*',lambda route:route.abort())
            p.goto(path.resolve().as_uri())
            p.wait_for_function("document.querySelector('#q-map').dataset.basemap==='osm-vector'",timeout=35000)
            p.wait_for_function("document.querySelector('#pa-count')?.textContent==='673'")
            assert p.evaluate("qp.theme==='atlasday' && qHD.count>5000")
            assert p.locator('#pa-count').inner_text()=='673'
            assert p.locator('#q-map').is_visible()
            assert int(p.locator('#q-map').get_attribute('data-clusters'))>0
            assert p.evaluate("document.documentElement.scrollWidth <= window.innerWidth+1")
            def shot(name):
                if screenshots: p.screenshot(path=str(screenshots/f'{device}-{name}.png'),full_page=device=='mobile')
            shot('day-map')
            # Exercise real controls and input, not just programmatic search zoom.
            initial_scale=p.evaluate('qCan[0].qScale')
            p.locator('#q-plus').click()
            assert p.evaluate('qstate.zoom')>1.4
            assert p.evaluate('qCan[0].qScale')>initial_scale*1.4
            p.locator('#q-map').scroll_into_view_if_needed()
            box=p.locator('#q-map').bounding_box()
            x,y=box['x']+box['width']*.45,box['y']+box['height']*.48
            before=p.evaluate('qstate.zoom')
            anchor=p.evaluate('([x,y])=>paWorldAt(qCan[0],x,y)',[box['width']*.45,box['height']*.48])
            if device=='mobile':
                # Authentic multi-touch through the browser input protocol.
                cdp=p.context.new_cdp_session(p)
                def fingers(kind,spread):
                    pts=[] if spread is None else [
                        {'x':x-spread,'y':y,'id':0}, {'x':x+spread,'y':y,'id':1}]
                    cdp.send('Input.dispatchTouchEvent',{'type':kind,'touchPoints':pts})
                fingers('touchStart',25)
                for spread in (35,45,65,85):
                    fingers('touchMove',spread)
                fingers('touchEnd',None)
                p.wait_for_function('z=>qstate.zoom>z*2',arg=before)
                cdp.detach()
            else:
                p.mouse.move(x,y)
                p.mouse.wheel(0,-400)
                p.wait_for_function('z=>qstate.zoom>z*1.3',arg=before)
            p.wait_for_function('z=>Number(qCan[0].dataset.paZoom)>z',arg=before)
            after=p.evaluate('([x,y])=>paWorldAt(qCan[0],x,y)',[box['width']*.45,box['height']*.48])
            assert max(abs(a-b) for a,b in zip(anchor,after))<15,(anchor,after)
            p.locator('#q-minus').click()
            assert p.evaluate('qstate.zoom')>1
            p.locator('#pa-home').click()
            assert p.evaluate('qstate.zoom')==1
            p.locator('#pa-search').fill('Leipziger Apotheke')
            p.locator('[data-pa-result]').first.wait_for()
            p.locator('[data-pa-result]').first.click()
            assert p.locator('#pa-selection').is_visible()
            assert 'Leipziger Apotheke' in p.locator('#pa-selection').inner_text()
            assert p.evaluate('qstate.zoom===12 && qCan[0].dataset.basemap==="osm-vector"')
            assert p.locator('#q-map').get_attribute('data-clusters')=='0'
            assert p.evaluate("qCan[0].width/qCan[0].getBoundingClientRect().width>1.8")
            shot('pharmacy-detail')
            search_scale=p.evaluate('qCan[0].qScale')
            for _ in range(5):p.locator('#q-plus').click()
            assert p.evaluate('qstate.zoom')>80
            assert p.evaluate('qCan[0].qScale')>search_scale*6
            assert p.locator('#q-map').get_attribute('data-basemap')=='osm-vector'
            assert p.evaluate('qCan[0].qHDLabels.length>0')
            shot('deep-street-zoom')
            for _ in range(5):p.locator('#q-minus').click()
            assert 11.9<p.evaluate('qstate.zoom')<12.1
            p.locator('#pa-back').click()
            p.locator('#pa-night').click()
            assert p.evaluate("qp.theme==='atlasevening' && qstate.night")
            shot('evening')
            p.locator('#pa-night').click()
            p.locator('#pa-insight-tab').click()
            assert p.locator('#pa-insights').is_visible()
            assert p.locator('#pa-ranking button').count()==12
            assert p.locator('#pa-table tbody tr').count()==12
            assert '673' in p.locator('#pa-insight-metrics').inner_text()
            p.locator('#pa-rank-metric').select_option('density')
            shot('district-insights')
            p.locator('#pa-ranking button').first.click()
            assert not p.locator('#pa-insights').is_visible()
            assert p.evaluate("qstate.district!=='' && qstate.zoom>1")
            p.locator('#pa-home').click()
            assert p.evaluate("qstate.zoom===1 && qstate.district===''" )
            p.locator('#pa-advanced').click()
            assert p.locator('[data-qtab=compare]').is_visible()
            p.locator('[data-qtab=compare]').click()
            assert p.locator('#q-map2').is_visible()
            assert p.evaluate("Math.abs(qCan[0].qScale-qCan[1].qScale)<.00001")
            shot('advanced-compare')
            p.locator('[data-qtab=explore]').click()
            p.locator('#pa-explore').click()
            assert p.locator('#pa-sidebar').is_visible()
            assert p.evaluate("document.documentElement.scrollWidth <= window.innerWidth+1")
            assert not errors,errors
            print(f'PASS {device}: HD vector zoom, +/- buttons, anchored wheel or real two-finger pinch, deep street zoom, city count, real pharmacy search and selection, day/evening, district ranking, cross-filter, inherited comparison, responsive width')
            p.close()
        if screenshots:
            p=browser.new_page(viewport={'width':1450,'height':900})
            for name in ['pharmacy_atlas_2027.py','pharmacy_atlas_render.py','pharmacy_atlas_check.py']:
                lines=Path(__file__).with_name(name).read_text().splitlines()
                for start in range(0,len(lines),35):
                    excerpt='\n'.join(f'{i+1:>3}  {v}' for i,v in enumerate(lines[start:start+35],start))
                    p.set_content('<html><body style="background:#17282e;color:#eef6f5;padding:24px;font:16px monospace"><h2>'+markup.escape(name)+' · lines '+str(start+1)+'–'+str(min(start+35,len(lines)))+'</h2><pre style="line-height:1.55;white-space:pre-wrap">'+markup.escape(excerpt)+'</pre></body></html>')
                    p.screenshot(path=str(screenshots/f'Python-{name}-{start+1}.png'),full_page=True)
            p.close()
        browser.close()

if __name__=='__main__':
    args=argparse.ArgumentParser()
    args.add_argument('--html',type=Path)
    args.add_argument('--screenshots',type=Path)
    a=args.parse_args()
    if a.html: check(a.html,a.screenshots)
    else:
        from intelligence_2027_payload import build_payload
        from pharmacy_atlas_render import render_pharmacy_atlas
        with tempfile.TemporaryDirectory() as d:
            f=Path(d)/'atlas.html'
            f.write_text(render_pharmacy_atlas(build_payload()),encoding='utf-8')
            check(f,a.screenshots)
