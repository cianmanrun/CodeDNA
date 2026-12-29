"""Solana transaction-history transport for GitRelic. Read-only unless publish is explicit."""
import argparse, base64, json, os, struct, time, urllib.request
from pathlib import Path
from solders.hash import Hash
from solders.instruction import AccountMeta, Instruction
from solders.keypair import Keypair
from solders.pubkey import Pubkey
from solders.transaction import Transaction
from archive import CHUNK, ROOT, OUT, encode, index, require, restore, sha

NOOP=Pubkey.from_string('noopb9bkMVfRPU8AsbpTUg8AQkHtKwMYZiFUjNRtMmV')
MAIN='5eykt4UsFv8P8NJdTREpY1vzqKqZKvdpKuc147dw2N9d'
DEV='EtWTRABZaYq6iMfeYKouRu166VU2xqa1wcaWoxPkrZBG'
HEADER=struct.Struct('<4s32sII')


def locator(root):
    return Pubkey.from_bytes(bytes.fromhex(root))


def chunks(raw):
    return (len(raw)+CHUNK-1)//CHUNK


def instruction(raw,root,i):
    require(0<=i<chunks(raw),'Invalid index')
    frame=HEADER.pack(b'GR01',bytes.fromhex(root),i,chunks(raw))+raw[i*CHUNK:(i+1)*CHUNK]
    return Instruction(NOOP,frame,[AccountMeta(locator(root),False,False)])


def sign(raw,root,i,payer,blockhash):
    tx=Transaction.new_signed_with_payer([instruction(raw,root,i)],payer.pubkey(),[payer],blockhash)
    require(len(bytes(tx))<=1232,'Transaction too large')
    return tx


def unpack(wire,signature,root,publisher):
    tx=Transaction.from_bytes(wire)
    tx.verify()
    m=tx.message
    require(len(tx.signatures)==1 and str(tx.signatures[0])==signature and
            str(m.account_keys[0])==publisher and len(m.instructions)==1,'Wrong publisher or signature')
    ix=m.instructions[0]
    require(m.account_keys[ix.program_id_index]==NOOP and len(ix.accounts)==1 and
            m.account_keys[ix.accounts[0]]==locator(root),'Wrong index or program')
    magic,h,i,count=HEADER.unpack_from(ix.data)
    data=ix.data[HEADER.size:]
    require(magic==b'GR01' and h.hex()==root and 0<=i<count<=120000 and
            0<len(data)<=CHUNK and (i==count-1 or len(data)==CHUNK),'Invalid frame')
    return i,count,data


def assemble(parts,count,root):
    require(count>0 and len(parts)==count and all(i in parts for i in range(count)), 'Missing chunks')
    raw=b''.join(parts[i] for i in range(count))
    require(sha(raw)==root,'Failed package SHA-256')
    return raw


class Rpc:
    def __init__(self,url):
        require(url.startswith(('https://','http://127.0.0.1:','http://localhost:')), 'Use an HTTPS or loopback RPC')
        self.url=url

    def call(self,method,*params):
        return self.batch([(method,params)])[0]

    def batch(self,ops):
        body=[dict(jsonrpc='2.0',id=i,method=m,params=p) for i,(m,p) in enumerate(ops)]
        req=urllib.request.Request(self.url,data=encode(body if len(body)>1 else body[0]),
            headers={'Content-Type':'application/json'})
        with urllib.request.urlopen(req,timeout=50) as stream:
            response=json.load(stream)
        rows=response if isinstance(response,list) else [response]
        results={r['id']:r['result'] for r in rows if 'result' in r}
        require(len(results)==len(ops),'RPC failed for '+ops[0][0]+'. Check provider limits and history availability.')
        return [results[i] for i in range(len(ops))]


def scan(rpc,root,publisher):
    # An address index is public. Accept only verified, finalized transactions from the pinned signer.
    cfg=dict(limit=1000,commitment='finalized')
    parts,proof,count={},{},0
    while True:
        rows=rpc.call('getSignaturesForAddress',str(locator(root)),cfg)
        if not rows:
            break
        require(cfg.get('before')!=rows[-1]['signature'],'RPC cursor stalled')
        cfg['before']=rows[-1]['signature']
        signatures=[x['signature'] for x in rows if x['err'] is None]
        for start in range(0,len(signatures),12):
            batch=signatures[start:start+12]
            results=rpc.batch([('getTransaction',[s,dict(commitment='finalized',encoding='base64',maxSupportedTransactionVersion=0)]) for s in batch])
            for sig,row in zip(batch,results):
                require(row and row.get('meta') is not None, 'Historical transactions missing from this RPC')
                if row['meta']['err'] is not None:
                    continue
                wire=base64.b64decode(row['transaction'][0],validate=True)
                try:
                    i,n,payload=unpack(wire,sig,root,publisher)
                except Exception:
                    continue
                require((not count or count==n) and parts.get(i,payload)==payload,'Conflicting chunks')
                count=n
                parts[i]=payload
                proof[i]=[i,sig,row['slot'],row.get('blockTime')]
        print('Read',len(parts),'of',count,'chunks for',root[:12],flush=True)
    return parts,count,proof


