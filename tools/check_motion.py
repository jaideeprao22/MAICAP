"""Optional Playwright regression check. Pass the standalone HTML as argument."""

import shutil
import sys
from pathlib import Path

from playwright.sync_api import sync_playwright


def check(page):
    page.evaluate("document.fonts.ready")
    for route in range(4):
        page.evaluate("i => choose(i)", route)
        page.wait_for_selector(f'[data-route="{route}"]')
        page.evaluate("Promise.all(motion.map(animation => animation.ready))")
        assert page.evaluate("motion.every(a => a.playState === 'paused')")
        # Compare geometry, so image compression and antialiasing cannot
        # cause false loop failures. Test each plane and each individual fir.
        def positions(ms):
            return page.evaluate(
                """ms => {
                  for (const a of motion) a.currentTime = ms;
                  return Array.from(document.querySelectorAll('.band,#trees canvas'),
                      node => node.getBoundingClientRect().left);
                }""",
                ms,
            )

        start = positions(0)
        assert len(start) == 43
        end = positions(120000)
        assert max(abs(a - b) for a, b in zip(start, end)) < 0.05
        half_second = positions(500)
        speeds = [round((a - b) * 2) for a, b in zip(start, half_second)]
        bands = speeds[:5] + speeds[-1:]
        assert all(a < b for a, b in zip(bands, bands[1:])) and bands[0] > 0
        depths = page.evaluate(
            "Array.from(document.querySelectorAll('#trees canvas'), n => n.dataset.depth)"
        )
        for depth in {"0", "1", "2"}:
            assert any(
                speed > 0 and layer == depth
                for speed, layer in zip(speeds[5:-1], depths)
            )
        print(f"Route {route + 1}: {bands} px/s, positions repeat at 120 s")
    page.click("#motion")
    page.wait_for_function("motion.every(a => a.playState === 'running')")
    before = page.evaluate("motion.at(-1).currentTime")
    page.wait_for_function("t => motion.at(-1).currentTime > t + 100", arg=before)
    page.click("#motion")
    page.wait_for_function("motion.every(a => a.playState === 'paused')")


if __name__ == "__main__":
    source = Path(sys.argv[1] if len(sys.argv) > 1 else "Maicap.html")
    assert source.stat().st_size < 500_000
    with sync_playwright() as playwright:
        browser = playwright.chromium.launch(executable_path=shutil.which("chromium"))
        tab = browser.new_page(offline=True, reduced_motion="reduce")
        errors = []
        tab.on("pageerror", lambda error: errors.append(error))
        tab.set_content(source.read_text(encoding="utf-8"))
        check(tab)
        assert not errors, errors
        browser.close()
