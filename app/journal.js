import {plate,bus,glyph,brand} from './art.js?v=4'
import {records,exercises,chapters,glossary} from './writing.js?v=3'
import {esc as e,num as n,pct,cohorts} from './data.js?v=7'
import {token,bindAddress} from './token.js?v=6'
import {archivePage} from './archive.js?v=1'
const $=s=>document.querySelector(s)
const pad=i=>String(i+1).padStart(2,'0')
const guide=i=>'guide/'+records[i][0],note=i=>'notes/'+records[i][0]
const groups=['Line origins','People & time','Release changes']
const tools=['lines','contributors','releases','lab']
const refs=['notes','figures','glossary','methods','archive']
const art=['terminal','patch','files','search','branch','book','graph','repo','files','patch','branch','graph']
export const sections={...Object.fromEntries(chapters.map(([id,t])=>[id,t])),...Object.fromEntries(records.flatMap((x,i)=>[[guide(i),x[1]],[note(i),x[1]]])),archive:'Onchain archive',lab:'Survival lab',notes:'Research notes',figures:'List of figures',glossary:'Terms and notation',contents:'Contents'}
const strip=(left,right='')=>`<div class="strip"><b>${left}</b><span>${right}</span></div>`
const tbl=(heads,body,kind="")=>`<div class="scroll ${kind}"><table><thead><tr>${heads.map(x=>`<th>${x}</th>`).join('')}</tr></thead><tbody>${body.map(row=>`<tr>${row.map(x=>`<td>${x}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`
const point=(i,a,prior,d)=>[
 [a.toly,a.tolyFiles],[a.firstPatch.left,430-a.firstPatch.left],[a.tolyFiles,a.fileCount],[a.nonblank,a.words],
 [a.authors,a.solo],[a.year['2018']||0,a.nonblank-(a.year['2018']||0)],[a.top10,a.nonblank-a.top10],[a.commits,a.attributed],
 [a.total,a.nonblank],[d.add,d.delLines],[a.kept,(prior?.nonblank||0)-a.kept],[+(100*a.toly/a.nonblank).toFixed(3),+(a.firstPatch.left/4.3).toFixed(3)]
][i]
function series(i,metrics,releases){
 return metrics.flatMap((x,j)=>{
  if(j===0&&[1,9,10,11].includes(i))return []
  let pos=releases.findIndex(y=>y.v===x.tag)
  return [[x.tag,...point(i,x,metrics[j-1],releases[pos]),i===9?releases[pos-1].v:i===10?metrics[j-1].tag:null]]
 })
}
const Xmark='<svg viewBox="0 0 24 24" fill="currentColor" width="16" height="16" aria-hidden="true"><path d="M18.9 2H22l-7.2 8.3L23.3 22h-6.7l-5.2-6.8L5.5 22H2.3l7.6-8.7L1.6 2h6.8l4.7 6.2L18.9 2ZM17.7 20h1.8L7.4 3.9H5.5z"/></svg>'
function tokenbox(){
 return `<span class="identity">${token.x?`<a aria-label="GitRelic on X" href="https://x.com/${encodeURIComponent(token.x)}" target="_blank" rel="noopener">${Xmark}</a>`:`<span aria-label="GitRelic X account pending" title="X account not announced">${Xmark}</span>`}
 <button type="button" id="ca" class="ca" aria-live="polite" disabled>CA  TBA</button></span>`
}
let chartResize
export function Journal({tag,tab,q,r,pages,metrics,releases,info,js,href,root,sel,toly,project,copy,save,fmt,day,who}){
 chartResize?.abort()
 chartResize=new AbortController()
 const k=metrics.findIndex(s=>s.tag===tag),a=metrics[k],p=a.firstPatch
 const link=(to,label=pages[to],params={},v=tag)=>`<a href="${href(to,params,v)}">${label}</a>`
 const top=tab==='overview',ci=chapters.findIndex(c=>c[0]===tab),gi=records.findIndex((_,i)=>guide(i)===tab),ni=records.findIndex((_,i)=>note(i)===tab)
 const group=i=>groups[Math.floor(i/4)]
 const isTool=tools.slice(0,3).includes(tab)
 const category=ci>=0?'Chapters':gi>=0?group(gi):ni>=0?'Research notes':isTool?'Research tools':'Reference desk'
 const version=sel('version',metrics.toReversed().map(s=>[s.tag,s.tag]),tag,'Source snapshot')
 const origin=js(root(r)+'/commit/'+p.sha,'01359717')
 const trace=link('lines','Trace lines',{author:who}),patchLink=link('lines','Inspect '+p.left+' lines',{search:p.sha})
 const old=a.old[0],word=a.oldestWord
 const rowLink=(f,l,x)=>link('lines',x||e(f)+':'+l,{file:f,line:l})
 const data=i=>series(i,metrics,releases)
 const labLink=link('lab')
 function navBlock(label,ids,icons){
  return `<section class="navbox">${strip(label)}<div class="${icons?'links':'tree'}">${ids.map((id,i)=>`<a href="${href(id)}" ${tab===id?'aria-current="page"':''}>${icons?glyph(icons[i]):`<small>${pad(i)}</small>`}<span>${pages[id]}</span></a>`).join('')}</div></section>`
 }
 const nav=navBlock('Chapters',chapters.map(c=>c[0]))+groups.map((g,j)=>{
  const ids=[0,1,2,3].map(i=>guide(i+j*4))
  if(!j)ids.splice(2,0,'lab')
  return navBlock(g,ids,[[6,9,10,4,5],[8,7,11,12],[6,8,9,11]][j])
 }).join('')+navBlock('Reference desk',refs,[4,2,13,1,4])+navBlock('Research tools',tools.slice(0,3),[6,7,5])+`<section class="navbox">${strip('Source snapshot')}<div class="choice">${version}${js(root(r)+'/tree/'+a.sha,a.sha.slice(0,8))}</div></section>`
 const crumb=tab==='archive'?'GitRelic editions':ci>=0?'Chapter '+pad(ci)+' of 06':gi>=0?'Guide '+pad(gi)+' of 12':ni>=0?'Note '+pad(ni)+' of 12':tag
 function flow(nodes,labels,mini=false){
  return `<div class="flow ${mini?'mini':''}">${nodes.map(([id,name,value,to],i)=>`<div class="stage">${to?`<a href="${to}">`:'<div>'}${plate(id)}<b>${name}</b><span>${value}</span>${to?'</a>':'</div>'}<i></i></div>${i<labels.length?`<div class="connector"><span>${labels[i]}</span><i></i></div>`:''}`).join('')}</div>`
 }
 function pipeline(){
  let surviving=k?`${p.left} lines`:'Predates patch'
  return `<section class="system">${strip('How GitRelic works',`<span class="long">One patch through </span>${version.replace('id="version"','id="quickVersion"')}`)}
  <div class="inset">${flow([['repo','Git history',n(a.commits)+' commits',href('releases')],['patch','First patch','430 lines',href(guide(1))],['terminal','Git blame',n(a.nonblank)+' lines',href('lines')],['branch','Toly’s authorship',n(a.toly)+' lines',a.toly?href('contributors',{author:who}):href(note(0))],['search','Patch survivors',surviving,k?href('lines',{search:p.sha}):href(note(1))]],['Select','Trace','Filter','Match'])}
  <div class="ledger"><div>${bus}<b>Solana source history</b><span>Trace Anatoly Yakovenko’s first Rust patch from March 2018 to the selected release.</span></div>
  <div>First patch survival <strong>${k?`${p.left} ÷ 430 = ${pct(p.left,430)}`:'Before Mar 7, 2018'}</strong></div></div></div></section>`
 }
 const archiveLink=`<a class="archiveLink" href="${href('archive')}" ${tab==='archive'?'aria-current="page"':''}>${glyph(4)}Onchain archive</a>`
 const shortcuts=`${archiveLink}${link('contents',glyph(0)+'Contents') }${link('glossary',glyph(1)+'Glossary')}${link('figures',glyph(2)+'Figures')}<button class="print">${glyph(3)}Print</button>`
 $('#main').innerHTML=`<header><a class="brand" aria-label="GitRelic home" href="${href('overview')}">${brand}</a>${top?'':'<span class="subtitle">An archaeology of Solana’s code.</span>'}<div class="util">${shortcuts}</div>${tokenbox()}<button id="menu" aria-expanded="false">${glyph(0)}Contents</button></header>
 <div class="compactArchive">${archiveLink}</div>
 <div id="drawer" hidden><div class="util">${shortcuts}</div>${nav.replace('id="version"','id="smallVersion"')}</div>
 ${top?pipeline():`<div class="trail">${glyph(4)} ${link('overview','GitRelic')} <i>»</i> ${ni>=0?link('notes')+' <i>»</i> ':gi>=0?category+' <i>»</i> ':''}${pages[tab]}<small>${crumb}</small></div>`}
 <div class="cols"><nav aria-label="Contents">${nav}</nav><main>${top?'':strip(category,(ci>=0?pad(ci)+' / ':ni>=0?pad(ni)+' / ':'')+pages[tab])}<div id="paper" class="${top?'home':isTool?'tool':'article'}"></div></main></div>
 <footer>${glyph(0)} ${link('notes','All research notes')} · ${link('figures','Figures')} · ${link('glossary','Notation')} · ${link('methods','Sources')} · ${js(project,'GitHub')} · ${js(toly,'Original question')} <button id="back">Back to top</button><div class="signature">${link('overview',brand)}</div></footer>`
 $('#menu').onclick=()=>{let d=$('#drawer');d.hidden=!d.hidden;$('#menu').setAttribute('aria-expanded',String(!d.hidden))}
 $('#drawer').onclick=ev=>{if(ev.target.closest('a')){$('#drawer').hidden=true;$('#menu').setAttribute('aria-expanded','false')}}
 $('#back').onclick=()=>window.scrollTo(0,0)
 document.querySelectorAll('.print').forEach(el=>el.onclick=()=>window.print())
 bindAddress(copy)
 for(const id of ['version','quickVersion','smallVersion']){
  const el=$('#'+id)
  if(el)el.onchange=()=>{location.hash=href(tab,{},el.value)}
 }
 const figHead=(i,side)=>[records[i][side+4],i===11?'%':''].join(' ').trim()
 function chart(i,side=0){
  const rows=data(i),values=rows.map(z=>z[1+side])
  const max=Math.max(...values),unit=10**Math.floor(Math.log10(max)),top=Math.ceil(max/unit*2)*unit/2
  const mobile=innerWidth<=740,W=mobile?510:870,H=mobile?300:268,L=mobile?64:55,X=j=>L+(W-L-36)*j/(rows.length-1),Y=v=>H-42-(H-80)*v/top
  const format=v=>v>=1000?+(v/1000).toFixed(1)+'k':+v.toFixed(2)
  const hi=rows.findIndex(z=>z[0]===tag)
  return `<svg class="plot" viewBox="0 0 ${W} ${H}" role="group" aria-label="${figHead(i,side)} by release">
  ${[0,1,2,3,4].map(j=>`<path d="M${L} ${Y(top*j/4)}H${W-18}" stroke="${j?'#303030':'#777'}"/><text x="${L-9}" y="${Y(top*j/4)+4}" text-anchor="end">${format(top*j/4)}</text>`).join('')}
  <path d="M${L} ${Y(values[0])}${values.slice(1).map((v,j)=>'H'+X(j+1)+'V'+Y(v)).join('')}" fill="none" stroke="white"/>
  ${rows.map(([v],j)=>{
   let x=X(j),y=Y(values[j]),anchor=j<3?'start':j>=rows.length-3?'end':'middle'
   const label=v+' · '+n(values[j])+(i===11?'%':'')
   return `<a data-tip="${label}" aria-label="${label}" href="${href(tab,{mode:side,figure:i+1},v)}"><title>${label}</title><path stroke="transparent" stroke-width="28" d="M${x} 24V${H-40}"/><rect x="${x-3}" y="${y-3}" width="6" height="6" fill="${hi===j?'#111':'#ddd'}" stroke="#fff"/>${j===hi?`<text x="${x}" y="${y-14}" stroke="#101010" stroke-width="6" paint-order="stroke" text-anchor="${anchor}">${label}</text>`:''}${(j%2===0&&j<rows.length-1||j===rows.length-1)&&(!mobile||j%4===0||j===rows.length-1)?`<text x="${x}" y="${H-16}" text-anchor="middle">${v.slice(1)}</text>`:''}</a>`
  }).join('')}</svg>`
 }
 function block(i){
  const t=records[i],rows=data(i),side=+q.get('figure')===i+1&&q.get('mode')==='1'?1:0
  const hasBase=rows[0][3]!=null
  const headers=['Release',...(hasBase?['Compared with']:[]),figHead(i,0),figHead(i,1)]
  return `<section class="figure" id="figure-${i+1}" data-id="${i}">
   <div class="bar">${glyph(2)}<b>${link(note(i),'Figure '+pad(i))}</b><span>${t[3]}</span>
   <div class="switch">${[0,1].map(j=>`<button data-side="${j}" aria-pressed="${side===j}">${t[j+4]}</button>`).join('')}</div></div>
   <div class="caption">${figHead(i,side)}</div><div class="graphic">${chart(i,side)}</div>
   <blockquote>${observation(i)}<small>${t[13]} Each step marks an observation. Select a point to switch release.</small></blockquote>
   <div class="barlinks"><button data-open="table" aria-expanded="false">${glyph(5)}Data table</button><button data-open="method" aria-expanded="false">${glyph(10)}Method</button><button data-copy>${glyph(14)}Copy link</button></div>
   <div class="table" hidden>${tbl(headers,rows.map(([v,x,y,base])=>[link('overview',v,{},v),...(base?[base]:[]),n(x),n(y)]))}</div>
   <div class="method" hidden><p>${t[13]}</p><p>${t[7]}</p>${link('methods','Full methods and source files')}</div>
   <div class="file">${glyph(15)}<button data-csv>${t[0]}.csv</button><small>CSV</small>${rows.length} rows · ${i===11?'percentages':'Git history'}</div></section>`
 }
 function observation(i){
  const x=data(i).find(row=>row[0]===tag)
  if(!x)return 'This snapshot predates the first comparison. Select a later release in the chart.'
  const [,u,v,base]=x
  return [
   `In ${tag}, Git attributes ${n(u)} lines to Yakovenko in ${v} files, or ${pct(u,a.nonblank)} of the nonblank Rust tree.`,
   `Of the 430 lines introduced by ${origin}, ${u} still trace back to that patch in ${tag}.`,
   `Yakovenko’s work appears in ${u} out of ${n(v)} Rust files in ${tag}.`,
   `Requiring a word character removes ${n(u-v)} rows from ${tag}.`,
   `Of ${u} visible names, ${v} have exactly one surviving line in ${tag}.`,
   `In ${tag}, ${n(u)} lines carry a 2018 date. Their share is ${pct(u,a.nonblank)}.`,
   `The largest ten totals available account for ${pct(u,a.nonblank)} of the lines in ${tag}.`,
   `Of ${n(u)} reachable commits, ${n(u-v)} have no surviving Rust row in ${tag}.`,
   `Blank rows account for ${n(u-v)} of ${n(u)} physical Rust lines at ${tag}.`,
   `From ${base} to ${tag} the Rust tree changed by ${n(u-v)} physical lines net.`,
   `Of the lines in ${base}, ${pct(u,u+v)} have matching origins in ${tag}.`,
   `Yakovenko’s share of ${tag} is ${u}%. His first patch retains ${v}% of its nonblank rows.`
  ][i]
 }

 function toolsFor(i){
  return [
    a.toly?trace+' · '+link('contributors','Author profile',{author:who}):link('lines'),
    k?patchLink+' · '+origin:link('lines','Open v4.3.0 patch',{search:p.sha},'v4.3.0'),
    link('lines','Explore current paths',{sort:'file'}),
    link('lines','Hide symbol-only lines',{words:1}),
    link('contributors','Rank by files',{sort:'files'}),
    link('lines','Explore 2018',{date:2018}),
    link('contributors'),link('contributors','Rank by commits',{sort:'commits'}),
    link('lines'),link('releases','Check adjacent tags',{search:tag}),
    link('releases','Match any two snapshots'),labLink
  ][i]
 }
 function evidence(i){
  if(i===0)return a.files.length?tbl(['Current path','Lines attributed to Toly'],a.files.map(([f,c])=>[link('lines',e(f),{file:f,author:who}),n(c)])):'<p>The selected tree predates Yakovenko’s first recorded change.</p>'
  if(i===1||i===2)return k?tbl(['Current file in the first patch cohort','Survivors'],a.patchFiles.map(([f,c])=>[link('lines',e(f),{file:f,search:p.sha}),n(c)])):'<p>No members of this patch were present yet.</p>'
  if(i===3)return tbl(['Selection','Earliest row','Date UTC','Text'],[['All rows',rowLink(old[3],old[4]),day(old[2]),e(old[5])],['Word filter',rowLink(word[1],word[2]),day(word[0]),e(word[3])]])
  if([4,6].includes(i))return tbl(['Name','Lines','Share'],a.people.map(([name,c])=>[link('contributors',e(name),{author:name}),n(c),pct(c,a.nonblank)]))
  if(i===5)return tbl(['Current path','Lines dated 2018'],a.earlyFiles.map(([f,c])=>[link('lines',e(f),{file:f,date:'2018'}),n(c)]))
  if(i===7)return tbl(['Origin','Author','Date UTC','First row'],a.old.slice(0,6).map(([sha,name,t,f,l])=>[link('lines',sha.slice(0,8),{search:sha}),e(name),day(t),rowLink(f,l)]))
  if(i===8)return tbl(['Year','Lines','Share of tree'],Object.entries(a.year).map(([y,c])=>[link('lines',y,{date:y}),n(c),pct(c,a.nonblank)]))
  if(i===9&&!k)return '<p>The first release has no preceding stable tag.</p>'
  if(i===9)return tbl(['Tag','Files changed','Added','Deleted'],releases.slice(1,releases.indexOf(r)+1).slice(-6).map(d=>[js(root(d)+'/commit/'+d.sha,d.v),n(d.files),n(d.add),n(d.delLines)]))
  if(i===10)return tbl(['From','To','Matched','Lost','New'],metrics.slice(1).map((d,j)=>[metrics[j].tag,link('releases',d.tag,{from:metrics[j].tag,to:d.tag}),n(d.kept),n(metrics[j].nonblank-d.kept),n(d.nonblank-d.kept)]))
  return tbl(['Measure','Numerator','Denominator','Share'],[['Tree share',n(a.toly),n(a.nonblank),pct(a.toly,a.nonblank)],['First patch',k?p.left:'Pre-patch',430,k?pct(p.left,430):'Pre-patch']])
 }
 function onward(ids,j){
  return `<div class="onward">${j?link(ids[j-1],'‹ '+pages[ids[j-1]]):link('overview','‹ Overview')}${j+1<ids.length?link(ids[j+1],pages[ids[j+1]]+' ›'):link('contents','Contents ›')}</div>`
 }
 function list(ids){return tbl(['Subject','Section','Figure'],ids.map(i=>[`${link(note(i),records[i][9])}<small>${records[i][10]}</small>`,link(guide(i),records[i][1]),link(note(i),'Fig. '+pad(i),{figure:i+1})]),'noteIndex')}
 function margin(ids){return `<section class="desk">${strip('Questions in the margins',ids.length+' related notes')}${list(ids)}</section>`}
 function spark(i){
  let points=data(i).slice(-6),max=Math.max(...points.map(x=>x[1]))
  return `<svg viewBox="0 0 400 114" class="spark" role="img" aria-label="${records[i][3]}">${points.map(([v,x],j)=>{
   const y=83-x/max*56,l=j*65+11
   return `<rect x="${l}" y="${y}" width="37" height="${84-y}" fill="${j%2?'#d2d2d2':'#838383'}"/><text x="${l+18}" y="${y-6}">${n(x)}</text><text x="${l+18}" y="102">${v.slice(1)}</text>`
  }).join('')}<path d="M2 84H391" stroke="#aaa"/></svg>`
 }
 function notebook(){
  return `<section class="desk">${strip('Research notebook','4 working notes')}<div class="lead"><h2>What counts as a surviving line?</h2><p>Start with one checkout. Remove the punctuation, follow an early patch, count the commits and examine the ten largest contributions. Each choice changes the picture.</p><small>${glyph(2)} Six recent snapshots · version order · Rust source</small></div><div class="notesGrid">${[3,1,7,6].map((i,j)=>`<div><b>${String.fromCharCode(65+j)} &nbsp; ${records[i][9]}</b>${spark(i)}<p>${records[i][4]} · ${observation(i)}</p><details><summary>Read the note</summary><p>${records[i][10]}</p><p>${records[i][11]}</p>${link(note(i),'Full note and data')}</details></div>`).join('')}</div></section>`
 }
 function guidance(){
  return `<section class="desk">${strip('Explore the archive','12 guide pages')}${groups.map((g,j)=>`<div class="guideRow"><b>${glyph([6,7,11][j])} ${g}</b><div>${['Follow an author from a release back to a patch, a source path and a single row.','Compare contributors, dates and commits in the surviving Rust tree.','Measure the size of each release and track the origins carried forward.'][j]}<div>${records.slice(j*4,j*4+4).map((_,i)=>link(guide(i+4*j))).join(' &nbsp;·&nbsp; ')}</div></div></div>`).join('')}</section>`
 }
 function home(){
  return `<section class="desk">${strip('GitRelic','Opening question')}<div class="opening">
  <h1>An archaeology of Solana’s code.</h1>
  <p>In 2018, Anatoly Yakovenko added a fast UDP reader to Solana. Eight years later, he asked a question under the Agave 4.3 release.</p>
  <h2>${js(toly,'“How much of my code is still left in 4.3?”')}</h2>
  <div class="lineIntro">${tag==='v4.3.0'?'Agave '+tag:'Viewing '+tag} · ${n(info.nonblank)} nonblank Rust lines · ${a.toly?link('lines',n(a.toly)+' attributed to Toly',{author:who}):'0 attributed to Toly'}</div>
  ${block(0)}
  <div class="linksEnd">${a.toly?trace:link('lines')} · ${link('contributors')} · ${link('releases')} · ${link('lab')}</div>
  </div></section>${guidance()}${notebook()}${margin([1,3,5,10])}
  <section class="desk">${strip('Reading desk','Six chapters')}<div class="lead"><h2>One patch, three paths</h2><p>${chapters[0][3]}</p><p>${chapters[0][4]}</p><p>${chapters[0][5]}</p></div>
  ${chapters.map(([id,t,h],i)=>`<div class="guideRow"><b>${pad(i)} &nbsp;${link(id,t)}</b><div>${h}</div></div>`).join('')}</section>
  <section class="desk">${strip('A reading order','Three routes')}<div class="lead"><p>For the shortest route to an answer, open ${link(note(0))} and inspect a row. To follow the 2018 patch, start with ${link('beginnings','Chapter 01')} and compare two releases in the ${labLink}. To repeat the measurements independently, see ${link('methods')}.</p></div></section>
  <section class="desk">${strip('Oldest surviving lines',tag)}<div class="lead"><p>Each row leads to the first surviving line from a different early commit.</p>${evidence(7)}<p>${link('lines','See oldest lines')} · ${link('lines','Exclude punctuation',{words:1})}</p></div></section>
  <section class="desk">${strip('Code age distribution',tag)}<div class="lead"><div class="bar">Last recorded edit<div class="switch"><button data-age="year" aria-pressed="true">Yearly</button><button data-age="month" aria-pressed="false">Monthly</button></div></div><div id="ages"></div>${evidence(8)}</div></section>
  <section class="desk">${strip('Top contributors',tag)}<div class="lead">${evidence(4)}<p>${link('contributors','All '+n(a.authors)+' names')}</p></div></section>`
 }
 function audit(i){
  const [heading,question,caveat,command]=exercises[i]
  const base=releases[releases.indexOf(r)-1]
  const cmd=command.replaceAll('TAG',a.sha).replaceAll('ORIGIN',old[0]).replaceAll('FILE',old[3]).replaceAll('LINE',old[4]).replaceAll('BASE',base?.sha||'')
  return `<section class="audit"><h2>${heading}</h2><p>${question}</p>
  ${i===9&&!base?'<p>Choose a later tag to get a comparison command.</p>':`<div class="lineIntro">Run in a clone of ${js(root(r),root(r).split('github.com/')[1])}</div><pre>${e(cmd)}</pre>`}
  <p>${caveat}</p><div class="lineIntro">${js(root(r)+'/tree/'+a.sha,'Browse '+tag)} · ${link('methods','Get the repository')} · ${toolsFor(i)}</div></section>`
 }
 function companion(i){
  const rows=data(i)
  const ref=rows.find(row=>row[0]===tag)
  if(!ref)return `<h2>Across the archive</h2><p>${tag} has no baseline for this comparison. Start at ${link(note(i),rows[0][0],{},rows[0][0])}.</p>`
  const large=[1,2].map(z=>rows.reduce((x,y)=>x[z]>=y[z]?x:y))
  return `<h2>Across the archive</h2>
  <p>Among the ${rows.length} observations, the highest value for “${records[i][4]}” is ${n(large[0][1])}${i===11?'%':''} at ${link(note(i),large[0][0],{},large[0][0])}. The second series reaches ${n(large[1][2])}${i===11?'%':''} at ${link(note(i),large[1][0],{},large[1][0])}. Ties show the earliest indexed version.</p>
  <label class="lookup">Compare ${ref[0]} with ${sel('peer',rows.map(v=>[v[0],v[0]]),rows[rows.indexOf(ref)-1]?.[0]||rows[1][0],'Comparison release')}</label><div id="peerTable" data-reference="${ref[0]}" aria-live="polite"></div>`
 }
 function chapter(i){
  const [id,title,h,one,two,three,sub1,four,sub2,five,sub3,six,x,y]=chapters[i]
  return `<h1>${h}</h1><p>${one}</p><p>${two}</p><p>${three}</p><h2>${sub1}</h2><p>${four}</p>
  ${block(x)}<h2>${sub2}</h2><p>${five}</p><p>${records[x][11]}</p>
  <h2>At ${tag}</h2>${evidence(x)}<p>${toolsFor(x)}</p>
  <h2>${sub3}</h2><p>${six}</p><p>${records[y][6]}</p><p>${records[y][8]}</p>
  ${[0,3].includes(i)?block(y):''}
  ${audit(y)}<h2>Read alongside this chapter</h2>${list([x,y])}${onward(chapters.map(c=>c[0]),i)}`
 }
 function field(i){
  let row=records[i],values=data(i).find(x=>x[0]===tag)
  const alt=values||data(i)[0],head=alt[0]
  const [x,y]=alt.slice(1),max=Math.max(x,y,1)
  const display=z=>n(z)+(i===11?'%':'')
  const route=['releases','methods',note(i),'figures'].map(id=>href(id,{},head))
  return `<h1>${row[2]}</h1><p>${row[6]}</p>
  <section class="map">${strip(row[3],link(note(i),'Fig. '+pad(i)))}${flow([['repo',values?'Snapshot':'First observation',head,route[0]],['terminal','Source',i===9?'Git diff':'Git blame',route[1]],[art[i],row[4],display(x),route[2]],['graph',row[5],display(y),route[3]]],['Read','Count','Compare'],true)}
  <div class="twins"><div>${[x,y].map((v,z)=>`<div>${row[4+z]}<i><b style="width:${v/max*100}%"></b></i>${display(v)}</div>`).join('')}</div><span>${observation(i)}</span></div>
  <div class="barlinks">${link(note(i),glyph(5)+'Data table',{figure:i+1,open:'table'})}${link('methods',glyph(10)+'Method')}<button data-share>${glyph(14)}Copy link</button></div>
  <div class="file">${glyph(15)}<button data-file="${i}">${row[0]}.csv</button> <small>CSV</small> ${data(i).length} rows</div></section>
  <h2>How to read the evidence</h2><p>${row[7]}</p><p>${row[8]}</p>
  <h2>Check the source at ${tag}</h2>${evidence(i)}<p>${toolsFor(i)} · ${link(note(i),row[9])}</p>
  <h2>What to record</h2><p>${row[13]} Keep the exact tree, ${js(root(r)+'/tree/'+a.sha,a.sha.slice(0,12))}, with the result.</p>
  <p>${row[11]}</p>${onward(records.map((_,j)=>guide(j)),i)}`
 }
 function study(i){
  const t=records[i],chapter=chapters.find(c=>c.slice(-2).includes(i))
  return `<div class="lineIntro">${group(i)} · belongs with ${link(chapter[0])}</div><h1>${t[9]}</h1><p>${t[10]}</p><p>${t[7]}</p>
  ${block(i)}<h2>Reading the result</h2><p>${t[11]}</p><p>${t[12]}</p>
  <h2>Evidence at ${tag}</h2><p>${observation(i)}</p>${evidence(i)}
  <h2>Repeat the check</h2><p>${t[8]}</p><p>${toolsFor(i)} · ${link(guide(i),'Field guide')} · ${link('methods','Reproduction commands')}</p>
  ${companion(i)}${audit(i)}<h2>Related investigations</h2>${list([(i+1)%12,(i+5)%12])}${onward(records.map((_,j)=>note(j)),i)}`
 }
 function reference(){
  if(tab==='glossary')return `<h1>Terms and notation</h1><p>Reading a Git history involves three different locations. There is the line you can see today, the row recorded in its original patch and the position where the same code appears in a later tag.</p><label class="lookup">Find a term <input id="lookup" type="search" placeholder="Try origin or patch"></label><div id="terms"></div><h2>Notation</h2>${tbl(['Symbol','Meaning'],[['A, B','Starting and ending line populations'],['M','Paired line origins'],['A − M','Unmatched earlier rows'],['B − M','Unmatched later rows'],['M ÷ A','Fraction surviving the interval']])}<p>${labLink} · ${link('methods')}</p>`
  if(tab==='contents')return `<h1>Contents</h1><p>${link('overview','Opening question')} · ${link('figures')} · ${link('glossary')} · ${link('methods')}</p><h2>Chapters</h2>${tbl(['No.','Chapter','Question'],chapters.map(([id,t,h],i)=>[pad(i),link(id),h]))}<h2>Research tools</h2><p>${[...tools,'archive'].map(t=>link(t)).join(' · ')}</p>${guidance()}<h2>Research notes</h2>${list(records.map((_,i)=>i))}`
  if(tab==='figures')return `<h1>List of figures</h1><p>Each figure opens at the selected snapshot. Use the series selectors to change the vertical measure, or download the two series together. Both measures show values for ${tag}.</p>${groups.map((g,j)=>`<h2>${g}</h2>${tbl(['Figure','Measure','First series','Second series','Download'],records.slice(j*4,j*4+4).map((t,z)=>{
   const i=j*4+z,v=data(i).find(x=>x[0]===tag)
   return [link(note(i),'Fig. '+pad(i),{figure:i+1}),t[3]+'<small>'+t[13]+'</small>',...[0,1].map(h=>figHead(i,h)+'<small>'+(v?n(v[h+1]):'Before comparison')+'</small>'),`<button data-file="${i}" aria-label="Download figure ${pad(i)} CSV">CSV</button>`]
   }),'figureIndex')}`).join('')}<h2>Chart conventions</h2><p>Points are separated by release order, regardless of elapsed time. Steps connect observed values and do not identify the exact commits where a change occurred. The physical diff series uses each plotted tag’s preceding stable release.</p><p>${link('methods')} · ${link('notes')}</p>`
  return `<h1>Research notes</h1><p>Twelve observations from the Solana and Agave repositories. Each begins with a question, follows one measurement through the release history and ends with a check you can repeat.</p>${groups.map((g,j)=>`<h2>${g}</h2>${list([0,1,2,3].map(x=>x+j*4))}`).join('')}<h2>Read by release</h2>${tbl(['Snapshot','Nonblank Rust lines','Toly’s rows'],metrics.map(m=>[link('overview',m.tag,{},m.tag),n(m.nonblank),n(m.toly)]))}`
 }

 function lab(){
  return `<h1>Survival lab</h1><p>Hold a single patch still and move the endpoints. See how much of Yakovenko’s first change is present in each tree, then compare that with his total footprint.</p>
  <div class="labFields"><label>Start release ${sel('start',metrics.slice(1).map(d=>[d.tag,d.tag]),q.get('start')||'v0.20.0','Start release')}</label>
  <label>End release ${sel('end',metrics.slice(1).map(d=>[d.tag,d.tag]),q.get('end')||(k?tag:'v4.3.0'),'End release')}</label>
  <label>Patch file ${sel('part',[['all','Entire patch'],...['src/lib.rs','src/result.rs','src/streamer.rs'].map(x=>[x,x])],q.get('part')||'all','Patch file')}</label>
  <label>Author filter ${sel('text',[['all','All nonblank'],['words','With words']],q.get('text')||'all','Author filter')}</label></div>
  <div class="barlinks"><button id="invert">Swap releases</button>${link('lab','Reset')}<button data-share>Copy link</button></div><div id="computed" aria-live="polite"></div>
  <h2>Reading the comparison</h2><p>The file selector uses the path in the original change. The author filter applies to all Yakovenko rows, independent of the patch. A rise in either total cannot tell us whether every earlier origin survived.</p><p>For an exact pairwise intersection across the whole source tree, open ${link('releases')}. For a single line, use the commit links in the table above.</p>
  <h2>Source</h2><p>The baseline is the nonblank Rust additions to ${origin}. The 2018 snapshot before that commit is excluded. The start and end columns report observed counts in each tree. Their difference is the net change in the selected direction.</p>`
 }
 function bindLab(){
  const fields=['start','end','part','text'].map(x=>$('#'+x))
  const [s,f,part,text]=fields
  function run(){
   const values=Object.fromEntries(fields.map(x=>[x.id,x.value]))
   history.replaceState(null,'','#/lab?'+new URLSearchParams({v:tag,...values}))
   const rows=[s,f].map(el=>metrics.find(m=>m.tag===el.value))
   const val=x=>part.value==='all'?x.firstPatch.left:x.originalFiles.find(y=>y[0]===part.value)?.[1]||0
   const w=text.value==='words'
   const list=[['First patch origins',val],['Author lines',x=>w?x.tolyWords:x.toly],['Eligible lines',x=>w?x.words:x.nonblank],['Files with author credit (all)',x=>x.tolyFiles],['Attributed author commits (all)',x=>x.tolyCommits]]
   const csv=list.map(([l,fn])=>[l,...rows.map(fn),fn(rows[1])-fn(rows[0])])
   const hd=['Metric',s.value,f.value,'Net change']
   $('#computed').innerHTML=`<h2>${n(val(rows[0]))} → ${n(val(rows[1]))} patch lines</h2>${tbl(hd,csv.map(([l,...v])=>[l,...v.map(n)]))}
   <div class="barlinks">${rows.map(x=>link('lines',x.tag+' patch',{search:p.sha,...(part.value==='all'?{}:{origin:part.value})},x.tag)).join(' ')}<button id="labcsv">Export CSV</button></div>`
   $('#labcsv').onclick=()=>save('experiment-'+part.value.replace('/','-')+'-'+text.value,[hd,...csv])
  }
  fields.forEach(el=>el.onchange=run)
  $('#invert').onclick=()=>{[s.value,f.value]=[f.value,s.value];run()}
  run()
 }
 function bind(){
  function download(i){
   let t=records[i],rows=data(i)
   save(t[0],[['Snapshot',figHead(i,0),figHead(i,1),...(rows[0][3]?['Compared with']:[])],...rows.map(x=>x[3]?x:x.slice(0,3))])
  }
  document.querySelectorAll('[data-file]').forEach(b=>b.onclick=()=>download(+b.dataset.file))
  document.querySelectorAll('.figure').forEach(fig=>{
   const i=+fig.dataset.id
   let mode=fig.querySelector('[aria-pressed=true]').dataset.side
   const chartQuery=()=>({figure:i+1,mode})
   const draw=()=>{
    const caption=fig.querySelector('.caption')
    caption.textContent=figHead(i,+mode)
    const plot=fig.querySelector('.graphic')
    plot.innerHTML=chart(i,+mode)
    plot.querySelectorAll('a').forEach(pt=>{
     pt.onfocus=pt.onmouseenter=()=>caption.textContent=figHead(i,+mode)+' · '+pt.dataset.tip
     pt.onblur=pt.onmouseleave=()=>caption.textContent=figHead(i,+mode)
    })
   }
   fig.querySelectorAll('[data-side]').forEach(b=>b.onclick=()=>{
    mode=b.dataset.side
    for(let btn of b.parentNode.children)btn.setAttribute('aria-pressed',btn===b)
    draw()
    history.replaceState(null,'','#/'+tab+'?'+new URLSearchParams({v:tag,...chartQuery()}))
   })
   fig.querySelector('[data-csv]').onclick=()=>download(i)
   fig.querySelector('[data-copy]').onclick=()=>copy(location.href.split('#')[0]+'#/'+tab+'?'+new URLSearchParams({v:tag,...chartQuery()}))
   fig.querySelectorAll('[data-open]').forEach(btn=>{
    btn.onclick=()=>{
     const part=fig.querySelector('.'+btn.dataset.open)
     part.hidden=!part.hidden;btn.setAttribute('aria-expanded',!part.hidden)
    }
    if(q.get('open')===btn.dataset.open&&+q.get('figure')===i+1)btn.click()
   })
   draw()
   matchMedia('(max-width:740px)').addEventListener('change',draw,{signal:chartResize.signal})
   if(+q.get('figure')===i+1)requestAnimationFrame(()=>fig.scrollIntoView({block:'center'}))
  })
  if($('#peer')){
   const select=$('#peer'),box=$('#peerTable'),rows=data(ni)
   const from=rows.find(y=>y[0]===box.dataset.reference)
   select.onchange=()=>{
    let to=rows.find(y=>y[0]===select.value)
    box.innerHTML=tbl(['Measure',from[0],to[0],ni===11?'Percentage points':'Difference'],[1,2].map(j=>[figHead(ni,j-1),n(from[j]),n(to[j]),n(+(to[j]-from[j]).toFixed(3))]))
   }
   select.onchange()
  }
  if($('#lookup')){
   const filter=()=>{
    let term=$('#lookup').value.trim().toLowerCase()
    $('#terms').innerHTML=glossary.filter(pair=>pair.join(' ').toLowerCase().includes(term)).map(([l,d])=>`<h3>${l}</h3><p>${d}</p>`).join('')||'<p>No entries match your search.</p>'
   }
   $('#lookup').oninput=filter;filter()
  }
  if($('#ages')){
   const btns=document.querySelectorAll('[data-age]')
   btns.forEach(btn=>btn.onclick=()=>{
    btns.forEach(b=>b.setAttribute('aria-pressed',b===btn))
    const rows=btn.dataset.age==='year'?Object.entries(a.year):cohorts(a)
    const max=Math.max(...rows.map(x=>x[1]))
    $('#ages').innerHTML=rows.map(([d,y])=>!y?`<span title="${d} · No surviving lines"></span>`:`<a title="${d} · ${n(y)} lines" aria-label="${d} · ${n(y)} lines" style="height:${100*y/max}%" href="${href('lines',{date:d})}"></a>`).join('')
   })
   btns[0].click()
  }
  if(tab==='lab')bindLab()
 }
 function show(){
  if(tab==='archive'){
   archivePage($('#paper'),q,chartResize.signal)
   return
  }
  $('#paper').innerHTML=top?home():ci>=0?chapter(ci):gi>=0?field(gi):ni>=0?study(ni):tab==='lab'?lab():reference()
  bind()
 }
 document.title=(top?'GitRelic':pages[tab]+' · GitRelic')+' — Solana code archaeology'
 return {show}
}
