import {helix} from './dna.js'
import {read,trim,esc as e,num as n,pct,day,cohorts,authors,who,origins} from './data.js'
const $=q=>document.querySelector(q), $$=q=>Array.from(document.querySelectorAll(q))
const paths={
 arrow:'M4 12h15m-6-6 6 6-6 6',ext:'M6 18 18 6M7 6h11v11',back:'M15 6l-6 6 6 6',right:'M9 6l6 6-6 6',down:'M6 9l6 6 6-6',
 code:'M8 6l-6 6 6 6m8-12 6 6-6 6M14 3l-4 18',
 file:'M5 3h9l5 5v13H5zM14 3v6h5M9 13h6m-6 4h4',
 people:'M3 20v-2a5 5 0 015-4h3a5 5 0 015 4v2M13 7a3.5 3.5 0 11-7 0 3.5 3.5 0 017 0M16 4a3.5 3.5 0 010 7m2 3a5 5 0 013 5v1',
 commit:'M2 12h5m10 0h5M17 12a5 5 0 11-10 0 5 5 0 0110 0',
 branch:'M6 3v12m0 0a3 3 0 100 6 3 3 0 000-6zm0 0c0-6 12 0 12-6m0 0a3 3 0 100-6 3 3 0 000 6z',
 copy:'M8 8h12v13H8zM4 16V3h12',close:'M6 6l12 12M18 6 6 18',
 search:'M17 10a7 7 0 11-14 0 7 7 0 0114 0m-2 5 6 6',
 export:'M12 2v13m-5-5 5 5 5-5M4 16v5h16v-5',
 switch:'M4 8h16l-4-4M20 16H4l4 4',
 clock:'M21 12a9 9 0 11-9-9 9 9 0 019 9M12 7v5l3 2',
 link:'M10 13a4 4 0 006 0l4-4a4 4 0 00-6-6l-2 2M14 11a4 4 0 00-6 0l-4 4a4 4 0 006 6l2-2',
 menu:'M3 6h18M3 12h18M3 18h18'
}
const icon=(key,size=17)=>`<svg aria-hidden="true" width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round"><path d="${paths[key]}"/></svg>`
const github=`<svg width="21" height="21" fill="currentColor" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 .6a11.7 11.7 0 0 0-3.7 22.8c.6.1.8-.25.8-.57v-2.18c-3.26.7-3.95-1.38-3.95-1.38-.53-1.35-1.3-1.71-1.3-1.71-1.05-.73.08-.72.08-.72 1.17.09 1.79 1.21 1.79 1.21 1.04 1.79 2.73 1.27 3.4.97.1-.76.4-1.27.74-1.56-2.6-.29-5.34-1.3-5.34-5.79 0-1.28.46-2.33 1.21-3.15-.12-.3-.52-1.49.11-3.1 0 0 .99-.31 3.22 1.2a11.23 11.23 0 0 1 5.88 0c2.23-1.51 3.21-1.2 3.21-1.2.64 1.61.24 2.8.12 3.1.75.82 1.2 1.87 1.2 3.15 0 4.51-2.75 5.49-5.36 5.78.42.36.8 1.08.8 2.18v3.2c0 .32.21.68.81.57A11.7 11.7 0 0 0 12 .6Z"/></svg>`
const pages={overview:'Overview',lines:'Line explorer',contributors:'Contributors',releases:'Releases',methods:'Methods'}
const $main=$('#main'),dlg=$('#dialog'),gh='https://github.com/',project=gh+'cianmanrun/CodeDNA',toly='https://x.com/toly/status/2102114612498116962'
const root=r=>gh+(r.legacy?'solana-labs/solana':'anza-xyz/agave')
let index,releases,r,info,tag,tab,q,stop,session=0,clock
const js=(url,label,cls='')=>`<a class="${cls}" href="${e(url)}" target="_blank" rel="noopener noreferrer">${label}</a>`
function url(page,params={},v=tag){return '#/'+page+'?'+new URLSearchParams({v,...params})}
const href=(page,params={},v=tag)=>e(url(page,params,v))
const fmt=t=>new Date(typeof t==='number'?t*1000:t).toLocaleDateString('en-US',{year:'numeric',month:'short',day:'numeric',timeZone:'UTC'})
const datestr=t=>new Date(t+'-01').toLocaleDateString('en-US',{month:'short',year:'numeric',timeZone:'UTC'})
const moduleName=v=>(releases.find(x=>x.v===v)?.legacy?'Solana ':'Agave ')+v
const opt=(v,l,a)=>`<option value="${e(v)}" ${a===v?'selected':''}>${e(l)}</option>`
const sel=(id,items,current,label)=>`<select aria-label="${label}" id="${id}">${items.map(([k,l])=>opt(k,l,current)).join('')}</select>`
const input=(id,hint,val='')=>`<label class="search">${icon('search')}<input id="${id}" type="search" value="${e(val)}" placeholder="${hint}" aria-label="${hint}"></label>`
const more=(label,link)=>`<a class="more" href="${link}">${label} ${icon('arrow',15)}</a>`
const csvcell=x=>'"'+String(x).replace(/^[=+\-@\t\r]/,"'$&").replaceAll('"','""')+'"'
function save(name,rows){
 let a=document.createElement('a');a.href=URL.createObjectURL(new Blob([rows.map(row=>row.map(csvcell).join(',')).join('\r\n')],{type:'text/csv'}));a.download='CodeDNA-'+name+'.csv';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),1000)
}
function tell(msg){clearTimeout(clock);$('#toast').textContent=msg;$('#toast').classList.add('show');clock=setTimeout(()=>$('#toast').classList.remove('show'),2400)}
async function copy(text){try{await navigator.clipboard.writeText(text);tell('Link copied')}catch{prompt('Copy link',text)}}
const shareBtn=()=>`<button data-share class="btn">${icon('link')} Share view</button>`
const exportBtn=()=>`<button id="download" class="btn">${icon('export')} Export CSV</button>`
function head(t,desc,actions=''){return `<div class="pagehead"><div><div class="over">${moduleName(tag)} &nbsp; / &nbsp; ${r.sha.slice(0,8)}</div><h1>${t}</h1><p>${desc}</p></div><div class="actions">${actions}</div></div>`}
function shell(){
 $('nav').innerHTML=Object.entries(pages).map(([k,v])=>`<a ${tab===k?'aria-current="page"':''} href="${href(k)}">${v}</a>`).join('')
 $('.logo').href=url('overview')
 $('footer a').href=url('methods')
 $('#tools').innerHTML=`<label class="version"><i class="sol"><b></b><b></b><b></b></i>${moduleName(tag)} ${icon('down',14)}${sel('version',index.map(x=>[x.tag,moduleName(x.tag)]),tag,'Source version')}</label><span class="vr"></span>${js(project,github+'<span>GitHub</span>','git')}<button type="button" id="menu" aria-label="Navigation" aria-expanded="false">${icon('menu',22)}</button>`
 $('nav').classList.remove('open')
 $('#menu').onclick=()=>$('#menu').setAttribute('aria-expanded',$('nav').classList.toggle('open'))
 $('#version').onchange=ev=>{location.hash=url(tab,{},ev.target.value)}
 document.title=pages[tab]+' · CodeDNA'
}
const mono=t=>`<span class="mono">${e(t)}</span>`
const nameplate=s=>`<span class="person">${s===who?'<img class="avatar" src="assets/toly.jpg" alt="">':ident(s)}<span>${e(s)}</span></span>`
function ident(s){
 let h=123
 for(let i=0;i<s.length;i++)h=(Math.imul(h,31)+s.charCodeAt(i))>>>0
 const c=['#b29cfb','#81ded3','#f2b478','#96bafb','#ef99bb','#d5e7a4','#c4a5ff'][h%7]
 let b=''
 for(let i=0;i<15;i++)if((h>>i)&1)for(let x of new Set([i%3,4-i%3]))b+=`<rect x="${x+1}" y="${1+Math.floor(i/3)}" width="1" height="1"/>`
 return `<svg class="avatar" viewBox="0 0 7 7" shape-rendering="crispEdges" fill="${c}"><rect width="7" height="7" opacity=".15"/>${b}</svg>`
}
function spark(key){
 let all=index.toReversed(),values=all.map(s=>s[key]),max=Math.max(...values),x=i=>3+i*8,y=i=>32-28*values[i]/max,ix=all.findIndex(s=>s.tag===tag)
 let points=values.map((_,i)=>x(i)+','+y(i)).join(' ')
 return `<svg class="spark" viewBox="0 0 96 37" role="img"><title>${all.map(x=>x.tag+' · '+n(x[key])).join(' / ')}</title><defs><linearGradient id="g${key}" x2="0" y2="1"><stop stop-color="currentColor" stop-opacity=".21"/><stop offset="1" stop-color="currentColor" stop-opacity="0"/></linearGradient></defs><polygon points="3,36 ${points} 91,36" fill="url(#g${key})"/><polyline points="${points}" fill="none" stroke-width="1.35" stroke="currentColor"/><circle cx="${x(ix)}" cy="${y(ix)}" r="2.6" fill="currentColor"/></svg>`
}
function stats(){
 return `<div class="stats">${[['code','Nonblank Rust lines','nonblank','lines'],['file','Rust files','files','lines'],['people','Contributors','authors','contributors'],['commit','Commits in history','commits','releases']].map(([k,l,id,t])=>`<a href="${href(t)}"><span>${icon(k,16)}${l}</span><div><b>${n(info[id])}</b>${spark(id)}</div></a>`).join('')}</div>`
}
function chart(s){
 let rows=cohorts(s)
 function paint(mode){
  let a=mode==='year'?Object.entries(rows.reduce((y,[d,v])=>{const k=d.slice(0,4);y[k]=(y[k]||0)+v;return y},{})):rows
  let big=Math.max(...a.map(pair=>pair[1])),unit=10**Math.floor(Math.log10(big)),top=Math.ceil(big/unit*2)*unit*.5
  const compact=v=>v>=1000?+(v/1000).toFixed(1)+'k':+v.toFixed(0)
  $('#bars').innerHTML=`<div class="plot">${[0,1,2,3,4].map(i=>`<div class="axis" style="bottom:${i*25}%"><span>${compact(top*i/4)}</span></div>`).join('')}<div class="columns ${mode}">${a.map(([d,v],i)=>{
    let label=d.length===4?d:datestr(d)
    return `<a href="${href('lines',{date:d})}" data-msg="${label} · ${n(v)} lines" aria-label="${label} · ${n(v)} lines" style="--h:${v/top*100}%;--c:${i/Math.max(1,a.length-1)*100}%"><b></b>${mode==='year'||i===0||d.endsWith('-01')&&i>5?`<small>${d.slice(0,4)}</small>`:''}</a>`
   }).join('')}</div><div class="bubble"></div></div>`
  $$('.columns a').forEach(a=>{
   a.onfocus=a.onmouseenter=()=>{let b=$('.bubble');b.textContent=a.dataset.msg;b.style.left=Math.max(55,Math.min(a.offsetLeft+a.offsetWidth/2,$('.plot').clientWidth-62))+'px';b.style.display='block'}
   a.onblur=a.onmouseleave=()=>$('.bubble').style.display='none'
  })
 }
 $$('#modes button').forEach(b=>b.onclick=()=>{$$('#modes button').forEach(i=>{i.classList.toggle('active',i===b);i.setAttribute('aria-pressed',i===b)});paint(b.dataset.mode)})
 paint('month')
}
function oldTable(s){
 return `<div class="old panel"><div class="section"><h2>Oldest surviving lines</h2>${more('Explore all',href('lines'))}</div><p>First surviving line from each of the earliest commits. Includes punctuation and comments.</p><div class="scroll"><table><thead><tr><th>Authored</th><th>Location</th><th>Source text</th><th>Author</th><th>Commit</th></tr></thead><tbody>${s.old.slice(0,5).map(([sha,name,t,file,l,text])=>`<tr><td>${fmt(t)}</td><td><a class="mono" href="${href('lines',{file,line:l})}">${e(file)}<em>:${l}</em></a></td><td><code>${e(text)}</code></td><td>${e(name)}</td><td>${js(root(r)+'/commit/'+sha,sha.slice(0,8)+' '+icon('ext',12),'hash')}</td></tr>`).join('')}</tbody></table></div></div>`
}
function home(s){
 let initial=tag==='v4.3.0'
 $main.innerHTML=`<section class="hero"><div class="heroText">
 ${js(toly,`<img src="assets/toly.jpg" alt=""><b>Anatoly Yakovenko</b><span>@toly</span><i>·</i><time>Sep 21, 2026</time>${icon('ext',14)}`,'quote')}
 <h1>${initial?'“How much of my code<br>is still left in <mark>4.3</mark>?”':'How much of toly’s<br>code survives in <mark>'+tag.slice(1)+'</mark>?'}</h1>
 <div class="answer"><strong>${n(info.toly)}</strong><div><b>surviving lines</b><small>${pct(info.toly,info.nonblank)} of nonblank Rust lines</small></div>${info.toly?`<a class="primary" href="${href('lines',{author:who})}">Trace lines ${icon('arrow')}</a>`:''}</div></div>
 <div class="art"><canvas aria-hidden="true"></canvas><div class="stamp"><i></i>${r.sha.slice(0,8)}</div><button type="button" class="play"><i></i></button></div>
 </section>
 ${stats()}
 <div class="split">
 <section class="panel chart"><div class="section"><h2>Code age distribution</h2><div id="modes"><button class="active" data-mode="month" aria-pressed="true">Monthly</button><button data-mode="year" aria-pressed="false">Yearly</button></div></div>
 <p>Last change to each surviving line in ${moduleName(tag)}.</p><div id="bars"></div></section>
 <section class="panel ranking"><div class="section"><h2>Top contributors</h2>${more('View all',href('contributors'))}</div><p>Ranked by surviving lines</p>
 <div class="ranklist">${s.people.slice(0,5).map(([a,c],i)=>`<a href="${href('contributors',{author:a})}"><small>0${i+1}</small>${nameplate(a)}<span class="rail"><i style="width:${100*c/s.people[0][1]}%"></i></span><strong>${n(c)}</strong></a>`).join('')}</div></section>
 </div>
 <section class="panel trajectory"><div class="section"><h2>Toly across releases</h2><span class="over">2018 – 2026</span></div>
 <p>Nonblank Rust lines attributed to Anatoly Yakovenko at each snapshot. Select a version to inspect it.</p>
 <div class="era">${index.toReversed().map(a=>`<a href="${href('overview',{},a.tag)}" title="${moduleName(a.tag)} · ${n(a.toly)} lines" class="${a.tag===tag?'chosen':''}"><b>${n(a.toly)}</b><span style="height:${a.toly/Math.max(...index.map(x=>x.toly))*99+1}px"></span><small>${a.tag}</small></a>`).join('')}</div></section>
 ${oldTable(s)}
 <div class="split lower"><section class="panel"><div class="section"><h2>Where toly’s code lives</h2>${info.toly?more('All lines',href('lines',{author:who})):''}</div><p>${n(info.toly)} lines across ${s.tolyFiles} files and ${s.tolyCommits} last-touch commits.</p>${s.files.map(([f,c])=>`<a class="fileRow" href="${href('lines',{author:who,file:f})}">${icon('file')}<code>${e(f)}</code><b>${n(c)}</b>${icon('right',14)}</a>`).join('')}</section>
 <section class="panel prose"><h2>Toly’s first commit</h2>
 <p>On March 7, 2018, Yakovenko added ${s.firstPatch.total} nonblank Rust lines in ${js(root(r)+'/commit/'+s.firstPatch.sha,'Fast UdpSocket reader '+icon('ext',13),'hash')}.</p>
 <p>${s.firstPatch.left?`Git still traces <strong>${s.firstPatch.left} of those lines (${pct(s.firstPatch.left,s.firstPatch.total)})</strong> to that patch in ${moduleName(tag)}. Even a one-character edit can change a line’s attribution.`:'This snapshot predates the patch. Select a later release to trace the original lines.'}</p>
 <div class="patchLinks">${s.firstPatch.left?more('Inspect '+s.firstPatch.left+' lines',href('lines',{search:s.firstPatch.sha})):''}${more('Compare releases',href('releases'))}</div></section></div>`
 stop=helix($('.art'));chart(s)
}


