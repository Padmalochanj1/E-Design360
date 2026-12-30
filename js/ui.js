// ---- usability layer ----
(()=>{const bar=document.querySelector('.toolbar'),by=c=>bar.querySelector('[onclick="'+c+'"]');
bar.querySelectorAll('[onclick="setTool(\'select\')"],[onclick="setTool(\'wire\')"]').forEach(b=>b.remove());
const side=$('selTool').closest('.section');[...side.querySelectorAll('button')].reverse().forEach(b=>bar.prepend(b));side.remove();
[['addStrip()','Add terminal strip'],['showTerminalStrip()','Terminal schedule'],['showCableEngineering()','Cable data'],['showNets()','Net list'],['validate()','Check drawing'],['paper()','Dark / paper canvas']].forEach(([c,t])=>by(c).textContent=t);
const spacer=bar.querySelector('span[style]');
[['Reports','showBOM showNets showCableSchedule showIOList showTerminalStrip showCableEngineering'],['Tools','addStrip cableDialog showCalculators renumberWires updateCrossRefs'],['View','toggleGrid paper']].forEach(([title,calls])=>{const d=document.createElement('details'),m=document.createElement('div');d.className='menu';d.innerHTML='<summary>'+title+' ▾</summary>';calls.split(' ').forEach(f=>m.append(by(f+'()')));d.append(m);bar.insertBefore(d,spacer)});
const h=document.createElement('button');h.textContent='Help';h.onclick=help;bar.insertBefore(h,spacer)})();
addEventListener('click',e=>document.querySelectorAll('.menu[open]').forEach(d=>{if(!d.contains(e.target)||e.target.tagName==='BUTTON')d.open=false}),true);
// symbols first, with search
const find=document.createElement('input');find.placeholder='Search symbols…';find.setAttribute('aria-label','Search symbols');find.oninput=()=>$('symbols').querySelectorAll('.item').forEach(d=>d.hidden=!d.title.toLowerCase().includes(find.value.toLowerCase()));
$('symbols').before(find);$('symbols').parentNode.querySelector('h3').textContent='Symbols';$('templates').parentNode.before($('symbols').parentNode);
// click any pin to start a wire, with a live preview
let quick=false;
const baseTool=setTool;setTool=t=>{baseTool(t);if(t!=='wire')quick=false;document.body.classList.toggle('wiring',t==='wire');$('ghost')?.remove()};
const baseDown=down;down=(e,n)=>{if(tool==='select'&&e.target.dataset.a){setTool('wire');quick=true;e.stopPropagation();return}baseDown(e,n)};
const baseWire=wireClick;wireClick=(n,e)=>{baseWire(n,e);if(quick&&!wireStart){setTool('select');msg('Wire connected.')}};
addEventListener('pointermove',e=>{let g=$('ghost');if(!wireStart){g?.remove();return}let a=endpointPoint(wireStart);if(!a)return;let b=svgPoint(e);g=g||E($('svg'),'line',{id:'ghost',stroke:'#ffb648','stroke-width':2,'stroke-dasharray':'6 4','pointer-events':'none'});[['x1',a.x],['y1',a.y],['x2',b.x],['y2',b.y]].forEach(([k,v])=>g.setAttribute(k,v))});
// arrows move, Enter applies, double-click renames
addEventListener('keydown',e=>{if(/INPUT|SELECT|TEXTAREA/.test(e.target.tagName))return;let d={ArrowLeft:[-10,0],ArrowRight:[10,0],ArrowUp:[0,-10],ArrowDown:[0,10]}[e.key],ns=cur().nodes.filter(n=>sel.includes(n.id));if(!d||!ns.length)return;e.preventDefault();if(!e.repeat)saveUndo();ns.forEach(n=>{n.x+=d[0];n.y+=d[1]});cur().wires.forEach(w=>{if(sel.includes(w.from.node)||sel.includes(w.to.node)){let a=endpointPoint(w.from),b=endpointPoint(w.to);if(a&&b)w.points=route(a,b)}});render()});
$('right').addEventListener('keydown',e=>{if(e.key==='Enter'&&e.target.tagName==='INPUT')$('right').querySelector('button.primary')?.click()});
$('svg').addEventListener('dblclick',()=>$('tag')?.select());
const hint=document.createElement('div');hint.className='empty';hint.textContent='This sheet is empty. Click a symbol or template on the left to start.';$('wrap').append(hint);
const baseRender=render;render=()=>{baseRender();$('ghost')?.remove();hint.hidden=cur().nodes.length>0};
function help(){document.querySelector('#modal .dialog').innerHTML='<h3>How to draw</h3><ol><li>Click a symbol to place it, then drag it into position.</li><li>Click a pin, then another pin, to connect them.</li><li>Double-click a symbol to rename it, then press Enter.</li><li>Run Check drawing before you print.</li></ol><p class="muted">Delete removes, R rotates, arrows move, Ctrl+Z undoes, Ctrl+Y redoes, Ctrl+D duplicates, Ctrl+S saves, Esc cancels.</p><button class="primary" onclick="$(\'modal\').classList.remove(\'show\')">Start drawing</button>';$('modal').classList.add('show')}
render();setZoom();
try{if(!localStorage.getItem('edesign360seen')){help();localStorage.setItem('edesign360seen','1')}}catch{}
// net tracing across sheets, and parent coil picker
let traced=null;
const linkRender=render;render=()=>{linkRender();const sw=cur().wires.find(w=>w.id===sel[0]);if(sw)traced=sw.id;else if(sel.length)traced=null;const g=traced&&netModel().find(g=>g.wires.some(w=>w.id===traced));if(!g)return;const ids=new Set(g.wires.map(w=>w.id));$('wires').querySelectorAll('path').forEach((p,i)=>ids.has(cur().wires[i]?.id)&&p.classList.add('net'));msg('Net '+g.name+' on '+g.sheets.join(', ')+' (Esc clears)')};
addEventListener('keydown',e=>{if(e.key==='Escape')traced=null},true);
$('svg').addEventListener('pointerdown',e=>{if(!e.target.closest('.node,#wires'))traced=null},true);
const linkRight=rightRender;rightRender=()=>{linkRight();const n=cur().nodes.find(x=>x.id===sel[0]);if(!n||rightTab!=='props'||!['no','nc','km3','contactor'].includes(n.type))return;const d=document.createElement('div'),q=document.createElement('select');d.className='field';d.innerHTML='<label>Parent coil</label>';q.add(new Option('Not linked',''));allNodes().filter(k=>k.type==='coil').forEach(k=>q.add(new Option(k.tag+' /'+at(k),k.tag,false,tk(k.tag)===tk(n.tag))));q.onchange=()=>{if(!q.value)return;saveUndo();n.tag=q.value;render()};d.append(q);$('right').prepend(d)};
render();
