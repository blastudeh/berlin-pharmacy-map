"""Quantum browser regression, offline. Uses real snapshot, never fabricated map data."""
import argparse
from pathlib import Path
import tempfile
from playwright.sync_api import sync_playwright

def check(file, screenshots=None, executable=None):
    with sync_playwright() as pw:
        browser=pw.chromium.launch(executable_path=executable)
        page=browser.new_page(viewport={'width':1450,'height':860},reduced_motion='reduce',accept_downloads=True)
        errors=[];page.on('pageerror',lambda e:errors.append(str(e)))
        page.route('https://**/*',lambda route:route.abort())
        page.goto(file.as_uri())
        page.wait_for_function("document.querySelector('#q-source').textContent.includes('Bundled BKG')")
        assert '673' in page.locator('#q-count').inner_text()
        assert page.locator('#q-map').is_visible()
        if screenshots:page.screenshot(path=str(screenshots/'01-quantum-map.png'))
        page.locator('#q-district').select_option('Charlottenburg-Wilmersdorf')
        assert page.locator('#q-count').inner_text()=='85'
        page.locator('#q-home').click()
        page.locator('[data-qtab=compare]').click()
        assert page.locator('#q-map2').is_visible()
        assert page.evaluate('Math.abs(qCan[0].qScale-qCan[1].qScale)<0.00001')
        page.locator('#q-other').select_option('age')
        if screenshots:page.screenshot(path=str(screenshots/'02-synchronized-maps.png'))
        page.locator('[data-qtab=time]').click()
        page.locator('#q-day').select_option('6')
        page.locator('#q-year').fill('2040')
        page.locator('#q-year').dispatch_event('change')
        assert page.locator('#q-pop').inner_text()=='4,006,000'
        assert 'not verified open now' in page.locator('#q-content').inner_text()
        if screenshots:page.screenshot(path=str(screenshots/'03-time-intelligence.png'))
        page.locator('[data-qtab=plan]').click()
        page.evaluate("qstate.closed.add(0);qRefresh()")
        assert page.evaluate("qCoverage('baseline',true).covered<=qCoverage('baseline').covered")
        page.evaluate("qstate.adds.push([qPoints[0].x,qPoints[0].y]);qRefresh()")
        assert page.evaluate("Math.abs(qCoverage('baseline',true).covered-qCoverage('baseline').covered)<0.01")
        if screenshots:page.screenshot(path=str(screenshots/'04-scenario-lab.png'))
        with page.expect_download() as dl:page.locator('#q-export').click()
        assert dl.value.suggested_filename=='Quantum_scenario.csv'
        page.locator('#q-clear-scenario').click()
        page.locator('[data-qtab=finder]').click()
        page.locator('#q-search').fill('Reichenberger')
        page.locator('[data-qpharmacy]').first.click()
        assert 'Full street address' in page.locator('#q-content').inner_text()
        page.evaluate("qstate.routeOrigin=[0,0];qPanel()")
        page.locator('#q-route').click()
        page.wait_for_function("document.querySelector('#q-content').textContent.includes('No route duration inferred')")
        page.locator('[data-qtab=executive]').click()
        assert 'Supply inequality' in page.locator('#q-content').inner_text()
        if screenshots:page.screenshot(path=str(screenshots/'05-executive-analytics.png'))
        page.locator('#q-present').click()
        assert page.locator('body').get_attribute('class').find('q-presentation')>=0
        page.locator('#q-exit').click()
        page.locator('#q-home').click()
        page.locator('[data-qtab=explore]').click()
        page.locator('#q-daynight').click()
        assert page.locator('#q-daynight').get_attribute('aria-pressed')=='true'
        page.locator('#q-daynight').click()
        page.set_viewport_size({'width':390,'height':844})
        assert page.evaluate('document.documentElement.scrollWidth <= window.innerWidth+1')
        if screenshots:page.screenshot(path=str(screenshots/'06-mobile-layout.png'),full_page=True)
        assert not errors,errors
        print('PASS: offline basemap, district filter, synced comparison, timeline, closure/addition invariants, CSV, finder, route failure transparency, executive analytics, presentation, day/night, mobile.')
        browser.close()

def main():
    parser=argparse.ArgumentParser()
    parser.add_argument('--html',type=Path)
    parser.add_argument('--screenshots',type=Path)
    parser.add_argument('--chromium')
    args=parser.parse_args()
    if args.html:check(args.html.resolve(),args.screenshots,args.chromium)
    else:
        from intelligence_2027_payload import build_payload
        from quantum_2027_render import render_quantum
        with tempfile.TemporaryDirectory() as td:
            f=Path(td)/'quantum.html';f.write_text(render_quantum(build_payload()),encoding='utf-8')
            check(f,args.screenshots,args.chromium)
if __name__=='__main__':main()
