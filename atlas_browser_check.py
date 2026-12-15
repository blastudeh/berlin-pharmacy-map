"""Offline regression uses actual repository data and blocks external layers deliberately."""
from pathlib import Path
import tempfile
from playwright.sync_api import sync_playwright
from atlas_2027_render import render_atlas
from intelligence_2027_payload import build_payload

def main():
    with tempfile.TemporaryDirectory() as td:
        path=Path(td)/'atlas.html'
        path.write_text(render_atlas(build_payload()),encoding='utf-8')
        with sync_playwright() as pw:
            browser=pw.chromium.launch()
            p=browser.new_page(viewport={'width':1440,'height':1000},reduced_motion='reduce',accept_downloads=True)
            errors=[];p.on('pageerror',lambda e: errors.append(str(e)))
            p.route('https://**/*',lambda route:route.abort())
            p.goto(path.as_uri())
            assert '673' in p.locator('#kpis').inner_text()
            # Even with all network requests blocked, the real street image loads.
            p.wait_for_function("document.querySelector('#map-status').textContent.includes('bundled overview')")
            assert p.locator('#fallback-map').is_visible()
            assert p.evaluate("document.querySelector('#fallback-map').toDataURL().length > 10000")
            p.locator('#zoom-plus').click()
            assert 'bundled overview' in p.locator('#map-status').inner_text()
            p.locator('[data-layer=hex]').click()
            assert p.locator('#yaw').is_visible()
            p.locator('#yaw').fill('45')
            p.locator('#radius').select_option('500')
            p.locator('#district').select_option('Mitte')
            assert '74' in p.locator('#profile').inner_text()
            p.locator('[data-page=analytics]').click()
            assert p.locator('[data-chart]').count()==12
            assert p.locator('[data-tree]').count()==12
            assert '635' in p.locator('#donut').inner_text()
            p.locator('[data-tree="Mitte"]').click()
            assert p.locator('#district').input_value()=='Mitte'
            p.locator('#inspect-district').click()
            assert p.locator('#scenario-district').input_value()=='Mitte'
            before=p.locator('#scenario').inner_text()
            p.locator('#add-count').fill('10')
            assert p.locator('#scenario').inner_text()!=before
            p.locator('#search-open').click()
            p.locator('#query').fill('Lichtenberg')
            p.locator('#query').press('Enter')
            assert p.locator('#district').input_value()=='Lichtenberg'
            p.locator('#present').click()
            assert p.locator('body').get_attribute('class')=='presenting'
            p.locator('#next').click()
            assert 'coverage' in p.locator('#slide-label').inner_text().lower()
            p.locator('#exit').click()
            p.locator('[data-page=reports]').click()
            with p.expect_download() as dl:p.locator('#csv').click()
            assert dl.value.suggested_filename=='Berlin_Atlas_districts.csv'
            p.set_viewport_size({'width':390,'height':844})
            p.locator('[data-page=command]').click()
            assert p.evaluate('document.documentElement.scrollWidth <= window.innerWidth+1')
            assert not errors,errors
            print('PASS: offline bundled street image, command centre, 3D hex camera, district profiles, analytics, treemap, planning, search, presentation, CSV, mobile. Online tiles intentionally not tested.')
            browser.close()
if __name__=='__main__':main()
