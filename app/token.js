// Only public, read-only configuration belongs here. The writer is publish_ca.py.
export const token = Object.freeze({x:'GitRelic'})
const source='https://api.github.com/repos/cianmanrun/CodeDNA/contents/address.json?ref=ca-live'
const alphabet='123456789ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz'
const relay='https://ntfy.sh/gitrelic-release-d74a21ba834c4b3a948f5e8a6c1dcf43/sse'
let current={revision:0,ca:''}, timer, request, failures=0, copyAddress
let stream, wakeTimer, lastWake=0, lastRead=0, reconnect=false

function validCA(value){
 if(typeof value!=='string'||value.length<32||value.length>44)return false
 let number=0n
 for(const letter of value){
  const index=alphabet.indexOf(letter)
  if(index===-1)return false
  number=58n*number+BigInt(index)
 }
 return value.match(/^1*/)[0].length+(number===0n?0:Math.ceil(number.toString(16).length/2))===32
}

function renderAddress(){
 const element=document.querySelector('#ca')
 if(!element)return
 const {ca,revision}=current
 element.disabled=!ca
 element.dataset.revision=String(revision)
 element.textContent=ca?'CA  '+ca.slice(0,4)+'…'+ca.slice(-4):'CA  TBA'
 element.title=ca||'Contract address not announced'
 element.setAttribute('aria-label',ca?'Copy contract address '+ca:'Contract address not announced')
 element.onclick=ca?()=>copyAddress(ca):null
}

function running(){return !document.hidden&&navigator.onLine}
function pause(){
 clearTimeout(timer)
 clearTimeout(wakeTimer)
 stream?.close()
 stream=null
 request?.abort()
 request=null
}
async function refresh(notified=false){
 clearTimeout(timer)
 if(!running())return
 request?.abort()
 const controller=request=new AbortController()
 const deadline=setTimeout(()=>controller.abort(),6000)
 let delay=90000
 const previous=current.revision
 try{
  const res=await fetch(source+'&ts='+Date.now(),{
   headers:{Accept:'application/vnd.github.raw+json'},
   signal:controller.signal,cache:'no-store',credentials:'omit',referrerPolicy:'no-referrer',redirect:'error'
  })
  if(!res.ok)throw Error('Config unavailable')
  const data=await res.json()
  if(controller!==request)return
  if(data?.project!=='GitRelic'||!Number.isSafeInteger(data.revision)||data.revision<1||
     (data.ca!==''&&!validCA(data.ca)))throw Error('Bad CA configuration')
  failures=0
  lastRead=Date.now()
  if(data.revision>current.revision){
   current={revision:data.revision,ca:data.ca}
   renderAddress()
  }
  if(notified&&current.revision===previous)delay=1250
 }catch{
  if(controller===request){
   failures=Math.min(7,failures+1)
   delay=Math.min(90000,1000*2**(failures-1))
  }
 }finally{
  clearTimeout(deadline)
  if(request===controller){
   request=null
   timer=setTimeout(()=>refresh(),delay)
  }
 }
}
function wake(){
 // An untrusted nudge may only initiate a fresh GitHub read.
 // Coalesce bursts, including one final read after a quick sequence of changes.
 clearTimeout(wakeTimer)
 wakeTimer=setTimeout(()=>{
  lastWake=Date.now()
  refresh(true)
 },Math.max(0,lastWake+2500-Date.now()))
}
function connect(){
 clearTimeout(timer)
 if(!running()){pause();return}
 if(!stream&&window.EventSource){
  reconnect=false
  stream=new EventSource(relay)
  stream.onmessage=ev=>{
   try{if(JSON.parse(ev.data)?.message==='invalidate-v1')wake()}catch{}
  }
  stream.onerror=()=>{reconnect=true}
  stream.onopen=()=>{
   if(reconnect||(!request&&Date.now()-lastRead>2000))wake()
   reconnect=false
  }
 }
 if(!request&&Date.now()-lastRead>500)refresh()
 else if(!request)timer=setTimeout(()=>refresh(),600)
}
export function bindAddress(copy){
 copyAddress=copy
 renderAddress()
}
document.addEventListener('visibilitychange',connect)
window.addEventListener('offline',pause)
window.addEventListener('online',connect)
window.addEventListener('pagehide',pause)
window.addEventListener('pageshow',event=>{if(event.persisted)connect()})
connect()
