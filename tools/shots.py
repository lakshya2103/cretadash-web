"""Serve the site, render every style at three sizes plus the picker and portrait. Run from the repo root."""
import functools, http.server, threading, os
from playwright.sync_api import sync_playwright
class Quiet(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a): pass
Quiet.extensions_map['.js'] = 'text/javascript'
srv = http.server.ThreadingHTTPServer(('127.0.0.1', 8123), functools.partial(Quiet, directory='.'))
threading.Thread(target=srv.serve_forever, daemon=True).start()
os.makedirs('shots', exist_ok=True)
errors = []
with sync_playwright() as p:
    b = p.chromium.launch()
    for w, h in [(1912, 875), (1280, 640), (800, 400)]:
        page = b.new_page(viewport={'width': w, 'height': h})
        page.on('console', lambda m: m.type == 'error' and errors.append(m.text))
        page.on('pageerror', lambda e: errors.append(str(e)))
        page.goto('http://127.0.0.1:8123/'); page.wait_for_timeout(700)
        page.screenshot(path=f'shots/{w}-nosignal.png')
        page.keyboard.press('d'); page.wait_for_timeout(4200)
        for i, name in enumerate(['hyper', 'sport', 'minimal', 'racing', 'retro', 'neon']):
            page.wait_for_timeout(100); page.screenshot(path=f'shots/{w}-{name}.png'); page.keyboard.press('ArrowRight')
        page.keyboard.press('s'); page.wait_for_timeout(200); page.screenshot(path=f'shots/{w}-picker.png')
        page.close()
    page = b.new_page(viewport={'width': 390, 'height': 800}); page.goto('http://127.0.0.1:8123/'); page.wait_for_timeout(500); page.screenshot(path='shots/portrait.png')
    b.close()
srv.shutdown()
print('console errors:', errors or 'none')
