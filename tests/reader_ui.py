from pathlib import Path
from http.server import ThreadingHTTPServer, SimpleHTTPRequestHandler
from functools import partial
from threading import Thread
from tempfile import TemporaryDirectory
import zipfile, base64, re
from playwright.sync_api import sync_playwright, expect

root = Path(__file__).resolve().parent.parent
with TemporaryDirectory() as tmp:
    sample = Path(tmp)/'Sample.epub'
    with zipfile.ZipFile(sample, 'w', compression=zipfile.ZIP_DEFLATED) as z:
        z.writestr('mimetype', 'application/epub+zip', compress_type=zipfile.ZIP_STORED)
        z.writestr('META-INF/container.xml','<container xmlns="urn:oasis:names:tc:opendocument:xmlns:container"><rootfiles><rootfile full-path="OEBPS/book.opf"/></rootfiles></container>')
        z.writestr('OEBPS/book.opf','<package xmlns="http://www.idpf.org/2007/opf"><metadata xmlns:dc="http://purl.org/dc/elements/1.1/"><dc:title>Sample reader test</dc:title></metadata><manifest><item id="a" href="a.xhtml"/><item id="b" href="b.xhtml"/></manifest><spine><itemref idref="a"/><itemref idref="b"/></spine></package>')
        for name,title in [('a','First chapter'),('b','Second chapter')]:
            z.writestr('OEBPS/'+name+'.xhtml','<html><body><h1>'+title+'</h1>'+('<p>The quiet garden was filled with birds and the morning sun. Each path led toward a new adventure.</p>'*40)+'</body></html>')
    raw=sample.read_bytes()
    server=ThreadingHTTPServer(('127.0.0.1',0),partial(SimpleHTTPRequestHandler,directory=str(root/'app')))
    Thread(target=server.serve_forever,daemon=True).start()
    try:
        with sync_playwright() as p:
            b=p.chromium.launch(args=['--no-sandbox'])
            page=b.new_page(viewport={'width':1920,'height':1080})
            errors=[]
            page.on('pageerror',lambda e: errors.append(str(e)))
            data=base64.b64encode(raw).decode()
            page.add_init_script("""window.PalmServiceBridge=function(){this.cancel=function(){};this.call=function(uri,p){var args=JSON.parse(p),self=this;setTimeout(function(){self.onservicecallback(JSON.stringify(uri.endsWith('/list')?{returnValue:true,entries:[{name:'Sample.epub',path:'/tmp/usb/Sample.epub',dir:false}]}:{returnValue:true,total:%d,next:%d,data:'%s'}));},0);};};"""%(len(raw),len(raw),data))
            url='http://127.0.0.1:%d/index.html'%server.server_port
            page.goto(url)
            page.locator('#settings').click()
            assert page.evaluate('document.activeElement===document.getElementById("spread")._trigger')
            page.keyboard.press('ArrowDown')
            assert page.evaluate('document.activeElement===document.getElementById("font")._trigger')
            assert page.locator('#font').input_value()=='Noto Serif'
            page.keyboard.press('Enter')
            assert page.locator('#choices').is_visible()
            page.keyboard.press('ArrowDown')
            page.keyboard.press('Enter')
            assert page.locator('#font').input_value()=='Noto Sans'
            assert not page.locator('#choices').is_visible()
            page.keyboard.press('ArrowDown')
            assert page.evaluate('document.activeElement===document.getElementById("size")._trigger')
            page.keyboard.press('Escape')
            page.locator('#roots').click()
            page.locator('#files button').first.click()
            page.wait_for_selector('#reader',state='visible')
            page.locator('#goto').click()
            expect(page.locator('#jump-status')).to_have_text(re.compile(r'^Pages 1–'),timeout=30000)
            total=int(re.search(r'Pages 1–(\d+)',page.locator('#jump-status').inner_text()).group(1))
            assert total>2
            for digit in str(total): page.keyboard.press(digit)
            page.locator('#jump-submit').click()
            assert 'Chapter 2 / 2' in page.locator('#progress').inner_text()
            page.locator('#goto').click()
            page.locator('#jump .choice-trigger').click()
            page.locator('#choice-list button').first.click()
            assert 'Chapter 1 / 2' in page.locator('#progress').inner_text()
            page.locator('#settings').click()
            page.locator('#prefs .choice-trigger').first.click()
            page.locator('#choice-list button').nth(1).click()
            page.locator('#done').click()
            assert page.locator('#reader').evaluate("(el)=>el.classList.contains('double')")
            page.locator('#goto').click()
            expect(page.locator('#jump-status')).to_have_text(re.compile(r'^Pages 1–'),timeout=30000)
            total=int(re.search(r'Pages 1–(\d+)',page.locator('#jump-status').inner_text()).group(1))
            for digit in str(total): page.keyboard.press(digit)
            page.locator('#jump-submit').click()
            assert 'Chapter 2 / 2' in page.locator('#progress').inner_text()
            old=page.locator('#progress').inner_text()
            page.reload()
            page.locator('#recent-list button').first.click()
            page.wait_for_selector('#reader',state='visible')
            assert 'Chapter 2 / 2' in page.locator('#progress').inner_text()
            page.locator('#library').click()
            page.locator('#file').set_input_files(str(sample))
            page.wait_for_selector('#reader',state='visible')
            for attempt in range(50):
                if page.evaluate("""new Promise(resolve=>{let r=indexedDB.open('leaf-recent-books',1);r.onsuccess=()=>{let db=r.result;if(!db.objectStoreNames.contains('books')){db.close();resolve(false);return;}let q=db.transaction('books').objectStore('books').get('Sample.epub:%d');q.onsuccess=()=>{db.close();resolve(!!q.result)};q.onerror=()=>resolve(false)};r.onerror=()=>resolve(false)})"""%len(raw)): break
                page.wait_for_timeout(100)
            else: raise AssertionError('Picker book was not cached')
            page.reload()
            assert page.locator('#recent-list button').count()==2
            page.locator('#recent-list button').first.click()
            page.wait_for_selector('#reader',state='visible')
            assert not errors,errors
            b.close()
    finally:
        server.shutdown()
print('Remote dropdown, direct page and chapter jumps, spread navigation, storage and picker recents passed')
