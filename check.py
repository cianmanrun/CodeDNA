"""Validate snapshot coverage and each physical line against the recorded attribution runs."""
from pathlib import Path
import gzip,json,collections
base=Path(__file__).resolve().parent/'app/data'
tags=json.loads((base/'index.json').read_bytes())
releases=json.loads((base/'releases.json').read_bytes())
assert len({r['v'] for r in releases})==len(releases)
for s in tags:
 d=base/s['tag']
 assert any(r['v']==s['tag'] and r['sha']==s['sha'] for r in releases)
 db,text=[json.loads(gzip.decompress((d/(key+'.gz')).read_bytes())) for key in ['lines','text']]
 assert all(s[k]==v for k,v in db['info'].items())
 assert len(text)==len(db['files'])==len(db['blocks'])==s['files']
 assert sum(map(len,text))==s['total']
 names=collections.Counter()
 for code,runs in zip(text,db['blocks']):
  covered=[]
  for start,count,commit,origin,*path in runs:
   assert origin>0 and count>0
   covered.extend(range(start,start+count))
   names[db['authors'][db['commits'][commit][1]]]+=count
  assert covered==[i for i,line in enumerate(code,1) if line.strip()]
 assert len(names)==s['authors']
 assert sum(names.values())==s['nonblank']
 assert names['Anatoly Yakovenko']==s['toly']
 summary=json.loads((d/'summary.json').read_bytes())
 assert sum(summary['months'].values())==s['nonblank']
 print(s['tag'],s['nonblank'],s['toly'])
print('Validated',len(tags),'snapshots and',len(releases),'stable tags')

