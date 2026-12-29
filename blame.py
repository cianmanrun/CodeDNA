"""Capture Git's native line attribution without a checkout. Run against a trusted clone."""
import subprocess as sp,sys,pathlib,gzip,concurrent.futures as cf,time,os
from pathlib import Path
def git(*args):
 return sp.check_output(['git','-C',str(repo),*args])
def run(file):
 name=cache/(file+'.gz')
 if name.exists():return
 name.parent.mkdir(parents=True,exist_ok=True)
 raw=git('blame','--porcelain',sha,'--',file)
 temp=name.with_suffix('.tmp')
 temp.write_bytes(gzip.compress(raw,compresslevel=2))
 temp.replace(name)
if __name__=='__main__':
 repo,folder,*refs=sys.argv[1:]
 for tag in refs:
  sha=git('rev-parse',tag+'^{commit}').decode().strip()
  cache=Path(folder)/sha
  files=[(int(l.split()[3]),l.split('\t')[1]) for l in git('ls-tree','-rl',sha).decode().splitlines() if l.endswith('.rs')]
  start=time.time()
  with cf.ThreadPoolExecutor(int(os.environ.get('JOBS','7'))) as pool:
   pending=[pool.submit(run,f) for s,f in sorted(files,reverse=True)]
   for n,task in enumerate(cf.as_completed(pending),1):
    task.result()
    if n%100==0 or n==len(files):print(tag,n,len(files),round(time.time()-start,1),flush=True)

