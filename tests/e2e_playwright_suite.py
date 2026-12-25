"""End-to-End Playwright verification suite for Sovereign Card Atelier."""
from __future__ import annotations

import base64
import io
import json
import mimetypes
from urllib.parse import urlparse
from pathlib import Path
from PIL import Image
from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parent.parent
SNAPS = ROOT / "snapshots"
SNAPS.mkdir(parents=True, exist_ok=True)
ORIGIN = "https://atelier.local"


def make_test_png_b64() -> str:
    im = Image.new("RGB", (240, 320), (248, 244, 234))
    for y in range(80, 240):
        for x in range(50, 190):
            im.putpixel((x, y), (127, 29, 40) if (x + y) % 5 else (197, 155, 69))
    buf = io.BytesIO()
    im.save(buf, format="PNG")
    return base64.b64encode(buf.getvalue()).decode("ascii")


def serve_from_disk(route):
    parsed = urlparse(route.request.url)
    rel = parsed.path.lstrip("/") or "index.html"
    file_path = (ROOT / rel).resolve()
    if not str(file_path).startswith(str(ROOT.resolve())) or not file_path.is_file():
        route.fulfill(status=404, body="Not found")
        return
    ctype, _ = mimetypes.guess_type(str(file_path))
    if file_path.suffix == ".js":
        ctype = "application/javascript; charset=utf-8"
    elif file_path.suffix == ".css":
        ctype = "text/css; charset=utf-8"
    elif file_path.suffix == ".html":
        ctype = "text/html; charset=utf-8"
    route.fulfill(status=200, content_type=ctype or "application/octet-stream", body=file_path.read_bytes())


