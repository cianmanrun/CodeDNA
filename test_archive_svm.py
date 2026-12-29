"""Offline Solana VM checks, with a local SPL Noop executable and ephemeral test payer."""
import argparse
from pathlib import Path
from archive import OUT,index,sha,require
from ledger import sign,unpack,assemble,NOOP,Keypair


def test(program, full):
    from solders.litesvm import LiteSVM
    from solders.transaction_metadata import FailedTransactionMetadata
    vm=LiteSVM()
    vm.add_program(NOOP,program.read_bytes())
    payer=Keypair()
    vm.airdrop(payer.pubkey(),10**9)
    for entry in index():
        raw=(OUT/(entry['digest']+'.tar')).read_bytes()
        root=sha(raw)
        require(root==entry['digest'],'Corrupt package')
        count=entry['chunks']
        indices=reversed(range(count)) if full else sorted({0,count//2,count-1})
        parts={}
        for i in indices:
            tx=sign(raw,root,i,payer,vm.latest_blockhash())
            result=vm.send_transaction(tx)
            require(not isinstance(result,FailedTransactionMetadata),str(result))
            j,n,part=unpack(bytes(tx),str(tx.signatures[0]),root,str(payer.pubkey()))
            require(i==j and count==n,'Unexpected fragment')
            parts[j]=part
        if full:
            require(assemble(parts,count,root)==raw,'Round trip failed')
        print(entry['commit'],len(parts),'executed in LiteSVM',root,flush=True)


if __name__=='__main__':
    parser=argparse.ArgumentParser()
    parser.add_argument('noop',type=Path)
    parser.add_argument('--full',action='store_true')
    opts=parser.parse_args()
    test(opts.noop,opts.full)
