// The first release consists of two immutable packages. Later prepared editions
// must not change its denominator. Only finalized, successful signatures shared
// by the publisher and an edition locator count toward the transport meter.
const publisher='Av4aApiF1LQPuMSuJV6dEoKAxYT24mfF5AVdsQyRnkpz'
const genesis='5eykt4UsFv8P8NJdTREpY1vzqKqZKvdpKuc147dw2N9d'
const program='noopb9bkMVfRPU8AsbpTUg8AQkHtKwMYZiFUjNRtMmV'
const pilot='61hsog3oxQReavkp4jmiQ1z7AE45pmifPypbsMcJDEmvNEvHFWL9KETZ2SPtVa2SsTb1aesq89ZXbqJ2opxmmB4t'
const targets=[
 ['2b63bc7490f5cec9425b27b4b9d55bf41a00f09b6015170d6ede1fc46027dc65','3vNjpBan27WT4toZRDbimasioWrTc6E37cbsoKQKKzVz'],
 ['9e82e50d60fd4937428ea228223fd915adf9f3c93c4c8743c4316860fb1414bc','BfmBTEsvnEazVZDtLCwDDbZ2zaCFxv1qdoBsWh1JMub9']
]
const endpoint='https://solana-rpc.publicnode.com'
const number=x=>x.toLocaleString('en-US')
const valid=s=>typeof s==='string'&&/^[1-9A-HJ-NP-Za-km-z]{80,90}$/.test(s)
const time=t=>new Date(t).toISOString().slice(11,19)+' UTC'
const receipt=x=>/^[a-f0-9]{64}$/.test(x.receipt)
let snapshot
function require(ok){if(!ok)throw Error('Incomplete mainnet response')}
async function rpc(method,params,signal){
 const res=await fetch(endpoint,{method:'POST',headers:{'Content-Type':'application/json'},
  credentials:'omit',referrerPolicy:'no-referrer',redirect:'error',cache:'no-store',
  signal:typeof AbortSignal.any==='function'?AbortSignal.any([signal,AbortSignal.timeout(12000)]):signal,
  body:JSON.stringify({jsonrpc:'2.0',id:1,method,params})})
 if(res.status===429){
  const err=Error('Rate limited')
  err.delay=Math.max(30000,(Number(res.headers.get('retry-after'))||0)*1000)
  throw err
 }
 require(res.ok)
 const body=await res.json()
 require(body.id===1&&!body.error&&body.result!=null)
 return body.result
}
// Use overlapping pages rather than a slot delta. More than one write can
// finalize in the same slot. Never infer a count from the largest fragment ID.
async function history(key,anchor,signal,notify){
 const seen=new Map()
 let before
 for(let page=0;page<65;page++){
  const limit=page||!anchor?1000:64
  const rows=await rpc('getSignaturesForAddress',[key,{limit,commitment:'finalized',before}],signal)
  require(Array.isArray(rows)&&rows.length<=limit)
  for(const row of rows){
   require(valid(row.signature)&&Number.isSafeInteger(row.slot)&&row.slot>0)
   if(row.err===null&&row.confirmationStatus==='finalized')seen.set(row.signature,row.slot)
  }
  if(anchor&&seen.has(anchor))return seen
  if(rows.length<limit||rows.at(-1).slot<487433964){
   require(!anchor)
   return seen
  }
  require(before!==rows.at(-1).signature)
  before=rows.at(-1).signature
  notify(seen.size)
  await new Promise(resolve=>setTimeout(resolve,390))
 }
 throw Error('History limit')
}
function decode(s){
 const chars='123456789ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz'
 let x=0n
 for(const c of s){const i=chars.indexOf(c);require(i>=0);x=x*58n+BigInt(i)}
 const arr=[]
 while(x){arr.push(Number(x%256n));x>>=8n}
 return Uint8Array.from(arr.reverse())
}
// Validate the most recent transaction in each changed edition, including
// the actual publisher signature, GR01 header, package digest and part size.
async function sample(sig,slot,ed,entry,signal){
 const row=await rpc('getTransaction',[sig,{encoding:'base64',commitment:'finalized',maxSupportedTransactionVersion:0}],signal)
 require(row.slot===slot&&row.meta.err===null&&row.meta.fee===5000&&row.transaction[1]==='base64')
 const wire=Uint8Array.from(atob(row.transaction[0]),x=>x.charCodeAt(0))
 const same=(a,b)=>a.length===b.length&&a.every((x,i)=>b[i]===x)
 const m=wire.subarray(65),key=decode(publisher)
 require(wire[0]===1&&same(wire.subarray(1,65),decode(sig))&&same(m.slice(0,4),[1,0,2,3])&&same(m.slice(4,36),key))
 const accounts=[m.slice(36,68),m.slice(68,100)]
 require(m[132]===1&&m[134]===1&&same(accounts[m[133]-1]||[],decode(program))&&same(accounts[m[135]-1]||[],decode(targets[ed][1])))
 const offset=m[136]&128?138:137
 const frame=m.slice(offset),v=new DataView(frame.buffer)
 require(frame.length===((m[136]&127)+(offset===138?128*m[137]:0))&&same(frame.slice(0,4),[71,82,48,49])&&same(frame.slice(4,36),decode(targets[ed][1])))
 const index=v.getUint32(36,true)
 require(v.getUint32(40,true)===entry.chunks&&index<entry.chunks&&frame.length===44+Math.min(900,entry.bytes-900*index))
 if(crypto.subtle){
  let pub
  try{pub=await crypto.subtle.importKey('raw',key,{name:'Ed25519'},false,['verify'])}
  catch(error){if(error.name!=='NotSupportedError')throw error}
  if(pub)require(await crypto.subtle.verify('Ed25519',pub,wire.slice(1,65),m))
 }
 return {sig,slot,index,ed}
}
async function update(entries,signal,notify){
 const last=snapshot
 if(!last)require(await rpc('getGenesisHash',[],signal)===genesis)
 const counts=last?[...last.counts]:[0,0]
 let latest=last?.latest
 for(let i=0;i<2;i++){
  if(counts[i]===entries[i].chunks)continue
  const old=latest?.ed===i?latest.sig:null
  const [loc,payer]=await Promise.all([
   history(targets[i][1],old,signal,notify),
   history(publisher,old||(i?latest.sig:pilot),signal,notify)
  ])
  if(!loc.size&&i===1)break
  require(old||i||loc.has(pilot))
  let top
  for(const [sig,slot] of loc){
   if(sig===old)break
   if(payer.get(sig)!==slot){require(!top);continue}
   top??={sig,slot}
   counts[i]++
  }
  require(counts[i]<=entries[i].chunks)
  if(top){
   latest=await sample(top.sig,top.slot,i,entries[i],signal)
   require(counts[i]>=latest.index+1-64) // allow the bounded in-flight queue
  }
  if(counts[i]<entries[i].chunks)break
 }
 require(latest&&counts[0]>0&&!signal.aborted)
 return snapshot={counts,latest,stamp:Date.now()}
}

