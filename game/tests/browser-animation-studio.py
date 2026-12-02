"""Exercise the real studio UI in Chromium; inline local scripts for sandbox restrictions."""
from pathlib import Path
import re,os
from playwright.sync_api import sync_playwright
root=Path(__file__).resolve().parents[1];folder=root/'tools/animation'
html=re.sub(r'<script src="([^"]+)"></script>',lambda m:'<script>'+ (folder/m[1]).read_text().replace('</script','<\\/script')+'</script>',(folder/'editor.html').read_text())
with sync_playwright() as p:
 b=p.chromium.launch(executable_path=os.environ.get('FT_CHROMIUM','/usr/bin/chromium'),args=['--no-sandbox']);page=b.new_page(viewport={'width':1380,'height':1000});errs=[];page.on('pageerror',lambda e:errs.append(str(e)));page.set_content(html);page.wait_for_function('document.querySelector("#tick").textContent.includes("95")');page.locator('#example').select_option('2');page.locator('#loadExample').click();page.locator('#time').fill('12');page.locator('#hitbox').check();page.locator('#ghost').check();page.screenshot(path=str(root/'tools/animation/previews/studio.png'));page.locator('#validate').click();assert 'PASS' in page.locator('#status').inner_text();page.locator('[id="pna.0"]').fill('-70');page.locator('[id="pna.0"]').press('Tab');assert '-70' in page.locator('#json').input_value();page.locator('#play').click();page.wait_for_timeout(150);assert page.locator('#tick').inner_text()!='12 / 35';page.locator('#move').select_option('5H');page.locator('#extract').click();page.locator('#validate').click();assert 'PASS' in page.locator('#status').inner_text();
 with page.expect_download() as d:page.locator('#export').click()
 assert d.value.suggested_filename=='animation-frames.json';assert not errs,errs;print('PASS editor clip select, active-frame overlay, audit, pose edit, playback, extraction, export (in-memory page)');b.close()
