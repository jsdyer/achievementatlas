"""Run under a nested path with fresh desktop and mobile pages."""
from pathlib import Path
from http.server import SimpleHTTPRequestHandler,ThreadingHTTPServer
from playwright.sync_api import sync_playwright,expect
import os,threading,shutil,tempfile,json
from functools import partial
ROOT=Path(__file__).resolve().parents[1]

class Quiet(SimpleHTTPRequestHandler):
    def log_message(self,*args):pass

def main():
    screenshots=ROOT/'browser-checks'
    screenshots.mkdir(exist_ok=True)
    with tempfile.TemporaryDirectory() as root, sync_playwright() as pw:
        shutil.copytree(ROOT/'dist',Path(root)/'project')
        server=ThreadingHTTPServer(('127.0.0.1',0),partial(Quiet,directory=root))
        threading.Thread(target=server.serve_forever,daemon=True).start()
        try:
            browser=pw.chromium.launch(executable_path=os.environ.get("BROWSER_PATH"))
            for width in (1280,360):
                page=browser.new_page(viewport={'width':width,'height':900}, extra_http_headers={'Sec-GPC':'1'})
                errors=[]
                page.on("pageerror",lambda e:errors.append(str(e)))
                page.route('**/assets/**',lambda r:r.abort())
                page.route('**/*.workers.dev/**',lambda r:r.fulfill(status=503,json={'error':{'code':'missing'}}))
                home=os.environ.get('BROWSER_SITE',f'http://127.0.0.1:{server.server_port}/project/')
                page.goto(home,timeout=48000)
                expect.set_options(timeout=10000)
                exercise(page,width,screenshots)
                assert not errors, errors
                assert page.evaluate("document.documentElement.scrollWidth<=innerWidth")
                page.close()
                print(width,"passed")
            browser.close()
        finally:
            server.shutdown()

def exercise(page,width,screenshots):
    expect(page.locator('#delta')).to_have_text("B has 24 more")
    assert page.evaluate("document.documentElement.scrollWidth<=innerWidth")
    page.screenshot(path=str(screenshots/f"{width}.png"))
    expect(page.locator('#totalA')).to_have_text('13')
    expect(page.locator('#totalB')).to_have_text('37')
    page.fill('#earnedA','5')
    expect(page.locator('#restA')).to_have_text("8 left")
    page.fill('#earnedB','37')
    page.click('#browse')
    expect(page.locator('#search')).to_be_focused()
    page.click('#shelf [value="started"]')
    expect(page.locator('#list .personal')).to_have_text("5 earned · 8 left")
    page.click('#shelf [value="done"]')
    expect(page.locator('#list .personal')).to_have_text("Set complete")
    page.click("#list .picks .b")
    page.click("#back")
    expect(page.locator("#list .picks .b")).to_be_focused()
    page.click("#reset")
    page.fill('#earnedB','44')
    expect(page.locator('#restB')).to_have_text("Enter 0–37")
    page.click('#more')
    expect(page.locator('#list .game')).to_have_count(24)
    page.fill('#search','Tetris')
    page.select_option('#system','4')
    page.select_option('#cap','20')
    expect(page.locator('#list .game')).to_have_count(1)
    page.click('#list button.b')
    expect(page.locator('#delta')).to_have_text('Same game selected')
    expect(page.locator('#restB')).to_have_text("8 left")
    page.click('#reset')
    page.select_option('#b','1')
    expect(page.locator('#linkB')).to_have_attribute('href','https://retroachievements.org/game/1')
    page.click('#fetch')
    expect(page.locator('#status')).to_contain_text('Saved games remain available.')
    page.route('**/*.workers.dev/**',lambda r:r.fulfill(json={'results':[{'id':2,'name':'<b>Name</b>','count':79}],'fetchedAt':'2026-12-01T00:00:00Z','truncated':True}))
    page.click('#fetch')
    expect(page.locator('#live a')).to_have_text('<b>Name</b> →')
    expect(page.locator('#status')).to_contain_text('Partial list')
    page.fill('#query','Unrelated')
    expect(page.locator('#live')).to_be_empty()
    page.select_option('#console','4')
    expect(page.locator('#remote')).to_be_hidden()
    url=page.locator('#link').evaluate('el=>el.href')
    assert url.endswith("#a=508&b=1")
    page.goto(url)
    page.reload()
    expect(page.locator('#earnedA')).to_have_value('0')
    expect(page.locator('#b')).to_have_value("1")

if __name__=="__main__":main()
