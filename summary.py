"""Small first paint payload for each release, derived from the line runs."""
from pathlib import Path
import gzip,json,collections,datetime as dt
base=Path(__file__).resolve().parent/'app/data'
index=json.loads((base/'index.json').read_bytes())
db=lambda d,k:json.loads(gzip.decompress((d/(k+'.gz')).read_bytes()))
for r in index:
 d=base/r['tag']
 b=db(d,'lines');texts=db(d,'text')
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
 (d/'summary.json').write_text(json.dumps(s,separators=(',',':')))
 if r['tag']=='v4.3.0':print(s['old'][:3],s['files'],len(files),len(ids))

