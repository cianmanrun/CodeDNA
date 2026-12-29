"""Exercise every reading route and the tools in Chrome. Pass the /app/ URL."""
from playwright.sync_api import sync_playwright
import sys
base=sys.argv[1] if len(sys.argv)>1 else 'http://127.0.0.1:43980/app/'
with sync_playwright() as pw:
 b=pw.chromium.launch(channel='chrome',headless=True)
 for w in [1440,390]:
  p=b.new_page(viewport={'width':w,'height':940},accept_downloads=True)
  errors=[]
  p.on('pageerror',lambda err:errors.append(str(err)))
  p.on('response',lambda r:errors.append((r.status,r.url)) if r.status>=400 else None)
  p.set_default_timeout(25000 if len(sys.argv)>1 else 6000)
  p.goto(base)
  p.wait_for_selector('.system')
  assert p.title().startswith('GitRelic')
  assert p.locator('header .brand img').evaluate('(img)=>img.decode().then(()=>img.naturalWidth===650)')
  assert p.locator('link[rel=icon]').get_attribute('href')=='assets/gitrelic-mark.svg'
  p.evaluate('document.fonts.ready')
  assert p.locator('header .brand span').inner_text()=='GitRelic'
  assert p.evaluate("""document.fonts.check('40px "Jersey 15"')""")
  routes=p.evaluate("async()=>Object.keys((await import('./journal.js?v=8')).sections)")
  routes+=['overview','methods','contributors','lines','releases']
  assert len(routes)==41
  def check():
   assert p.evaluate("document.body.scrollWidth <= innerWidth+1"),p.url
   assert 'GitRelic' in p.title() and 'CodeDNA' not in p.inner_text('body')
   content=p.inner_text('#paper')
   assert len(content)>110 and not any(x in content for x in ['undefined','NaN','could not be read','[object Object]']),(p.url,content[:150])
   assert not errors,errors
  def visit(route,selector='h1'):
   p.evaluate("""u=>{document.querySelector('#paper').dataset.previous='true';location.hash='#/'+u}""",route)
   p.wait_for_selector('#paper:not([data-previous]) '+selector)
   check()
  assert '51 ÷ 430' in p.inner_text('.ledger')
  p.click('[data-side="1"]')
  assert p.inner_text('.caption')=='Files'
  p.click('[data-open="table"]')
  assert p.locator('.figure tbody tr').count()==12
  with p.expect_download() as d:p.click('[data-csv]')
  assert d.value.suggested_filename.startswith("GitRelic-")
  assert d.value.path().stat().st_size>100
  p.select_option('#quickVersion','v4.5.2')
  p.wait_for_selector('.stage:has-text("2,709")')
  p.select_option('#quickVersion','v4.3.0')
  p.wait_for_selector('.stage:has-text("2,830")')
  p.set_viewport_size({'width':768,'height':940})
  p.evaluate('document.fonts.ready')
  assert p.evaluate("new Set([...document.querySelectorAll('.stage i')].map(x=>x.offsetTop)).size===1")
  p.set_viewport_size({'width':w,'height':940})
  if w<800:
   p.click('#menu')
   p.click('#drawer a[href*="glossary"]')
   p.wait_for_selector('#lookup')
  else:
   p.click('header a[href*="glossary"]')
  p.fill('#lookup','cohort')
  assert p.locator('#terms h3').count()==1
  for route in routes:
   ready={'archive':'#verifyPackage','contributors':'.ranks','lines':'.sourceRow','releases':'.compareStats'}.get(route,'h1')
   visit(route,ready)
   if route in ('figures','notes') and w<800:
    assert p.evaluate("Array.from(document.querySelectorAll('.figureIndex,.noteIndex')).every(t=>t.scrollWidth<=t.clientWidth+1)")
   if route.startswith('notes/'):
    p.click('[data-side="1"]')
    p.click('[data-open="method"]')
    p.wait_for_selector('.method')
    p.select_option('#peer','v4.5.2')
    assert 'v4.5.2' in p.inner_text('#peerTable')
   if route=='lab':
    assert '121 → 51' in p.inner_text('#computed')
    p.select_option('#part','src/result.rs')
    assert '94 → 30' in p.inner_text('#computed')
    p.click('#invert')
    assert '30 → 94' in p.inner_text('#computed')
    p.locator('#computed a').first.click()
    p.wait_for_selector('.result b:text-is("30")')
    assert 'origin=src%2Fresult.rs' in p.url
  print(w,len(routes),'routes passed',flush=True)
  assert '543,314' in p.inner_text('.compareStats')
  p.click('#swap');p.click('#compare')
  p.wait_for_selector('.compareStats')
  assert '90.56%' in p.inner_text('.compareStats')
  p.fill('#find','v4.5.2');p.wait_for_selector('.pager span:text("1 results")')
  visit('overview')
  p.locator('.stage a').last.click()
  p.wait_for_selector('.result b:text-is("51")')
  source_list=p.url
  p.locator('.sourceRow').first.click()
  p.wait_for_selector('.focusline')
  assert '/blob/' in p.locator('dialog a.btn').first.get_attribute('href')
  assert '&line=' in p.url
  p.click('.dismiss')
  p.wait_for_url(source_list)
  p.locator('[data-p="2"]').first.click()
  assert 'p=2' in p.url
  visit('lines?file=runtime%2Fsrc%2Fbank.rs&line=4026','.result')
  p.wait_for_selector('.focusline')
  assert 'line=4026' in p.url
  p.reload()
  p.wait_for_selector('.focusline')
  assert p.inner_text('.focusline span')=='4026'
  p.keyboard.press('Escape')
  visit('contributors','.ranks')
  p.fill('#find','toly')
  p.wait_for_selector('.pager span:text("1 results")')
  p.click('td .person')
  p.wait_for_selector('.bio')
  assert '2,830' in p.inner_text('.bio')
  p.click('.bio .more')
  p.wait_for_selector('.result b:text-is("2,830")')
  p.check('#words')
  p.wait_for_selector('.result b:text-is("1,985")')
  with p.expect_download() as d:p.click('#download')
  assert d.value.path().stat().st_size>10000
  p.fill('#needle','NO_MATCH_xyz90123')
  p.wait_for_selector('.empty')
  visit('overview?v=v0.1.1')
  assert 'Predates patch' in p.inner_text('.flow')
  assert 'author=' not in p.locator('.stage a').nth(3).get_attribute('href')
  p.click('[data-age="month"]')
  assert p.locator('#ages a[style="height:0%"]').count()==0
  check()
  p.close()
 b.close()
 print('PASS')