function pending(text){$main.innerHTML=`<div class="loading">${e(text)}…</div>`}
function message(x){$main.innerHTML=`<div class="loading">This snapshot could not be read. ${e(x.message)} <button class="btn" id="retry">Try again</button></div>`;$('#retry').onclick=()=>location.reload()}
async function render(){
 const turn=++session
 stop?.();stop=null;dlg.close()
 let [page,query]=(location.hash.slice(2)||'overview').split('?')
 tab=Object.hasOwn(pages,page)?page:'overview'
 q=new URLSearchParams(query);tag=q.get('v')||'v4.3.0'
 info=index.find(s=>s.tag===tag)||index.find(s=>s.tag==='v4.3.0');tag=info.tag
 r=releases.find(s=>s.v===tag);trim(tag);shell();window.scrollTo(0,0)
 try{
 if(tab==='overview'){
  const s=await read(tag+'/summary.json?patch=1')
  if(turn===session)home(s)
 }else if(tab==='methods')methods()
 else if(tab==='releases')release()
 else{
  pending('Reading '+n(info.nonblank)+' lines of Rust')
  const db=await read(tag+'/lines.gz')
  if(session!==turn)return
  if(tab==='lines'){
   const text=await read(tag+'/text.gz')
   if(turn===session)lines(db,text)
  }else if(tab==='contributors')contributors(db)
 }
 }catch(x){if(session===turn){console.error(x);message(x)}}
}
document.addEventListener('click',ev=>{
 if(ev.target.closest('[data-share]'))copy(location.href)
 if(ev.target.closest('nav a')){$('nav').classList.remove('open');$('#menu').setAttribute('aria-expanded',false)}
 if(ev.target===dlg){const b=dlg.getBoundingClientRect();if(ev.clientX<b.left||ev.clientX>b.right||ev.clientY<b.top||ev.clientY>b.bottom)dlg.close()}
})
window.addEventListener('hashchange',render)
Promise.all([read('index.json'),read('releases.json')]).then(([idx,rel])=>{
 releases=rel;index=idx.sort((a,b)=>releases.findIndex(x=>x.v===b.tag)-releases.findIndex(x=>x.v===a.tag));render()
}).catch(message)


