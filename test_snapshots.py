"""Cross-check the three interactive tools against every indexed snapshot in Chrome."""
from pathlib import Path
from playwright.sync_api import sync_playwright
import sys, json

base=sys.argv[1] if len(sys.argv)>1 else 'http://127.0.0.1:43980/app/'
metrics=json.loads((Path(__file__).parent/'app/data/metrics.json').read_bytes())
with sync_playwright() as api:
 b=api.chromium.launch(channel="chrome",headless=True)
 p=b.new_page(viewport={'width':1024,'height':780})
 errors=[]
 p.on('pageerror',lambda err:errors.append(str(err)))
 p.set_default_timeout(35000)
 p.goto(base)
 p.wait_for_selector('.system')
 def visit(route,selector):
  p.evaluate("""u=>{document.querySelector('#paper').dataset.old='1';location.hash='#/'+u}""",route)
  p.wait_for_selector('#paper:not([data-old]) '+selector)
  assert p.evaluate("document.body.scrollWidth<=innerWidth+1"),p.url
  assert not errors,errors
 for j,m in enumerate(metrics):
  v=m['tag']
  visit('overview?v='+v,'#ages')
  p.click('[data-age="month"]')
  rows=p.locator('#ages a').evaluate_all("els=>els.map(el=>el.title)")
  assert rows==[f'{d} · {y:,} lines' for d,y in sorted(m['months'].items()) if y],v
  visit('contributors?v='+v,'.ranks')
  assert p.inner_text('.pager>span').split()[0]==f"{m['authors']:,}",v
  visit('lines?v='+v,'.sourceRow')
  assert p.inner_text('.result b')==f"{m['nonblank']:,}",v
  p.check('#words')
  p.wait_for_selector(f""".result b:text-is("{m['words']:,}")""")
  visit('releases?v='+v,'.compareStats')
  earlier,later=metrics[max(0,j-1)],metrics[max(1,j)]
  kept=later['kept']
  expected=[kept,earlier['nonblank']-kept,later['nonblank']-kept]
  got=p.locator('.compareStats strong').all_text_contents()[:3]
  assert got==[f'{i:,}' for i in expected],(v,got,expected)
  print(v,'OK',flush=True)
 b.close()
 print('PASS')
