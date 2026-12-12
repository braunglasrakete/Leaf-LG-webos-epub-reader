from playwright.sync_api import sync_playwright
from pathlib import Path
import zipfile, tempfile, re
root=Path(__file__).resolve().parent
out=root/'screenshots'
out.mkdir(exist_ok=True)
with tempfile.TemporaryDirectory() as td:
 epub=Path(td)/'A Quiet Morning.epub'
 with zipfile.ZipFile(epub,'w',compression=zipfile.ZIP_DEFLATED) as z:
  z.writestr('mimetype','application/epub+zip',compress_type=zipfile.ZIP_STORED)
  z.writestr('META-INF/container.xml','<container xmlns="urn:oasis:names:tc:opendocument:xmlns:container"><rootfiles><rootfile full-path="OEBPS/book.opf"/></rootfiles></container>')
  z.writestr('OEBPS/book.opf','<package xmlns="http://www.idpf.org/2007/opf"><metadata xmlns:dc="http://purl.org/dc/elements/1.1/"><dc:title>A Quiet Morning</dc:title></metadata><manifest><item id="c" href="chapter.xhtml" media-type="application/xhtml+xml"/></manifest><spine><itemref idref="c"/></spine></package>')
  z.writestr('OEBPS/chapter.xhtml','<html xmlns="http://www.w3.org/1999/xhtml"><body><h1>A Quiet Morning</h1><p>The morning light fell softly across the room. Outside, the trees swayed in the gentle breeze, and the distant hills were slowly emerging from the mist.</p><p>There was no hurry. She opened the window and listened to the birds, letting the quiet of the morning settle around her.</p><p>Beyond the garden, a narrow path led toward the woods. Today, she decided, would be a day for exploring.</p>'+ '<p>The road wound gently through the valley, past fields of wildflowers and old stone walls. Each turn revealed something new.</p>'*8+'</body></html>')
 with sync_playwright() as p:
  b=p.chromium.launch(args=['--no-sandbox']); page=b.new_page(viewport={'width':1920,'height':1080},device_scale_factor=1)
  app=root/'app'
  html=(app/'index.html').read_text(); html=re.sub(r'<meta http-equiv="Content-Security-Policy"[^>]*>','',html); html=re.sub(r'<link rel="stylesheet" href="([^"]+)">',lambda m:'<style>'+ (app/m[1]).read_text()+'</style>',html); html=re.sub(r'<script src="[^"]+"></script>','',html); page.set_content(html)
  page.evaluate("""window.PalmServiceBridge=function(){this.call=function(uri,raw){var p=JSON.parse(raw);var entries=p.path?[{name:'A Quiet Morning.epub',path:p.path+'/A Quiet Morning.epub',dir:false},{name:'The Secret Garden.epub',path:p.path+'/The Secret Garden.epub',dir:false}]:[{name:'USB drive',path:'/tmp/usb/sda1',dir:true},{name:'Internal storage',path:'/media/internal',dir:true}];this.onservicecallback(JSON.stringify({returnValue:true,entries:entries}));};};""")
  for js in ['inflate.js','epub.js','reader.js']: page.add_script_tag(content=(app/js).read_text())
  page.evaluate('document.fonts.ready');page.screenshot(path=str(out/'leaf-v2-menu.png'))
  page.locator('#file').set_input_files(str(epub));page.wait_for_selector('#reader',state='visible');page.evaluate('document.fonts.ready');page.wait_for_timeout(200)
  page.locator('#settings').click();page.locator('#spread').select_option('double');page.locator('#size').select_option('36');page.screenshot(path=str(out/'leaf-v2-options.png'));page.locator('#done').click();page.screenshot(path=str(out/'leaf-v2-book.png'))
  page.keyboard.press('ArrowRight');page.keyboard.press('ArrowLeft')
  page.locator('#settings').click();page.locator('#theme').select_option('dark');page.locator('#done').click();page.screenshot(path=str(out/'leaf-v2-dark.png'));b.close()
