const cache=new Map()
export function read(file){
 if(!cache.has(file)){
  cache.set(file,fetch('./data/'+file).then(async r=>{
   if(!r.ok)throw Error('Could not load '+file)
   if(!file.endsWith('.gz'))return r.json()
   let raw=await r.arrayBuffer()
   if(new Uint8Array(raw)[0]===31){
    const s=new Blob([raw]).stream().pipeThrough(new DecompressionStream('gzip'))
    return new Response(s).json()
   }
   return JSON.parse(new TextDecoder().decode(raw))
  }).catch(e=>{cache.delete(file);throw e}))
 }
 return cache.get(file)
}
export function trim(tag){for(let k of cache.keys())if(k.endsWith('.gz')&&!k.startsWith(tag+'/'))cache.delete(k)}
export const day=t=>new Date(t*1000).toISOString().slice(0,10)
export const num=n=>n.toLocaleString('en-US')
export const esc=v=>String(v??'').replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';')
export const pct=(n,d)=>d?Number((n/d*100).toFixed(2))+'%':'0%'
export const who='Anatoly Yakovenko'
export function authors(db){
 let a=db.authors.map((name,id)=>({id,name,total:0,files:0,commits:0,first:Infinity,last:0,main:'',max:0}))
 for(let [,id,t] of db.commits){
  let b=a[id];b.commits++;b.first=Math.min(b.first,t);b.last=Math.max(b.last,t)
 }
 db.blocks.forEach((rs,i)=>{
  let m=new Map()
  for(let [,n,key] of rs){
   let b=a[db.commits[key][1]];b.total+=n;m.set(b,(m.get(b)||0)+n)
  }
  for(let [b,n] of m){b.files++;if(n>b.max){b.main=db.files[i];b.max=n}}
 })
 return a.sort((x,y)=>y.total-x.total)
}
export function cohorts(s){
 const dates=Object.keys(s.months).sort(),start=+dates[0].slice(0,4),last=dates.at(-1)
 let m=[]
 for(let y=start;y<=+last.slice(0,4);y++)for(let i=1;i<=12;i++){
  let id=y+'-'+String(i).padStart(2,'0')
  if(id<dates[0])continue
  if(id>last)break
  m.push([id,s.months[id]||0])
 }
 return m
}
export function origins(a,b){
 const ids=new Map()
 function visit(db,f){
  db.blocks.forEach((rs,i)=>{
   for(const [l,n,k,j,o] of rs){
    const key=db.commits[k][0]+' '+(o||db.files[i])
    let id=ids.get(key)
    if(id===undefined)ids.set(key,id=ids.size)
    for(let a=0;a<n;a++)f(id*10000000+j+a)
   }
  })
 }
 let count=0
 const seen=new Map()
 visit(a,k=>seen.set(k,(seen.get(k)||0)+1))
 visit(b,k=>{const n=seen.get(k);if(n){count++;seen.set(k,n-1)}})
 return count
}
