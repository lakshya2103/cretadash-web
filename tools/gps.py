"""Check live GPS in a browser with a simulated location. Serve the repo on :8124 first."""
from playwright.sync_api import sync_playwright
with sync_playwright() as p:
    b = p.chromium.launch(); c = b.new_context(viewport={'width': 1280, 'height': 640}, permissions=['geolocation'], geolocation={'latitude': 27.88, 'longitude': 78.08, 'accuracy': 5})
    page = c.new_page(); errors = []; page.on('pageerror', lambda e: errors.append(str(e))); page.goto('http://127.0.0.1:8124/'); page.wait_for_timeout(300)
    for i in range(1, 9):
        c.set_geolocation({'latitude': 27.88 + i * 0.00015, 'longitude': 78.08, 'accuracy': 5}); page.wait_for_timeout(1000)
    page.screenshot(path='shots/gps.png'); page.wait_for_timeout(4500); page.screenshot(path='shots/gps-stale.png'); print(errors or 'no errors'); b.close()
