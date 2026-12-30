const P3=(t,b)=>[-30,0,30].flatMap((x,i)=>[t&&[t[i],x,-25,i-1],b&&[b[i],x,25,i-1]]).filter(Boolean);
[['br3','3-pole circuit breaker','160 A'],['is3','3-pole disconnector','250 A'],['fu3','3-pole fuse','63 A'],['km3','3-pole contactor','95 A'],['ol3','3-pole thermal overload','80-100 A']].forEach(([k,label,rating])=>defs[k]={label,cat:'3-phase',props:{rating},a:P3(['1','3','5'],['2','4','6'])});
defs.m3={label:'3-phase motor (U V W)',cat:'3-phase',props:{rating:'75 kW'},a:P3(['U1','V1','W1'])};
defs.sup3={label:'3-phase supply (L1 L2 L3)',cat:'3-phase',props:{rating:'415 V'},a:P3(0,['L1','L2','L3'])};
Object.assign(PRE,{br3:'QF',is3:'QS',fu3:'FU',km3:'KM',ol3:'FR',m3:'M',sup3:'SUP'});
// IEC 60617 style shapes: contact, then the device qualifier
const con=(l,x)=>{l(x,-25,x,-10);l(x,10,x-11,-10);l(x,10,x,25)},box=(g,x,y,w,h)=>E(g,'rect',{x,y,width:w,height:h,class:'shape'});
const Q={br:(l,x)=>{con(l,x);l(x-4,-14,x+4,-6);l(x+4,-14,x-4,-6)},is:(l,x)=>{con(l,x);l(x-6,-10,x+6,-10)},km:(l,x)=>{con(l,x);l(x,-18,x+3,-17);l(x+3,-17,x+4,-14);l(x+4,-14,x+3,-11);l(x+3,-11,x,-10)},fu:(l,x,g)=>{box(g,x-6,-13,12,26);l(x,-22,x,22)},ol:(l,x,g)=>{box(g,x-9,-12,18,24);l(x,-25,x,-6);l(x,-6,x+5,-6);l(x+5,-6,x+5,6);l(x+5,6,x,6);l(x,6,x,25)}};
const three=(q,link)=>(g,l)=>{[-30,0,30].forEach(x=>Q[q](l,x,g));if(link)l(-35,0,25,0).setAttribute('stroke-dasharray','4 3')};
const motor=(g,t)=>{E(g,'circle',{cx:0,cy:12,r:22,class:'shape'});t('M',0,13);t('3~',0,27)};
const IEC={breaker:(g,l)=>Q.br(l,0),isolator:(g,l)=>Q.is(l,0),contactor:(g,l)=>Q.km(l,0),fuse:(g,l)=>Q.fu(l,0,g),overload:(g,l)=>Q.ol(l,0,g),
br3:three('br',1),is3:three('is',1),km3:three('km',1),fu3:three('fu'),ol3:three('ol'),
transformer:(g,l)=>{[-12,12].forEach(y=>E(g,'circle',{cx:0,cy:y,r:19,class:'shape'}));l(0,-42,0,-31);l(0,31,0,42)},
motor:(g,l,t)=>{l(0,-30,0,-10);motor(g,t)},
m3:(g,l,t)=>{l(-30,-25,-16,-3);l(0,-25,0,-10);l(30,-25,16,-3);motor(g,t)},
sup3:(g,l,t)=>[-30,0,30].forEach((x,i)=>{l(x,0,x,25);t('L'+(i+1),x,-6)})};
function stripDef(N){let k='strip'+N;defs[k]=defs[k]||{label:'Terminal strip ('+N+')',cat:'Terminals',hidden:1,props:{strip:'',rating:'32 A',jumpers:''},a:Array.from({length:N},(_,i)=>{let x=(i-(N-1)/2)*30;return[[''+(i+1),x,-25],[(i+1)+'b',x,25]]}).flat()};PRE[k]='X';return k}
function drawStrip(g,l,t,n){defs[n.type].a.forEach(([name,x,y])=>{l(x,y,x,y<0?-15:15);if(y<0){box(g,x-15,-15,30,30);t(name,x,4)}});jumps(n).forEach(([a,b])=>{const X=i=>defs[n.type].a[(i-1)*2][1];l(X(a),9,X(b),9);for(let i=a;i<=b;i++)E(g,'circle',{cx:X(i),cy:9,r:2.5,fill:'#ffb648'})})}
function addStrip(){let N=parseInt(prompt('Number of terminals (2 to 30)','10'),10);if(N>=2&&N<=30)addSymbol(stripDef(N))}
