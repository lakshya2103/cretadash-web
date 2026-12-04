"""Tile pages and screens, with real DOM actions. Run from the repo root."""
import functools, http.server, threading, os
from playwright.sync_api import sync_playwright
class Quiet(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a): pass
Quiet.extensions_map['.js'] = 'text/javascript'
srv = http.server.ThreadingHTTPServer(('127.0.0.1', 8125), functools.partial(Quiet, directory='.'))
threading.Thread(target=srv.serve_forever, daemon=True).start()
os.makedirs('shots', exist_ok=True); errors = []; asked = []
with sync_playwright() as p:
    b = p.chromium.launch()
    for w, h in [(1560, 720), (800, 400)]:
        c = b.new_context(viewport={'width': w, 'height': h}, permissions=['geolocation'], geolocation={'latitude': 27.881234, 'longitude': 78.074321, 'accuracy': 5}, accept_downloads=True)
        c.route('https://api.open-meteo.com/**', lambda r: (asked.append(r.request.url), r.fulfill(json={'current': {'temperature_2m': 21.4, 'apparent_temperature': 20.1, 'weather_code': 2}}, headers={'Access-Control-Allow-Origin': '*'})))
        page = c.new_page(); page.on('pageerror', lambda e: errors.append(str(e))); page.on('console', lambda m: m.type == 'error' and errors.append(m.text)); page.on('dialog', lambda d: d.accept())
        page.goto('http://127.0.0.1:8125/'); page.wait_for_timeout(500)
        for i in range(1, 4): c.set_geolocation({'latitude': 27.881234 + i * .00015, 'longitude': 78.074321, 'accuracy': 5}); page.wait_for_timeout(1000)
        page.keyboard.press('g')
        def add(tab, values, label):
            page.get_by_role('button', name=tab, exact=True).click()
            for k, v in values.items(): page.get_by_label(k).fill(v)
            page.get_by_role('button', name=label).click()
        add('Odometer', {'Reading now (km)': '24500'}, 'Set reading')
        add('Fuel', {'Odometer (km)': '24000', 'Litres': '30', 'Cost (₹)': '2900'}, 'Add fill')
        add('Fuel', {'Odometer (km)': '24450', 'Litres': '31', 'Cost (₹)': '3000'}, 'Add fill')
        add('Service', {'What (service, insurance, PUC)': 'PUC renewal', 'Due date': '2026-12-09'}, 'Add reminder')
        add('Notes', {'Note': '<img src=x onerror=alert(1)> check tyre pressure'}, 'Add note')
        add('Spending', {'Amount (₹)': '120'}, 'Add expense')
        page.screenshot(path=f'shots/{w}-garage.png')
        page.get_by_role('button', name='Backup', exact=True).click()
        with page.expect_download() as d: page.get_by_role('button', name='Save backup file').click()
        path = f'shots/{w}-backup.json'; d.value.save_as(path)
        page.get_by_label('Restore from a backup file').set_input_files(path); page.wait_for_timeout(300)
        print('restore:', page.get_by_role('status').inner_text())
        page.get_by_role('button', name='Done').click()
        c.set_geolocation({'latitude': 27.882, 'longitude': 78.074321, 'accuracy': 5}); page.wait_for_timeout(600)
        for n in range(4): page.screenshot(path=f'shots/{w}-page{n}.png'); page.keyboard.press('ArrowRight'); page.wait_for_timeout(250)
        page.wait_for_timeout(600); page.screenshot(path=f'shots/{w}-cluster.png')
        page.keyboard.press('ArrowLeft'); page.keyboard.press('c'); page.screenshot(path=f'shots/{w}-customise.png')
        page.get_by_label('Tile style').select_option('CLASSIC'); page.get_by_role('button', name='Add tile').click(); page.get_by_role('button', name='Done').click()
        page.reload(); page.wait_for_timeout(400); page.keyboard.press('d'); page.wait_for_timeout(3000); page.screenshot(path=f'shots/{w}-classic-demo.png')
        c.close()
    b.close()
srv.shutdown(); print('weather requests:', asked[:1]); print('errors:', errors or 'none')