def run_suite() -> dict:
    base_url = ORIGIN
    console_errors: list[str] = []
    page_errors: list[str] = []
    http_errors: list[str] = []
    sample_png_b64 = make_test_png_b64()

    with sync_playwright() as p:
            browser = p.chromium.launch(
                executable_path="/Applications/Google Chrome.app/Contents/MacOS/Google Chrome",
                headless=True,
            )
            ctx = browser.new_context(viewport={"width": 1440, "height": 900}, device_scale_factor=2)
            ctx.route(f"{ORIGIN}/**", serve_from_disk)
            page = ctx.new_page()
            page.on("console", lambda m: console_errors.append(m.text) if m.type == "error" else None)
            page.on("pageerror", lambda e: page_errors.append(str(e)))
            page.on("response", lambda r: http_errors.append(f"{r.status} {r.url}") if r.status >= 400 and "generativelanguage" not in r.url else None)

            # Intercept Gemini API endpoints to test real browser BYOK request/response paths cleanly
            gemini_calls: list[str] = []

            def handle_gemini(route):
                url = route.request.url
                gemini_calls.append(f"{route.request.method} {url.split('?')[0]}")
                if "/v1beta/models?" in url or url.endswith("/v1beta/models"):
                    route.fulfill(
                        status=200,
                        content_type="application/json",
                        body=json.dumps({
                            "models": [
                                {"name": "models/gemini-helium"},
                                {"name": "models/gemini-nano-banana-2.1"},
                            ]
                        }),
                    )
                    return

                body = json.loads(route.request.post_data or "{}")
                if "image" in (body.get("response_modalities") or []):
                    route.fulfill(
                        status=200,
                        content_type="application/json",
                        body=json.dumps({
                            "steps": [{
                                "type": "model_output",
                                "content": [{"type": "image", "mime_type": "image/png", "data": sample_png_b64}],
                            }]
                        }),
                    )
                    return

                route.fulfill(
                    status=200,
                    content_type="application/json",
                    body=json.dumps({
                        "steps": [{
                            "type": "model_output",
                            "content": [{
                                "type": "text",
                                "text": json.dumps({
                                    "eyebrow": "Winter Magic 2026",
                                    "frontTitle": "Merry Christmas,",
                                    "focalName": "Mom",
                                    "medallionTop": "Lucky Nights",
                                    "medallionMain": "Just For\nYou",
                                    "passKicker": "Special Gift Enclosed",
                                    "passBadge": "Bellagio Holiday Pass",
                                    "passSubtitle": "Mom's Casino Treat",
                                    "passDescription": "Enjoy $150 purely for fun at your favorite casino games!",
                                    "ledger1Label": "Play",
                                    "ledger1Value": "Slots & Tables",
                                    "ledger2Label": "Rules",
                                    "ledger2Value": "Have A Blast",
                                    "ledger3Label": "Winnings",
                                    "ledger3Value": "All Yours",
                                    "leftToast": "\"May every spin bring a huge smile!\"",
                                    "salutation": "Dear Mom,",
                                    "letterParagraphs": [
                                        "Merry Christmas to the very best Mom!",
                                        "This $150 is strictly for a fun casino night out — one of your favorite things to do.",
                                    ],
                                    "closingPhrase": "With all my love,",
                                    "footerLeft": "MOM'S CASINO TREAT · $150",
                                    "footerRight": "Christmas 2026",
                                    "backTitle": "Designed With Love For Mom",
                                    "backYear": "2026",
                                    "backNote": "Good luck and Merry Christmas!",
                                }),
                            }],
                        }]
                    }),
                )

            page.route("https://generativelanguage.googleapis.com/**", handle_gemini)

            def check_page_health():
                return page.evaluate("""() => {
                    const imgs = Array.from(document.querySelectorAll('img')).filter(i => i.offsetParent !== null);
                    return {
                        broken_imgs: imgs.filter(i => i.naturalWidth === 0).length,
                        visible_imgs: imgs.length,
                        overflow_px: document.documentElement.scrollWidth - window.innerWidth,
                    };
                }""")

            # 1. Showcase Landing + Open 3D Card + Quick Personalizer
            page.goto(base_url + "/", wait_until="networkidle")
            page.wait_for_timeout(350)
            m_showcase_front = check_page_health()
            page.screenshot(path=str(SNAPS / "01_showcase_front_light.png"), full_page=False)

            page.click('[data-stage-view="inside"]')
            page.fill("#sc-casino", "Bellagio")
            page.wait_for_timeout(850)
            assert "Bellagio" in page.locator(".inside-right-base").inner_text()
            m_showcase_open = check_page_health()
            page.screenshot(path=str(SNAPS / "02_showcase_open_inside.png"), full_page=False)

            # 2. 6-Step Wizard + BYOK Gemini Key Test + AI Copy + AI Art + Paper Edition + Publish
            page.click('[data-nav-route="wizard"]')
            page.wait_for_timeout(300)
            page.click('[data-step-nav="3"]')
            page.fill("#wiz-inline-key", "AIzaTestUserKey12345")
            page.click('[data-wiz-test-key]')
            page.wait_for_timeout(200)
            assert "Key verified" in page.locator('[role="status"]').inner_text()

            page.click('[data-ai-full]')
            page.wait_for_timeout(400)
            assert "Complete Gemini card generated" in page.locator('[role="status"]').inner_text()
            page.screenshot(path=str(SNAPS / "03_wizard_gemini_ai.png"), full_page=False)

            page.click('[data-step-nav="4"]')
            page.click('[data-wiz-edition="burgundy"]')
            page.wait_for_timeout(200)

            page.click('[data-step-nav="6"]')
            page.fill("#wiz-pub-title", "Mom's Bellagio Christmas Special")
            page.fill("#wiz-pub-creator", "Russell")
            page.click('[data-wiz-publish]')
            page.wait_for_timeout(350)

            # 3. Verify published card appears in Shop + survives full reload via IndexedDB
            assert "Bellagio Christmas Special" in page.locator("#app-view-root").inner_text()
            assert "Published by You" in page.locator("#app-view-root").inner_text()
            page.reload(wait_until="networkidle")
            page.wait_for_timeout(300)
            assert "Bellagio Christmas Special" in page.locator("#app-view-root").inner_text()
            m_shop = check_page_health()
            page.screenshot(path=str(SNAPS / "04_shop_marketplace_light.png"), full_page=False)

            # 4. Shop Quick-View + Cart Drawer + Promo Code + Checkout
            page.locator('[data-card-open]').first.click()
            page.wait_for_timeout(250)
            assert not page.locator("#shop-quickview-modal").is_hidden()
            page.click('[data-qv-add="digital"]')
            page.click("#btn-close-qv")
            assert page.locator("#header-cart-count").inner_text() == "1"

            page.click("#btn-open-cart")
            page.fill("#cart-promo", "CHRISTMAS2026")
            page.wait_for_timeout(150)
            assert "Holiday Promo" in page.locator("#cart-drawer-body").inner_text()
            page.click("#btn-complete-order")
            page.wait_for_timeout(150)
            assert "Order Confirmed" in page.locator("#cart-drawer-body").inner_text()
            page.click("#btn-close-cart")

            # 5. Dark Mode check on Shop
            page.click("#btn-theme-toggle")
            page.wait_for_timeout(200)
            page.screenshot(path=str(SNAPS / "05_shop_dark_mode.png"), full_page=False)
            page.click("#btn-theme-toggle")

            # 6. Mobile 390x844 check across Showcase & Shop
            page.set_viewport_size({"width": 390, "height": 844})
            page.click('[data-nav-route="showcase"]')
            page.wait_for_timeout(350)
            m_mobile_showcase = check_page_health()
            page.screenshot(path=str(SNAPS / "06_mobile_390_showcase.png"), full_page=False)

            page.click('[data-nav-route="shop"]')
            page.wait_for_timeout(300)
            m_mobile_shop = check_page_health()

            browser.close()

    return {
        "status": "ALL_E2E_PASSED",
        "console_errors": console_errors,
        "page_errors": page_errors,
        "http_errors": http_errors,
        "gemini_calls_verified": gemini_calls,
        "metrics": {
            "showcase_front": m_showcase_front,
            "showcase_open": m_showcase_open,
            "shop": m_shop,
            "mobile_showcase": m_mobile_showcase,
            "mobile_shop": m_mobile_shop,
        },
    }


if __name__ == "__main__":
    result = run_suite()
    print(json.dumps(result, indent=2))
    assert result["console_errors"] == []
    assert result["page_errors"] == []
    assert result["http_errors"] == []
    for k, m in result["metrics"].items():
        assert m["broken_imgs"] == 0, f"Broken images on {k}"
        assert m["overflow_px"] == 0, f"Horizontal overflow on {k}: {m['overflow_px']}"
