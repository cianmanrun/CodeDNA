"""Build the compact research tables from GitRelic's published snapshot files."""
from pathlib import Path
import collections as c, datetime as dt, gzip,json,re
base=Path(__file__).resolve().parent/'app/data'
load=lambda p:json.loads(p.read_bytes())
rel=load(base/'releases.json')
tags={s['v']:i for i,s in enumerate(rel)}
last=None
metrics=[]
for s in sorted(load(base/'index.json'),key=lambda s:tags[s['tag']]):
 d=base/s['tag']
 j=load(d/'summary.json')
 b,t=(json.loads(gzip.decompress((d/(k+'.gz')).read_bytes())) for k in ('lines','text'))
 patch=j['firstPatch']
 names=c.Counter()
 word=0
 tolyWord=0
 sourceFiles=c.Counter()
 patchFiles=c.Counter()
 old=c.Counter()
 byYear=c.Counter()
 oldest=None
 origins=c.Counter()
 for i,blocks in enumerate(b['blocks']):
  file=b['files'][i]
  for start,count,key,original,*path in blocks:
   sha,a,time,_=b['commits'][key]
   name=b['authors'][a]
   names[name]+=count
   src=path[0] if path else file
   isToly=name=='Anatoly Yakovenko'
   if sha==patch['sha']:
    sourceFiles[src]+=count
    patchFiles[file]+=count
   year=dt.datetime.fromtimestamp(time,dt.timezone.utc).year
   byYear[year]+=count
   if year==2018:old[file]+=count
   for k in range(count):
    origins[(sha,src,original+k)]+=1
    line=t[i][start+k-1]
    if re.search(r'\w',line):
     word+=1
     if isToly:tolyWord+=1
     if not oldest or (time,i,start+k)<oldest[:3]:oldest=(time,i,start+k,line.strip()[:100],name)
 kept=sum((origins & last).values()) if last is not None else None
 assert sum(origins.values())==sum(byYear.values())==s['nonblank']
 assert sum(sourceFiles.values())==patch['left']
 oldest=list(oldest)
 oldest[1]=b['files'][oldest[1]]
 out={**s,**j,'fileCount':s['files'],'year':byYear,'earlyFiles':old.most_common(6),'kept':kept,'words':word,'tolyWords':tolyWord,'originalFiles':sourceFiles.most_common(),'patchFiles':patchFiles.most_common(),'oldestWord':oldest,'solo':sum(v==1 for v in names.values()),'top10':sum(v for k,v in names.most_common(10))}
 metrics.append(out)
 print(s['tag'],word,kept,tolyWord,oldest,sourceFiles)
 last=origins
(base/'metrics.json').write_text(json.dumps(metrics,separators=(',',':')),encoding='utf-8')
