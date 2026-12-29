"""Compress blame runs and attributed source. No author mail is emitted."""
import sys,subprocess as sp,json,datetime as dt,gzip,concurrent.futures as cf,collections
from pathlib import Path
base=Path(__file__).resolve().parent/'app/data'
repo,cache=sys.argv[1:3]
def git(*args):return sp.check_output(['git','-C',repo,*args])
def write(path,data):
 raw=json.dumps(data,ensure_ascii=False,separators=(',',':')).encode()
 path.write_bytes(gzip.compress(raw,compresslevel=6,mtime=0) if path.suffix=='.gz' else raw)
def scan(tag):
 sha=git('rev-parse',tag+'^{commit}').decode().strip()
 dest=base/tag.split('/')[-1];dest.mkdir(parents=True,exist_ok=True)
 root=Path(cache)/sha
 files=sorted(f for f in git('ls-tree','-r','--name-only',sha).decode().splitlines() if f.endswith('.rs'))
 lookup={}
 for row in git('log','--format=%H%x09%aN%x09%at%x09%s',sha).decode('utf8','replace').split('\n'):
  if row:
   key,name,time,subject=row.split('\t',3)
   lookup[key]=(name.strip(),int(time),subject[:140])
 authors={};commits=[];keys={};source=[];blocks=[];names={};blanks=0;nonblank=0;total=0
 for file in files:
  code=[];runs=[];origin={};key=None
  for item in gzip.decompress((root/(file+'.gz')).read_bytes()).split(b'\n'):
   if not item:continue
   if item[0]==9:
    assert line==len(code)+1
    raw=item[1:].decode('utf8','replace').rstrip('\r')
    code.append(raw);total+=1
    if not raw.strip():blanks+=1;continue
    if key not in keys:
     name,time,subject=lookup[key]
     if name.casefold()=='anatoly yakovenko':name='Anatoly Yakovenko'
     name=names.setdefault(name.casefold(),name)
     aid=authors.setdefault(name,len(authors))
     keys[key]=len(commits)
     commits.append([key,aid,time,subject])
    old=origin.get(key,file)
    run=[line,1,keys[key],src]
    if old!=file:run.append(old)
    if runs and runs[-1][0]+runs[-1][1]==line and runs[-1][2]==run[2] and runs[-1][3]+runs[-1][1]==src and runs[-1][4:]==run[4:]:runs[-1][1]+=1
    else:runs.append(run)
    nonblank+=1
   elif item.startswith(b'filename '):origin[key]=item[9:].decode('utf8','replace')
   elif len(item)>40 and item[40:41]==b' ' and b' ' not in item[:40]:
    s=item.split();key=s[0].decode();src,line=map(int,s[1:3])
  source.append(code);blocks.append(runs)
 assert nonblank+blanks==total and sum(r[1] for rs in blocks for r in rs)==nonblank
 assert len(files)==len(list(root.rglob('*.gz')))
 info=dict(tag=dest.name,sha=sha,files=len(files),commits=len(lookup),nonblank=nonblank,total=total,authors=len(authors))
 db=dict(info=info,files=files,authors=list(authors),commits=commits,blocks=blocks)
 write(dest/'lines.gz',db);write(dest/'text.gz',source)
 by=collections.Counter();first=[];toly=[]
 for i,rs in enumerate(blocks):
  for r in rs:
   at=commits[r[2]][2]
   person=db['authors'][commits[r[2]][1]]
   by[person]+=r[1];first.append((at,i,r[0]))
   if person=='Anatoly Yakovenko':toly.append((at,i,r[0]))
 info['toly']=by['Anatoly Yakovenko']
 info['first']=min(first)[0];info['attributed']=len(commits)
 print(info,by.most_common(4),[(dt.date.fromtimestamp(t),files[i],source[i][l-1][:60]) for t,i,l in sorted(first)[:1]],flush=True)
 return info
if __name__=='__main__':
 tags=sys.argv[3:] or 'v4.3.0 v4.5.2 v4.4.0 v4.2.0 v3.0.0 v2.0.0 v1.18.26 legacy/v1.14.0 legacy/v1.8.0 legacy/v1.0.0 legacy/v0.20.0 legacy/v0.1.1'.split()
 with cf.ProcessPoolExecutor(4) as pool:stats=list(pool.map(scan,tags))
 write(base/'index.json',stats)

