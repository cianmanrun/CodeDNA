import {track} from './progress.js?v=1'
import {plate,glyph} from './art.js?v=5'
import {esc as e,num as n} from './data.js?v=7'
import {read,manifest,check,recover,sha} from './edition-reader.js?v=1'
const git='https://github.com/cianmanrun/CodeDNA/'
const id=i=>String(i+1).padStart(2,'0')
const size=b=>b>=1e6?(b/1e6).toFixed(2)+' MB':b>=1000?(b/1000).toFixed(1)+' kB':b+' B'
const hex=/^[a-f0-9]{64}$/
const ext=(url,label)=>`<a href="${e(url)}" target="_blank" rel="noopener noreferrer">${e(label)}</a>`
const strip=(l,r)=>`<div class="strip"><b>${l}</b><span>${r}</span></div>`
const date=t=>new Date(t*1000).toISOString().slice(0,16).replace('T',' ')+' UTC'
function link(i){
 const params=new URLSearchParams(location.hash.split('?')[1])
 params.set('edition',i+1)
 return e('#/archive?'+params)
}

export async function archivePage(page,q,signal){
 const $=sel=>page.querySelector(sel)
 page.classList.add('archive')
 page.innerHTML=`<h1>Can Solana remember its own code?</h1>
 <p>GitRelic follows the lines that survived each release. This archive preserves the study itself, from the source snapshots to the code that counts them.</p>
 <div id="register" aria-busy="true">Reading edition records…</div>`
 const reg=$('#register')
 try{
  const list=JSON.parse(new TextDecoder().decode(await read('index.json',signal)))
  check(list.length&&list.every(x=>hex.test(x.digest)&&/^[a-f0-9]{40}$/.test(x.commit)&&Number.isSafeInteger(x.chunks)&&Number.isSafeInteger(x.bytes)),'No valid editions found.')
  const index=Number(q.get('edition')||list.length)-1
  check(Number.isInteger(index)&&list[index],'This edition is unavailable.')
  const entry=list[index],root=entry.digest,base='editions/'+root
  const meta=await manifest(entry,signal)
  check(meta.previous===(list[index-1]?.digest||null),'Parent reference mismatch.')
  const bytes=meta.files.reduce((s,f)=>s+f.bytes,0),changes=new Set(meta.changed)
  const required=list.slice(0,index+1)
  const verified=required.every(x=>hex.test(x.receipt))
  const total=required.reduce((s,x)=>s+x.chunks,0)
  const count=entry.chunks
  const kind=index?'Incremental':'Full'
  const state=verified?'Mainnet receipts available':index<2?'Receipts pending':'Prepared · publication not scheduled'
  reg.innerHTML=`<div class="releaseMeter"></div><section class="vaultPlate">${strip('Edition '+id(index)+' · Solana mainnet',state)}
  <div class="archiveFlow">
  ${[['repo','Source tree',n(meta.files.length)+' files'],['patch',kind+' package',size(entry.bytes)],['chip','Data fragments',n(entry.chunks)+' × ≤900 B'],['search','Mainnet audit',verified?'Receipts filed':index<2?'Index pending':'Not scheduled']].map(([art,label,value])=>`<div>${plate(art)}<strong>${label}</strong><span>${value}</span></div>`).join('')}
  </div>
  <div class="archiveNote">${verified?'The publisher has supplied a transaction index. Recheck it against an archival RPC below.':'The meter counts successful, finalized transactions shared by the publisher and each archive address for editions 01 and 02. Full proof requires every fragment and a matching package hash. Later editions are listed separately.'}</div></section>
  <div class="archiveTitle"><h2>Edition register</h2><span>${list.length} edition${list.length>1?'s':''}</span></div>
  <p class="archiveIntro">Select an edition to inspect its files and verify the package. Each update carries the changed files and a reference to the preceding package.</p>
  <div class="editionRows">${list.map((x,i)=>`<a href="${link(i)}" ${i===index?'aria-current="page"':''}>
   <b>${id(i)} · ${i?'Incremental':'Full archive'}</b><span>${date(x.timestamp)}</span><code>${x.commit.slice(0,8)}</code><span>${size(x.bytes)}</span><span data-edition="${i}">${hex.test(x.receipt)?'Receipt':'Prepared'}</span></a>`).reverse().join('')}</div>
  <section class="archiveVerify">${strip('Verify edition '+id(index),'SHA-256')}
  <div class="archiveBody">
  <dl><dt>Source commit</dt><dd>${ext(git+'commit/'+entry.commit,entry.commit)}</dd>
  <dt>Package hash</dt><dd>${root}</dd>
  <dt>Previous hash</dt><dd>${meta.previous?`<a href="${link(index-1)}">${meta.previous}</a>`:'None · initial snapshot'}</dd></dl>
  <div class="archiveActions"><a class="btn" download="GitRelic-${id(index)}.tar" href="${base}.tar">${glyph(15)} Download ${index?'delta':'archive'}</a>
  <a download="GitRelic-${id(index)}.json" href="${base}.json">Manifest</a><button id="pin">Copy SHA-256</button></div>
  <h3>Check your copy</h3>
  <p>Choose a downloaded package or any individual source file. Your browser checks it locally against this edition. Nothing is uploaded.</p>
  <input type="file" id="localPackage" hidden><div class="archiveActions"><button class="btn" id="verifyPackage">${glyph(6)} Choose file</button><button id="verifyRemote">Check hosted package</button></div>
  <output id="status" role="status">No file checked yet.</output>
  <h3>Rebuild the full source</h3>
  <p>Check all ${required.length} required package${index?'s':''}, follow each parent hash and verify all ${n(meta.files.length)} files. The restored tar contains the source tree without the generated archive directory.</p>
  <div class="archiveActions"><button class="btn" id="restore">${glyph(9)} Verify &amp; restore · ${size(bytes)}</button><button id="stopRestore" hidden>Cancel</button></div>
  <output id="restored" role="status"></output>
  </div></section>
  <div class="archiveTitle"><h2>Inside edition ${id(index)}</h2><span>${size(bytes)} · ${meta.files.length} files</span></div>
  <div class="archiveFilters"><input type="search" id="pathFilter" aria-label="Search file paths" placeholder="Find a file or version">
   <select id="fileType" aria-label="Filter files"><option value="all">All files</option><option value="changed">Included in package</option><option value="data">Source datasets</option><option value="tools">Website and tools</option></select></div>
  <div id="paths"></div><div id="filePages"></div>
  ${meta.removed.length?`<p>Removed since previous edition · ${meta.removed.map(e).join(', ')}</p>`:''}
  <h2>What counts as proof?</h2>
  <p>A matching hash tells you the bytes agree with the published index. For independent verification, save the package hash separately and compare it with a copy obtained from another source.</p>
  <div id="solanaEvidence"></div>
  <section class="fragments">${strip('Inspect a fragment','Edition '+id(index))}
   <div class="archiveBody">
   <p>Inspect the bytes scheduled for one transaction. A matching fragment alone cannot establish publication of a full edition.</p>
   <div class="archiveActions"><label for="frag">Fragment</label><input id="frag" type="number" min="1" max="${count}" step="1" value="1"> of ${n(count)} <button id="endFrag">Last</button> <button id="checkFrag" class="btn">Read bytes</button></div>
   <output id="fragRead" role="status"></output>
   </div>
  </section>
  <p>Reconstructing edition ${id(index)} from Solana requires ${n(total)} distinct fragments across its history. Each transaction carries a numbered part of a tar file. A reader checks the publisher’s signature, the SPL Noop instruction, the index and the final file hash.</p>
  <p>A complete chain audit also requires a mainnet archive RPC that retains the original transactions. A node may prune old history. Keep an independent copy of the packages and their hashes.</p>
  <details><summary>Reproduce the checks in a terminal</summary>
  <p>In a complete checkout of GitRelic, run the command below with Python 3.11 or later. Choose a new, empty destination path.</p>
  <pre>python archive.py verify --edition ${index+1} --root ${root} --restore ../gitrelic-${id(index)}</pre>
  <p>${ext(git+'blob/main/ARCHIVE.md','Transport specification')} · ${ext(git+'blob/main/ledger.py','Solana reader')} · ${ext(git+'blob/main/archive.py','Source verifier')}</p></details>
  <h2>Scope of the record</h2><p>These editions preserve the GitRelic workspace, its analysis tools and the indexed Rust snapshots. The full upstream validator repositories, external services and the independently updated CA register are outside this record. Package times refer to Git commits. Only a transaction receipt can establish a Solana slot.</p>`
  reg.removeAttribute('aria-busy')
  track($('.releaseMeter'),list,signal)
  const frag=$('#frag'),report=$('#fragRead')
  let seq=0
  const clear=()=>{seq++;report.textContent=''}
  frag.oninput=clear
  $('#endFrag').onclick=()=>{clear();frag.value=count}
  $('#checkFrag').onclick=async()=>{
   const num=frag.valueAsNumber,turn=++seq
   if(!Number.isInteger(num)||num<1||num>count){report.textContent='Choose a fragment within this package.';return}
   report.textContent='Checking the package before extracting bytes…'
   try{
    const raw=await read(root+'.tar',signal)
    check(await sha(raw)===root,'Package mismatch.')
    const start=(num-1)*900,piece=raw.slice(start,start+900)
    const pieceHash=await sha(piece)
    if(seq===turn)report.innerHTML=`<code>Bytes ${n(start)}–${n(start+piece.byteLength-1)} · ${piece.byteLength} B<br>Payload SHA-256 · ${pieceHash}</code>`
   }catch(err){if(seq===turn)report.textContent=err.message}
  }
  const status=$('#status')
  let run=0
  async function verify(file){
   const turn=++run
   try{
    status.textContent='Computing SHA-256…'
    if(file)check(file.size<=Math.max(entry.bytes,...meta.files.map(f=>f.bytes)),'File exceeds the largest item in this edition.')
    const data=file?await file.arrayBuffer():await read(root+'.tar',signal)
    const hash=await sha(data)
    if(turn!==run)return
    const hits=meta.files.filter(f=>f.sha256===hash)
    if(hash===root)status.textContent='Package verified · '+n(data.byteLength)+' bytes match edition '+id(index)+'.'
    else if(file&&hits.length)status.textContent='File content verified · '+hits.map(x=>x.path).join(', ')
    else if(file&&hash===entry.manifest)status.textContent='Manifest verified · edition '+id(index)
    else status.textContent='No match in this edition. SHA-256 · '+hash
   }catch(err){if(turn===run)status.textContent=err.message}
  }
  $('#pin').onclick=async ev=>{
   const btn=ev.currentTarget
   try{await navigator.clipboard.writeText(root);btn.textContent='Hash copied'}catch{prompt('Copy SHA-256',root)}
  }
  $('#verifyPackage').onclick=()=>$('#localPackage').click()
  $('#localPackage').onchange=ev=>{const f=ev.target.files[0];if(f)verify(f);ev.target.value=''}
  $('#verifyRemote').onclick=()=>verify()
  const rebuild=$('#restore'),stop=$('#stopRestore'),out=$('#restored')
  rebuild.onclick=async()=>{
   const controller=new AbortController(),cancel=()=>controller.abort()
   signal.addEventListener('abort',cancel,{once:true})
   stop.onclick=cancel;stop.hidden=false;rebuild.disabled=true
   try{
    const blob=await recover(required,controller.signal,msg=>out.textContent=msg)
    const url=URL.createObjectURL(blob),a=document.createElement('a')
    a.href=url;a.download='GitRelic-source-'+entry.commit.slice(0,8)+'.tar'
    a.click();setTimeout(()=>URL.revokeObjectURL(url),60000)
    out.textContent='Verified '+meta.files.length+' files · source download started.'
   }catch(err){out.textContent=controller.signal.aborted?'Cancelled. No export created.':err.message}
   finally{stop.hidden=true;rebuild.disabled=false;signal.removeEventListener('abort',cancel)}
  }
  function files(num=1){
   const term=$('#pathFilter').value.toLowerCase().trim(),filter=$('#fileType').value
   const result=meta.files.filter(({path})=>path.toLowerCase().includes(term)&&
    (filter==='all'||(filter==='changed'?changes.has(path):path.startsWith('app/data/')===(filter==='data'))))
   const count=Math.ceil(result.length/8)
   $('#paths').innerHTML=result.slice((num-1)*8,num*8).map(f=>`<details><summary><span>${e(f.path)}</span><span>${size(f.bytes)}</span></summary><div>${changes.has(f.path)?'Included':'Inherited'} · ${ext(git+'blob/'+entry.commit+'/'+f.path,'View on GitHub')}<code>SHA-256 · ${f.sha256}</code></div></details>`).join('')||'<p>No file matches these filters.</p>'
   $('#filePages').innerHTML=`<span>${result.length} matches</span>${count>1?`<button ${num===1?'disabled':''}>Previous</button> ${num} / ${count} <button ${num===count?'disabled':''}>Next</button>`:''}`
   $('#filePages').querySelectorAll('button').forEach((b,i)=>b.onclick=()=>files(num+(i?1:-1)))
  }
  $('#pathFilter').oninput=$('#fileType').onchange=()=>files()
  files()
  if(hex.test(entry.receipt))await receipts(entry,$('#solanaEvidence'),signal)
 }catch(err){
  reg.removeAttribute('aria-busy')
  reg.innerHTML=`<p>${e(err.message)}</p><p>Restored source copies exclude generated editions. Open the published register to check the original packages.</p><button class="btn">Retry latest edition</button>`
  reg.querySelector('button').onclick=()=>{if(q.has('edition'))location.hash='#/archive';else location.reload()}
 }
}

