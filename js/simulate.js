// R, L, C circuit simulation: modified nodal analysis, AC steady state and transient
const simPart=(label,rating)=>({label,cat:'Simulation',props:{rating},a:[['IN',0,-30],['OUT',0,30]]});
Object.assign(defs,{res:simPart('Resistor','10 Ω'),ind:simPart('Inductor','100 mH'),cap:simPart('Capacitor','100 uF'),vsrc:simPart('Voltage source','230 V')});
const simLeads=(l,y)=>{l(0,-30,0,-y);l(0,y,0,30)};
Object.assign(EXTRA,{res:(g,l)=>{simLeads(l,18);E(g,'rect',{x:-8,y:-18,width:16,height:36,class:'shape'})},
ind:(g,l)=>{simLeads(l,18);[-18,-6,6].forEach(y=>{l(0,y,9,y+3);l(9,y+3,9,y+9);l(9,y+9,0,y+12)})},
cap:(g,l)=>{simLeads(l,4);l(-13,-4,13,-4);l(-13,4,13,4)},
vsrc:(g,l,t)=>{simLeads(l,18);E(g,'circle',{cx:0,cy:0,r:18,class:'shape'});t('+',0,-4);t('−',0,13)}});
const SIM=['res','ind','cap','vsrc'];Object.assign(PRE,{res:'R',ind:'L',cap:'C',vsrc:'V'});
const CLOSED=['breaker','isolator','fuse','overload','contactor','nc','estop'],OPEN=['no','pb'];
function simValue(t){const m=/^\s*(\d*\.?\d+(?:e-?\d+)?)\s*([pnuµmkM]?)\s*(Ω|ohms?|H|F|V)?\s*$/.exec(t||'');return m?+m[1]*({p:1e-12,n:1e-9,u:1e-6,'µ':1e-6,m:1e-3,k:1e3,M:1e6}[m[2]]||1):NaN}
// complex numbers as [re,im]
const cx={add:(a,b)=>[a[0]+b[0],a[1]+b[1]],sub:(a,b)=>[a[0]-b[0],a[1]-b[1]],mul:(a,b)=>[a[0]*b[0]-a[1]*b[1],a[0]*b[1]+a[1]*b[0]],div:(a,b)=>{const d=b[0]**2+b[1]**2;return[(a[0]*b[0]+a[1]*b[1])/d,(a[1]*b[0]-a[0]*b[1])/d]},abs:a=>Math.hypot(...a),deg:a=>Math.atan2(a[1],a[0])*180/Math.PI};
function solve(A,b){const n=b.length;for(let c=0;c<n;c++){let p=c;for(let r=c+1;r<n;r++)if(cx.abs(A[r][c])>cx.abs(A[p][c]))p=r;if(cx.abs(A[p][c])<1e-12)throw Error('The circuit has no single solution. Check for voltage sources connected in parallel or in a loop.');[A[c],A[p]]=[A[p],A[c]];[b[c],b[p]]=[b[p],b[c]];for(let r=c+1;r<n;r++){const f=cx.div(A[r][c],A[c][c]);if(!f[0]&&!f[1])continue;for(let k=c;k<n;k++)A[r][k]=cx.sub(A[r][k],cx.mul(f,A[c][k]));b[r]=cx.sub(b[r],cx.mul(f,b[c]))}}const x=Array(n);for(let r=n-1;r>=0;r--){let s=b[r];for(let k=r+1;k<n;k++)s=cx.sub(s,cx.mul(A[r][k],x[k]));x[r]=cx.div(s,A[r][r])}return x}
function simCircuit(states={}){const up={},find=k=>up[k]&&up[k]!==k?up[k]=find(up[k]):k,join=(a,b)=>{up[find(a)]=find(b)},pin=(n,p)=>n.id+':'+p;
netModel().forEach(g=>{const keys=g.wires.flatMap(w=>[w.from,w.to].map(e=>e.node+':'+e.anchor));keys.forEach(k=>join(k,keys[0]))});
const nodes=allNodes(),parts=[],switches=[],ignored=[],wired=new Set(project.sheets.flatMap(s=>s.wires.flatMap(w=>[w.from.node,w.to.node])));
nodes.forEach(n=>{if(CLOSED.includes(n.type)||OPEN.includes(n.type)){const on=states[n.id]??CLOSED.includes(n.type);switches.push({n,on});if(on)join(pin(n,'IN'),pin(n,'OUT'))}else if(!SIM.includes(n.type)&&wired.has(n.id)&&!['junction','terminal','busbar','xref','earth'].includes(n.type)&&!/^strip/.test(n.type))ignored.push(n.tag)});
nodes.filter(n=>SIM.includes(n.type)).forEach(n=>{const v=simValue(n.props.rating);if(!(v>0))throw Error(`${n.tag} has no usable value. Enter one such as ${defs[n.type].props.rating} in Rating / value.`);parts.push({tag:n.tag,type:n.type,v,a:find(pin(n,'IN')),b:find(pin(n,'OUT'))})});
const src=parts.filter(p=>p.type==='vsrc');if(!src.length)throw Error('Add a voltage source from the Simulation symbols, then wire it into the circuit.');
const short=src.find(p=>p.a===p.b);if(short)throw Error(`${short.tag} is short-circuited. Put a resistor, inductor or capacitor between its two pins.`);
const gnd=src[0].b,index=new Map();parts.flatMap(p=>[p.a,p.b]).forEach(k=>{if(k!==gnd&&!index.has(k))index.set(k,index.size)});
return{parts,src,switches,ignored,index}}
// one linear solve; model(p) gives each passive part its admittance and history current
function simStep(c,model,volts){const N=c.index.size,size=N+c.src.length,A=Array.from({length:size},()=>Array.from({length:size},()=>[0,0])),b=Array.from({length:size},()=>[0,0]),at=k=>c.index.get(k),add=(r,k,v)=>{if(r!==undefined&&k!==undefined)A[r][k]=cx.add(A[r][k],v)};
for(let i=0;i<N;i++)add(i,i,[1e-9,0]);
c.parts.forEach(p=>{if(p.type==='vsrc')return;const[y,h]=model(p),i=at(p.a),j=at(p.b),m=[-y[0],-y[1]];add(i,i,y);add(j,j,y);add(i,j,m);add(j,i,m);if(i!==undefined)b[i]=cx.sub(b[i],[h,0]);if(j!==undefined)b[j]=cx.add(b[j],[h,0])});
c.src.forEach((p,k)=>{const r=N+k;[[p.a,1],[p.b,-1]].forEach(([node,s])=>{add(at(node),r,[s,0]);add(r,at(node),[s,0])});b[r]=[volts(p),0]});
const x=solve(A,b);return{v:k=>x[at(k)]||[0,0],i:k=>x[N+k]}}
function simAC(c,f){const w=2*Math.PI*f,Y=p=>p.type==='res'?[1/p.v,0]:p.type==='cap'?[0,w*p.v]:[0,-1/(w*p.v)],s=simStep(c,p=>[Y(p),0],p=>p.v);
return c.parts.map(p=>{const V=cx.sub(s.v(p.a),s.v(p.b)),I=p.type==='vsrc'?s.i(c.src.indexOf(p)).map(x=>-x):cx.mul(Y(p),V),S=cx.mul(V,[I[0],-I[1]]);return{tag:p.tag,type:p.type,V,I,P:S[0],Q:S[1]}})}
// trapezoidal rule, backward Euler for the first step; all L and C start empty
function simTransient(c,{dc,f,time,steps=1000}){const h=time/steps,mem=new Map(c.parts.map(p=>[p,{v:0,i:0}])),out=[];
for(let k=1;k<=steps;k++){const t=k*h,e=k===1?1:2,model=p=>{const m=mem.get(p);if(p.type==='res')return[[1/p.v,0],0];if(p.type==='cap'){const g=e*p.v/h;return[[g,0],-g*m.v-(e-1)*m.i]}const g=h/(e*p.v);return[[g,0],m.i+(e-1)*g*m.v]};
const s=simStep(c,model,p=>dc?p.v:p.v*Math.SQRT2*Math.sin(2*Math.PI*f*t)),row={t};
c.parts.forEach(p=>{const v=s.v(p.a)[0]-s.v(p.b)[0];let i;if(p.type==='vsrc')i=-s.i(c.src.indexOf(p))[0];else{const[y,j]=model(p);i=y[0]*v+j}row[p.tag]={v,i}});
c.parts.forEach(p=>Object.assign(mem.get(p),row[p.tag]));out.push(row)}return out}
const eng=(x,u)=>{if(Math.abs(x)<1e-9)return'0 '+u;const e=Math.max(-9,Math.min(6,Math.floor(Math.log10(Math.abs(x))/3)*3));return+(x/10**e).toPrecision(4)+' '+({'-9':'n','-6':'µ','-3':'m',0:'',3:'k',6:'M'})[e]+u};
function trace(rows,tag,key,unit,color){const v=rows.map(r=>r[tag][key]),max=Math.max(...v.map(Math.abs))||1;return`<p style="color:${color}">${key==='v'?'Voltage':'Current'}, peak ${eng(max,unit)}</p><svg viewBox="0 0 600 120" style="width:100%;border:1px solid #8886"><line x1="0" x2="600" y1="60" y2="60" stroke="#8886"/><polyline fill="none" stroke="${color}" stroke-width="1.5" points="${v.map((y,k)=>(k*600/(v.length-1)).toFixed(1)+','+(60-55*y/max).toFixed(1)).join(' ')}"/></svg>`}
const simSet={mode:'ac',f:50,time:200,tag:'',states:{}};
const simDialog=document.createElement('dialog');simDialog.id='simDialog';document.body.append(simDialog);
function showSimulation(){const box=simDialog;if(!box.open)box.showModal();
const field=(id,label,v)=>`<label>${label} <input id="${id}" type="number" min="0" step="any" value="${v}" style="width:90px"></label> `;
let html=`<h2>Simulate circuit</h2><label>Analysis <select id="simMode">${[['ac','AC steady state'],['ac-t','AC switch-on'],['dc-t','DC switch-on']].map(([k,l])=>`<option value="${k}" ${k===simSet.mode?'selected':''}>${l}</option>`).join('')}</select></label> ${simSet.mode==='dc-t'?'':field('simF','Frequency (Hz)',simSet.f)}${simSet.mode==='ac'?'':field('simT','Duration (ms)',simSet.time)}<p>${simSet.mode==='dc-t'?'Source values are DC volts.':'Source values are RMS volts.'}</p>`,result='';
try{const c=simCircuit(simSet.states);
html+=c.switches.map(s=>`<label style="margin-right:10px"><input type="checkbox" data-sw="${s.n.id}" ${s.on?'checked':''}> ${esc(s.n.tag)} closed</label>`).join('');
if(c.ignored.length)result+=`<p>Not simulated, treated as open: ${esc(c.ignored.join(', '))}</p>`;
if(simSet.mode==='ac'){if(!(simSet.f>0))throw Error('Enter a frequency above 0 Hz.');const ph=(z,u)=>`${eng(cx.abs(z),u)} ∠ ${cx.abs(z)<1e-9?0:cx.deg(z).toFixed(1)}°`;
result+='<table style="width:100%;text-align:left"><tr><th>Part</th><th>Voltage</th><th>Current</th><th>P</th><th>Q</th></tr>'+simAC(c,simSet.f).map(r=>`<tr><td>${esc(r.tag)}</td><td>${ph(r.V,'V')}</td><td>${ph(r.I,'A')}</td><td>${eng(r.P,'W')}</td><td>${eng(r.Q,'var')}</td></tr>`).join('')+'</table><p>For a source, P and Q are the power it delivers.</p>'}
else{if(!(simSet.time>0)||simSet.mode==='ac-t'&&!(simSet.f>0))throw Error('Enter a duration and frequency above 0.');const steps=Math.min(5000,Math.max(1000,Math.ceil(simSet.time/1000*simSet.f*50))),rows=simTransient(c,{dc:simSet.mode==='dc-t',f:simSet.f,time:simSet.time/1000,steps}),tags=c.parts.map(p=>p.tag);if(!tags.includes(simSet.tag))simSet.tag=tags.find(t=>t!==c.src[0].tag)||tags[0];
result+=`<label>Show <select id="simTag">${tags.map(t=>`<option ${t===simSet.tag?'selected':''}>${esc(t)}</option>`).join('')}</select></label>`+trace(rows,simSet.tag,'v','V','#1673b8')+trace(rows,simSet.tag,'i','A','#c46a00')+`<p>0 to ${simSet.time} ms. Very fast oscillations need a shorter duration.</p>`}}
catch(e){result=`<p role="alert"><b>${esc(e.message)}</b></p>`}
box.innerHTML=html+result+'<p><button onclick="simDialog.close()">Close</button></p>';
const on=(id,key,num)=>{const el=$(id);if(el)el.onchange=()=>{simSet[key]=num?+el.value:el.value;showSimulation()}};on('simMode','mode');on('simF','f',1);on('simT','time',1);on('simTag','tag');
box.querySelectorAll('[data-sw]').forEach(el=>el.onchange=()=>{simSet.states[el.dataset.sw]=el.checked;showSimulation()})}
{const b=document.createElement('button');b.textContent='Simulate';b.onclick=showSimulation;$('wireTool').after(b);lib()}
