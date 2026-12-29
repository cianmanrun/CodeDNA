// Package hashes pin the tar bytes. Manifests pin the complete source tree after each delta.
export function check(ok,message){if(!ok)throw Error(message)}
export const sha=async bytes=>Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',bytes)),x=>x.toString(16).padStart(2,'0')).join('')
const utf=new TextDecoder()
const root=/^[a-f0-9]{64}$/
export async function read(path,signal){
 const res=await fetch('editions/'+path,{signal,cache:'no-cache'})
 check(res.ok,'Could not read '+path.slice(0,12)+'… (HTTP '+res.status+'). Try again or use the offline verifier.')
 return res.arrayBuffer()
}
export async function manifest(entry,signal){
 check(root.test(entry.digest),'Invalid edition identifier.')
 const bytes=await read(entry.digest+'.json',signal)
 check(await sha(bytes)===entry.manifest,'Manifest checksum mismatch.')
 const m=JSON.parse(utf.decode(bytes))
 check(m.format==='gitrelic/1'&&m.commit===entry.commit&&m.files.length===entry.files,'Manifest and edition disagree.')
 return m
}
function unpack(raw){
 const contents=new Map()
 for(let offset=0;offset+512<=raw.length;){
  const head=raw.subarray(offset,offset+512)
  if(!head[0])break
  const text=(i,n)=>utf.decode(head.subarray(i,i+n)).split('\0')[0]
  const name=text(0,100),size=parseInt(text(124,12),8)
  check(/^[A-Za-z0-9_. -]+(?:\/[A-Za-z0-9_. -]+)*$/.test(name)&&!name.split('/').some(s=>s==='.'||s==='..')&&
    !contents.has(name)&&head[156]===48&&Number.isSafeInteger(size)&&size>=0,'Invalid or repeated archive member.')
  const next=offset+512+Math.ceil(size/512)*512
  check(next<=raw.length,'Truncated tar file.')
  contents.set(name,{record:raw.subarray(offset,next),bytes:raw.subarray(offset+512,offset+512+size)})
  offset=next
 }
 return contents
}
export async function recover(entries,signal,notify){
 const files=new Map()
 let previous=null
 for(const [i,item] of entries.entries()){
  signal.throwIfAborted()
  check(root.test(item.digest),'Unknown edition.')
  notify('Reading package '+(i+1)+' of '+entries.length+'…')
  const raw=new Uint8Array(await read(item.digest+'.tar',signal))
  check(raw.length===item.bytes&&await sha(raw)===item.digest,'Package '+(i+1)+' failed SHA-256. No files exported.')
  const pack=unpack(raw),meta=pack.get('GITRELIC.json')?.bytes
  check(meta&&await sha(meta)===item.manifest,'Embedded manifest differs from the index.')
  const m=JSON.parse(utf.decode(meta))
  check(m.format==='gitrelic/1'&&m.commit===item.commit&&m.previous===previous&&m.changed.length+1===pack.size,'Broken edition chain.')
  for(const path of m.removed)check(files.delete(path),'Unknown deletion.')
  for(const path of m.changed){
   check(pack.has(path),'Missing changed file.')
   files.set(path,pack.get(path))
  }
  check(files.size===m.files.length,'Unexpected file count.')
  for(const [j,f] of m.files.entries()){
   signal.throwIfAborted()
   if(j%10===0)notify('Checking edition '+(i+1)+' · '+(j+1)+' / '+m.files.length+' files')
   const file=files.get(f.path)
   check(file&&file.bytes.length===f.bytes&&await sha(file.bytes)===f.sha256,'File mismatch · '+f.path)
  }
  previous=item.digest
 }
 signal.throwIfAborted()
 return new Blob([...Array.from(files.keys()).sort().map(k=>files.get(k).record),new Uint8Array(1024)],{type:'application/x-tar'})
}
