// Original one-pixel diagrams. Each plate has the same 112 × 76 grid.
const ink='#e5e5e5',gray='#999',mid='#666',dark='#303030',black='#111'
function path(d,fill='none',stroke=ink){return `<path d="${d}" stroke="${stroke}" fill="${fill}"/>`}
function box(x,y,w,h,f=dark,s=gray){return `<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${f}" stroke="${s}"/>`}
const seq=(n,fn)=>Array.from({length:n},(_,i)=>fn(i)).join('')
const shade=(x,y,w,h)=>seq(h,i=>path(`M${x+i%2} ${y+i}h${w}`,'none',i%2?'#444':'#777'))
const dot=(x,y)=>box(x-2,y-2,4,4,black,ink)
const ground=path('M4 70H108M16 72H98','none','#535353')
const tilt=(x,y,c)=>`<g transform="translate(${x} ${y})">${c}</g>`
function rack(x,y){
 return tilt(x,y,path('M0 5L11 0H34L23 5Z',gray)+path('M23 5L34 0V51L23 56Z',mid)+
 box(0,5,23,51,black,ink)+seq(6,i=>box(2,8+7*i,19,5,dark,mid)+path(`M4 ${10+7*i}h2m2 0h1m4 0h6`,'none',i%2?gray:ink))+
 seq(5,i=>path(`M${25+i*2} ${7-i}v45`,'none',dark))+path('M2 54H20'))
}
function paper(x,y){
 return tilt(x,y,path('M0 0H30L40 10V51H0Z',dark)+path('M30 0V10H40Z',gray)+box(4,5,18,3,ink)+seq(8,i=>path(`M${5+(i%3)*3} ${14+4*i}h${[22,12,18,9,23,13,20,8][i]}`,'none',i%3?gray:ink)))
}
const computer=path('M21 11L36 5H92L78 11Z',gray)+path('M78 11L92 5V51L78 57Z',mid)+
 box(21,11,57,46,mid,ink)+box(25,15,49,34,dark,ink)+box(27,17,45,30,black,gray)+
 path('M42 25L35 32L42 39M56 25L63 32L56 39M52 22L46 42M42 26L36 32L42 38M56 26L62 32L56 38')+
 seq(4,i=>path(`M${81+i*3} ${15-i}v27`,'none',dark))+box(63,52,7,2,ink)+
 box(18,57,63,5,dark)+path('M81 57L92 52V57L81 62Z',black,gray)+
 path('M16 60H64L55 69H6Z',gray)+seq(3,i=>seq(11,j=>box(18+4*j-2*i,61+i*2,2,1,black,black)))+
 path('M96 68H85V65H88V63H96V65H98V68ZM91 63V61H103V50H93',dark,gray)
