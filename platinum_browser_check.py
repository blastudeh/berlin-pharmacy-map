"""Independent Platinum browser regression suite."""
from pathlib import Path
import tempfile
from playwright.sync_api import sync_playwright
from intelligence_2027_payload import build_payload
from platinum_2027_render import render_platinum

def main():
    with tempfile.TemporaryDirectory() as folder:
        path=Path(folder)/"platinum.html"
        path.write_text(render_platinum(build_payload()), encoding="utf-8")
        with sync_playwright() as pw:
            browser=pw.chromium.launch()
            page=browser.new_page(viewport={"width":1440,"height":1050},accept_downloads=True,reduced_motion="reduce")
            errors=[]
            page.on("pageerror",lambda e: errors.append(str(e)))
            page.goto(path.as_uri())
            assert "673" in page.locator("#kpis").inner_text()
            for theme in ("light","emerald","graphite","dark"):
                page.locator("#platinum-theme").select_option(theme)
                assert page.locator("html").get_attribute("data-theme")==theme
            page.locator("#platinum-language").select_option("de")
            assert "Übersicht" in page.locator("#page-title").inner_text()
            page.locator("#platinum-language").select_option("en")
            page.locator("[data-mode=hex]").click()
            old=page.locator("#map svg").inner_html()
            page.locator("#platinum-yaw").fill("65")
            assert old!=page.locator("#map svg").inner_html()
            page.locator("#platinum-pitch").fill("70")
            assert page.locator("#map svg polygon").count()>30
            page.locator("#platinum-camera-reset").click()
            assert page.locator("#platinum-yaw").input_value()=="-15"
            with page.expect_download() as dl:
                page.locator("#platinum-map-export").click()
            assert dl.value.suggested_filename=="Berlin_Platinum_hex.svg"
            page.locator("#platinum-command").click()
            page.locator("#command-input").fill("Mitte")
            page.locator("#command-input").press("Enter")
            assert page.locator("#focus").input_value()=="Mitte"
            assert "74" in page.locator("#platinum-district").inner_text()
            assert page.locator("#platinum-district svg polygon").count()==4
            page.locator("#platinum-model").click()
            assert page.locator("#district-scenario").input_value()=="Mitte"
            before=page.locator("#sim-results").inner_text()
            page.locator("#added").fill("10")
            assert before!=page.locator("#sim-results").inner_text()
            page.locator("#platinum-present").click()
            assert "presenting" in page.locator("body").get_attribute("class")
            page.locator("#platinum-next").click()
            assert page.locator("#page-title").inner_text()=="Data quality centre"
            page.locator("#platinum-exit").click()
            page.locator("nav [data-go=compare]").click()
            assert page.locator("[data-chart-district]").count()==12
            assert "635" in page.locator("#platinum-charts").inner_text()
            page.locator("[data-chart-district='Mitte']").click()
            assert page.locator("#focus").input_value()=="Mitte"
            page.locator("#platinum-clear").click()
            page.locator("nav [data-go=reports]").click()
            with page.expect_download() as dl:
                page.locator("#csv-district").click()
            assert dl.value.suggested_filename=="berlin_district_indicators.csv"
            page.pdf(path=str(Path(folder)/"report.pdf"),format="A4",print_background=True)
            page.set_viewport_size({"width":390,"height":844})
            page.locator("nav [data-go=overview]").click()
            assert page.evaluate("document.documentElement.scrollWidth <= window.innerWidth+1")
            assert not errors,errors
            browser.close()
            print("PASS: original data, four themes, bilingual navigation, camera, map SVG, command search, district radar, simulator, presentation, charts, CSV, PDF, mobile; no page errors.")

if __name__=="__main__":
    main()
