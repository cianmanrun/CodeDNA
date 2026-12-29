"""Build a stable tag index. Compare adjacent semver snapshots, not commit churn."""
from pathlib import Path
import json,re,subprocess as sp,sys,concurrent.futures as cf
repo=sys.argv[1]
def git(*args):return sp.check_output(['git','-C',repo,*args]).decode('utf8','replace')
refs=git('tag','--list').splitlines()
def semver(k):return tuple(map(int,k.split('/')[-1][1:].split('.')))
valid=[k for k in refs if re.fullmatch(r'(legacy/)?v\d+\.\d+\.\d+',k) and (k.startswith('legacy/')==(semver(k)<(1,17,25))) and semver(k)<=(4,5,2)]
ordered=sorted(valid,key=semver)
def row(i):
 tag=ordered[i]
 sha,day=git('show','-s','--format=%H %cs',tag+'^{commit}').strip().split(' ')
 a=d=files=0
 if i:
  for f in git('diff','--no-ext-diff','--no-textconv','--numstat','-M50%',ordered[i-1],tag,'--','*.rs').splitlines():
   add,sub,_=f.split('\t',2)
   if add!='-':a+=int(add);d+=int(sub)
   files+=1
 return dict(v=tag.split('/')[-1],sha=sha,date=day,add=a,delLines=d,files=files,legacy=tag.startswith('legacy'))
with cf.ThreadPoolExecutor(6) as pool:rows=list(pool.map(row,range(len(ordered))))
out=Path(__file__).resolve().parent/'app/data'
out.mkdir(parents=True,exist_ok=True)
(out/'releases.json').write_text(json.dumps(rows,separators=(',',':')))
print(len(rows),rows[0],rows[-1])