function paging(total,number,limit){
 const pages=Math.max(1,Math.ceil(total/limit)),page=Math.max(1,Math.min(pages,number||1))
 let nums=Array.from(new Set([1,page-1,page,page+1,pages])).filter(x=>x>0&&x<=pages)
 return {page,first:(page-1)*limit,html:`<div class="pager"><span>${n(total)} results</span><div><button data-p="${page-1}" aria-label="Previous page" ${page===1?'disabled':''}>${icon('back')}</button>${nums.map((i,j)=>(j&&i>nums[j-1]+1?'<span>…</span>':'')+`<button data-p="${i}" ${i===page?'aria-current="page"':''}>${i}</button>`).join('')}<button data-p="${page+1}" aria-label="Next page" ${page===pages?'disabled':''}>${icon('right')}</button></div></div>`}
}
function pagesOn(fn){$$('[data-p]').forEach(b=>b.onclick=()=>{fn(+b.dataset.p);$('.controls').scrollIntoView({block:'start'})})}
function filters(fn){
 let delay
 $$('.controls select,.controls input').forEach(el=>el.addEventListener(el.tagName==='SELECT'?'change':'input',()=>{
  clearTimeout(delay);delay=setTimeout(()=>fn(1),el.tagName==='SELECT'?0:170)
 }))
}
function remember(params){
 for(const k of Object.keys(params))if(!params[k]||k==='p'&&params[k]===1)delete params[k]
 history.replaceState(null,'',url(tab,params))
}
function noResults(){return `<div class="empty"><h3>No matches in this snapshot</h3><p>Try a different filter or search term.</p>${more('Reset filters',href(tab))}</div>`}
function detail(db,text,i,l){
 let group=db.blocks[i].find(([x,y])=>x<=l&&x+y>l)
 if(!group)return
 const [a,len,k,source,old=db.files[i]]=group,[sha,aid,t,subject]=db.commits[k],file=db.files[i],name=db.authors[aid]
 const lower=Math.max(1,l-6),original=source+l-a
 const fmtPath=f=>f.split('/').map(encodeURIComponent).join('/')
 const target=root(r)+'/blob/'+r.sha+'/'+fmtPath(file)+'#L'+l
 const jump=root(r)+'/blob/'+sha+'/'+fmtPath(old)+'#L'+original
 const link=location.href.split('#')[0]+url('lines',{file,line:l})
 dlg.innerHTML=`<div class="section"><div class="over">SOURCE LINE &nbsp; / &nbsp; ${tag}</div><button class="dismiss" aria-label="Close">${icon('close',21)}</button></div>
 <h2>${e(file)}<em>:${l}</em></h2>
 <div class="source">${text[i].slice(lower-1,l+6).map((str,j)=>`<div class="${j+lower===l?'focusline':''}"><span>${lower+j}</span>${e(str)}</div>`).join('')}</div>
 <div class="detailinfo"><a href="${href('contributors',{author:name})}">${nameplate(name)}</a> ${fmt(t)} ${js(root(r)+'/commit/'+sha,sha.slice(0,10)+' ↗','hash')}</div>
 <p>${e(subject)}</p>
 <div class="origin">Git attributes this line to ${js(jump,e(old)+':'+original+' ↗','mono')}</div>
 <div class="actions">${js(target,'View on GitHub '+icon('ext'),'btn')}<button id="copyLine" class="btn">${icon('copy')} Copy line link</button></div>`
 dlg.querySelector('.dismiss').onclick=()=>dlg.close()
 $('#copyLine').onclick=()=>copy(link)
 dlg.showModal()
 dlg.scrollTop=0
}
dlg.addEventListener('close',()=>{if(tab==='lines'&&!dlg.open&&location.hash.includes('&line='))history.replaceState(null,'',location.hash.replace(/&line=\d+/g,''))})
function lines(db,text){
 const byName=[...db.authors].sort((a,b)=>a.localeCompare(b))
 const dates=Array.from(new Set(db.commits.map(x=>day(x[2]).slice(0,7)))).sort()
 let periods=[]
 for(let d of dates){if(!periods.some(x=>x[0]===d.slice(0,4)))periods.push([d.slice(0,4),d.slice(0,4)]);periods.push([d,'  '+datestr(d)])}
 const defaultFile=q.get('file')||''
 $main.innerHTML=head('Line explorer','Search the source, select any line and follow its history back to Git.',exportBtn()+shareBtn())+`<div class="panel listing">
 <div class="controls">${input('needle','Search Rust, paths or commit IDs',q.get('search'))}
 ${sel('author',[['','All authors'],...byName.map(a=>[a,a])],q.get('author'),'Filter author')}
 ${sel('period',[['','All dates'],...periods],q.get('date'),'Filter date')}
 ${sel('order',[['old','Oldest first'],['new','Newest first'],['file','File order']],q.get('sort'),'Sort order')}
 </div>
 <div class="pills"><label><input type="checkbox" id="words" ${q.has('words')?'checked':''}> Hide symbol-only lines</label>
 ${defaultFile?`<a class="pill" href="${href('lines')}">${e(defaultFile)} ×</a>`:''}
 <a class="plain" href="${href('lines')}">Clear filters</a></div><div id="table"></div></div>`
 let sorted=[],fileFilter=defaultFile
 db.blocks.forEach((list,i)=>{if(!fileFilter||db.files[i]===fileFilter)for(const row of list)sorted.push([i,row])})
 let oldSort='',found=[],exporting=false
 function paint(page){
  const author=$('#author').value,period=$('#period').value,sort=$('#order').value,search=$('#needle').value.trim().toLowerCase(),words=$('#words').checked
  if(oldSort!==sort){
   let m=sort==='old'?1:sort==='new'?-1:0
   sorted.sort(([i,a],[j,b])=>m*(db.commits[a[2]][2]-db.commits[b[2]][2])||i-j||a[0]-b[0])
   oldSort=sort
  }
  const ok=db.commits.map(([sha,id,t])=>(!author||db.authors[id]===author)&&(!period||day(t).startsWith(period)))
  const hit=db.files.map(f=>!search||f.toLowerCase().includes(search))
  const match=db.commits.map(([sha])=>!search||sha.startsWith(search))
  found=[]
  for(const [i,[l,len,k]] of sorted){
   if(!ok[k])continue
   const all=hit[i]||match[k]
   for(let j=l;j<l+len;j++){
    let raw=text[i][j-1]
    if(words&&!/[\p{L}\p{N}_]/u.test(raw))continue
    if(!all&&!raw.toLowerCase().includes(search))continue
    found.push(i*1e7+j)
   }
  }
  let pg=paging(found.length,page,18)
  remember({author,date:period,search,sort:sort==='old'?'':sort,words:words?'1':'',file:fileFilter,p:pg.page})
  $('#download').disabled=exporting||!found.length
  if(!found.length){$('#table').innerHTML=noResults();return}
  $('#table').innerHTML=`<div class="row result"><span><b>${n(found.length)}</b> surviving lines</span><span>${e(author||moduleName(tag))} · ${pct(found.length,info.nonblank)} of snapshot</span></div><div class="linefeed">${found.slice(pg.first,pg.first+18).map(key=>{
   const i=Math.floor(key/1e7),l=key%1e7
   const [sha,id,t]=db.commits[db.blocks[i].find(([x,y])=>x<=l&&x+y>l)[2]]
   return `<button class="sourceRow" data-i="${i}" data-l="${l}"><span><span class="path">${e(db.files[i])}<em>:${l}</em></span><code>${e(text[i][l-1].trim())}</code></span><span class="author">${e(db.authors[id])}<small>${day(t)}</small></span><span class="hash">${sha.slice(0,8)}</span>${icon('right',16)}</button>`
  }).join('')}</div>${pg.html}`
  $$('.sourceRow').forEach(btn=>btn.onclick=()=>detail(db,text,+btn.dataset.i,+btn.dataset.l))
  pagesOn(paint)
 }
 filters(paint);$('#words').onchange=()=>paint(1)
 $('#download').onclick=async()=>{
  const ids=found, button=$('#download'), label=button.innerHTML, chunks=['File,Line,Author,Date UTC,Commit,Text\r\n']
  const version=tag,turn=session
  exporting=true;button.disabled=true
  try{
   const rows=db.blocks.map((group,i)=>{const m=new Uint32Array(text[i].length+1);for(const [l,count,k] of group)m.fill(k,l,l+count);return m})
   for(let a=0;a<ids.length;a+=8000){
    if(turn!==session)return
    button.textContent='Exporting '+Math.round(a*100/ids.length)+'%'
    const group=ids.slice(a,a+8000).map(key=>{
     const i=Math.floor(key/1e7),l=key%1e7
     const [sha,id,t]=db.commits[rows[i][l]]
     return [db.files[i],l,db.authors[id],day(t),sha,text[i][l-1]].map(csvcell).join(',')
    })
    chunks.push(new Blob([group.join('\r\n')+'\r\n']))
    await new Promise(resolve=>setTimeout(resolve,0))
   }
   if(turn!==session)return
   const link=document.createElement('a')
   link.href=URL.createObjectURL(new Blob(chunks,{type:'text/csv'}));link.download='CodeDNA-'+version+'-lines.csv';link.click()
   setTimeout(()=>URL.revokeObjectURL(link.href),2000)
  }finally{exporting=false;button.innerHTML=label;button.disabled=!found.length}
 }
 paint(+q.get('p'))
 if(q.has('line')&&fileFilter&&db.files.includes(fileFilter))detail(db,text,db.files.indexOf(fileFilter),+q.get('line'))
}
function contributors(db){
 const all=authors(db),by=q.get('author'),selected=all.find(x=>x.name===by)
 let body=head('Contributors','Explore authors by the lines Git still attributes to them in this snapshot.',exportBtn()+shareBtn())
 if(selected){
  const files=[],hist={},commits={}
  db.blocks.forEach((rs,i)=>{
   let sum=0
   for(const row of rs){
    let k=row[2],c=db.commits[k]
    if(c[1]!==selected.id)continue
    const y=day(c[2]).slice(0,4);hist[y]=(hist[y]||0)+row[1];sum+=row[1];commits[k]=(commits[k]||0)+row[1]
   }
   if(sum)files.push([db.files[i],sum])
  })
  body+=`<div class="panel bio"><div class="section"><h2>${nameplate(selected.name)}</h2><a href="${href('contributors')}" aria-label="Close profile">${icon('close')}</a></div>
   <p>${n(selected.total)} lines in ${selected.files} files · ${selected.commits} attributed commits · ${pct(selected.total,info.nonblank)} of nonblank Rust lines</p>
   <div class="bioGrid"><div><h3>Most surviving lines</h3>${files.sort((a,b)=>b[1]-a[1]).slice(0,5).map(([f,num])=>`<a class="fileRow" href="${href('lines',{file:f,author:by})}"><code>${e(f)}</code><b>${n(num)}</b></a>`).join('')}</div><div><h3>Last change by year</h3>${Object.entries(hist).map(([y,num])=>`<a class="yr" href="${href('lines',{date:y,author:by})}">${y}<span class="rail"><i style="width:${100*num/Math.max(...Object.values(hist))}%"></i></span><b>${n(num)}</b></a>`).join('')}</div></div>
   ${more('Trace all lines',href('lines',{author:by}))}</div>`
 }
 $main.innerHTML=body+`<section class="panel listing"><div class="controls">${input('find','Search authors or type toly',q.get('search'))}${sel('order',[['total','Most lines'],['commits','Most commits'],['files','Most files'],['first','Earliest line']],q.get('sort'),'Rank by')}</div><div id="table"></div></section>`
 function paint(page){
  const s=$('#find').value.trim().toLowerCase(),k=$('#order').value
  const list=all.filter(a=>a.name.toLowerCase().includes(s)||(a.name===who&&'toly'.includes(s))).sort((a,b)=>(k==='first'?1:-1)*(a[k]-b[k]))
  const pg=paging(list.length,page,20)
  remember({author:by,search:s,sort:k==='total'?'':k,p:pg.page})
  $('#download').disabled=!list.length
  $('#download').onclick=()=>save(tag+'-authors',[['Author','Surviving lines','Files','Attributed commits','Earliest UTC'],...list.map(a=>[a.name,a.total,a.files,a.commits,day(a.first)])])
  $('#table').innerHTML=list.length?`<div class="scroll"><table class="ranks"><thead><tr><th>#</th><th>Author</th><th>Lines</th><th>Share</th><th>Files</th><th>Commits</th><th>Earliest line</th><th></th></tr></thead><tbody>${list.slice(pg.first,pg.first+20).map((a,i)=>`<tr><td>${pg.first+i+1}</td><td><a href="${href('contributors',{author:a.name})}">${nameplate(a.name)}</a></td><td class="num">${n(a.total)}</td><td class="num">${pct(a.total,info.nonblank)}</td><td>${n(a.files)}</td><td>${n(a.commits)}</td><td>${fmt(a.first)}</td><td>${more('Lines',href('lines',{author:a.name}))}</td></tr>`).join('')}</tbody></table></div>${pg.html}`:noResults()
  pagesOn(paint)
 }
 filters(paint);paint(+q.get('p'))
}


