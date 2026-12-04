"""Install, go offline, reload; then publish a new version and accept the update. Run from the repo root."""
import functools, http.server, threading, shutil, tempfile, pathlib
from playwright.sync_api import sync_playwright
class Quiet(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a): pass
Quiet.extensions_map.update({'.js': 'text/javascript', '.webmanifest': 'application/manifest+json'})
site = pathlib.Path(tempfile.mkdtemp()) / 'cretadash-web'; site.mkdir()
for f in ['index.html', 'style.css', 'manifest.webmanifest', 'sw.js']: shutil.copy(f, site)
for d in ['src', 'icons']: shutil.copytree(d, site / d)
srv = http.server.ThreadingHTTPServer(('127.0.0.1', 8126), functools.partial(Quiet, directory=str(site.parent)))
threading.Thread(target=srv.serve_forever, daemon=True).start()
errors = []
with sync_playwright() as p:
    b = p.chromium.launch(); c = b.new_context(viewport={'width': 1280, 'height': 640}); page = c.new_page()
    page.on('pageerror', lambda e: errors.append(str(e))); page.on('console', lambda m: m.type == 'error' and errors.append(m.text))
    page.goto('http://127.0.0.1:8126/cretadash-web/'); page.evaluate('navigator.serviceWorker.ready.then(() => 1)'); page.wait_for_timeout(500)
    cdp = c.new_cdp_session(page); print('install errors:', cdp.send('Page.getAppManifest')['errors'])
    c.set_offline(True); page.reload(); page.wait_for_timeout(800); page.keyboard.press('d'); page.wait_for_timeout(1500)
    print('offline controlled:', page.evaluate('!!navigator.serviceWorker.controller')); page.screenshot(path='shots/offline.png'); c.set_offline(False)
    sw = site / 'sw.js'; sw.write_text(sw.read_text().replace("VERSION = 'dev'", "VERSION = 'two'"))
    page.reload(); page.locator('#update').wait_for(state='visible', timeout=10000); page.screenshot(path='shots/update.png')
    with page.expect_navigation(): page.locator('#update').click()
    page.wait_for_timeout(800); print('caches after update:', page.evaluate('caches.keys()')); print('errors:', errors or 'none'); b.close()
srv.shutdown()
