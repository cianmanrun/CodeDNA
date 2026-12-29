"""Read-only desktop and mobile archive smoke tests. No Solana connection."""
from playwright.sync_api import sync_playwright
from archive import index, restore, OUT
import sys, tarfile

base=sys.argv[1] if len(sys.argv)>1 else 'http://127.0.0.1:43980/app/'
entries=index()
entry=entries[-1]
_,expected=restore([(x['digest'],OUT/(x['digest']+'.tar')) for x in entries])
with sync_playwright() as api:
 b=api.chromium.launch(channel='chrome',headless=True)
 p=b.new_page(accept_downloads=True)
 errors=[]
 p.on('pageerror',lambda err:errors.append(str(err)))
 p.set_default_timeout(60000)
 p.goto(base)
 p.locator('header .archiveLink').click()
 p.wait_for_selector('#verifyPackage')
 for w in [1440,1200,1024,896,768,390,320]:
  p.set_viewport_size({'width':w,'height':880})
  p.evaluate('document.fonts.ready')
  if len(sys.argv)>2 and w in [1440,390,896]:
   p.screenshot(path=sys.argv[2]+str(w)+'.png')
  assert p.evaluate('document.body.scrollWidth<=innerWidth+1'),w
  print(w,'OK',flush=True)
 p.locator('.compactArchive .archiveLink').click()
 p.wait_for_selector('#paths details')
 assert p.locator('.editionRows a').count()==len(entries)
 p.click('#filePages button:text("Next")')
 p.fill('#pathFilter','v4.3.0/text.gz')
 assert p.locator('#paths details').count()==1
 p.click('#paths summary')
 assert 'SHA-256' in p.inner_text('#paths')
 p.fill('#pathFilter','')
 p.select_option('#fileType','changed')
 assert f"{entry['changed']} matches" in p.inner_text('#filePages')
 p.set_input_files('#localPackage',dict(name='bad.tar',mimeType='application/x-tar',buffer=b'bad bytes'))
 p.wait_for_selector('#status:text("No match")')
 p.set_input_files('#localPackage',OUT/(entry['digest']+'.json'))
 p.wait_for_selector('#status:text("Manifest verified")')
 p.set_input_files('#localPackage',dict(name='index.html',mimeType='text/html',buffer=expected['index.html']))
 p.wait_for_selector('#status:text("File content verified")')
 p.fill('#frag','0')
 p.click('#checkFrag')
 p.wait_for_selector('#fragRead:text("Choose a fragment")')
 p.click('#endFrag')
 p.click('#checkFrag')
 p.wait_for_selector('#fragRead code')
 from archive import sha,CHUNK
 raw=(OUT/(entry['digest']+'.tar')).read_bytes()
 assert sha(raw[(entry['chunks']-1)*CHUNK:]) in p.inner_text('#fragRead')
 p.click('#verifyRemote')
 p.wait_for_selector('#status:text("Package verified")')
 with p.expect_download() as d:
  p.click('#restore')
 with tarfile.open(d.value.path()) as tar:
  assert {f.name:tar.extractfile(f).read() for f in tar}==expected
 print('Recovered',len(expected),'files',flush=True)
 p.locator('.editionRows a').last.click()
 p.wait_for_selector('a[aria-current="page"]:has-text("01 · Full archive")')
 p.reload()
 p.wait_for_selector('#verifyPackage')
 assert entries[0]['digest'] in p.inner_text('.archiveVerify')
 assert not errors,errors
 b.close()
 print('PASS')
