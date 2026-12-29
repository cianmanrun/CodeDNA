"""Local integration checks with intercepted reads. Never posts to GitHub or the relay."""
import sys
from playwright.sync_api import sync_playwright
from publish_ca import valid_address
base=sys.argv[1] if len(sys.argv)>1 else 'http://127.0.0.1:43980/app/'
one='So11111111111111111111111111111111111111112'
two='EPjFWdd5AufqSSqeM2qN1xzybapC8G4wEGGkZwyTDt1v'
assert valid_address(one) and valid_address(two)
assert not any(map(valid_address,['x','!'+one,'z'*44,'1'*31,one+'11111']))
with sync_playwright() as pw:
 b=pw.chromium.launch(channel='chrome',headless=True)
 for w in [1440,390,320]:
  p=b.new_page(viewport={'width':w,'height':850},permissions=['clipboard-read','clipboard-write'])
  p.set_default_timeout(6500)
  errors=[]
  p.on('pageerror',lambda e:errors.append(str(e)))
  p.add_init_script("""window.EventSource=class {constructor(){window.relay=this} close(){}}
  window.emit=msg=>window.relay.onmessage({data:JSON.stringify({message:msg})})
  window.stamp=Date.now()""")
  state={'project':'GitRelic','revision':5,'ca':''}
  seen=[]
  def handle(route):
   assert route.request.method=='GET'
   seen.append(route.request.url)
   route.fulfill(status=200,json=state,headers={'Access-Control-Allow-Origin':'*'})
  p.route('https://api.github.com/repos/cianmanrun/CodeDNA/contents/address.json*',handle)
  p.goto(base)
  p.wait_for_selector('#ca[data-revision="5"]')
  stamp=p.evaluate('window.stamp')
  assert 'TBA' in p.inner_text('#ca')
  p.evaluate('emit("bad")')
  assert len(seen)==1
  state.update(revision=6,ca=one)
  p.evaluate('emit("invalidate-v1")')
  p.wait_for_selector('#ca[data-revision="6"]')
  assert p.get_attribute('#ca','title')==one
  assert p.evaluate('document.body.scrollWidth<=innerWidth')
  p.click('#ca')
  assert p.evaluate('navigator.clipboard.readText()')==one
  p.click('.stage a[href*="contributors"]')
  p.wait_for_selector('.bio')
  assert p.get_attribute('#ca','title')==one
  for revision,value in [(4,two),(8,'z'*44),(9,'<script>')]:
   state.update(revision=revision,ca=value)
   with p.expect_response('**/contents/address.json*'):
    p.evaluate("window.dispatchEvent(new Event('offline'));window.dispatchEvent(new Event('online'))")
   p.wait_for_timeout(80)
   assert p.get_attribute('#ca','title')==one
  p.context.set_offline(True)
  state.update(revision=10,ca=two)
  p.wait_for_timeout(250)
  assert p.get_attribute('#ca','title')==one
  p.context.set_offline(False)
  p.wait_for_selector('#ca[data-revision="10"]')
  p.click('#ca')
  assert p.evaluate('navigator.clipboard.readText()')==two
  state.update(revision=11,ca='')
  p.evaluate('emit("invalidate-v1")')
  p.wait_for_selector('#ca[data-revision="11"]')
  assert p.is_disabled('#ca') and 'TBA' in p.inner_text('#ca')
  assert p.evaluate('window.stamp')==stamp and not errors,errors
  print(w,'PASS set, copy, navigation, invalid input, stale response, reconnect, replacement, clear')
  p.close()
 b.close()
