"""Regression with external internet deliberately blocked; actual repo data."""
from pathlib import Path
import tempfile
from playwright.sync_api import sync_playwright
from intelligence_2027_payload import build_payload
from enterprise_2027_render import render_enterprise

def main():
    with tempfile.TemporaryDirectory() as td,sync_playwright() as pw:
        file=Path(td)/'enterprise.html'
        file.write_text(render_enterprise(build_payload()),encoding='utf-8')
        b=pw.chromium.launch()
        p=b.new_page(viewport={'width':1450,'height':1000},reduced_motion='reduce',accept_downloads=True)
        errors=[];p.on('pageerror',lambda e:errors.append(str(e)))
        p.route('https://**/*',lambda route:route.abort())
        p.goto(file.as_uri())
        p.wait_for_function("document.querySelector('#map-status').textContent.includes('bundled overview')")
        assert '673' in p.locator('#kpis').inner_text()
        p.locator('[data-en=finder]').click()
        p.locator('#en-find').fill('Reichenberger')
        assert p.locator('[data-pharmacy]').count()>0
        p.locator('[data-pharmacy]').first.click()
        assert 'Reichenberger' in p.locator('.en-pharmacy').inner_text()
        assert 'Recorded hours' in p.locator('.en-pharmacy').inner_text()
        assert 'Wheelchair tag' in p.locator('.en-pharmacy').inner_text()
        assert 'Nearest transit' in p.locator('.en-pharmacy').inner_text()
        # Verify accurate projected-coordinate round trip against source point.
        assert p.evaluate("Math.hypot(...llForward(ePoints[0].ll).map((v,i)=>v-[ePoints[0].x,ePoints[0].y][i])) < 2")
        p.locator('#en-origin').click()
        p.evaluate("E.origin=[0,0];E.pickOrigin=false;renderPane()")
        p.locator('#en-route-foot').click()
        p.wait_for_function("document.querySelector('.en-route-result').textContent.includes('unavailable')")
        p.locator('#en-home').click()
        p.locator('[data-en=access]').click()
        assert 'modelled residents' in p.locator('#en-access-content').inner_text()
        p.locator('#en-speed').select_option('3')
        p.locator('#en-dimension').select_option('transit')
        assert '7,706' in p.locator('#en-access-content').inner_text()
        p.locator('#en-transit-mode').select_option('rail')
        p.locator('#en-dimension').select_option('age')
        assert '747,667' in p.locator('#en-access-content').inner_text()
        p.locator('#en-dimension').select_option('inequality')
        assert 'Weighted Gini' in p.locator('#en-access-content').inner_text()
        p.locator('[data-en=plan]').click()
        p.locator('#en-suggest').click()
        p.locator('#en-add-suggestion').click()
        assert p.evaluate("E.proposals.length===1 && eCoverage().a[1]>=eCoverage().b[1]")
        with p.expect_download() as dl:p.locator('#en-plan-export').click()
        assert dl.value.suggested_filename=='Berlin_Enterprise_scenario.csv'
        p.locator('[data-en=assistant]').click()
        p.locator('#en-question').fill('Highest district count')
        p.locator('#en-ask-form button').click()
        assert 'Charlottenburg-Wilmersdorf' in p.locator('#en-answer').inner_text()
        p.locator('[data-answer-district]').click()
        assert p.locator('#district').input_value()=='Charlottenburg-Wilmersdorf'
        p.locator('[data-en=district]').click()
        p.locator('#en-home').click()
        p.locator('#en-collapse').click()
        p.locator('#en-immersive').click()
        assert 'en-immersive' in p.locator('body').get_attribute('class')
        p.locator('#en-immersive').click()
        p.locator('#en-tour').click()
        assert p.locator('#present-nav').is_visible()
        p.locator('#exit').click()
        p.set_viewport_size({'width':390,'height':844})
        assert p.evaluate('document.documentElement.scrollWidth <= window.innerWidth+1')
        p.locator('[data-en=finder]').click()
        assert p.locator('#en-find').is_visible()
        assert not errors,errors
        print('PASS: offline basemap, finder, metadata, route failure handling, accessibility metrics, transit modes, official demography, scenario simulation/export, assistant, compact/immersive/tour, mobile.')
        b.close()
if __name__=='__main__':main()
