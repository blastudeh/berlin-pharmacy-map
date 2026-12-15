"""Optional independent browser smoke test. Run from the repository root."""
import sys
import tempfile
from pathlib import Path
sys.path.insert(0,str(Path(__file__).resolve().parents[1]))
from intelligence_2027_payload import build_payload, render_html
from playwright.sync_api import sync_playwright


def main():
    with tempfile.TemporaryDirectory(prefix='berlin2027-') as folder:
        out=Path(folder)
        file=out/'intelligence_2027_dashboard.html'
        file.write_text(render_html(build_payload()),encoding='utf-8')
        with sync_playwright() as pw:
            browser=pw.chromium.launch()
            page=browser.new_page(viewport={'width':1440,'height':1000},accept_downloads=True)
            errors=[]
            page.on('pageerror',lambda e: errors.append(str(e)))
            page.goto(file.as_uri())
            assert '673' in page.locator('#kpis').inner_text()
            assert page.locator('#map svg path.geo').count()==12
            page.locator('[data-mode=hex]').click()
            assert page.locator('#map svg polygon').count()>30
            page.locator('#hex-radius').select_option('500')
            page.locator('#hex-tilt').select_option('2d')
            assert page.locator('#map svg polygon').count()>10
            page.locator('[data-mode=gap]').click()
            assert page.locator('#map svg path.geo').count()>100
            page.locator('#focus').select_option('Mitte')
            assert 'Mitte' in page.locator('#kpis').inner_text()
            page.locator('[data-mode=rate]').click()
            assert page.locator('#map svg path.geo').count()==1
            page.locator('#focus').select_option('All Berlin')
            page.locator('#theme').click()
            assert page.locator('html').get_attribute('data-theme')=='light'
            page.locator('nav [data-go=compare]').click()
            assert page.locator('#compare-map svg path.geo').count()==380
            page.locator('#compare-range').evaluate('(el)=>{el.value=75;el.dispatchEvent(new Event("input"))}')
            assert page.locator('#swipe-mask rect').get_attribute('width')=='510'
            page.locator('nav [data-go=planning]').click()
            old=page.locator('#sim-results').inner_text()
            page.locator('#added').evaluate('(el)=>{el.value=10;el.dispatchEvent(new Event("input"))}')
            assert old!=page.locator('#sim-results').inner_text()
            page.locator('nav [data-go=quality]').click()
            assert '635' in page.locator('#quality-bars').inner_text()
            page.locator('nav [data-go=reports]').click()
            with page.expect_download() as dl: page.locator('#csv-district').click()
            assert dl.value.suggested_filename=='berlin_district_indicators.csv'
            page.pdf(path=str(out/'report.pdf'),format='A4',print_background=True)
            assert (out/'report.pdf').stat().st_size>1000
            page.set_viewport_size({'width':390,'height':844})
            page.locator('nav [data-go=overview]').click()
            assert page.evaluate('document.documentElement.scrollWidth <= window.innerWidth+1')
            assert not errors,errors
            page.screenshot(path=str(out/'mobile.png'),full_page=True)
            browser.close()
            print('PASS: desktop/mobile navigation, interactive maps, compare, simulator, CSV, PDF rendering, no JavaScript errors')

if __name__=='__main__': main()
