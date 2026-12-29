"""Portable GitRelic editions. Read only committed source. No RPC, wallet or keys."""
import argparse, hashlib, io, json, os, re, subprocess, tarfile
from pathlib import Path, PurePosixPath

ROOT = Path(__file__).resolve().parent
OUT = ROOT/'app/editions'
CHUNK = 900
FORMAT = 'gitrelic/1'
META = 'GITRELIC.json'


def sha(b):
    return hashlib.sha256(b).hexdigest()


def encode(obj):
    return json.dumps(obj, ensure_ascii=True, sort_keys=True, separators=(',', ':')).encode()+b'\n'


def require(ok, why):
    if not ok:
        raise ValueError(why)


def git(*args):
    return subprocess.check_output(['git', *args], cwd=ROOT)


def safe(path):
    parts = PurePosixPath(path).parts
    require(re.fullmatch(r'[a-zA-Z0-9_./ -]{1,99}', path) and parts and
            not path.startswith('/') and '/'.join(parts)==path and
            all(x.lower() not in {'.git','..','.'} and not x.endswith((' ','.')) and
                x.split('.')[0].lower() not in {'con','aux','nul','prn',*[f'{k}{i}' for k in ('com','lpt') for i in range(10)]}
                for x in parts), 'Unsafe archive path')


def snapshot(commit):
    rev = git('rev-parse','--verify',commit+'^{commit}').decode().strip()
    listing = git('ls-tree','-rz',rev).split(b'\0')
    files = {}
    for line in listing:
        if not line:
            continue
        info, name = line.split(b'\t',1)
        path = name.decode()
        if path.startswith('app/editions/'):
            continue
        safe(path)
        require(info.startswith(b'100644 blob ') and path != META, 'Unexpected git mode or reserved name '+path)
        require(not re.search(r'(^|/)(\.env($|\.)|id_rsa|.*(?:secret|keypair|wallet|\.pem$|\.key$))',path,re.I), 'Review file '+path)
        files[path] = info.split()[-1]
    # Batch output is binary, each header precedes exactly N bytes and one newline.
    buf = io.BytesIO(subprocess.check_output(['git','cat-file','--batch'],cwd=ROOT,
                                               input=b'\n'.join(files.values())+b'\n'))
    for path in files:
        oid, kind, length = buf.readline().split()
        require(oid==files[path] and kind==b'blob','Unexpected object')
        data = buf.read(int(length))
        require(buf.read(1)==b'\n' and len(data)==int(length),'Short object')
        files[path] = data
    return rev, int(git('show','-s','--format=%ct',rev)), files


def catalog(files):
    return [{'path':p,'bytes':len(b),'sha256':sha(b)} for p,b in sorted(files.items())]


def package(rev, timestamp, files, parent=None):
    rows = catalog(files)
    old = {r['path']:r['sha256'] for r in parent['files']} if parent else {}
    changes = [r['path'] for r in rows if old.get(r['path']) != r['sha256']]
    removed = sorted(set(old)-set(files))
    meta = dict(format=FORMAT, commit=rev, timestamp=timestamp,
                previous=parent['digest'] if parent else None,
                files=rows, changed=changes, removed=removed)
    buf = io.BytesIO()
    with tarfile.open(mode='w',fileobj=buf,format=tarfile.USTAR_FORMAT) as tar:
        for name in [META,*changes]:
            data = encode(meta) if name==META else files[name]
            entry = tarfile.TarInfo(name)
            entry.size = len(data)
            tar.addfile(entry,io.BytesIO(data))
    return buf.getvalue(),meta


def verify(raw, digest, parent=None, files=None):
    require(sha(raw)==digest,'Package hash mismatch')
    tree = dict(files or {})
    with tarfile.open(mode='r:',fileobj=io.BytesIO(raw)) as tar:
        first = tar.next()
        require(first and first.name==META and first.isfile() and first.size<5000000,'Missing edition manifest')
        meta = json.loads(tar.extractfile(first).read())
        require(meta['format']==FORMAT and meta['previous']==(parent['digest'] if parent else None),'Wrong parent edition')
        for name in meta['removed']:
            del tree[name]
        for name in meta['changed']:
            safe(name)
            entry = tar.next()
            require(entry and entry.name==name and entry.isfile(),'Unexpected archive member')
            tree[name]=tar.extractfile(entry).read()
        require(not tar.next(), 'Unexpected trailing member')
    require(len({n.lower() for n in tree})==len(tree) and catalog(tree)==meta['files'],'Source tree mismatch')
    return dict(meta,digest=digest),tree


def index(folder=OUT):
    path=folder/'index.json'
    return json.loads(path.read_bytes()) if path.exists() else []


def restore(packages, destination=None):
    parent, files = None, {}
    for digest,path in packages:
        parent, files = verify(path.read_bytes(),digest,parent,files)
    require(parent, 'No editions available')
    if destination:
        target=Path(destination)
        target.mkdir(parents=True,exist_ok=False)
        for name, data in files.items():
            safe(name)
            item=target/name
            item.parent.mkdir(parents=True,exist_ok=True)
            with item.open('xb') as out:
                out.write(data)
    return parent,files


def prepare(commit):
    rev, timestamp, files = snapshot(commit)
    items = index()
    parent = None
    if items:
        parent, _ = restore([(x['digest'], OUT/(x['digest']+'.tar')) for x in items])
        if catalog(files)==parent['files']:
            print('Already current',parent['commit'])
            return
        subprocess.run(['git','merge-base','--is-ancestor',parent['commit'],rev],cwd=ROOT,check=True)
    raw, meta = package(rev,timestamp,files,parent)
    require(len(raw)<99*1024**2, 'Edition exceeds single-package limit')
    digest=sha(raw)
    OUT.mkdir(exist_ok=True)
    (OUT/(digest+'.tar')).write_bytes(raw)
    (OUT/(digest+'.json')).write_bytes(encode(meta))
    items.append(dict(commit=rev,timestamp=timestamp,digest=digest,bytes=len(raw),
                      manifest=sha(encode(meta)),files=len(files),changed=len(meta['changed']),
                      removed=len(meta['removed']),chunks=(len(raw)+CHUNK-1)//CHUNK))
    result,tree=restore([(x['digest'],OUT/(x['digest']+'.tar')) for x in items])
    require(tree==files and result['commit']==rev,'Round trip failed')
    tmp=OUT/'index.tmp'
    tmp.write_bytes(encode(items))
    os.replace(tmp,OUT/'index.json')
    print('Verified',items[-1])


if __name__=='__main__':
    parser=argparse.ArgumentParser(description=__doc__)
    commands=parser.add_subparsers(dest='action',required=True)
    commands.add_parser('prepare').add_argument('commit',nargs='?',default='HEAD')
    check=commands.add_parser('verify')
    check.add_argument('--edition',type=int)
    check.add_argument('--restore')
    check.add_argument('--root',help='Independently obtained SHA-256 of the selected package')
    args=parser.parse_args()
    if args.action=='prepare':
        prepare(args.commit)
    else:
        entries=index()
        n=args.edition if args.edition is not None else len(entries)
        require(1<=n<=len(entries),'Unknown edition')
        chosen=entries[:n]
        require(not args.root or chosen[-1]['digest']==args.root,'Pinned root differs')
        for x in chosen:
            require(sha((OUT/(x['digest']+'.json')).read_bytes())==x['manifest'],'Manifest mismatch')
        result,tree=restore([(x['digest'],OUT/(x['digest']+'.tar')) for x in chosen],args.restore)
        print('Verified',result['commit'],len(tree),'files',result['digest'])