def publish(args,rpc,raw,root):
    keypath=args.keypair.resolve()
    require(not keypath.is_relative_to(ROOT),'Keep keys outside the repository')
    payer=Keypair.from_bytes(bytes(json.loads(keypath.read_bytes())))
    require(str(payer.pubkey())==args.publisher,'Unexpected keypair')
    require(args.max_lamports>0 and args.approve_digest==root,'Explicit budget and exact digest required')
    parts,count,_=scan(rpc,root,args.publisher)
    require(not count or count==chunks(raw),'Different chunk count')
    require(all(raw[i*CHUNK:(i+1)*CHUNK]==part for i,part in parts.items()),'Unexpected data')
    pending=[i for i in range(chunks(raw)) if i not in parts]
    spent=0
    for k in range(0,len(pending),10):
        batch=pending[k:k+10]
        latest=rpc.call('getLatestBlockhash',{'commitment':'confirmed'})['value']
        block=Hash.from_string(latest['blockhash'])
        txs=[sign(raw,root,i,payer,block) for i in batch]
        prices=rpc.batch([('getFeeForMessage',[base64.b64encode(bytes(t.message)).decode(),{'commitment':'confirmed'}]) for t in txs])
        fees=[p['value'] for p in prices]
        require(all(f==5000 for f in fees),'Unexpected network fee')
        require(spent+sum(fees)<=args.max_lamports,'Stopped before exceeding the run budget')
        spent+=sum(fees)
        sigs=[str(t.signatures[0]) for t in txs]
        print('Submitting',batch,'signatures',sigs,flush=True)
        returned=rpc.batch([('sendTransaction',[base64.b64encode(bytes(t)).decode(),
            dict(encoding='base64',skipPreflight=False,preflightCommitment='confirmed',maxRetries=3)]) for t in txs])
        require(returned==sigs,'Check pending signatures before resuming')
        for _ in range(80):
            statuses=rpc.call('getSignatureStatuses',sigs,{'searchTransactionHistory':True})['value']
            require(not any(x and x['err'] is not None for x in statuses),'Execution failed')
            if len(statuses)==len(sigs) and all(x and x.get('confirmationStatus')=='finalized' for x in statuses):
                break
            time.sleep(2)
        else:
            raise RuntimeError('Finality timeout. Check submitted signatures before resuming.')
        print('Finalized',len(parts)+k+len(batch),'of',chunks(raw),'fees',spent,flush=True)


def run():
    parser=argparse.ArgumentParser(description=__doc__)
    commands=parser.add_subparsers(dest='task',required=True)
    commands.add_parser('plan')
    for task in ['recover','publish','audit']:
        cmd=commands.add_parser(task)
        cmd.add_argument('--publisher',required=True)
        cmd.add_argument('--network',choices=['mainnet','devnet'],required=True)
        if task=='recover':
            cmd.add_argument('--roots',nargs='+',required=True)
            cmd.add_argument('--out',type=Path,required=True)
        if task=='publish':
            cmd.add_argument('--keypair',type=Path,required=True)
            cmd.add_argument('--approve-digest',required=True)
            cmd.add_argument('--max-lamports',type=int,required=True)
        if task=='audit':
            cmd.add_argument('--out',type=Path,required=True)
            cmd.add_argument('--install-receipts',action='store_true')
    args=parser.parse_args()
    entries=index()
    if args.task=='plan':
        for x in entries:
            print(x['digest'],locator(x['digest']),x['chunks'],'transactions',x['chunks']*5000,'base lamports')
        return
    Pubkey.from_string(args.publisher)
    rpc=Rpc(os.environ['GITRELIC_RPC'])
    genesis=rpc.call('getGenesisHash')
    require(genesis==dict(mainnet=MAIN,devnet=DEV)[args.network],'Unexpected network')
    if args.task=='recover':
        args.out.mkdir(parents=True,exist_ok=False)
        packages=[]
        for root in args.roots:
            parts,count,_=scan(rpc,root,args.publisher)
            data=assemble(parts,count,root)
            file=args.out/(root+'.tar')
            file.write_bytes(data)
            packages.append((root,file))
        parent,tree=restore(packages,args.out/'source')
        print('Recovered',parent['commit'],len(tree),'files')
        return
    restore([(x['digest'],OUT/(x['digest']+'.tar')) for x in entries])
    proofs=[]
    for entry in entries:
        root=entry['digest']
        if args.task=='publish' and args.approve_digest==root:
            publish(args,rpc,(OUT/(root+'.tar')).read_bytes(),root)
            return
        parts,count,proof=scan(rpc,root,args.publisher)
        require(count==entry['chunks'],'No complete publication')
        assemble(parts,count,root)
        if args.task=='audit':
            args.out.mkdir(parents=True,exist_ok=True)
            receipt=dict(genesis=genesis,publisher=args.publisher,digest=root,locator=str(locator(root)),
                         records=[proof[i] for i in range(count)])
            (args.out/(root+'.json')).write_bytes(encode(receipt))
            proofs.append((entry,encode(receipt)))
            print('Verified',root)
    if args.task=='audit' and args.install_receipts:
        require(genesis==MAIN and len(proofs)==len(entries) and entries,'Mainnet proof set required')
        for entry,raw in proofs:
            (OUT/(entry['digest']+'.proof.json')).write_bytes(raw)
            entry['receipt']=sha(raw)
        (OUT/'index.tmp').write_bytes(encode(entries))
        os.replace(OUT/'index.tmp',OUT/'index.json')
    require(args.task!='publish','Unknown edition')


if __name__=='__main__':
    run()