export function track(panel,list,signal){
 if(!targets.every(([root],i)=>list[i]?.digest===root))return
 const entries=list.slice(0,2),max=entries[0].chunks+entries[1].chunks
 const $=sel=>panel.querySelector(sel)
 const filed=entries.every(receipt)
 panel.innerHTML=`<div class="strip"><b>Publication progress</b><span data-health role="status">Reading mainnet…</span></div>
 <div class="meterBody">
 <div class="meterTop"><span><strong data-percent>—</strong> <span data-count>Checking finalized transactions</span></span><span data-clock></span></div>
 <progress aria-label="Mainnet publication" max="${max}"></progress>
 <div class="meterParts">${entries.map((entry,i)=>`<div><span>0${i+1} · ${i?'Incremental':'Full archive'}</span><b data-part="${i}">— / ${number(entry.chunks)}</b></div>`).join('')}</div>
 <div class="meterBottom"><span data-caption></span><a data-tx target="_blank" rel="noopener noreferrer" hidden></a></div>
 </div>`
 const health=$('[data-health]'),bar=$('progress'),caption=$('[data-caption]'),tx=$('[data-tx]')
 function draw({counts,latest,stamp}){
  const done=counts[0]+counts[1]
  bar.value=done
  $('[data-percent]').textContent=(Math.floor(done*10000/max)/100).toFixed(2)+'%'
  $('[data-count]').textContent=number(done)+' / '+number(max)+' finalized'
  for(let i=0;i<2;i++){
   const count=number(counts[i])+' / '+number(entries[i].chunks)
   $('[data-part="'+i+'"]').textContent=count
   const badge=panel.parentNode.querySelector('[data-edition="'+i+'"]')
   if(badge&&!receipt(entries[i]))badge.textContent=counts[i]===0?'Queued':counts[i]===entries[i].chunks?'Index pending':number(counts[i])+' finalized'
  }
  $('[data-clock]').textContent=stamp?'Checked '+time(stamp):''
  if(latest){
   tx.hidden=false
   tx.href='https://explorer.solana.com/tx/'+latest.sig
   tx.textContent='Slot '+number(latest.slot)+' ↗'
  }
  health.textContent=filed?'Receipts filed':done===max?'Final audit pending':'Live · Solana'
  caption.textContent=filed?'Both transaction indexes are ready below.':done===max?'All writes observed. Checking both package hashes.':'Checks every 6s · latest transaction'
 }
 if(filed){draw({counts:entries.map(x=>x.chunks)});return}
 if(snapshot){draw(snapshot);health.textContent='Refreshing…'}
 let timer,busy=false,delay=6000
 async function refresh(){
  if(busy||signal.aborted||document.hidden)return
  clearTimeout(timer)
  busy=true
  try{
   if(!navigator.onLine)throw Error('Offline')
   const result=await update(entries,signal,num=>{
    if(!snapshot)caption.textContent='Reading history · '+number(num)+' signatures scanned'
   })
   if(signal.aborted)return
   draw(result)
   delay=6000
   if(bar.value===max){
    delay=45000
    const res=await fetch('editions/index.json',{cache:'no-store',signal})
    const current=await res.json()
    if(targets.every(([root],i)=>current[i]?.digest===root&&receipt(current[i]))){
     health.textContent='Receipts filed'
     caption.innerHTML='<button type="button">Load transaction indexes</button>'
     caption.firstChild.onclick=()=>location.reload()
     return
    }
   }
  }catch(error){
   if(signal.aborted)return
   delay=Math.max(error.delay||0,Math.min(60000,delay*2))
   health.textContent=navigator.onLine?'RPC delayed':'Offline'
   caption.textContent=(snapshot?'Last successful read retained. ':'No current count available. ')+'Retrying automatically.'
  }finally{busy=false}
  if(!signal.aborted&&!document.hidden)timer=setTimeout(refresh,delay)
 }
 document.addEventListener('visibilitychange',()=>document.hidden?clearTimeout(timer):refresh(),{signal})
 window.addEventListener('online',refresh,{signal})
 window.addEventListener('offline',refresh,{signal})
 signal.addEventListener('abort',()=>clearTimeout(timer),{once:true})
 refresh()
}
