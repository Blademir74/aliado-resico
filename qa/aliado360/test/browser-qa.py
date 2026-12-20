"""Run manually after npm run build; npm run qa must be running. Requires Playwright & Chromium."""
from playwright.sync_api import sync_playwright, expect
import os
from pathlib import Path
BASE=os.environ.get("ALIADO_QA_URL","http://127.0.0.1:4173")
with sync_playwright() as p:
    browser=p.chromium.launch(executable_path=os.environ.get("CHROMIUM_EXECUTABLE") or None)
    for width,height in [(1440,900),(390,844)]:
        page=browser.new_page(viewport={"width":width,"height":height},accept_downloads=True)
        errors=[];page.on("pageerror",lambda e: errors.append(str(e)))
        page.goto(BASE)
        expect(page.get_by_role("heading",name="Tu control fiscal, todos los días")).to_be_visible()
        page.goto(BASE+"#cierre")
        expect(page.get_by_role("heading",name="Cierre mensual")).to_be_visible()
        expect(page.locator("#close-download")).to_be_disabled()
        page.get_by_role("button",name="Cargar caso ficticio").click()
        page.get_by_role("button",name="Preparar cierre").click()
        expect(page.locator("#close-result")).to_contain_text("Listo para revisión del contador")
        expect(page.locator("#close-result")).to_contain_text("$300.00")
        with page.expect_download() as closing: page.get_by_role("button",name="Descargar revisión TXT").click()
        assert closing.value.suggested_filename=="cierre_ISR_2026-12.txt"
        assert "ISR neto orientativo (sin otros conceptos): 300.00" in Path(closing.value.path()).read_text()
        Path("browser-evidence").mkdir(exist_ok=True)
        assert page.evaluate("document.documentElement.scrollWidth <= innerWidth + 1")
        page.screenshot(path=f"browser-evidence/cierre-{width}.png",full_page=True)
        page.locator("#close-sat").fill("49999.99");expect(page.locator("#close-download")).to_be_disabled()
        page.get_by_role("button",name="Preparar cierre").click();expect(page.locator("#close-result")).to_contain_text("Diferencia por conciliar")
        page.locator("#close-reconciled").uncheck();page.get_by_role("button",name="Preparar cierre").click()
        expect(page.locator("#close-result")).to_contain_text("Falta comprobar supuestos")
        expect(page.locator("#close-download")).to_be_disabled()
        page.locator("#close-period").fill("2027-01")
        page.locator("#close-prior").fill("0")
        page.locator("#close-reconciled").check()
        page.get_by_role("button",name="Preparar cierre").click()
        expect(page.locator("#close-result")).to_contain_text("MX-RESICO-PF-2027-113E-v1")
        expect(page.locator("#close-result")).to_contain_text("$5,000,000.00")
        page.goto(BASE+"#bunker")
        page.locator("#person").select_option("PM");page.locator("#year").select_option("2027");page.locator("#income").fill("45000000")
        page.get_by_role("button",name="Actualizar simulación").click()
        expect(page.locator("#bunker-tag")).to_have_text("Riesgo alto")
        page.get_by_role("button",name="Generar puntos de revisión").click()
        expect(page.get_by_role("heading",name="Puntos para tu contador")).to_be_visible()
        page.goto(BASE+"#conector");page.get_by_role("button",name="Cargar ejemplo").click()
        expect(page.locator("#xml-status")).to_contain_text("3 XML sintéticos")
        expect(page.locator("#xml-table tbody tr")).to_have_count(3)
        with page.expect_download() as d: page.get_by_role("button",name="Exportar Excel").click()
        assert d.value.suggested_filename.endswith(".xlsx")
        page.goto(BASE+"#facturacion");expect(page.locator("#invoice-result")).to_contain_text("10,408.33")
        page.goto(BASE+"#carpeta");page.locator("#doc-constancia").check();expect(page.locator("#doc-status")).to_contain_text("1 de 5")
        page.goto(BASE+"#radar");page.locator("#review-buzon").check();expect(page.locator("#review-count")).to_have_text("1 / 5")
        page.goto(BASE+"#asistente");page.get_by_role("button",name="¿Cuál es mi límite de ingresos RESICO?").click();expect(page.locator("#answer")).to_contain_text("5 millones")
        page.goto(BASE+"#planes");page.get_by_role("button",name="Me interesa Personal").click();expect(page.locator("#plan-result")).to_contain_text("Personal")
        assert not errors, errors
        page.goto(BASE+"#inicio");assert page.evaluate("document.documentElement.scrollWidth <= innerWidth + 1")
        assert page.evaluate("""() => {
          const plot = document.querySelector('.chart').getBoundingClientRect();
          return [...document.querySelectorAll('.chart .bar-fill')].every(b => {const r=b.getBoundingClientRect();return r.top>=plot.top-1 && r.bottom<=plot.bottom+1 && r.left>=plot.left-1 && r.right<=plot.right+1 && r.height>0});
        }"""), "chart bars overflow"
        Path("browser-evidence").mkdir(exist_ok=True)
        page.screenshot(path=f"browser-evidence/dashboard-{width}.png",full_page=True)
        print(f"E2E {width}x{height}: OK — 8 módulos, planes, cierre y exportación.")
        page.close()
    browser.close()
