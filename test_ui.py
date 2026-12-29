"""Read-only Playwright smoke test. Run with a local server, or pass a Pages /app/ URL."""
import sys
from playwright.sync_api import sync_playwright
base=sys.argv[1] if len(sys.argv)>1 else 'http://127.0.0.1:43980/app/'
errors=[]
with sync_playwright() as pw:
 b=pw.chromium.launch(channel="chrome",headless=True)
 for w,h in [(1390,900),(390,844)]:
  p=b.new_page(viewport=dict(width=w,height=h),accept_downloads=True)
  p.on('pageerror',lambda x:errors.append(str(x)))
  p.on('response',lambda x:errors.append((x.status,x.url)) if x.status>=400 else None)
  p.set_default_timeout(24000)
  def fit():
   assert p.evaluate("document.documentElement.scrollWidth <= innerWidth+1"), p.url
  def nav(name):
   if w<741:p.locator('#menu').click()
   p.locator('nav a',has_text=name).first.click()
  p.goto(base)
  p.locator('.ranklist').wait_for()
  assert p.inner_text('.answer strong')=='2,830'
  fit()
  p.locator('.play').click()
  p.locator('[data-mode="year"]').click()
  assert p.locator('.columns.year a').count()==9
  p.locator('#version').select_option('v4.5.2')
  p.wait_for_selector('.answer strong:text("2,709")');fit()
  p.locator('#version').select_option('v4.3.0')
  p.wait_for_selector('.answer strong:text("2,830")')
  p.locator('.patchLinks a').first.click()
  p.wait_for_selector('.result b:text-is("51")')
  nav('Overview')
  p.locator('.primary').click()
  p.locator('.sourceRow').first.wait_for()
  print(w,p.title(),p.inner_text('.result'),flush=True)
  fit()
  assert p.inner_text('.result b')=='2,830'
  p.locator('.sourceRow').first.click()
  p.locator('.focusline').wait_for()
  assert '/blob/' in p.locator('dialog a.btn').first.get_attribute('href')
  p.locator('.dismiss').click()
  p.locator('[data-p="2"]').first.click()
  assert 'p=2' in p.url
  p.check('#words')
  p.wait_for_timeout(550)
  with p.expect_download() as download:p.click('#download')
  assert download.value.path().stat().st_size>500
  p.fill('#needle','NO_MATCH_xyz90123')
  p.wait_for_selector('.empty')
  nav('Contributors')
  p.fill('#find','toly')
  p.wait_for_selector('.pager span:text("1 results")')
  p.click('td .person')
  p.locator('.bio').wait_for();fit()
  assert '2,830' in p.inner_text('.bio')
  nav('Releases')
  p.locator('.compareStats').wait_for()
  print(w,p.title(),p.inner_text('.compareStats'),flush=True)
  assert '543,314' in p.inner_text('.compareStats')
  fit()
  p.click('#swap');p.click('#compare')
  p.wait_for_selector('.compareStats')
  p.fill('#find','v4.5.2');p.wait_for_selector('.pager span:text("1 results")')
  nav('Methods');p.locator('article').wait_for();fit()
  nav('Overview');p.locator('.old td a.mono').first.click()
  p.locator('.focusline').wait_for()
  assert '4026' in p.inner_text('.focusline')
  p.keyboard.press('Escape')
  nav('Overview');p.locator('.hero').wait_for()
  p.locator('#version').select_option('v0.1.1')
  p.wait_for_selector('.answer strong:text-is("0")')
  fit()
  p.close()
 b.close()
 assert not errors,errors
 print("PASS")

