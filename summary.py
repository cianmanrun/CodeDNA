"""Small first paint payload for each release, derived from the line runs."""
from pathlib import Path
import gzip,json,collections,datetime as dt
base=Path(__file__).resolve().parent/'app/data'
index=json.loads((base/'index.json').read_bytes())
db=lambda d,k:json.loads(gzip.decompress((d/(k+'.gz')).read_bytes()))
# Toly's earliest authored change in v4.3.0 (ordered by author timestamp).
import subprocess,sys,re
def git(*args):
 return subprocess.check_output(['git','-C',sys.argv[1],*args]).decode()
first='01359717697f4beba4d169cb9a7965370f3be2e1'
assert min(git('log','--author=akovenko','--format=%at %H','v4.3.0').splitlines()).split()[1]==first
added=set()
for row in git('diff','--unified=0',first+'^',first,'--','*.rs').splitlines():
 if row.startswith('+++ b/'): path=row[6:]
 elif row.startswith('@@ '): pos=int(re.search(r'\+(\d+)',row).group(1))
 elif row.startswith('+'):
  if row[1:].strip(): added.add((path,pos))
  pos+=1
assert len(added)==430
for r in index:
 d=base/r['tag']
 b=db(d,'lines');texts=db(d,'text')
 traced=[(run[4] if len(run)>4 else b['files'][i],run[3]+x)
         for i,group in enumerate(b['blocks']) for run in group
         if b['commits'][run[2]][0]==first for x in range(run[1])]
 assert set(traced)<=added and len(set(traced))==len(traced)
 print(r['tag'],len(traced),'of',len(added))
 years=collections.Counter();by=collections.Counter();files=collections.Counter();rows=[];ids=set()
 for i,group in enumerate(b['blocks']):
  for run in group:
   line,count,key,src=run[:4]
   sha,author,t,subject=b['commits'][key]
   name=b['authors'][author]
   by[name]+=count
   years[t]+=count
   if name=='Anatoly Yakovenko':files[i]+=count;ids.add(sha)
   rows.append((t,i,line,key))
 months=collections.Counter()
 for t,n in years.items():months[dt.datetime.fromtimestamp(t,dt.timezone.utc).strftime('%Y-%m')]+=n
 oldest=[]
 for t,i,l,k in sorted(rows):
  if any(x[0]==b['commits'][k][0] for x in oldest):continue
  raw=texts[i][l-1].strip()
  sha,a,t,sub=b['commits'][k]
  oldest.append([sha,b['authors'][a],t,b['files'][i],l,raw[:140]])
  if len(oldest)==10:break
 assert sum(months.values())==r['nonblank'] and sum(files.values())==r['toly']
 s={'people':by.most_common(8),'old':oldest,'months':dict(sorted(months.items())),'files':[[b['files'][i],n] for i,n in files.most_common(5)],'tolyFiles':len(files),'tolyCommits':len(ids)}
 s['firstPatch']={'sha':first,'total':len(added),'left':len(traced)}
 (d/'summary.json').write_text(json.dumps(s,separators=(',',':')))
 if r['tag']=='v4.3.0':print(s['old'][:3],s['files'],len(files),len(ids))