async function receipts(entry,el,signal){
 try{
  const raw=await read(entry.digest+'.proof.json',signal)
  check(await sha(raw)===entry.receipt,'Receipt file mismatch.')
  const proof=JSON.parse(new TextDecoder().decode(raw))
  check(proof.genesis==='5eykt4UsFv8P8NJdTREpY1vzqKqZKvdpKuc147dw2N9d'&&proof.digest===entry.digest&&
   proof.records.length===entry.chunks&&proof.records.every(([i,s,slot],j)=>i===j&&/^[1-9A-HJ-NP-Za-km-z]{80,90}$/.test(s)&&Number.isSafeInteger(slot)),'Incomplete receipt index.')
  el.innerHTML=`<p>Publisher · <code>${e(proof.publisher)}</code></p><label>Fragment <input type="number" min="1" max="${entry.chunks}" value="1"></label> <span></span><p><a download href="editions/${entry.digest}.proof.json">Download all receipts</a></p>`
  const field=el.querySelector('input')
  field.oninput=()=>{
   const row=proof.records[field.valueAsNumber-1]
   el.querySelector('span').innerHTML=row?ext('https://explorer.solana.com/tx/'+row[1],'Slot '+n(row[2])+' · View transaction'):'Enter a valid fragment number.'
  }
  field.oninput()
 }catch(err){el.textContent='Receipt index unavailable. '+err.message}
}
