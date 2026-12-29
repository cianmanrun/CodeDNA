"""Offline integrity, update and transaction format regressions. No network calls."""
import base64, unittest, tempfile
from pathlib import Path
from archive import package, verify, restore, sha, CHUNK, snapshot, index, OUT
import ledger as l


class Editions(unittest.TestCase):
    def test_delta_and_deletion(self):
        files={'index.html':b'home','a/b':b'hello','removed':b'gone'}
        a,_=package('1'*40,123,files)
        parent,tree=verify(a,sha(a))
        next_files={'index.html':b'home','a/b':b'new','new':b'file'}
        b,m=package('2'*40,234,next_files,parent)
        self.assertEqual(m['changed'],['a/b','new'])
        self.assertEqual(m['removed'],['removed'])
        self.assertEqual(verify(b,sha(b),parent,tree)[1],next_files)
        with self.assertRaises(ValueError):
            verify(b,sha(b))
        with self.assertRaises(ValueError):
            verify(a[:-1],sha(a))
        evil,_=package('3'*40,345,{'../bad':b'invalid'})
        with self.assertRaises(ValueError):
            verify(evil,sha(evil))
        with tempfile.TemporaryDirectory() as folder:
            path=Path(folder)
            (path/'a').write_bytes(a)
            (path/'b').write_bytes(b)
            restore([(sha(a),path/'a'),(sha(b),path/'b')],path/'out')
            self.assertEqual((path/'out/a/b').read_bytes(),b'new')
            self.assertFalse((path/'out/removed').exists())
            with self.assertRaises(FileExistsError):
                restore([(sha(a),path/'a')],path/'out')

    def test_committed_tree(self):
        items=index()
        meta,files=restore([(x['digest'],OUT/(x['digest']+'.tar')) for x in items])
        self.assertTrue(files==snapshot(meta['commit'])[2])

    def test_scan(self):
        key=l.Keypair()
        raw=bytes(range(256))*11
        root=sha(raw)
        publisher=str(key.pubkey())
        self.assertEqual(l.chunks(raw),4)
        records={}
        def make(i,k):
            tx=l.sign(raw,root,i,k,l.Hash.default())
            sig=str(tx.signatures[0])
            wire=bytes(tx)
            self.assertLessEqual(len(wire),1232)
            records[sig]=dict(meta={'err':None},slot=i+90,transaction=[base64.b64encode(wire).decode(),'base64'])
            return wire,sig
        for i in [3,0,2,1]:
            make(i,key)
        wire,sig=make(1,l.Keypair())
        with self.assertRaises(ValueError):
            l.unpack(wire,sig,root,publisher)
        class Rpc:
            def call(self,method,address,options):
                if 'before' in options:
                    return []
                return [dict(signature=s,err=None) for s in records]
            def batch(self,ops):
                return [records[args[0]] for method,args in ops]
        parts,count,proof=l.scan(Rpc(),root,publisher)
        self.assertEqual(l.assemble(parts,count,root),raw)
        self.assertEqual(proof[0][2],90)
        parts[1]=bytes(CHUNK)
        with self.assertRaises(ValueError):
            l.assemble(parts,count,root)
        del parts[1]
        with self.assertRaises(ValueError):
            l.assemble(parts,count,root)


if __name__=='__main__':
    unittest.main()
