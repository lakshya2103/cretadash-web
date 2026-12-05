"""Notch insets and two tabs. Serve the repo on :8127 first."""
from playwright.sync_api import sync_playwright
with sync_playwright() as p:
    b = p.chromium.launch(); c = b.new_context(viewport={'width': 844, 'height': 390}, service_workers='block'); errors = []
    page = c.new_page(); page.on('pageerror', lambda e: errors.append(str(e))); page.goto('http://127.0.0.1:8127/')
    page.add_style_tag if False else None
    page.evaluate("for (const [k,v] of [['--safe-l','47px'],['--safe-r','47px'],['--safe-b','21px']]) document.documentElement.style.setProperty(k,v)"); page.wait_for_timeout(500)
    box = page.locator('#screen').bounding_box(); print('canvas', box); page.screenshot(path='shots/safe.png')
    # tap the last page dot (the cluster) inside the inset canvas
    k = min(box['width']/1560, box['height']/720); spot = max(30*max(k,.45), 26); bottom = max(46*k, 30)
    page.mouse.click(box['x'] + box['width']/2 + spot*2, box['y'] + box['height'] - bottom/2); page.wait_for_timeout(700); page.screenshot(path='shots/safe-cluster.png')
    two = c.new_page(); two.on('pageerror', lambda e: errors.append(str(e))); two.goto('http://127.0.0.1:8127/'); two.wait_for_timeout(400); two.keyboard.press('n'); page.wait_for_timeout(300)
    print('second tab saved night:', two.evaluate("JSON.parse(localStorage['cretadash.v1']).night")); print('errors:', errors or 'none'); b.close()
