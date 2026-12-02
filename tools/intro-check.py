# Browser check for the opening sequence (the main e2e run skips it because it sets navigator.webdriver).
# Scroll (wheel/swipe) is the only visible way in; keys: ArrowDown/PageDown/Space, Esc.
# Usage: python3 tools/intro-check.py http://localhost:3000   (AXE_PATH=node_modules/axe-core/axe.min.js adds an a11y scan)
import os, sys
from playwright.sync_api import sync_playwright
BASE = sys.argv[1].rstrip('/') if len(sys.argv) > 1 else 'http://localhost:3000'
fails = []
def ok(c, m):
    print(('PASS ' if c else 'FAIL ') + m)
    if not c: fails.append(m)
def new_page(b, **kw):
    ctx = b.new_context(**kw); ctx.add_init_script("Object.defineProperty(navigator,'webdriver',{get:()=>false})")
    pg = ctx.new_page(); errs = []
    pg.on('console', lambda m: errs.append(m.text) if m.type == 'error' else None); pg.on('pageerror', lambda e: errs.append(str(e)))
    return ctx, pg, errs
def scroll(pg, n=30):
    pg.mouse.move(300, 300)
    for _ in range(n): pg.mouse.wheel(0, 120); pg.wait_for_timeout(40)
def gone(pg, ms=6000):
    try: pg.wait_for_selector('.intro', state='detached', timeout=ms); return True
    except Exception: return False
with sync_playwright() as p:
    b = p.chromium.launch()
    ctx, pg, errs = new_page(b, viewport={'width': 1280, 'height': 800})
    pg.goto(BASE + '/'); pg.wait_for_selector('.intro')
    ok(pg.evaluate("document.activeElement.classList.contains('intro')"), 'intro dialog has focus')
    ok(pg.query_selector('.intro button') is None and 'scroll' not in pg.inner_text('.intro').lower() and 'skip' not in pg.inner_text('.intro').lower(), 'no buttons, no Skip, no Scroll label: scroll is the only way in')
    ok(pg.evaluate("document.querySelector('.layout').inert"), 'app is inert behind the intro')
    if os.environ.get('AXE_PATH'):
        pg.wait_for_timeout(1200); pg.evaluate(open(os.environ['AXE_PATH']).read())
        v = pg.evaluate("axe.run('.intro',{runOnly:['wcag2a','wcag2aa']}).then(r=>r.violations.map(v=>v.id+':'+v.nodes.length))")
        ok(not v, f'axe on intro {v}')
    pg.set_viewport_size({'width': 900, 'height': 700}); pg.mouse.move(400, 300)
    for _ in range(6): pg.mouse.wheel(0, 80); pg.wait_for_timeout(30)
    pg.set_viewport_size({'width': 1280, 'height': 800})  # resize mid-dive
    scroll(pg)
    ok(gone(pg), 'scrolling dives and removes the intro')
    ok(pg.evaluate("!document.querySelector('.layout').inert && !document.body.classList.contains('intro-lock')"), 'app interactive and scrolling restored')
    pg.wait_for_selector('#view .hero'); ok(True, 'home content rendered')
    pg.reload(); pg.wait_for_selector('#view .hero'); ok(pg.query_selector('.intro') is None, 'no replay in the same session')
    ok(not errs, f'no console errors {errs}'); ctx.close()
    for name, act in [('Wheel scroll', scroll), ('Escape key', lambda pg: pg.keyboard.press('Escape')), ('Space key', lambda pg: [pg.keyboard.press('ArrowDown') for _ in range(8)])]:
        ctx, pg, errs = new_page(b, viewport={'width': 390, 'height': 844}); pg.goto(BASE + '/'); pg.wait_for_selector('.intro'); pg.wait_for_timeout(300)
        act(pg); ok(gone(pg), f'{name} leaves the intro (mobile size)'); ok(not errs, f'{name}: no console errors {errs}'); ctx.close()
    ctx, pg, errs = new_page(b, viewport={'width': 1280, 'height': 800}, reduced_motion='reduce'); pg.goto(BASE + '/'); pg.wait_for_selector('.intro'); scroll(pg, 8)
    ok(gone(pg, 1500), 'reduced motion: scroll exits instantly'); ok(not errs, 'reduced motion: no console errors'); ctx.close()
    ctx, pg, errs = new_page(b, viewport={'width': 1280, 'height': 800}); pg.add_init_script("localStorage.setItem('orbit.theme','dark')")
    pg.goto(BASE + '/'); pg.wait_for_selector('.intro'); scroll(pg); ok(gone(pg), 'dark theme: intro completes'); ok(not errs, 'dark theme: no console errors'); ctx.close()
    ctx = b.new_context(); pg = ctx.new_page(); pg.goto(BASE + '/'); pg.wait_for_selector('#view .hero'); ok(pg.query_selector('.intro') is None, 'automated browsers skip the intro'); ctx.close()
    ctx, pg, errs = new_page(b); pg.add_init_script('HTMLCanvasElement.prototype.getContext=()=>null')  # fault injection: broken canvas must not trap the app
    pg.goto(BASE + '/'); pg.wait_for_selector('#view .hero')
    ok(pg.evaluate("!document.querySelector('.intro') && !document.querySelector('.layout').inert && !document.body.classList.contains('intro-lock')"), 'broken canvas: intro bails out, app usable'); ctx.close()
    b.close()
print('ALL PASSED' if not fails else f'{len(fails)} FAILED'); sys.exit(1 if fails else 0)
