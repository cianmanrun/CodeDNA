// Parametric point cloud. Each strand is a swept tube, with depth sorting
// and a separate set of rungs. This illustration is not a chart.
export function helix(el) {
 const cv=el.querySelector('canvas'), ctx=cv.getContext('2d'),btn=el.querySelector('button')
 const pi=Math.PI,cos=Math.cos,sin=Math.sin
 let seed=148
 const rnd=()=>((seed=seed*16807%2147483647)/2147483647)
 const colors=[[186,255,109],[175,147,255]]
 const tables=colors.map(col=>Array.from({length:32},(_,i)=>'rgb('+col.map(c=>Math.round(9+(c-9)*(i+1)/32)).join(',')+')'))
 let motion= !matchMedia('(prefers-reduced-motion:reduce)').matches, visible=true,dead=false,phase=0,last=0,id,theta=0,target=0
 const clouds=Array.from({length:1150},()=>[rnd()*1.6-.8,rnd()>.5?0:1,rnd()*pi*2,rnd()**2.3,rnd()])
 function render(){
  const W=cv.clientWidth,H=cv.clientHeight,d=Math.min(devicePixelRatio,2)
  if(!W||!H)return
  if(cv.width!==Math.round(d*W)||cv.height!==Math.round(d*H)){cv.width=Math.round(d*W);cv.height=Math.round(d*H)}
  ctx.setTransform(d,0,0,d,0,0);ctx.clearRect(0,0,W,H)
  ctx.translate(W*.511,H*.495);const scale=Math.min(W/670,H/320)
  ctx.scale(scale,scale);ctx.rotate(-.338)
  let groups=Array.from({length:32},()=>[])
  function pt(x,y,z,k,s,b){
   let a=Math.min(1,(392-Math.abs(x))/91)
   if(a<=0)return
   const ix=Math.min(31,Math.max(0,(z+115)*.137|0)),j=Math.max(0,Math.min(31,32*b*a|0))
   let size=s*(1+.0026*z),f=1+z*.00038
   groups[ix].push(x*f,y*f,size,k,j)
  }
  function pos(x){return x*.0172+phase+theta+1.03}
  for(let i=-46;i<=46;i++){
   const x=i*8.55,t=pos(x),a=cos(t),z=sin(t)
   for(let j=-17;j<=17;j++){
    let u=j/18,k=j>0?0:1
    pt(x+u*8,a*87*u,z*87*u,k,1.28,.23+.26*Math.abs(u)+.14*z*u)
   }
  }
  for(let k=0;k<2;k++)for(let i=-185;i<=185;i++){
   const x=i*2.18,ang=pos(x)+k*pi,a=cos(ang),z=sin(ang)
   for(let j=0;j<19;j++){
    const t=j*2*pi/19+i*.087,R=87+cos(t)*11,Z=sin(t)*12
    const light=.53+.32*z+.18*sin(t+.9)+.14*cos(t+ang)
    pt(x+Z+8*(k? -1:1),R*a-Z*z*.53,R*z+Z*a*.53,k,1.82,light)
   }
  }
  for(const [u,k,t,q,b] of clouds){
   const x=u*483,a=pos(x)+k*pi,r=91+sin(t)*(12+q*71)
   pt(x+q*22*cos(t),r*cos(a)+q*72*sin(t),r*sin(a),k,1+b,.16+b*.59)
  }
  for(const g of groups)for(let i=0;i<g.length;i+=5){
   let x=g[i],y=g[i+1],s=g[i+2]
   ctx.fillStyle=tables[g[i+3]][g[i+4]]
   ctx.fillRect(x-s*.5,y-s*.5,s,s)
  }
 }
 function frame(now){
  if(dead||!visible||document.hidden)return
  if(now-last>=42){if(motion)phase+=Math.min(64,now-last)*.00016
   theta+=(target-theta)*.085;render();last=now}
  if(motion||Math.abs(target-theta)>.001)id=requestAnimationFrame(frame)
 }
 function go(){cancelAnimationFrame(id);if(!dead){render();id=requestAnimationFrame(frame)}}
 function label(){btn.title=motion?'Pause helix':'Play helix';btn.setAttribute('aria-label',btn.title);btn.classList.toggle('paused',!motion)}
 label();btn.onclick=()=>{motion=!motion;target=0;label();go()}
 el.onpointermove=e=>{if(motion)target=((e.clientX-el.getBoundingClientRect().left)/el.offsetWidth-.5)*.8}
 el.onpointerleave=()=>target=0
 const size=new ResizeObserver(go);size.observe(cv)
 const view=new IntersectionObserver(([a])=>{visible=a.isIntersecting;go()});view.observe(cv)
 document.addEventListener('visibilitychange',go)
 go()
 return ()=>{dead=true;size.disconnect();view.disconnect();cancelAnimationFrame(id);document.removeEventListener('visibilitychange',go)}
}