function release(){
 const vs=index.map(x=>[x.tag,moduleName(x.tag)])
 const valid=v=>index.find(x=>x.tag===v)
 const first=valid(q.get('from'))||index[index.indexOf(info)+1]||info
 const second=valid(q.get('to'))|| (first===info?index[Math.max(0,index.indexOf(info)-1)]:info)
 $main.innerHTML=head('Releases','Compare two indexed snapshots or inspect Rust changes between adjacent tags.',shareBtn())+
 `<section class="panel compare"><div class="section"><h2>Line survival</h2><span class="over">12 snapshots</span></div><p>Match each line by its originating commit, original file and line number. Direction follows the selectors.</p>
 <div class="row pick">${sel('left',vs,first.tag,'From snapshot')}<button id="swap" aria-label="Swap snapshots">${icon('switch')}</button>${sel('right',vs,second.tag,'To snapshot')}<button id="compare" class="primary">Compare ${icon('arrow')}</button></div>
 <div id="comparison" aria-live="polite"></div></section>
 <section class="panel listing"><div class="section"><h2>Release history</h2>${exportBtn()}</div><p>Stable tags in version order. Additions and deletions are physical lines from a direct Rust diff, including blank lines.</p>
 <div class="controls">${input('find','Filter by version or commit',q.get('search'))}${sel('chain',[['','All repositories'],['legacy','Solana Labs'],['agave','Agave']],q.get('repo'),'Repository')}${sel('order',[['recent','Highest version'],['old','Lowest version'],['delLines','Most deletions'],['add','Most additions']],q.get('sort'),'Sort releases')}</div><div id="table"></div></section>`
 let turn=0
 const values=()=>({from:$('#left').value,to:$('#right').value})
 const filtersNow=()=>({search:$('#find').value,repo:$('#chain').value,sort:$('#order').value})
 function dirty(){turn++;$('#comparison').innerHTML='';$('#compare').disabled=false;$('#compare').textContent='Compare';remember({...values(),...filtersNow()})}
 $('#left').onchange=$('#right').onchange=dirty
 $('#swap').onclick=()=>{let a=$('#left'),b=$('#right');[a.value,b.value]=[b.value,a.value];dirty()}
 async function compare(){
  const {from,to}=values(),id=++turn,s=session,box=$('#comparison'),btn=$('#compare')
  if(from===to){box.textContent='Select two different snapshots.';return}
  btn.disabled=true;box.innerHTML='<p>Matching line origins…</p>'
  remember({...values(),...filtersNow()})
  try{
   let [a,b]=await Promise.all([from,to].map(x=>read(x+'/lines.gz')))
   if(turn!==id||s!==session)return
   let kept=origins(a,b),out=a.info.nonblank-kept,added=b.info.nonblank-kept
   box.innerHTML=`<div class="compareStats">${[[n(kept),'Retained origins'],[n(out),'No longer attributed'],[n(added),'New origins'],[pct(kept,a.info.nonblank),'Survival rate']].map(([x,y])=>`<div><strong>${x}</strong><p>${y}</p></div>`).join('')}</div>
   <p>Of ${n(a.info.nonblank)} nonblank Rust lines in ${from}, ${n(kept)} have matching origins in ${to}. Changes in attribution can include formatting and moves.</p>
   <div class="row jump">${more('Explore '+from,href('overview',{},from))}${more('Explore '+to,href('overview',{},to))}</div>`
   trim(tag)
  }catch(err){box.textContent='Comparison unavailable. Retry when connected.'}
  finally{btn.disabled=false}
 }
 $('#compare').onclick=compare
 function paint(page){
  const v=filtersNow(),needle=v.search.trim().toLowerCase()
  const rows=releases.map((r,i)=>({...r,prev:releases[i-1]})).filter(a=>(!v.repo||a.legacy===(v.repo==='legacy'))&&[a.v,a.sha,a.date].some(x=>x.includes(needle)))
  if(v.sort==='recent')rows.reverse()
  else if(v.sort!=='old')rows.sort((a,b)=>b[v.sort]-a[v.sort])
  let pg=paging(rows.length,page,15)
  remember({...values(),...v,p:pg.page})
  $('#download').disabled=!rows.length
  $('#download').onclick=()=>save('releases',[['From','To','Tag commit date','SHA','Changed files','Added','Deleted'],...rows.map(x=>[x.prev?.v||'',x.v,x.date,x.sha,x.files,x.add,x.delLines])])
  $('#table').innerHTML=rows.length?`<div class="scroll"><table><thead><tr><th>Tag</th><th>Tag commit</th><th>Compared with</th><th>Files</th><th>Added</th><th>Deleted</th><th>GitHub</th></tr></thead>
  <tbody>${rows.slice(pg.first,pg.first+15).map(a=>`<tr><td>${valid(a.v)?more(moduleName(a.v),href('overview',{},a.v)):moduleName(a.v)}</td><td>${a.date}</td><td>${a.prev?js(root(a)+'/compare/'+a.prev.sha+'..'+a.sha,a.prev.v+' ↗'):'First tag'}</td><td>${a.prev?n(a.files):'—'}</td><td class="num"><em>${a.prev?'+'+n(a.add):'—'}</em></td><td class="num negative">${a.prev?'−'+n(a.delLines):'—'}</td><td>${js(root(a)+'/commit/'+a.sha,a.sha.slice(0,8)+' ↗','hash')}</td></tr>`).join('')}</tbody></table></div>${pg.html}`:noResults()
  pagesOn(paint)
 }
 filters(paint);paint(+q.get('p'));compare()
}
function methods(){
 const self=root(r)
 $main.innerHTML=head('Methods','How CodeDNA turns a Git history into a line-by-line record.',js(project,'Source code '+icon('ext'),'btn'))+
 `<div class="manual"><aside><div class="over">ON THIS PAGE</div>${['The question','Scope','Attribution','Line survival','Release diffs','Verify & download'].map((x,i)=>`<button data-section="${i}">${x}</button>`).join('')}</aside><article>
 <section><h2>The question</h2><p>On September 21, 2026, Anatoly Yakovenko asked ${js(toly,'how much of his code was left in 4.3 ↗')}. CodeDNA uses the stable Agave v4.3.0 tag as the reference point. Pick another snapshot to ask the same question at a different point in time.</p>
 <p>The selected tag is ${js(self+'/tree/'+r.sha,moduleName(tag)+' ↗')}. It contains ${n(info.total)} physical Rust lines. ${n(info.nonblank)} are nonblank and ${n(info.toly)} are attributed to Yakovenko.</p></section>
 <section><h2>Scope</h2><p>We follow the validator codebase from ${js(gh+'solana-labs/solana','Solana Labs ↗')} to ${js(gh+'anza-xyz/agave','Anza’s Agave ↗')}. This is one lineage. Separate clients, programs and repositories outside these trees are excluded.</p><p>Every tracked file ending in .rs counts, including tests, examples, vendored files and generated code checked into Git. Blank lines are excluded from the line explorer. Comments and punctuation are included. “Hide symbol-only lines” keeps lines containing letters, numbers or underscores.</p></section>
 <section><h2>Attribution</h2><p>Default Git blame assigns a line to a commit, usually its most recent edit. It follows whole-file renames. We do not ignore whitespace or enable extra copy detection. The timestamps use the commit author’s clock in UTC. They are not a guarantee of when code was first written.</p>
 <p>Display names come from Git’s mailmap-aware author field, grouped without regard to case. We match “Anatoly Yakovenko” by name. The percentage displayed beside his count is his share of the snapshot, not a retention rate for everything he ever wrote. Aliases can split an identity and shared names can merge people. Bots are included. Icons in the ranking are generated from author names.</p><p>The commit count on Overview includes all commits reachable from the tag. Rankings count commits with surviving lines. The monthly chart groups lines by their last attributed change. The animated helix is a visual illustration. The four mini charts follow the indexed snapshots in version order with the selected point highlighted.</p></section>
 <section><h2>Line survival</h2><p>We match the original commit hash, path and source line number across two snapshots. Duplicate origins are paired one for one. The survival rate divides matches by the first snapshot’s nonblank line count. Two equal strings from different commits do not match. An edit can change ownership even if the algorithm stays the same.</p><p>For example, a surviving closing brace tells us about the file’s history, but very little about the logic. Line counts measure attribution. They cannot measure the value or full impact of a developer’s work.</p></section>
 <section><h2>Release diffs</h2><p>The release table compares neighboring stable semantic version tags. It switches repositories at v1.17.25. We exclude prerelease tags. The tag commit date may differ from the release announcement date. Patch branches can overlap, so version order may differ from chronological order.</p><p>Git diff counts physical lines, including blanks. A rewritten line counts once on each side. The first tag has no comparison. These deltas cannot be summed to estimate the amount of original code remaining.</p></section>
 <section><h2>Verify &amp; download</h2><p>Run these commands with a standard Git installation to check the selected tree and inspect one file.</p>
 <pre>git clone ${self}.git validator
cd validator
git rev-list --count ${r.sha}
git ls-tree -r --name-only ${r.sha} | grep '\\.rs$'
git blame --porcelain ${r.sha} -- ${info.tag==='v0.1.1'?'src/lib.rs':(info.tag==='v0.20.0'?'core/src/lib.rs':'runtime/src/bank.rs')}</pre>
 <p>All data is precomputed. Switching tags runs the analysis in this browser without a wallet. The full snapshot includes attribution runs and Rust source compressed as gzip JSON.</p>
 <div class="actions">${[['lines.gz','Line origins'],['text.gz','Rust text'],['summary.json','Summary']].map(([path,label])=>`<a class="btn" download="${tag}-${path}" href="./data/${tag}/${path}">${icon('export')} ${label}</a>`).join('')}</div>
 <p>${js('./assets/apache.txt','Apache 2.0 license')} · ${js(project+'/blob/main/README.md','Reproduction instructions ↗')}</p></section></article></div>`
 $$('[data-section]').forEach(b=>b.onclick=()=>$('article').children[+b.dataset.section].scrollIntoView({behavior:'smooth'}))
}