const shapes={
 repo:rack(10,12)+rack(39,12)+rack(68,12),
 patch:paper(40,6)+paper(31,12)+paper(22,18)+box(54,34,38,30,black,ink)+path('M59 42H68M63 38V46M59 54H68M72 42H84M72 54H82M72 57H87')+box(58,48,29,1,mid),
 terminal:computer,
 branch:box(23,6,64,57,dark,ink)+box(27,10,56,48,black,gray)+path('M47 63V66H38V69H72V66H62V63Z',mid)+
 path('M39 18V50M39 39L55 29V17M55 29L70 39V50M39 25L70 25V17','none',gray)+
 [[39,18],[39,25],[39,39],[39,50],[55,17],[55,29],[70,17],[70,39],[70,50]].map(([x,y])=>dot(x,y)).join('')+shade(30,60,17,2),
 search:paper(25,10)+path('M46 31L53 24H70L78 32V48L74 53L94 65L90 69L70 55H54L46 47Z',mid)+
 path('M50 33L55 28H68L74 34V45L68 51H56L50 45Z',black)+path('M55 36L59 32H64M55 43H68M78 54L92 65'),
 graph:box(12,10,88,52,black,ink)+box(14,12,84,6,mid)+box(16,14,3,2,ink)+
 path('M18 23V56H94M20 51H32V33H43V40H55V25H67V34H79V27H92')+
 seq(6,i=>dot(27+i*12,[51,33,40,25,34,27][i]))+path('M47 62V66H33V69H80V66H65V62Z',mid),
 files:paper(42,5)+paper(30,9)+path('M12 23H41L47 29H92V68H12Z',mid)+path('M12 68L22 35H102L92 68Z',dark)+path('M24 38H98M33 44H54M32 47H48'),
 book:path('M5 20L31 12L56 22L82 12L106 20V66L82 59L56 69L31 59L5 66Z',mid)+path('M9 14L31 8L56 17L81 8L102 14V60L81 54L56 63L31 54L9 60Z',dark)+path('M56 17V63')+seq(9,i=>path(`M14 ${19+i*4}l17 -5l18 7M62 ${21+i*4}l19 -7l14 4`,'none',gray)),
 chip:seq(8,i=>path(`M${35+6*i} 7v61M22 ${16+6*i}h68`,'none',gray))+box(29,10,54,55,mid,ink)+box(33,14,46,47,black)+box(40,21,32,33,dark,ink)+path('M47 27H65L47 48H65M47 48L65 27H47')+dot(37,18),
}
export function plate(id){
 return `<svg class="plate" aria-hidden="true" viewBox="0 0 112 76" shape-rendering="crispEdges">${ground}${shapes[id]||shapes.terminal}</svg>`
}
export const bus=`<svg width="90" height="36" aria-hidden="true" viewBox="0 0 90 36" shape-rendering="crispEdges">${path('M9 18L43 7H74M9 18L43 29H74M9 18H74','none',gray)}${[[2,12],[35,1],[35,22],[69,12]].map(([x,y])=>box(x,y,17,12,dark,ink)+seq(3,i=>path(`M${x+3} ${y+3+3*i}h11`,'none',gray))).join('')}</svg>`
const icons=['M1 3h2m2 0h10M1 8h2m2 0h10M1 13h2m2 0h10','M1 3h6l1 1 1-1h6v10H9l-1 1-1-1H1ZM8 4v10M3 6h3m4 0h3M3 9h3m4 0h3','M1 2v12h14M3 11h4V7h4V3h4','M4 5V1h8v4M4 12H1V5h14v7h-3M4 9h8v6H4ZM6 11h4m-4 2h4','M1 4h5l2 2h7v7H1ZM1 7h14','M1 1h14v14H1ZM1 5h14M1 10h14M6 1v14M10 1v14','M1 5l4-4h4l3 4v4l-3 3H5L1 9ZM10 10l5 5M4 7l2 2 4-5','M2 2h12v12H2ZM4 8h8M8 4v8','M1 9h3l2-6 3 11 2-8 2 3h3','M2 3h12v10H2ZM4 6h8M4 9h5','M2 1h12v14H2ZM2 5h12M5 8h1m2 0h1m2 0h1M5 11h1m2 0h1m2 0h1','M1 12h2v2H1ZM6 8h2v6H6ZM11 2h2v12h-2Z','M8 1l7 13H1ZM8 5v5m0 1v1','M3 1h8l2 2v12H3ZM6 1v4h5V1M5 15V9h6v6','M2 8h12M6 5H3L1 7v2l2 2h3M10 5h3l2 2v2l-2 2h-3','M3 9l7-7h3l2 2v3l-8 8H4l-3-3V9l8-8']
export const glyph=i=>`<svg class="ico" viewBox="0 0 16 16" width="16" height="16" aria-hidden="true" shape-rendering="crispEdges" fill="none" stroke="currentColor"><path d="${icons[i%icons.length]}"/></svg>`
const letters={
 G:'01111 10000 10000 10111 10001 10001 01111',
 i:'1 0 1 1 1 1 1',
 t:'0100 0100 1111 0100 0100 0100 0011',
 R:'11110 10001 10001 11110 10100 10010 10001',
 e:'00000 00000 01110 10001 11111 10000 01111',
 l:'110 010 010 010 010 010 001',
 c:'00000 00000 01111 10000 10000 10000 01111'
}
function wordmark(){
 let offset=0
 const pixels=[...'GitRelic'].map(ch=>{
  const rows=letters[ch].split(' ')
  const graphic=rows.map((row,y)=>[...row].map((v,x)=>v==='1'?box(x+offset,y,1,1,'#eee','none'):'').join('')).join('')
  offset+=rows[0].length+1
  return graphic
 }).join('')
 return `<svg width="144" height="28" viewBox="0 0 ${offset-1} 7" shape-rendering="crispEdges" aria-label="GitRelic" role="img">${pixels}</svg>`
}
export const brand=`<img alt="" width="40" height="40" src="assets/GitRelic.png">${wordmark()}`
